import Seuil from "../models/Seuil.js";
export const createSeuil=(data)=>{
    return Seuil.create(data);
};
export const getAllSeuils=()=>{
    return Seuil.find();
};
export const getSeuilById=(id)=>{
    return Seuil.findById(id);
};
export const updateSeuil=(id,data)=>{
    return Seuil.findByIdAndUpdate(id,data,{new:true});
};
export const deleteSeuil=(id)=>{
    return Seuil.findByIdAndDelete(id);
};