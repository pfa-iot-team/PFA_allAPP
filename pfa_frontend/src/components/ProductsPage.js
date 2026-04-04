import React, { useState, useEffect } from "react";
import "../templates/Products.css";

const ProductsPage = () => {
  const [tab, setTab] = useState("available");
  const [products, setProducts] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    manufacturer: "",
    expiryDate: "",
  });
  const [editingId, setEditingId] = useState(null);

  const API_URL = "http://localhost:5000/api";
  const token = localStorage.getItem("token");

  // Fake deliveries data
  const fakeDeliveries = [
    {
      _id: "1",
      cmd: "CMD-245",
      product: "Vaccins COVID-19",
      destination: "Lyon - Hôpital Édouard Herriot",
      transporter: "Jean Dupont",
      date: "12/02/2026",
      quantity: "500 doses",
      conditions: "5.2°C 52%",
      status: "Livré avec succès",
    },
    {
      _id: "2",
      cmd: "CMD-244",
      product: "Antibiotiques",
      destination: "Bordeaux - Hôpital Pellegrin",
      transporter: "Pierre Dubois",
      date: "11/02/2026",
      quantity: "300 boîtes",
      conditions: "20.1°C 48%",
      status: "Livré avec succès",
    },
    {
      _id: "3",
      cmd: "CMD-243",
      product: "Insuline",
      destination: "Paris - Hôpital Necker",
      transporter: "Sophie Bernard",
      date: "11/02/2026",
      quantity: "150 flacons",
      conditions: "5.8°C 55%",
      status: "Livré avec succès",
    },
    {
      _id: "4",
      cmd: "CMD-242",
      product: "Plasma sanguin",
      destination: "Nice - CHU de Nice",
      transporter: "Marie Martin",
      date: "10/02/2026",
      quantity: "50 poches",
      conditions: "-18.5°C 35%",
      status: "Livré avec succès",
    },
    {
      _id: "5",
      cmd: "CMD-241",
      product: "Médicaments oncologiques",
      destination: "Marseille - Institut Paoli-Calmettes",
      transporter: "Jean Dupont",
      date: "09/02/2026",
      quantity: "80 flacons",
      conditions: "4.9°C 45%",
      status: "Livré avec succès",
    },
    {
      _id: "6",
      cmd: "CMD-240",
      product: "Vitamines injectables",
      destination: "Toulouse - Clinique Pasteur",
      transporter: "Pierre Dubois",
      date: "09/02/2026",
      quantity: "200 ampoules",
      conditions: "22.3°C 51%",
      status: "Livré avec succès",
    },
    {
      _id: "7",
      cmd: "CMD-239",
      product: "Vaccins COVID-19",
      destination: "Strasbourg - CHU de Strasbourg",
      transporter: "Luc Martin",
      date: "08/02/2026",
      quantity: "350 doses",
      conditions: "5.5°C 49%",
      status: "En transit",
    },
    {
      _id: "8",
      cmd: "CMD-238",
      product: "Insuline",
      destination: "Lille - CHRU de Lille",
      transporter: "Claire Laurent",
      date: "07/02/2026",
      quantity: "200 flacons",
      conditions: "6.2°C 51%",
      status: "En attente",
    },
    {
      _id: "9",
      cmd: "CMD-237",
      product: "Antibiotiques",
      destination: "Nantes - CHU de Nantes",
      transporter: "Thomas Richard",
      date: "06/02/2026",
      quantity: "250 boîtes",
      conditions: "19.8°C 47%",
      status: "Livré avec succès",
    },
    {
      _id: "10",
      cmd: "CMD-236",
      product: "Plasma sanguin",
      destination: "Rennes - CHU de Rennes",
      transporter: "Anne Duval",
      date: "05/02/2026",
      quantity: "75 poches",
      conditions: "-19.2°C 38%",
      status: "Livré avec succès",
    },
    {
      _id: "11",
      cmd: "CMD-235",
      product: "Médicaments oncologiques",
      destination: "Montpellier - CHU de Montpellier",
      transporter: "Jean Dupont",
      date: "04/02/2026",
      quantity: "120 flacons",
      conditions: "5.1°C 44%",
      status: "Problème détecté",
    },
    {
      _id: "12",
      cmd: "CMD-234",
      product: "Vitamines injectables",
      destination: "Toulouse - Hôpital Purpan",
      transporter: "Sophie Bernard",
      date: "03/02/2026",
      quantity: "180 ampoules",
      conditions: "21.9°C 50%",
      status: "Livré avec succès",
    },
  ];

  // Fetch products and deliveries
  useEffect(() => {
    if (tab === "available") {
      fetchProducts();
    } else if (tab === "history") {
      setDeliveries(fakeDeliveries);
      setLoading(false);
    }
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
      console.error("Error fetching products:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle submit (create or update)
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

  // Handle edit
  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      manufacturer: product.manufacturer,
      expiryDate: product.expiryDate.split("T")[0],
    });
    setEditingId(product._id);
    setShowForm(true);
  };

  // Handle delete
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

  // Handle cancel
  const handleCancel = () => {
    setFormData({ name: "", manufacturer: "", expiryDate: "" });
    setEditingId(null);
    setShowForm(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Livré avec succès":
        return "status-success";
      case "En transit":
        return "status-transit";
      case "En attente":
        return "status-pending";
      case "Problème détecté":
        return "status-error";
      default:
        return "";
    }
  };

  if (loading) {
    return (
      <div className="products-page">
        <div className="loading">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="products-page">
      <div className="products-header">
        <h2>Gestion des Produits</h2>
        {tab === "available" && (
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? "Annuler" : "+ Ajouter un produit"}
          </button>
        )}
      </div>

      <div className="tabs">
        <button
          className={tab === "available" ? "active" : ""}
          onClick={() => setTab("available")}
        >
          Produits Disponibles
        </button>

        <button
          className={tab === "history" ? "active" : ""}
          onClick={() => setTab("history")}
        >
          Historique des Livraisons
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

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
                  <label htmlFor="manufacturer">Fabricant *</label>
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
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          {products.length === 0 ? (
            <div className="no-products">
              <p>Aucun produit trouvé. Commencez par en ajouter un.</p>
            </div>
          ) : (
            <div className="products-list">
              {products.map((product) => (
                <div key={product._id} className="product-card">
                  <div className="product-content">
                    <h3>{product.name}</h3>
                    <div className="product-info">
                      <p>
                        <strong>Fabricant:</strong> {product.manufacturer}
                      </p>
                      <p>
                        <strong>Date d'expiration:</strong>{" "}
                        {new Date(product.expiryDate).toLocaleDateString(
                          "fr-FR"
                        )}
                      </p>
                      <p>
                        <strong>Créé le:</strong>{" "}
                        {new Date(product.createdAt).toLocaleDateString(
                          "fr-FR"
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="product-actions">
                    <button
                      className="btn btn-edit"
                      onClick={() => handleEdit(product)}
                    >
                      ✏️ Modifier
                    </button>
                    <button
                      className="btn btn-delete"
                      onClick={() => handleDelete(product._id)}
                    >
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="products-stats">
            <p>
              Total des produits: <strong>{products.length}</strong>
            </p>
          </div>
        </>
      )}

      {tab === "history" && (
        <div className="deliveries-list">
          {deliveries.length === 0 ? (
            <p style={{ textAlign: "center", padding: "40px" }}>
              Aucune livraison trouvée
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Produit</th>
                  <th>Destination</th>
                  <th>Transporteur</th>
                  <th>Date</th>
                  <th>Quantité</th>
                  <th>Conditions</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <span className="cmd-badge">{d.cmd}</span>
                    </td>
                    <td>{d.product}</td>
                    <td>{d.destination}</td>
                    <td>{d.transporter}</td>
                    <td>{d.date}</td>
                    <td>{d.quantity}</td>
                    <td>
                      <span className="conditions-badge">{d.conditions}</span>
                    </td>
                    <td>
                      <span className={`status-badge ${getStatusColor(d.status)}`}>
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="deliveries-stats">
            <p>
              Total des livraisons: <strong>{deliveries.length}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsPage;