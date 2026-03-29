// frontend/components/TransportersPage.js
import React, { useState, useEffect } from "react";
import TransporterDetails from "./TransporterDetails";
import "../templates/Transporters.css";
import mockCommands from "../pages/FakeCommands.js";
import { getUsers } from "../services/api.js";

const TransportersPage = () => {
  const [selected, setSelected] = useState(null);
  const [users, setUsers] = useState([]);

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data);
      } catch (err) {
        console.error("Error fetching users:", err);
      }
    };
    fetchUsers();
  }, []);

  // Show transporter details if selected
  if (selected) {
    return (
      <TransporterDetails
        transporter={selected}
        goBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div className="transporters-page">
      <h2>Suivez vos transporteurs et leurs cargaisons pharmaceutiques</h2>

      {mockCommands.map((cmd) => {
        // Find transporter for each command
        const currentUser = users.find(
          (u) => u._id === cmd.transporterId
        );

        return (
          <div key={cmd._id} className="transporter-card">
            <h3>{currentUser?.name || "Transporteur"}</h3>
            <p>{cmd.vehicle}</p>
            <p><b>En transport</b></p>
            <p>{cmd.route}</p>
            <p>{cmd.orders} commandes en cours</p>

            <button
              className="back-btn"
              onClick={() => setSelected(cmd)}
            >
              Voir les détails
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default TransportersPage;