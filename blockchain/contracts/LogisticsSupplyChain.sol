// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract LogisticsSupplyChain {
    enum Role {
        None,
        Manufacturer,
        Distributor,
        Retailer
    }

    enum DeliveryStatus {
        Created,
        Packed,
        InTransit,
        Delivered,
        Returned
    }

    struct OwnershipRecord {
        address owner;
        uint256 timestamp;
        string note;
    }

    struct LocationRecord {
        string location;
        uint256 timestamp;
    }

    struct StatusRecord {
        DeliveryStatus status;
        uint256 timestamp;
    }

    struct Product {
        string serialNumber;
        string name;
        string metadataURI;
        bool exists;
        bool authentic;
        uint256 createdAt;
        address currentOwner;
        OwnershipRecord[] ownershipHistory;
        LocationRecord[] locationHistory;
        StatusRecord[] statusHistory;
    }

    mapping(address => Role) public roles;
    mapping(bytes32 => Product) private products;
    bytes32[] private productIds;

    event RoleUpdated(address indexed account, Role role);
    event ProductRegistered(
        bytes32 indexed productId,
        string serialNumber,
        address indexed owner,
        string initialLocation
    );
    event LocationUpdated(
        bytes32 indexed productId,
        string location,
        address indexed updater,
        uint256 timestamp
    );
    event DeliveryStatusUpdated(
        bytes32 indexed productId,
        DeliveryStatus status,
        address indexed updater,
        uint256 timestamp
    );
    event OwnershipTransferred(
        bytes32 indexed productId,
        address indexed from,
        address indexed to,
        string note,
        uint256 timestamp
    );
    event AuthenticityUpdated(
        bytes32 indexed productId,
        bool authentic,
        address indexed updater,
        uint256 timestamp
    );

    modifier onlyRole(Role role) {
        require(roles[msg.sender] == role, "Access denied for role");
        _;
    }

    modifier onlyExistingProduct(bytes32 productId) {
        require(products[productId].exists, "Product not found");
        _;
    }

    modifier onlyProductOwner(bytes32 productId) {
        require(products[productId].exists, "Product not found");
        require(
            products[productId].currentOwner == msg.sender,
            "Caller is not current owner"
        );
        _;
    }

    constructor() {
        roles[msg.sender] = Role.Manufacturer;
        emit RoleUpdated(msg.sender, Role.Manufacturer);
    }

    function setRole(address account, Role role) external onlyRole(Role.Manufacturer) {
        require(account != address(0), "Invalid account");
        roles[account] = role;
        emit RoleUpdated(account, role);
    }

    function deriveProductId(string calldata serialNumber) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(serialNumber));
    }

    function registerProduct(
        string calldata serialNumber,
        string calldata name,
        string calldata metadataURI,
        string calldata initialLocation
    ) external onlyRole(Role.Manufacturer) returns (bytes32) {
        require(bytes(serialNumber).length > 0, "Serial number is required");
        require(bytes(name).length > 0, "Name is required");
        require(bytes(initialLocation).length > 0, "Initial location is required");

        bytes32 productId = deriveProductId(serialNumber);
        require(!products[productId].exists, "Product already exists");

        Product storage product = products[productId];
        product.serialNumber = serialNumber;
        product.name = name;
        product.metadataURI = metadataURI;
        product.exists = true;
        product.authentic = true;
        product.createdAt = block.timestamp;
        product.currentOwner = msg.sender;

        product.ownershipHistory.push(
            OwnershipRecord({
                owner: msg.sender,
                timestamp: block.timestamp,
                note: "Registered by manufacturer"
            })
        );
        product.locationHistory.push(
            LocationRecord({location: initialLocation, timestamp: block.timestamp})
        );
        product.statusHistory.push(
            StatusRecord({status: DeliveryStatus.Created, timestamp: block.timestamp})
        );

        productIds.push(productId);

        emit ProductRegistered(productId, serialNumber, msg.sender, initialLocation);
        return productId;
    }

    function updateLocation(
        bytes32 productId,
        string calldata newLocation
    ) external onlyProductOwner(productId) {
        require(bytes(newLocation).length > 0, "Location is required");

        products[productId].locationHistory.push(
            LocationRecord({location: newLocation, timestamp: block.timestamp})
        );

        emit LocationUpdated(productId, newLocation, msg.sender, block.timestamp);
    }

    function updateDeliveryStatus(
        bytes32 productId,
        DeliveryStatus status
    ) external onlyProductOwner(productId) {
        products[productId].statusHistory.push(
            StatusRecord({status: status, timestamp: block.timestamp})
        );

        emit DeliveryStatusUpdated(productId, status, msg.sender, block.timestamp);
    }

    function transferProductOwnership(
        bytes32 productId,
        address newOwner,
        string calldata note
    ) external onlyProductOwner(productId) {
        require(newOwner != address(0), "Invalid new owner");

        Role senderRole = roles[msg.sender];
        Role receiverRole = roles[newOwner];
        bool validTransfer = (senderRole == Role.Manufacturer &&
            receiverRole == Role.Distributor) ||
            (senderRole == Role.Distributor && receiverRole == Role.Retailer);
        require(validTransfer, "Invalid transfer route");

        address previousOwner = products[productId].currentOwner;
        products[productId].currentOwner = newOwner;
        products[productId].ownershipHistory.push(
            OwnershipRecord({
                owner: newOwner,
                timestamp: block.timestamp,
                note: note
            })
        );

        emit OwnershipTransferred(
            productId,
            previousOwner,
            newOwner,
            note,
            block.timestamp
        );
    }

    function setAuthenticity(
        bytes32 productId,
        bool authentic
    ) external onlyRole(Role.Manufacturer) onlyExistingProduct(productId) {
        products[productId].authentic = authentic;
        emit AuthenticityUpdated(productId, authentic, msg.sender, block.timestamp);
    }

    function verifyAuthenticity(
        string calldata serialNumber
    )
        external
        view
        returns (
            bool exists,
            bool authentic,
            bytes32 productId,
            address currentOwner,
            string memory metadataURI,
            uint256 createdAt
        )
    {
        bytes32 id = deriveProductId(serialNumber);
        Product storage product = products[id];
        return (
            product.exists,
            product.authentic,
            id,
            product.currentOwner,
            product.metadataURI,
            product.createdAt
        );
    }

    function getProductSummary(
        bytes32 productId
    )
        external
        view
        onlyExistingProduct(productId)
        returns (
            string memory serialNumber,
            string memory name,
            string memory metadataURI,
            bool authentic,
            address currentOwner,
            uint256 createdAt,
            string memory latestLocation,
            DeliveryStatus latestStatus,
            uint256 ownershipCount,
            uint256 locationCount,
            uint256 statusCount
        )
    {
        Product storage product = products[productId];

        LocationRecord storage lastLocation = product.locationHistory[
            product.locationHistory.length - 1
        ];
        StatusRecord storage lastStatus = product.statusHistory[
            product.statusHistory.length - 1
        ];

        return (
            product.serialNumber,
            product.name,
            product.metadataURI,
            product.authentic,
            product.currentOwner,
            product.createdAt,
            lastLocation.location,
            lastStatus.status,
            product.ownershipHistory.length,
            product.locationHistory.length,
            product.statusHistory.length
        );
    }

    function getOwnershipHistory(
        bytes32 productId
    ) external view onlyExistingProduct(productId) returns (OwnershipRecord[] memory) {
        return products[productId].ownershipHistory;
    }

    function getLocationHistory(
        bytes32 productId
    ) external view onlyExistingProduct(productId) returns (LocationRecord[] memory) {
        return products[productId].locationHistory;
    }

    function getStatusHistory(
        bytes32 productId
    ) external view onlyExistingProduct(productId) returns (StatusRecord[] memory) {
        return products[productId].statusHistory;
    }

    function getSupplyChainAudit(
        bytes32 productId
    )
        external
        view
        onlyExistingProduct(productId)
        returns (
            OwnershipRecord[] memory ownershipHistory,
            LocationRecord[] memory locationHistory,
            StatusRecord[] memory statusHistory
        )
    {
        Product storage product = products[productId];
        return (
            product.ownershipHistory,
            product.locationHistory,
            product.statusHistory
        );
    }

    function listProductIds() external view returns (bytes32[] memory) {
        return productIds;
    }
}
