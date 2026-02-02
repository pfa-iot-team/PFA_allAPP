import {body} from"express-validator";
export const createSensorValidation=[
    body("type")
    .notEmpty()
    .withMessage("Type is requird"),
    body("lotId")
    .notEmpty()
    .withMessage("lotId is required"),
    body("esp32Id")
    .notEmpty()
    .withMessage("esp32Id is required")
];
export const updateSensorValidation=[
    body("type").optional().notEmpty(),
    body("lotId").optional().notEmpty(),
    body("esp32Id").optional().notEmpty()
];