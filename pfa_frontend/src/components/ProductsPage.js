// src/pages/ProductsPage.js
import React, { useState, useEffect } from "react";
import "../templates/Products.css";
import { getUsers, getAlertsByLot } from "../services/api.js";

// ✅ Accept liveCommands as prop from AdminDashboard
const ProductsPage = ({ liveCommands = [] }) => {
  const [tab, setTab] = useState("available");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    manufacturer: "",
    expiryDate: "",
  });
  const [editingId, setEditingId] = useState(null);

  // ─── Real delivery data ───────────────────────────────────────────
  const [deliveries, setDeliveries] = useState([]);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);
  const [users, setUsers] = useState([]);

  const API_URL = "http://localhost:5000/api";
  const token = localStorage.getItem("token");

  // ─── Fetch users once ─────────────────────────────────────────────
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data || []);
      } catch (err) {
        console.error("Failed to fetch users:", err);
      }
    };
    fetchUsers();
  }, []);

  // ─── Build real deliveries from liveCommands ──────────────────────
  // ✅ Filter by "delivered" status from liveCommands (has real GPS status)
  useEffect(() => {
    if (tab !== "history") return;

    const buildDeliveries = async () => {
      setLoadingDeliveries(true);

      // ✅ Use liveCommands (real statuses) not static mockCommands
      const deliveredCmds = liveCommands.filter(
        (c) => c.status === "delivered"
      );

      console.log(
        `📦 Found ${deliveredCmds.length} delivered commands:`,
        deliveredCmds.map((c) => c._id)
      );

      const results = await Promise.all(
        deliveredCmds.map(async (cmd) => {
          let alerts = [];
          try {
            const res = await getAlertsByLot(cmd.lotId);
            alerts = res.data || [];
          } catch (err) {
            if (err?.response?.status !== 404) {
              console.error(
                `Alert fetch error for ${cmd.lotId}:`,
                err.message
              );
            }
          }

          // ✅ Delivery status logic based on alerts
          const openAlerts     = alerts.filter((a) => a.status === "OPEN");
          const resolvedAlerts = alerts.filter((a) => a.status === "RESOLVED");
          const hasUnresolved  = openAlerts.length > 0;
          const hasAnyAlert    = alerts.length > 0;

          let deliveryStatus;
          if (hasUnresolved) {
            deliveryStatus = "anomaly";  // has open alerts
          } else if (hasAnyAlert) {
            deliveryStatus = "resolved"; // had alerts but all resolved
          } else {
            deliveryStatus = "success";  // no alerts at all
          }

          // ✅ Find transporter name
          const transporter = users.find(
            (u) => u._id === cmd.transporterId
          );

          return {
            _id:            cmd._id,
            cmd:            cmd._id,
            transporter:    transporter?.name || cmd.transporterId || "Unknown",
            destination:    cmd.pharmacy  || "N/A",
            route:          cmd.route     || "N/A",
            vehicle:        cmd.vehicle   || "N/A",
            lotId:          cmd.lotId     || "N/A",
            orders:         cmd.orders    || 0,
            totalAlerts:    alerts.length,
            openAlerts:     openAlerts.length,
            resolvedAlerts: resolvedAlerts.length,
            deliveryStatus,
          };
        })
      );

      setDeliveries(results);
      setLoadingDeliveries(false);
    };

    buildDeliveries();
  }, [tab, liveCommands, users]); // ✅ Re-runs when liveCommands updates

  // ─── Fetch products ───────────────────────────────────────────────
  useEffect(() => {
    if (tab === "available") fetchProducts();
  }, [tab]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to fetch products");
      const data = await response.json();
      setProducts(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ─── Form handlers ────────────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingId
        ? `${API_URL}/products/${editingId}`
        : `${API_URL}/products`;
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error("Failed to save product");
      await fetchProducts();
      setFormData({ name: "", manufacturer: "", expiryDate: "" });
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (product) => {
    setFormData({
      name:         product.name,
      manufacturer: product.manufacturer,
      expiryDate:   product.expiryDate.split("T")[0],
    });
    setEditingId(product._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?"))
      return;
    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to delete product");
      await fetchProducts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = () => {
    setFormData({ name: "", manufacturer: "", expiryDate: "" });
    setEditingId(null);
    setShowForm(false);
  };

  // ─── Delivery status config ───────────────────────────────────────
  const deliveryStatusConfig = {
    success:  {
      label:     "✅ Delivered Successfully",
      className: "status-success",
    },
    resolved: {
      label:     "✅ Delivered (Alerts Resolved)",
      className: "status-resolved",
    },
    anomaly:  {
      label:     "⚠️ Delivered with Anomaly",
      className: "status-anomaly",
    },
  };

  // ─── Delivery summary stats ───────────────────────────────────────
  const deliveryStats = {
    total:    deliveries.length,
    success:  deliveries.filter((d) => d.deliveryStatus === "success").length,
    resolved: deliveries.filter((d) => d.deliveryStatus === "resolved").length,
    anomaly:  deliveries.filter((d) => d.deliveryStatus === "anomaly").length,
  };

  if (loading && tab === "available") {
    return (
      <div className="products-page">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="products-page">

      {/* Header */}
      <div className="products-header">
        <h2>Product Management</h2>
        {tab === "available" && (
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? "Cancel" : " + Add a product"}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={tab === "available" ? "active" : ""}
          onClick={() => setTab("available")}
        >
          Products Available
        </button>
        <button
          className={tab === "history" ? "active" : ""}
          onClick={() => setTab("history")}
        >
          Delivery History
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* ══════════════ AVAILABLE PRODUCTS ══════════════════════════ */}
      {tab === "available" && (
        <>
          {showForm && (
            <div className="form-container">
              <h3>
                {editingId
                  ? "Modifier le produit"
                  : "Ajouter un nouveau produit"}
              </h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="name">Nom du produit *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="Ex: Vaccin COVID-19"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="manufacturer">Manufacturer:</label>
                  <input
                    type="text"
                    id="manufacturer"
                    name="manufacturer"
                    value={formData.manufacturer}
                    onChange={handleInputChange}
                    required
                    placeholder="Ex: Pfizer"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="expiryDate">Date d'expiration *</label>
                  <input
                    type="date"
                    id="expiryDate"
                    name="expiryDate"
                    value={formData.expiryDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-buttons">
                  <button type="submit" className="btn btn-success">
                    {editingId ? "Mettre à jour" : "Ajouter"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {products.length === 0 ? (
            <div className="no-products">
              <p>No products found. Start by adding one.</p>
            </div>
          ) : (
            <div className="products-list">
              {products.map((product) => (
                <div key={product._id} className="product-card">
                  <div className="product-content">
                    <h3>{product.name}</h3>
                    <div className="product-info">
                      <p>
                        <strong>Manufacturer:</strong> {product.manufacturer}
                      </p>
                      <p>
                        <strong>Expiration Date:</strong>{" "}
                        {new Date(product.expiryDate).toLocaleDateString("fr-FR")}
                      </p>
                      <p>
                        <strong>Created at:</strong>{" "}
                        {new Date(product.createdAt).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                  </div>
                  <div className="product-actions">
                    <button
                      className="btn btn-edit"
                      onClick={() => handleEdit(product)}
                    >
                      ✏️ Update
                    </button>
                    <button
                      className="btn btn-delete"
                      onClick={() => handleDelete(product._id)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="products-stats">
            <p>
              Total of products: <strong>{products.length}</strong>
            </p>
          </div>
        </>
      )}

      {/* ══════════════ DELIVERY HISTORY ════════════════════════════ */}
      {tab === "history" && (
        <div className="deliveries-list">

          {/* Summary cards */}
          <div className="delivery-summary">
            <div className="summary-card summary-total">
              <span className="summary-icon">📦</span>
              <div>
                <span className="summary-value">{deliveryStats.total}</span>
                <span className="summary-label">Total Delivered</span>
              </div>
            </div>
            <div className="summary-card summary-success">
              <span className="summary-icon">✅</span>
              <div>
                <span className="summary-value">{deliveryStats.success}</span>
                <span className="summary-label">Successfully</span>
              </div>
            </div>
            <div className="summary-card summary-resolved">
              <span className="summary-icon">🔧</span>
              <div>
                <span className="summary-value">{deliveryStats.resolved}</span>
                <span className="summary-label">Alerts Resolved</span>
              </div>
            </div>
            <div className="summary-card summary-anomaly">
              <span className="summary-icon">⚠️</span>
              <div>
                <span className="summary-value">{deliveryStats.anomaly}</span>
                <span className="summary-label">With Anomaly</span>
              </div>
            </div>
          </div>

          {/* Loading */}
          {loadingDeliveries && (
            <div className="loading">⏳ Loading delivery history...</div>
          )}

          {/* Empty */}
          {!loadingDeliveries && deliveries.length === 0 && (
            <div className="no-products">
              <p>
                No delivered commands found.{" "}
                <small>
                  ({liveCommands.length} total commands,{" "}
                  {liveCommands.filter((c) => c.status === "delivered").length}{" "}
                  delivered)
                </small>
              </p>
            </div>
          )}

          {/* Table */}
          {!loadingDeliveries && deliveries.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Command ID</th>
                  <th>Transporter</th>
                  <th>Destination</th>
                  <th>Route</th>
                  <th>Vehicle</th>
                  <th>Lot ID</th>
                  <th>Orders</th>
                  <th>Alerts</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => {
                  const statusCfg =
                    deliveryStatusConfig[d.deliveryStatus];
                  return (
                    <tr key={d._id}>
                      <td>
                        <span className="cmd-badge">{d.cmd}</span>
                      </td>
                      <td>{d.transporter}</td>
                      <td>{d.destination}</td>
                      <td>{d.route}</td>
                      <td>{d.vehicle}</td>
                      <td>
                        <span className="conditions-badge">
                          {d.lotId}
                        </span>
                      </td>
                      <td>{d.orders}</td>
                      <td>
                        <div className="alert-breakdown">
                          {d.totalAlerts === 0 ? (
                            <span className="no-alerts-label">None</span>
                          ) : (
                            <>
                              {d.openAlerts > 0 && (
                                <span className="alert-count open">
                                  {d.openAlerts} open
                                </span>
                              )}
                              {d.resolvedAlerts > 0 && (
                                <span className="alert-count resolved">
                                  {d.resolvedAlerts} resolved
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${statusCfg.className}`}>
                          {statusCfg.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductsPage;