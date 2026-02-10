// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract SensorData is Initializable, UUPSUpgradeable, OwnableUpgradeable {

    struct Reading {
        uint256 value;
        uint256 timestamp;
    }

    mapping(uint256 => Reading) internal readings;

    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner);
        __UUPSUpgradeable_init();
    }

    function storeReading(uint256 sensorId, uint256 value) public onlyOwner {
        readings[sensorId] = Reading(value, block.timestamp);
    }

    function getReading(uint256 sensorId) public view returns (uint256, uint256) {
        Reading memory r = readings[sensorId];
        return (r.value, r.timestamp);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}
}
