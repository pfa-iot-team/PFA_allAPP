// src/pages/FakeCommands.js
const mockCommands = [
  {
    _id: "CMD-001",
    lotId: "1",
    product: "Paracetamol",
    pharmacy: "Pharmacie Centrale",
    status: "normale",
    from: "Warehouse",
    to: "Pharmacy C",
    transporter: "Jean Dupont",
    vehicle: "Camion Réfrigéré - ABC-123",
    route: "Warehouse → Pharmacy C",
    orders: 5
  },
  {
    _id: "ESP32_001",
    lotId: "2",
    product: "Ibuprofen",
    pharmacy: "Pharmacie Lafayette",
    status: "anomalie",
    from: "Warehouse",
    to: "Pharmacy A",
    transporter: "Marie Martin",
    vehicle: "Fourgon Médicalisé - XYZ-456",
    route: "Warehouse → Pharmacy A",
    orders: 3
  },
  {
    _id: "CMD-003",
    lotId: "ESP32_001",
    product: "Aspirine",
    pharmacy: "Pharmacie Médicale",
    status: "livré",
    from: "Warehouse",
    to: "Pharmacy B",
    transporter: "Pierre Dubois",
    vehicle: "Camion Réfrigéré - DEF-789",
    route: "Warehouse → Pharmacy B",
    orders: 7
  }
];

export default mockCommands;