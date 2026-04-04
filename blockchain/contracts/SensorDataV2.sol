// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract SensorDataV2 is Initializable, OwnableUpgradeable, UUPSUpgradeable {

    // -----------------------
    // V1 storage (do not change!)
    // -----------------------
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

        // ⚠️ New fields added at the end are allowed
        uint256 value;       // optional new sensor value
        uint256 timestamp;   // optional timestamp
    }

    mapping(bytes32 => Reading) internal readings;

    // -----------------------
    // V2 storage
    // -----------------------
    address public admin;

    // -----------------------
    // Lots storage
    // -----------------------
    struct Lots {
        string productName;
        uint256 quantity;
        uint256 timestamp;
    }

    mapping(string => Lots) public lotses;

    // -----------------------
    // Alerts storage
    // -----------------------
    enum AlertStatus { OPEN, RESOLVED, CLOSED }

    struct Alert {
        uint alertId;
        string lotId;
        string alertType;
        address sender;
        uint256 value;
        uint256 seuil;
        AlertStatus status;
        uint256 timestamp;
    }

    Alert[] public alerts;
    uint public alertCount;

    // -----------------------
    // Events
    // -----------------------
    event LotsRegistered(
        string lotsId,
        string productName,
        uint256 quantity,
        uint256 timestamp
    );

    event AlertReported(
        uint indexed alertId,
        string lotId,
        string alertType,
        address sender,
        uint256 value,
        uint256 seuil,
        AlertStatus status,
        uint256 timestamp
    );

    event AlertResolved(
        uint indexed alertId,
        address admin,
        uint256 timestamp
    );

    // -----------------------
    // Initializer
    // -----------------------
    function initialize(address initialOwner) public initializer {
    __Ownable_init(initialOwner); // provide initial owner
    __UUPSUpgradeable_init();
    admin = initialOwner;
}

    // -----------------------
    // Modifiers
    // -----------------------
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call");
        _;
    }

    // -----------------------
    // Lots functions
    // -----------------------
    function registerLots(
        string memory lotsId,
        string memory productName,
        uint256 quantity
    ) public {
        lotses[lotsId] = Lots(productName, quantity, block.timestamp);
        emit LotsRegistered(lotsId, productName, quantity, block.timestamp);
    }

    function getLots(string memory lotsId)
        public
        view
        returns (
            string memory productName,
            uint256 quantity,
            uint256 timestamp
        )
    {
        Lots memory l = lotses[lotsId];
        return (l.productName, l.quantity, l.timestamp);
    }

    // -----------------------
    // Alerts functions
    // -----------------------
    function reportAlert(
        string memory lotId,
        string memory alertType,
        uint256 value,
        uint256 seuil
    ) public {
        alertCount++;
        alerts.push(Alert(
            alertCount,
            lotId,
            alertType,
            msg.sender,
            value,
            seuil,
            AlertStatus.OPEN,
            block.timestamp
        ));
        emit AlertReported(alertCount, lotId, alertType, msg.sender, value, seuil, AlertStatus.OPEN, block.timestamp);
    }

    function resolveAlert(uint alertId) public onlyAdmin {
        require(alertId > 0 && alertId <= alertCount, "Invalid alertId");
        Alert storage a = alerts[alertId - 1];
        require(a.status == AlertStatus.OPEN, "Alert not open");
        a.status = AlertStatus.RESOLVED;
        emit AlertResolved(alertId, msg.sender, block.timestamp);
    }

    function getAlertsCount() public view returns (uint256) {
        return alerts.length;
    }

    function getAlert(uint256 index)
        public
        view
        returns (
            uint alertId,
            string memory lotId,
            string memory alertType,
            address sender,
            uint256 value,
            uint256 seuil,
            AlertStatus status,
            uint256 timestamp
        )
    {
        require(index < alerts.length, "Index out of bounds");
        Alert memory a = alerts[index];
        return (a.alertId, a.lotId, a.alertType, a.sender, a.value, a.seuil, a.status, a.timestamp);
    }

    // -----------------------
    // Upgrade authorization
    // -----------------------
    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}
}