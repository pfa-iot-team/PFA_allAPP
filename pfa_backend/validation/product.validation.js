import {body,validationResult}from "express-validator";
export const createProductValidation=[
    body("name")
    .notEmpty()
    .withMessage("Product name is required"),
    body("manufacturer")
    .notEmpty()
    .withMessage("Manufacturer is required"),
    body("expiryDate")
    .isISO8601()
    .withMessage("ExpiryDate must be a validate date")
];
export const updateProductValidation=[
    body("name").optional().notEmpty(),
    body("manufacturer").optional().notEmpty(),
    body("expiryDate").optional().isISO8601()
];