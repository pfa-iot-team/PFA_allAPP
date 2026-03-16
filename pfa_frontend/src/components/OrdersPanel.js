import React from "react";

function OrdersPanel({ onSelectOrder }) {

  const orders = [
    {
      id: 1,
      client: "Marie Dupont",
      pharmacy: "Pharmacie X",
      status: "normal"
    },
    {
      id: 2,
      client: "Jean Martin",
      pharmacy: "Pharmacie Y",
      status: "anomalie"
    }
  ];

  return (
    <div>

      <h2>Commandes en cours</h2>

      {orders.map((order) => (
        <div
          key={order.id}
          className={`order-card ${order.status}`}
          onClick={() => onSelectOrder(order)}
        >

          <h4>{order.client}</h4>
          <p>{order.pharmacy}</p>

          <span className={`status ${order.status}`}>
            {order.status}
          </span>

        </div>
      ))}

      <h2>Historique Livraison</h2>

      <div className="order-card delivered">
        <h4>Ahmed Ali</h4>
        <p>Pharmacie Z</p>
      </div>

    </div>
  );
}

export default OrdersPanel;