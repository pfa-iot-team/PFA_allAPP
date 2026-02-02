import {body,validationResult}from "express-validator";
export const createUserValidation=[
    body("name")
    .notEmpty()
    .withMessage("Name is required"),
    body("email")
    .notEmpty()
    .withMessage("Email is required"),
    body("password")
    .notEmpty()
    .withMessage("Password must be a validate date"),
    body("role")
    .notEmpty()
    .withMessage("Role must be a validate date"),
    body("walletAddress")
    .notEmpty()
    .withMessage("Wallet Address must be a validate date")
];
export const updateUserValidation=[
    body("name").optional().notEmpty(),
    body("email").optional().notEmpty(),
    body("password").optional().notEmpty(),
    body("role").optional().notEmpty(),
    body("walletAddress").optional().isISO8601()
];