import { ethers } from "ethers";

let _isAvailable = null; // null = unchecked, true/false = result
let _lastCheck = 0;
const CACHE_MS = 30000; // re-check every 30s only

/**
 * Returns true if the RPC node is reachable.
 * Caches result for 30s to avoid hammering the network.
 */
export const isBlockchainAvailable = async (rpcUrl) => {
  const now = Date.now();

  // Return cached result if still fresh
  if (_isAvailable !== null && now - _lastCheck < CACHE_MS) {
    return _isAvailable;
  }

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl, undefined, {
      polling: false,          // ✅ Don't start polling loops
      staticNetwork: true,     // ✅ Don't auto-detect network (prevents retry spam)
    });

    // Set a short timeout — if it doesn't respond in 3s, it's down
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout")), 3000)
    );

    await Promise.race([
      provider.getBlockNumber(),
      timeoutPromise,
    ]);

    _isAvailable = true;
    _lastCheck = now;
    console.log("✅ Blockchain node is reachable");
    return true;
  } catch {
    _isAvailable = false;
    _lastCheck = now;
    console.warn("⚠️ Blockchain node not reachable (localhost:8545 may not be running)");
    return false;
  }
};

/** Force re-check on next call */
export const resetBlockchainHealthCache = () => {
  _isAvailable = null;
  _lastCheck = 0;
};