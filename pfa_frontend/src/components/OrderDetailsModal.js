import React from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";

const data = [
  { time: "10:00", temp: 5, hum: 40, light: 200 },
  { time: "11:00", temp: 7, hum: 45, light: 220 },
  { time: "12:00", temp: 12, hum: 60, light: 400 }
];

function OrderDetailsModal({ order, onClose }) {

  return (

    <div className="modal">

      <div className="modal-content">

        <h2>Détails commande</h2>

        <h3>{order.client}</h3>

        <h4>Lots de médicaments</h4>

        <ul>
          <li>Paracetamol - Lot A21</li>
          <li>Insuline - Lot B10</li>
        </ul>

        <h4>Température</h4>

        <LineChart width={400} height={200} data={data}>
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Line dataKey="temp" />
        </LineChart>

        <button onClick={onClose}>
          Fermer
        </button>

      </div>

    </div>

  );
}

export default OrderDetailsModal;