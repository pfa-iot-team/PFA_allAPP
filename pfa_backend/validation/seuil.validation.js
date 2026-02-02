import {body} from"express-validator";
export const createSeuilValidation=[
    body("product")
    .notEmpty()
    .withMessage("Product is requird"),
    body("TempHigh")
    .notEmpty()
    .withMessage("TempHigh is required"),
    body("TempLow")
    .notEmpty()
    .withMessage("TempLow is required"),
    body("HumHigh")
    .notEmpty()
    .withMessage("HumHigh is required"),
    body("HumLow")
    .notEmpty()
    .withMessage("HumLow is required"),
    body("LightHigh")
    .notEmpty()
    .withMessage("LightHigh is required"),
    body("LightLow")
    .notEmpty()
    .withMessage("LightLow is required")
];
export const updateSeuilValidation=[
    body("product").optional().notEmpty(),
    body("TempHigh").optional().notEmpty(),
    body("TempLow").optional().notEmpty(),
    body("HumHigh").optional().notEmpty(),
    body("HumLow").optional().notEmpty(),
    body("LightHigh").optional().notEmpty(),
    body("LightLow").optional().notEmpty()
];