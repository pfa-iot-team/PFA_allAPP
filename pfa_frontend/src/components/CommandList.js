import React from "react";

const CommandList = ({ onSelect }) => {
  const commands = [
    { id: 1, status: "IN_PROGRESS", transporter: "Ali Transport" },
    { id: 2, status: "WELL_RECEIVED", transporter: "ExpressLog" }
  ];

  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <h2 className="text-xl font-semibold mb-4">Commands</h2>

      {commands.map((cmd) => (
        <div
          key={cmd.id}
          onClick={() => onSelect(cmd)}
          className="p-4 mb-3 border rounded-lg cursor-pointer hover:bg-blue-100"
        >
          <p className="font-semibold">Command #{cmd.id}</p>
          <p className="text-sm text-gray-500">
            Transporter: {cmd.transporter}
          </p>
          <p className="text-blue-600 text-sm">
            Status: {cmd.status}
          </p>
        </div>
      ))}
    </div>
  );
};

export default CommandList;