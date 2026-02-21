// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./SensorDataV1.sol";

contract SensorDataV2 is SensorDataV1 {

    uint256 public version;

    function setVersion(uint256 _version) external onlyOwner {
        version = _version;
    }

    function getVersion() external view returns (uint256) {
        return version;
    }
}
