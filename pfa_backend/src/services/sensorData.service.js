import SensorData from "../models/SensorData.js";
export const createSensorData=(data)=>{
    return SensorData.createSensorData(data);
};
 

// CREATE a lot
export const getAllSensorDatas = async (filter = {}) => {
  return await SensorData.find(filter).sort({ createdAt: 1 });
};
export const getSensorDataById=(id)=>{
    return SensorData.findById(id);
};
export const updateSensorData=(id,data)=>{
    return SensorData.findByIdAndUpdate(id,data,{new:true});
};
export const deleteSensorData=(id)=>{
    return SensorData.findByIdAndDelete(id);
};
export const getSensorDataByLotId = async (lotId) => {
  return await SensorData.find({ lotId }).sort({ createdAt: 1 });
};