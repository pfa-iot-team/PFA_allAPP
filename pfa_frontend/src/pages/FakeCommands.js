// src/pages/FakeCommands.js

// Final destination coordinates for each command (pharmacy locations)
export const PHARMACY_LOCATIONS = {
  "CMD-001": { lat: 36.8190, lng: 10.1658, name: "Pharmacy Teniour" },      
  "ESP32_001": { lat: 36.7992, lng: 10.1802, name: "Pharmacy ammar" },    
  "CMD-003": { lat: 36.8320, lng: 10.2100, name: "Pharmacy Gremda" },   
  "CMD-004": { lat: 36.8320, lng: 10.2100, name: "Pharmacy Gremda" },     
  "CMD-005": { lat: 36.8321, lng: 10.2101, name: "Fendri Pharmacy" }, 
  "CMD-006": { lat: 36.8320, lng: 10.2100, name: "Pharmacy Gremda" }, 
  "CMD-007": { lat: 34.7328498, lng: 10.7561219, name: "Drira Pharmacy" },
  "CMD-008": { lat: 34.7328498, lng: 10.7561219, name: "Drira Pharmacy" },
};

// Distance threshold in meters to consider "arrived"
export const ARRIVAL_THRESHOLD_METERS = 100;

const mockCommands = [
  {
    _id: "CMD-001",
    lotId: "1",
    lotproducts: "69caa514a03aa558f47cd5aa",
    pharmacy: "Pharmacy Teniour",
    status: "pending",           // starts as pending
    from: "Central Pharmacy",
    to: "Pharmacy Teniour",
    vehicle: "Refrigerated Truck - ABC-123",
    route: "Central Pharmacy → Pharmacy Teniour",
    transporterId: "699a4ce2e12d840df8d33ad7",
    pharmacyId: "699a4d25e12d840df8d33add",
    orders: 5
  },
  {
    _id: "ESP32_001",
    lotId: "2",
    lotproducts: "69caa648a03aa558f47cd5ab",
    pharmacy: "Pharmacy ammar",
    status: "pending",
    from: "Central Pharmacy",
    to: "Pharmacy ammar",
    vehicle: "Medical Van - XYZ-456",
    route: "Central Pharmacy → Pharmacy ammar",
    transporterId: "69c258f8589251993a361518",
    pharmacyId: "699a4d25e12d840df8d33add",
    orders: 3
  },
  {
    _id: "CMD-003",
    lotId: "ESP32_001",
    lotproducts: "69caaaf79406ffc76ee6aa01",
    pharmacy: "Pharmacy Gremda",
    status: "delivered",         // already delivered
    from: "Central Pharmacy",
    to: "Pharmacy Gremda",
    vehicle: "Medical Van - DEF-789",
    route: "Central Pharmacy → Pharmacy Gremda",
    transporterId: "699a4ce2e12d840df8d33ad7",
    pharmacyId: "69c98c7932f6b681117ea3cd",
    orders: 7
  },
  {
    _id: "CMD-004",
    lotId: "4",
    lotproducts: "69d6ad6d3eb0a902ee13c121",
    pharmacy: "Pharmacy Gremda",
    status: "pending",         // already delivered
    from: "Central Pharmacy",
    to: "Pharmacy Gremda",
    vehicle: "Medical Van - DEF-789",
    route: "Central Pharmacy → Pharmacy Gremda",
    transporterId: "699a4ce2e12d840df8d33ad7",
    pharmacyId: "69c98c7932f6b681117ea3cd",
    orders: 7
  },
  {
    _id: "CMD-005",
    lotId: "5",
    lotproducts: "69d6bc0d3eb0a902ee13c125",
    pharmacy: "Fendri Pharmacy",
    status: "pending",         // already delivered
    from: "Central Pharmacy",
    to: "Fendri Pharmacy",
    vehicle: "Medical Van - DEF-789",
    route: "Central Pharmacy → Fendri Pharmacy",
    transporterId: "69c258f8589251993a361518",
    pharmacyId: "69c98c7932f6b681117ea3cd",
    orders: 6
  },

  {
    _id: "CMD-006",
    lotId: "ESP32_002",
    lotproducts: "69d7cda59422a1e055ae0530",
    pharmacy: "Pharmacy Gremda",
    status: "pending",         // already delivered
    from: "Central Pharmacy",
    to: "Pharmacy Gremda",
    vehicle: "Medical Van - DEF-789",
    route: "Central Pharmacy → Pharmacy Gremda",
    transporterId: "699a4ce2e12d840df8d33ad7",
    pharmacyId: "69c98c7932f6b681117ea3cd",
    orders: 7
  },
  {
    _id: "CMD-007",
    lotId: "7",
    lotproducts: "69d7f0a1934f525a3dbb8490",
    pharmacy: "Drira Pharmacy",
    status: "pending",         // already delivered
    from: "Central Pharmacy",
    to: "Drira Pharmacy",
    vehicle: "Medical Van - DEF-569",
    route: "Central Pharmacy → Drira Pharmacy",
    transporterId: "69d7ef1a5a694d72c8803d79",
    pharmacyId: "69d7f0315a694d72c8803d86",
    orders: 1
  },
  {
    _id: "CMD-008",
    lotId: "8",
    lotproducts: "69dfaf94c6a479972a0b284d",
    pharmacy: "Drira Pharmacy",
    status: "pending",         // already delivered
    from: "Central Pharmacy",
    to: "Drira Pharmacy",
    vehicle: "Medical Van - DEF-569",
    route: "Central Pharmacy → Drira Pharmacy",
    transporterId: "69d7ef1a5a694d72c8803d79",
    pharmacyId: "69d7f0315a694d72c8803d86",
    orders: 1
  },
];

export default mockCommands;