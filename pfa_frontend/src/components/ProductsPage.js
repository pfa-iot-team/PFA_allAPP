import React, { useState } from "react";
import "../templates/Products.css";

const products = [
  {
    id:"P001",
    name:"Vaccins COVID-19",
    category:"Vaccins",
    description:"Vaccins contre le COVID-19, conservation réfrigérée",
    stock:"1200 doses",
    temp:"2°C à 8°C",
    humidity:"40% à 60%",
    light:"Max 100 lux"
  },
  {
    id:"P002",
    name:"Insuline",
    category:"Hormones",
    description:"Insuline humaine pour traitement du diabète",
    stock:"850 flacons",
    temp:"2°C à 8°C",
    humidity:"30% à 70%",
    light:"Max 100 lux"
  },
  {
    id:"P003",
    name:"Antibiotiques",
    category:"Anti-infectieux",
    description:"Antibiotiques à large spectre",
    stock:"2400 boîtes",
    temp:"15°C à 25°C",
    humidity:"30% à 70%",
    light:"Max 150 lux"
  },
  {
    id:"P004",
    name:"Plasma sanguin",
    category:"Produits sanguins",
    description:"Plasma sanguin congelé pour transfusion",
    stock:"180 poches",
    temp:"-25°C à -15°C",
    humidity:"20% à 50%",
    light:"Max 50 lux"
  },
  {
    id:"P005",
    name:"Médicaments oncologiques",
    category:"Anticancéreux",
    description:"Traitements pour chimiothérapie",
    stock:"320 flacons",
    temp:"2°C à 8°C",
    humidity:"30% à 60%",
    light:"Max 80 lux"
  },
  {
    id:"P006",
    name:"Vitamines injectables",
    category:"Compléments",
    description:"Complexes vitaminiques pour injection",
    stock:"1650 ampoules",
    temp:"15°C à 25°C",
    humidity:"30% à 70%",
    light:"Max 150 lux"
  },
];

const deliveries = [
  {
    cmd:"CMD-245",
    product:"Vaccins COVID-19",
    destination:"Lyon - Hôpital Édouard Herriot",
    transporter:"Jean Dupont",
    date:"12/02/2026",
    quantity:"500 doses",
    conditions:"5.2°C 52%",
    status:"Livré avec succès"
  },
  {
    cmd:"CMD-244",
    product:"Antibiotiques",
    destination:"Bordeaux - Hôpital Pellegrin",
    transporter:"Pierre Dubois",
    date:"11/02/2026",
    quantity:"300 boîtes",
    conditions:"20.1°C 48%",
    status:"Livré avec succès"
  },
  {
    cmd:"CMD-243",
    product:"Insuline",
    destination:"Paris - Hôpital Necker",
    transporter:"Sophie Bernard",
    date:"11/02/2026",
    quantity:"150 flacons",
    conditions:"5.8°C 55%",
    status:"Livré avec succès"
  },
  {
    cmd:"CMD-242",
    product:"Plasma sanguin",
    destination:"Nice - CHU de Nice",
    transporter:"Marie Martin",
    date:"10/02/2026",
    quantity:"50 poches",
    conditions:"-18.5°C 35%",
    status:"Livré avec succès"
  },
  {
    cmd:"CMD-241",
    product:"Médicaments oncologiques",
    destination:"Marseille - Institut Paoli-Calmettes",
    transporter:"Jean Dupont",
    date:"09/02/2026",
    quantity:"80 flacons",
    conditions:"4.9°C 45%",
    status:"Livré avec succès"
  },
  {
    cmd:"CMD-240",
    product:"Vitamines injectables",
    destination:"Toulouse - Clinique Pasteur",
    transporter:"Pierre Dubois",
    date:"09/02/2026",
    quantity:"200 ampoules",
    conditions:"22.3°C 51%",
    status:"Livré avec succès"
  }
];

const ProductsPage = () => {
  const [tab,setTab] = useState("available");

  return (
    <div className="products-page">

      <h2>Gestion des Produits</h2>

      <div className="tabs">
        <button 
          className={tab==="available"?"active":""} 
          onClick={()=>setTab("available")}
        >
          Produits Disponibles
        </button>

        <button 
          className={tab==="history"?"active":""} 
          onClick={()=>setTab("history")}
        >
          Historique des Livraisons
        </button>
      </div>

      {tab==="available" && (
        <div className="products-list">
          {products.map(p=>(
            <div key={p.id} className="product-card">
              <h3>{p.id} - {p.name}</h3>
              <p><b>Catégorie:</b> {p.category}</p>
              <p>{p.description}</p>
              <p><b>Stock disponible:</b> {p.stock}</p>
              <p><b>Conditions de conservation:</b></p>
              <ul>
                <li>Température: {p.temp}</li>
                <li>Humidité: {p.humidity}</li>
                <li>Lumière: {p.light}</li>
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab==="history" && (
        <div className="deliveries-list">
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
              {deliveries.map(d=>(
                <tr key={d.cmd}>
                  <td>{d.cmd}</td>
                  <td>{d.product}</td>
                  <td>{d.destination}</td>
                  <td>{d.transporter}</td>
                  <td>{d.date}</td>
                  <td>{d.quantity}</td>
                  <td>{d.conditions}</td>
                  <td>{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
};

export default ProductsPage;