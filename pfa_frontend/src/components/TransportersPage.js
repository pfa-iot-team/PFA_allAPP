// frontend/components/TransportersPage.js
import React, { useState } from "react";
import TransporterDetails from "./TransporterDetails";
import "../templates/Transporters.css";
import mockCommands from "../pages/FakeCommands.js";

const TransportersPage = () => {
  const [selected, setSelected] = useState(null);

  // Show transporter details if selected
  if (selected) {
    return (
      <TransporterDetails
        transporter={selected}
        goBack={() => setSelected(null)}
      />
    );
  }

  // List of transporters
  return (
    <div className="transporters-page">
      <h2>Suivez vos transporteurs et leurs cargaisons pharmaceutiques</h2>

      {mockCommands.map(cmd => (
        <div key={cmd._id} className="transporter-card">
          <h3>{cmd.transporter}</h3>
          <p>{cmd.vehicle}</p>
          <p><b>En transport</b></p>
          <p>{cmd.route}</p>
          <p>{cmd.orders} commandes en cours</p>
          <button className="back-btn" onClick={() => setSelected(cmd)}>
            Voir les détails 
          </button>
        </div>
      ))}
    </div>
  );
};

export default TransportersPage;