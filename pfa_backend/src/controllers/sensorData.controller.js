import * as sensorDataService from "../services/sensorData.service.js";
import SensorData from "../models/SensorData.js";
export const createSensorData=async(req,res)=>{
    const sensorData =await sensorDataService.createSensorData(req.body);
    res.status(201).json(sensorData)
};
export const getSensorDatas = async (req, res) => {
    try {

        // 1️⃣ Get role from JWT (set by authMiddleware)
        const userRole = req.user.role;

        let sensorDatas;

        // 2️⃣ Check role
        if (userRole === "ADMIN") {

            // Admin sees ALL data
            sensorDatas = await sensorDataService.getAllSensorDatas();

        } else if (userRole === "TRANSPORTER") {

            // Transporter sees only transporter data
            sensorDatas = await sensorDataService.getSensorDatasByRole("TRANSPORTER");

        } else if (userRole === "PHARMACY") {

            // Pharmacy sees only pharmacy data
            sensorDatas = await sensorDataService.getSensorDatasByRole("PHARMACY");

        } else {
            return res.status(403).json({ message: "Access denied" });
        }

        res.status(200).json(sensorDatas);

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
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
// export const getSensorDataByLotId = async (lotId) => {

//   const data = await SensorData
//     .find({ lotId })
//     .sort({ timestamp: 1 });

//   return data;
export const getSensorDataByLotId = async (req, res) => {
  try {
    const { lotId } = req.params;

    console.log("lotId received:", lotId);

    const data = await SensorData.find({ lotId });

    console.log("data found:", data);

    // Always return array (even empty)
    return res.status(200).json(data);

  } catch (error) {
    console.error("ERROR in getSensorDataByLotId:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};