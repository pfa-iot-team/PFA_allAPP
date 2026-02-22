import { body } from "express-validator";

/* ================= CREATE USER VALIDATION ================= */
export const createUserValidation = [
  body("name")
    .notEmpty()
    .withMessage("Name is required"),
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Email must be valid"),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("role")
    .notEmpty()
    .withMessage("Role is required")
    .isIn(["ADMIN", "TRANSPORTER", "PHARMACY"])
    .withMessage("Role must be ADMIN, TRANSPORTER, or PHARMACY"),
  body("walletAddress")
    .optional()
    .notEmpty()
    .withMessage("Wallet Address cannot be empty")
];

/* ================= UPDATE USER VALIDATION ================= */
export const updateUserValidation = [
  body("name").optional().notEmpty().withMessage("Name cannot be empty"),
  body("email")
    .optional()
    .notEmpty()
    .withMessage("Email cannot be empty")
    .isEmail()
    .withMessage("Email must be valid"),
  body("password")
    .optional()
    .notEmpty()
    .withMessage("Password cannot be empty")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("role")
    .optional()
    .notEmpty()
    .withMessage("Role cannot be empty")
    .isIn(["ADMIN", "TRANSPORTER", "PHARMACY"])
    .withMessage("Role must be ADMIN, TRANSPORTER, or PHARMACY"),
  body("walletAddress")
    .optional()
    .notEmpty()
    .withMessage("Wallet Address cannot be empty")
];