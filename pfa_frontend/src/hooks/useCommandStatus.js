// src/hooks/useCommandStatus.js
import { useState, useCallback, useRef, useEffect } from "react";
import {
  PHARMACY_LOCATIONS,
  ARRIVAL_THRESHOLD_METERS,
} from "../pages/FakeCommands";

function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function useCommandStatus(initialCommands) {
  // ✅ Initialize statuses from commands
  const [commandStatuses, setCommandStatuses] = useState(() => {
    const map = {};
    initialCommands.forEach((cmd) => {
      map[cmd._id] = cmd.status;
    });
    return map;
  });

  // ✅ Track anomaly per command
  const [commandHasAnomaly, setCommandHasAnomaly] = useState(() => {
    const map = {};
    initialCommands.forEach((cmd) => {
      map[cmd._id] = false;
    });
    return map;
  });

  // ✅ Use ref to track first data - persists across renders
  const firstDataReceivedRef = useRef({});

  // ✅ Use ref for current statuses to avoid stale closures
  const statusesRef = useRef(commandStatuses);
  useEffect(() => {
    statusesRef.current = commandStatuses;
  }, [commandStatuses]);

  // ─── Check delivery by GPS distance ──────────────────────────────
  const checkDelivery = useCallback(
    (commandId, sensorDataArray) => {
      const destination = PHARMACY_LOCATIONS[commandId];
      if (!destination) {
        console.warn(
          `⚠️ No destination for command ${commandId}`
        );
        return;
      }

      const latestData = sensorDataArray[sensorDataArray.length - 1];
      const gps = latestData?.value?.gps;
      if (
        !gps ||
        isNaN(parseFloat(gps.lat)) ||
        isNaN(parseFloat(gps.lng))
      )
        return;

      const distance = getDistanceMeters(
        parseFloat(gps.lat),
        parseFloat(gps.lng),
        destination.lat,
        destination.lng
      );

      console.log(
        `📍 [${commandId}] Distance to ${destination.name}: ` +
          `${Math.round(distance)}m / ${ARRIVAL_THRESHOLD_METERS}m`
      );

      if (distance <= ARRIVAL_THRESHOLD_METERS) {
        console.log(
          `✅ [${commandId}] Arrived at ${destination.name} → delivered`
        );
        setCommandStatuses((prev) => ({
          ...prev,
          [commandId]: "delivered",
        }));
        statusesRef.current = {
          ...statusesRef.current,
          [commandId]: "delivered",
        };
      }
    },
    [] // no deps needed - uses no state directly
  );

  // ─── Main status updater ──────────────────────────────────────────
  const updateStatusFromSensorData = useCallback(
    (commandId, sensorDataArray) => {
      if (
        !commandId ||
        !sensorDataArray ||
        sensorDataArray.length === 0
      )
        return;

      // ✅ Read current status from REF (not stale state)
      const currentStatus = statusesRef.current[commandId];

      console.log(
        `🔄 [${commandId}] updateStatus called. ` +
          `current=${currentStatus}, ` +
          `dataPoints=${sensorDataArray.length}`
      );

      // Already delivered → nothing to do
      if (currentStatus === "delivered") {
        console.log(`⏭️ [${commandId}] Already delivered, skipping`);
        return;
      }

      // ✅ pending → In progress (first sensor data ever)
      if (
        currentStatus === "pending" &&
        !firstDataReceivedRef.current[commandId]
      ) {
        firstDataReceivedRef.current[commandId] = true;

        console.log(
          `🚀 [${commandId}] First data received! ` +
            `pending → In progress`
        );

        setCommandStatuses((prev) => {
          const updated = { ...prev, [commandId]: "In progress" };
          statusesRef.current = updated;
          return updated;
        });

        // Check if already at destination
        setTimeout(
          () => checkDelivery(commandId, sensorDataArray),
          200
        );
        return;
      }

      // ✅ In progress → check if arrived
      if (currentStatus === "In progress") {
        checkDelivery(commandId, sensorDataArray);
      }
    },
    [checkDelivery]
  );

  // ─── Anomaly updater ──────────────────────────────────────────────
  const updateAnomalyFromAlerts = useCallback((commandId, alerts) => {
    if (!commandId) return;
    const hasUnresolved = Array.isArray(alerts)
      ? alerts.some(
          (a) =>
            a.status === "OPEN" ||
            a.status === "open"
        )
      : false;

    setCommandHasAnomaly((prev) => {
      if (prev[commandId] === hasUnresolved) return prev; // no change
      return { ...prev, [commandId]: hasUnresolved };
    });
  }, []);

  // ─── Getters ──────────────────────────────────────────────────────
  const getStatus = useCallback(
    (commandId) => {
      return commandStatuses[commandId] ?? "pending";
    },
    [commandStatuses]
  );

  const getHasAnomaly = useCallback(
    (commandId) => {
      return commandHasAnomaly[commandId] ?? false;
    },
    [commandHasAnomaly]
  );

  const getCommandsWithStatus = useCallback(
    (commands) =>
      commands.map((cmd) => ({
        ...cmd,
        status: commandStatuses[cmd._id] ?? cmd.status,
        hasAnomaly: commandHasAnomaly[cmd._id] ?? false,
      })),
    [commandStatuses, commandHasAnomaly]
  );

  return {
    commandStatuses,
    commandHasAnomaly,
    updateStatusFromSensorData,
    updateAnomalyFromAlerts,
    getStatus,
    getHasAnomaly,
    getCommandsWithStatus,
  };
}