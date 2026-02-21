// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract SensorDataV1 is Initializable, OwnableUpgradeable, UUPSUpgradeable {

    struct GPS {
        int256 lat;
        int256 lng;
    }

    struct Reading {
        string lotId;
        uint256 temperature;
        uint256 humidity;
        uint256 light;
        GPS gps;
        uint256 createdAt;
    }

    mapping(bytes32 => Reading) internal readings;

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner);
        __UUPSUpgradeable_init();
    }

    function storeCriticalReading(
        string memory lotId,
        uint256 temperature,
        uint256 humidity,
        uint256 light,
        int256 lat,
        int256 lng
    ) public onlyOwner {

        bytes32 key = keccak256(abi.encodePacked(lotId));

        readings[key] = Reading({
            lotId: lotId,
            temperature: temperature,
            humidity: humidity,
            light: light,
            gps: GPS(lat, lng),
            createdAt: block.timestamp
        });
    }

    function getReading(string memory lotId)
        public
        view
        returns (
            uint256,
            uint256,
            uint256,
            int256,
            int256,
            uint256
        )
    {
        bytes32 key = keccak256(abi.encodePacked(lotId));
        Reading memory r = readings[key];

        return (
            r.temperature,
            r.humidity,
            r.light,
            r.gps.lat,
            r.gps.lng,
            r.createdAt
        );
    }

    function _authorizeUpgrade(address)
        internal
        override
        onlyOwner
    {}
}