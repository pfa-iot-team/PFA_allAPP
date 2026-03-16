// fakeCommands.js
const fakeCommands = [
  {
    _id: "1",
    status: "in progress",
    transporterName: "John Doe",
    lat: 36.8065,
    lng: 10.1815,
    temperature: [22, 23, 24],
    humidity: [50, 52, 48],
    light: [300, 320, 310]
  },
  {
    _id: "2",
    status: "received",
    transporterName: "Jane Smith",
    lat: 36.8000,
    lng: 10.1800,
    temperature: [21, 22, 23],
    humidity: [45, 47, 46],
    light: [280, 290, 300]
  }
];

export default fakeCommands;