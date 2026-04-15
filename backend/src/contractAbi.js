const CONTRACT_ABI = [
  "event ProductRegistered(bytes32 indexed productId,string serialNumber,address indexed owner,string initialLocation)",
  "event LocationUpdated(bytes32 indexed productId,string location,address indexed updater,uint256 timestamp)",
  "event DeliveryStatusUpdated(bytes32 indexed productId,uint8 status,address indexed updater,uint256 timestamp)",
  "event OwnershipTransferred(bytes32 indexed productId,address indexed from,address indexed to,string note,uint256 timestamp)",
  "event AuthenticityUpdated(bytes32 indexed productId,bool authentic,address indexed updater,uint256 timestamp)",
  "function deriveProductId(string serialNumber) pure returns (bytes32)",
  "function registerProduct(string serialNumber,string name,string metadataURI,string initialLocation) returns (bytes32)",
  "function updateLocation(bytes32 productId,string newLocation)",
  "function updateDeliveryStatus(bytes32 productId,uint8 status)",
  "function transferProductOwnership(bytes32 productId,address newOwner,string note)",
  "function setAuthenticity(bytes32 productId,bool authentic)",
  "function verifyAuthenticity(string serialNumber) view returns (bool exists,bool authentic,bytes32 productId,address currentOwner,string metadataURI,uint256 createdAt)",
  "function getProductSummary(bytes32 productId) view returns (string serialNumber,string name,string metadataURI,bool authentic,address currentOwner,uint256 createdAt,string latestLocation,uint8 latestStatus,uint256 ownershipCount,uint256 locationCount,uint256 statusCount)",
  "function getSupplyChainAudit(bytes32 productId) view returns ((address owner,uint256 timestamp,string note)[] ownershipHistory,(string location,uint256 timestamp)[] locationHistory,(uint8 status,uint256 timestamp)[] statusHistory)"
];

module.exports = {
  CONTRACT_ABI
};
