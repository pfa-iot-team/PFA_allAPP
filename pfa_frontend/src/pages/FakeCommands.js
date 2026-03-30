// src/pages/FakeCommands.js
const mockCommands = [
  {
    _id: "CMD-001",
    lotId: "1",
    lotproducts: "69caa514a03aa558f47cd5aa",
    pharmacy: "Central Pharmacy",
    status: "In progress",
    from: "Warehouse",
    to: "Pharmacy C",
    vehicle: "Refrigerated Truck - ABC-123",
    route: "Warehouse → Pharmacy C",
    transporterId: "699a4ce2e12d840df8d33ad7",
    pharmacyId:"699a4d25e12d840df8d33add",
    orders: 5
  },
  {
    _id: "ESP32_001",
    lotId: "2",
    lotproducts: "69caa648a03aa558f47cd5ab",
    pharmacy: "Lafayette Pharmacy",
    status: "anomaly",
    from: "Warehouse",
    to: "Pharmacy A",
    vehicle: "Medical Van - XYZ-456",
    route: "Warehouse → Pharmacy A",
    transporterId: "69c258f8589251993a361518",
    pharmacyId:"699a4d25e12d840df8d33add",
    orders: 3
  },
  {
    _id: "CMD-003",
    lotId: "ESP32_001",
    lotproducts: "69caaaf79406ffc76ee6aa01",
    pharmacy: "Medical Pharmacy",
    status: "delivered",
    from: "Warehouse",
    to: "Pharmacy B",
    vehicle: "Medical Van - DEF-789",
    route: "Warehouse → Pharmacy B",
    transporterId: "699a4ce2e12d840df8d33ad7",
    pharmacyId:"69c98c7932f6b681117ea3cd",
    orders: 7
  }
];

export default mockCommands;