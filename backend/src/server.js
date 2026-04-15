const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const { config } = require("./config");
const {
  getContract,
  normalizeProductId,
  parseStatusInput,
  toSafeNumber
} = require("./contractClient");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.corsOrigin,
    methods: ["GET", "POST"]
  }
});

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function txResponse(receipt, extra = {}) {
  return {
    ok: true,
    txHash: receipt.hash,
    blockNumber: toSafeNumber(receipt.blockNumber),
    ...extra
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "logistics-backend",
    time: new Date().toISOString()
  });
});

app.post(
  "/api/products/register",
  asyncRoute(async (req, res) => {
    const { serialNumber, name, metadataURI = "", initialLocation } = req.body;

    if (!serialNumber || !name || !initialLocation) {
      return res.status(400).json({
        ok: false,
        error: "serialNumber, name and initialLocation are required"
      });
    }

    const contract = getContract();
    const tx = await contract.registerProduct(
      serialNumber,
      name,
      metadataURI,
      initialLocation
    );
    const receipt = await tx.wait();
    const productId = await contract.deriveProductId(serialNumber);

    res.json(txResponse(receipt, { productId, serialNumber }));
  })
);

app.post(
  "/api/products/:productRef/location",
  asyncRoute(async (req, res) => {
    const productId = normalizeProductId(req.params.productRef);
    const { location } = req.body;

    if (!location) {
      return res.status(400).json({ ok: false, error: "location is required" });
    }

    const contract = getContract();
    const tx = await contract.updateLocation(productId, location);
    const receipt = await tx.wait();

    res.json(txResponse(receipt, { productId, location }));
  })
);

app.post(
  "/api/products/:productRef/status",
  asyncRoute(async (req, res) => {
    const productId = normalizeProductId(req.params.productRef);
    const status = parseStatusInput(req.body.status);

    const contract = getContract();
    const tx = await contract.updateDeliveryStatus(productId, status);
    const receipt = await tx.wait();

    res.json(txResponse(receipt, { productId, status }));
  })
);

app.post(
  "/api/products/:productRef/transfer",
  asyncRoute(async (req, res) => {
    const productId = normalizeProductId(req.params.productRef);
    const { newOwner, note = "Ownership transfer" } = req.body;

    if (!newOwner) {
      return res.status(400).json({ ok: false, error: "newOwner is required" });
    }

    const contract = getContract();
    const tx = await contract.transferProductOwnership(productId, newOwner, note);
    const receipt = await tx.wait();

    res.json(txResponse(receipt, { productId, newOwner }));
  })
);

app.post(
  "/api/products/:productRef/authenticity",
  asyncRoute(async (req, res) => {
    const productId = normalizeProductId(req.params.productRef);
    const authentic = Boolean(req.body.authentic);

    const contract = getContract();
    const tx = await contract.setAuthenticity(productId, authentic);
    const receipt = await tx.wait();

    res.json(txResponse(receipt, { productId, authentic }));
  })
);

app.get(
  "/api/products/verify/:serialNumber",
  asyncRoute(async (req, res) => {
    const contract = getContract();
    const data = await contract.verifyAuthenticity(req.params.serialNumber);

    res.json({
      ok: true,
      data: {
        exists: data.exists,
        authentic: data.authentic,
        productId: data.productId,
        currentOwner: data.currentOwner,
        metadataURI: data.metadataURI,
        createdAt: toSafeNumber(data.createdAt)
      }
    });
  })
);

app.get(
  "/api/products/:productRef/summary",
  asyncRoute(async (req, res) => {
    const productId = normalizeProductId(req.params.productRef);
    const contract = getContract();
    const data = await contract.getProductSummary(productId);

    res.json({
      ok: true,
      data: {
        productId,
        serialNumber: data.serialNumber,
        name: data.name,
        metadataURI: data.metadataURI,
        authentic: data.authentic,
        currentOwner: data.currentOwner,
        createdAt: toSafeNumber(data.createdAt),
        latestLocation: data.latestLocation,
        latestStatus: Number(data.latestStatus),
        ownershipCount: toSafeNumber(data.ownershipCount),
        locationCount: toSafeNumber(data.locationCount),
        statusCount: toSafeNumber(data.statusCount)
      }
    });
  })
);

app.get(
  "/api/products/:productRef/audit",
  asyncRoute(async (req, res) => {
    const productId = normalizeProductId(req.params.productRef);
    const contract = getContract();
    const [ownershipHistory, locationHistory, statusHistory] =
      await contract.getSupplyChainAudit(productId);

    res.json({
      ok: true,
      data: {
        productId,
        ownershipHistory: ownershipHistory.map((entry) => ({
          owner: entry.owner,
          timestamp: toSafeNumber(entry.timestamp),
          note: entry.note
        })),
        locationHistory: locationHistory.map((entry) => ({
          location: entry.location,
          timestamp: toSafeNumber(entry.timestamp)
        })),
        statusHistory: statusHistory.map((entry) => ({
          status: Number(entry.status),
          timestamp: toSafeNumber(entry.timestamp)
        }))
      }
    });
  })
);

io.on("connection", (socket) => {
  socket.emit("server-message", {
    type: "info",
    message: "Socket connected"
  });

  socket.on("subscribe-product", (productRef) => {
    try {
      const productId = normalizeProductId(String(productRef || ""));
      socket.join(productId);
      socket.emit("server-message", {
        type: "info",
        message: `Subscribed to ${productId}`
      });
    } catch (error) {
      socket.emit("server-message", { type: "error", message: error.message });
    }
  });
});

function bindContractEvents() {
  try {
    const contract = getContract();

    contract.on("LocationUpdated", (productId, location, updater, timestamp) => {
      const payload = {
        productId,
        location,
        updater,
        timestamp: toSafeNumber(timestamp)
      };
      io.to(productId).emit("location-updated", payload);
      io.emit("location-updated", payload);
    });

    contract.on(
      "DeliveryStatusUpdated",
      (productId, status, updater, timestamp) => {
        const payload = {
          productId,
          status: Number(status),
          updater,
          timestamp: toSafeNumber(timestamp)
        };
        io.to(productId).emit("status-updated", payload);
        io.emit("status-updated", payload);
      }
    );

    contract.on(
      "OwnershipTransferred",
      (productId, from, to, note, timestamp) => {
        const payload = {
          productId,
          from,
          to,
          note,
          timestamp: toSafeNumber(timestamp)
        };
        io.to(productId).emit("ownership-transferred", payload);
        io.emit("ownership-transferred", payload);
      }
    );
  } catch (error) {
    console.warn(
      "Blockchain events are not bound yet. Configure backend/.env first:",
      error.message
    );
  }
}

app.use((error, _req, res, _next) => {
  const statusCode =
    typeof error.statusCode === "number" ? error.statusCode : 500;
  res.status(statusCode).json({
    ok: false,
    error: error.message || "Unexpected server error"
  });
});

bindContractEvents();

server.listen(config.port, () => {
  console.log(`Backend listening on port ${config.port}`);
});
