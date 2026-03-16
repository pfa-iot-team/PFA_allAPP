import React from "react";

const SensorCharts = ({ data }) => {
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="bg-blue-100 p-4 rounded-lg">
        Temperature Chart
      </div>
      <div className="bg-blue-100 p-4 rounded-lg">
        Humidity Chart
      </div>
      <div className="bg-blue-100 p-4 rounded-lg">
        Light Chart
      </div>
    </div>
  );
};

export default SensorCharts;