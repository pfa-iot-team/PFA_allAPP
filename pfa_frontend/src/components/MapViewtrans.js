import React from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

function MapViewtrans() {
  return (
    <div className="map-container" style={{ height: "400px", width: "100%" }}>
      <MapContainer center={[36.8065, 10.1815]} zoom={12} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution="© OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={[36.8065, 10.1815]}>
          <Popup>Pharmacie X</Popup>
        </Marker>

        <Marker position={[36.85, 10.33]}>
          <Popup>Pharmacie Y</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default MapViewtrans;