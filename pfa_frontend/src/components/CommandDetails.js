import React from "react";
import MapView from "./MapView";
import SensorCharts from "./SensorCharts";
import LiveValues from "./LiveValues";

const CommandDetails = ({ command, sensorData }) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <h2 className="text-xl font-semibold mb-4">
        Command #{command.id}
      </h2>

      <p className="mb-2">Status: {command.status}</p>
      <p className="mb-4">Transporter: {command.transporter}</p>

      {/* MAP IF IN PROGRESS */}
      {command.status === "IN_PROGRESS" && (
        <div className="mb-6">
          <MapView />
        </div>
      )}

      {/* TRACEABILITY IF RECEIVED */}
      {command.status === "WELL_RECEIVED" && (
        <div className="mb-6 text-green-600 font-semibold">
          Delivery completed. Traceability available.
        </div>
      )}

      {/* CHARTS */}
      <div className="mb-6">
        <SensorCharts data={sensorData} />
      </div>

      {/* LIVE VALUES */}
      <LiveValues data={sensorData[0]} />
    </div>
  );
};

export default CommandDetails;