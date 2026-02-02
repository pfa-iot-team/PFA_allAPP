import Alert from "../models/Alert.js";
export const createAlert=(data)=>{
    return Alert.createAlert(data);
};
 

// CREATE a lot
export const getAllAlerts=()=>{
    return  Alert.find();
};
export const getAlertById=(id)=>{
    return Alert.findById(id);
};
export const updateAlert=(id,data)=>{
    return Alert.findByIdAndUpdate(id,data,{new:true});
};
export const deleteAlert=(id)=>{
    return Alert.findByIdAndDelete(id);
};