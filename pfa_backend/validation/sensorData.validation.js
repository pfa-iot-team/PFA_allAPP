import {body} from"express-validator";
export const createSensorDataValidation=[
    body("sensor")
    .notEmpty()
    .withMessage("Sensor is requird"),
    body("value")
    .notEmpty()
    .withMessage("Value is required")
];
export const updateSensorDataValidation=[
    body("sensor").optional().notEmpty(),
    body("value").optional().notEmpty()
];