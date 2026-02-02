import * as sensorService from "../services/sensor.service.js";
export const createSensor=async(req,res)=>{
    const sensor =await sensorService.createSensor(req.body);
    res.status(201).json(sensor)
};
export const getSensors=async(req,res)=>{
    const sensors=await sensorService.getAllSensors();
    res.status(200).json(sensors);
};
export const getSensor=async(req,res)=>{
    try{
        const Sensor= await sensorService.getSensorById(req.params.id);
        if(!Sensor)return res.status(404).json({message:"Sensor not found"});
        res.status(200).json(Sensor);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const updateSensorController=async(req,res)=>{
    try{
        const Sensor=await sensorService.updateSensor(req.params.id,req.body);
        if(!Sensor)return res.status(404).json({message:"Sensor not found"});
        res.status(200).json(Sensor);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const deleteSensorController=async(req,res)=>{
    try{
        const Sensor=await sensorService.deleteSensor(req.params.id);
        if(!Sensor)res.status(404).json({message:"Sensor not found"});
        res.status(204).send();
    }catch(err){
        res.status(500).json({message:err.message});
    }
};