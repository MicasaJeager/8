const responseBox = document.getElementById("responseBox");
const eventFeed = document.getElementById("eventFeed");
const apiBaseUrlInput = document.getElementById("apiBaseUrl");
const connectSocketBtn = document.getElementById("connectSocketBtn");

let socket;

function getApiBaseUrl() {
  return (apiBaseUrlInput.value || "").trim().replace(/\/$/, "");
}

function printResponse(title, data) {
  responseBox.textContent = `${title}\n${JSON.stringify(data, null, 2)}`;
}

function pushEvent(title, payload) {
  const line = `[${new Date().toISOString()}] ${title}\n${JSON.stringify(
    payload,
    null,
    2
  )}\n\n`;
  eventFeed.textContent = line + eventFeed.textContent;
}

async function apiRequest(path, options = {}) {
  const url = `${getApiBaseUrl()}${path}`;
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();

  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `Request failed: ${response.status}`);
  }

  return data;
}

function connectSocket() {
  if (socket) {
    socket.disconnect();
  }

  socket = io(getApiBaseUrl(), {
    transports: ["websocket"]
  });

  socket.on("connect", () => {
    pushEvent("socket-connected", { id: socket.id });
  });

  socket.on("server-message", (payload) => pushEvent("server-message", payload));
  socket.on("location-updated", (payload) =>
    pushEvent("location-updated", payload)
  );
  socket.on("status-updated", (payload) => pushEvent("status-updated", payload));
  socket.on("ownership-transferred", (payload) =>
    pushEvent("ownership-transferred", payload)
  );
}

connectSocketBtn.addEventListener("click", connectSocket);

document.getElementById("registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = await apiRequest("/api/products/register", {
      method: "POST",
      body: JSON.stringify({
        serialNumber: document.getElementById("serialNumber").value.trim(),
        name: document.getElementById("productName").value.trim(),
        metadataURI: document.getElementById("metadataURI").value.trim(),
        initialLocation: document.getElementById("initialLocation").value.trim()
      })
    });
    printResponse("Product Registered", data);
  } catch (error) {
    printResponse("Register Error", { error: error.message });
  }
});

document.getElementById("subscribeForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const productRef = document.getElementById("subscribeProductRef").value.trim();

  if (!socket) {
    connectSocket();
  }

  socket.emit("subscribe-product", productRef);
  printResponse("Subscription", { productRef, status: "requested" });
});

document.getElementById("locationForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const productRef = document.getElementById("locationProductRef").value.trim();
  const location = document.getElementById("newLocation").value.trim();

  try {
    const data = await apiRequest(`/api/products/${encodeURIComponent(productRef)}/location`, {
      method: "POST",
      body: JSON.stringify({ location })
    });
    printResponse("Location Updated", data);
  } catch (error) {
    printResponse("Location Error", { error: error.message });
  }
});

document.getElementById("statusForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const productRef = document.getElementById("statusProductRef").value.trim();
  const status = document.getElementById("statusValue").value;

  try {
    const data = await apiRequest(`/api/products/${encodeURIComponent(productRef)}/status`, {
      method: "POST",
      body: JSON.stringify({ status })
    });
    printResponse("Status Updated", data);
  } catch (error) {
    printResponse("Status Error", { error: error.message });
  }
});

document.getElementById("transferForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const productRef = document.getElementById("transferProductRef").value.trim();
  const newOwner = document.getElementById("newOwnerAddress").value.trim();
  const note = document.getElementById("transferNote").value.trim();

  try {
    const data = await apiRequest(
      `/api/products/${encodeURIComponent(productRef)}/transfer`,
      {
        method: "POST",
        body: JSON.stringify({ newOwner, note })
      }
    );
    printResponse("Ownership Transferred", data);
  } catch (error) {
    printResponse("Transfer Error", { error: error.message });
  }
});

document.getElementById("verifyForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const serial = document.getElementById("verifySerial").value.trim();

  try {
    const data = await apiRequest(`/api/products/verify/${encodeURIComponent(serial)}`);
    printResponse("Authenticity Verification", data);
  } catch (error) {
    printResponse("Verification Error", { error: error.message });
  }
});

document.getElementById("auditForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const productRef = document.getElementById("auditProductRef").value.trim();

  try {
    const data = await apiRequest(`/api/products/${encodeURIComponent(productRef)}/audit`);
    printResponse("Supply Chain Audit", data);
  } catch (error) {
    printResponse("Audit Error", { error: error.message });
  }
});

connectSocket();
