import { body } from "express-validator";

// ✅ CREATE ALERT VALIDATION
export const createAlertValidation = [
  body("lot")
    .notEmpty()
    .withMessage("lot is required"),

  body("type")
    .notEmpty()
    .isIn([
      "TEMP_HIGH",
      "TEMP_LOW",
      "HUM_HIGH",
      "HUM_LOW",
      "LIGHT_HIGH",
      "LIGHT_LOW",
      "GPS_ANOMALY"
    ])
    .withMessage("Invalid alert type"),

  body("value")
    .notEmpty()
    .isNumeric()
    .withMessage("value must be a number"),

  body("threshold")
    .notEmpty()
    .isNumeric()
    .withMessage("threshold must be a number"),

  // ✅ OPTIONAL fields
  body("status")
    .optional()
    .isIn(["OPEN", "ACKNOWLEDGED", "RESOLVED"]),

  body("blockchainHash")
    .optional()
    .isString()
];

// ✅ UPDATE ALERT VALIDATION
export const updateAlertValidation = [
  body("lot").optional().notEmpty(),

  body("type")
    .optional()
    .isIn([
      "TEMP_HIGH",
      "TEMP_LOW",
      "HUM_HIGH",
      "HUM_LOW",
      "LIGHT_HIGH",
      "LIGHT_LOW",
      "GPS_ANOMALY"
    ]),

  body("value")
    .optional()
    .isNumeric(),

  body("threshold")
    .optional()
    .isNumeric(),

  body("status")
    .optional()
    .isIn(["OPEN", "ACKNOWLEDGED", "RESOLVED"]),

  body("blockchainHash")
    .optional()
    .isString()
];