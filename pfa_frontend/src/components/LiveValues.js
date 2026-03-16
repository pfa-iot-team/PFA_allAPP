import React from "react";

const LiveValues = ({ data }) => {
  if (!data) return null;

  return (
    <div className="bg-blue-100 p-6 rounded-xl grid grid-cols-3 gap-6">
      <div>
        <h3 className="font-semibold">Temperature</h3>
        <p className="text-2xl text-blue-700">
          {data.value.temperature} °C
        </p>
      </div>

      <div>
        <h3 className="font-semibold">Humidity</h3>
        <p className="text-2xl text-blue-700">
          {data.value.humidity} %
        </p>
      </div>

      <div>
        <h3 className="font-semibold">Light</h3>
        <p className="text-2xl text-blue-700">
          {data.value.light}
        </p>
      </div>
    </div>
  );
};

export default LiveValues;