import {body} from"express-validator";
export const createAlertValidation=[
    body("lot")
    .notEmpty()
    .withMessage("lot is requird"),
    body("type")
    .notEmpty()
    .withMessage("Type is required"),
    body("status")
    .notEmpty()
    .withMessage("esp32Id is required"),
    body("blockchainHash")
    .notEmpty()
    .withMessage("blockchainHash is required")
];
export const updateAlertValidation=[
    body("lot").optional().notEmpty(),
    body("type").optional().notEmpty(),
    body("status").optional().notEmpty(),
    body("blockchainHash").optional().notEmpty()
];