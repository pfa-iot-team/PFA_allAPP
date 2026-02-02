import {body} from"express-validator";
export const createLotValidation=[
    body("productId")
    .notEmpty()
    .withMessage("Product Id is requird"),
    body("productionDate")
    .isISO8601()
    .withMessage("Production date must be a valid date"),
    body("blockchainHash")
    .notEmpty()
    .withMessage("Blockchain Hash")
];
export const updateLotValidation=[
    body("productId").optional().notEmpty(),
    body("productionDate").optional().notEmpty(),
    body("blockchainHash").optional().notEmpty()
];