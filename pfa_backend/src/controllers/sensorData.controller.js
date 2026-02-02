import * as sensorDataService from "../services/sensorData.service.js";
export const createSensorData=async(req,res)=>{
    const sensorData =await sensorDataService.createSensorData(req.body);
    res.status(201).json(sensorData)
};
export const getSensorDatas=async(req,res)=>{
    const sensorDatas=await sensorDataService.getAllSensorDatas();
    res.status(200).json(sensorDatas);
};
export const getSensorData=async(req,res)=>{
    try{
        const SensorData= await sensorDataService.getSensorDataById(req.params.id);
        if(!SensorData)return res.status(404).json({message:"SensorData not found"});
        res.status(200).json(SensorData);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const updateSensorDataController=async(req,res)=>{
    try{
        const SensorData=await sensorDataService.updateSensorData(req.params.id,req.body);
        if(!SensorData)return res.status(404).json({message:"SensorData not found"});
        res.status(200).json(SensorData);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const deleteSensorDataController=async(req,res)=>{
    try{
        const SensorData=await sensorDataService.deleteSensorData(req.params.id);
        if(!SensorData)res.status(404).json({message:"SensorData not found"});
        res.status(204).send();
    }catch(err){
        res.status(500).json({message:err.message});
    }
};