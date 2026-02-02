import Sensor from "../models/Sensor.js";
export const createSensor=(data)=>{
    return Sensor.createSensor(data);
};
 

// CREATE a lot
export const getAllSensors=()=>{
    return  Sensor.find();
};
export const getSensorById=(id)=>{
    return Sensor.findById(id);
};
export const updateSensor=(id,data)=>{
    return Sensor.findByIdAndUpdate(id,data,{new:true});
};
export const deleteSensor=(id)=>{
    return Sensor.findByIdAndDelete(id);
};