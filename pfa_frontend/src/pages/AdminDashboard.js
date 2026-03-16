import React, { useState } from "react";
import ChatPanel from "../components/ChatPanel";
import TransportersPage from "../components/TransportersPage";
import "../templates/AdminDashboard.css";
import ProductsPage from "../components/ProductsPage";
const AdminDashboard = ({ data }) => {

  const [page, setPage] = useState("dashboard");

  return (
    <div className="dashboard-container">

      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
        </div>

        <nav className="sidebar-menu">

          <div
            className="menu-item"
            onClick={() => setPage("dashboard")}
          >
            Dashboard
          </div>

          <div
            className="menu-item"
            onClick={() => setPage("transporters")}
          >
            Transporteurs
          </div>

          <div className="menu-item" onClick={()=>setPage("products")}>
  Produits
</div>

        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="content">

        {/* DASHBOARD PAGE */}
        {page === "dashboard" && (
          <>
            {/* WELCOME */}
            <section className="welcome">
              <h1>Bienvenue sur PharmaTrack</h1>
              <p>Système de suivi des produits pharmaceutiques en temps réel</p>
            </section>

            {/* STATS */}
            <div className="stats-grid">
              <div className="stat-card">
                <h2>4</h2>
                <p>Transporteurs actifs</p>
              </div>

              <div className="stat-card">
                <h2>12</h2>
                <p>Commandes en cours</p>
              </div>

              <div className="stat-card">
                <h2>248</h2>
                <p>Livrées avec succès</p>
              </div>

              <div className="stat-card">
                <h2>98.5%</h2>
                <p>Taux de réussite</p>
              </div>
            </div>

            {/* SENSOR RECORDS (UNCHANGED LOGIC) */}
            <div className="records">
              <h2>Sensor Records</h2>

              <h4>Total Records: {data.length}</h4>

              {data.map((item) => (
                <div key={item._id} className="sensor-card">

                  <p>
                    <strong>Sensor:</strong> {item.sensor}
                  </p>

                  <p>
                    Temperature: {item.value.temperature} °C
                  </p>

                  <p>
                    Humidity: {item.value.humidity} %
                  </p>

                  <p>
                    Light: {item.value.light}
                  </p>

                  <p>
                    Time: {new Date(item.createdAt).toLocaleString()}
                  </p>

                </div>
              ))}
            </div>
          </>
        )}

        {/* TRANSPORTERS PAGE */}
        {page === "transporters" && (
          <TransportersPage />
        )}
        {page==="products" && <ProductsPage />}

      </main>

      {/* RIGHT CHAT */}
      <ChatPanel />

    </div>
  );
};

export default AdminDashboard;