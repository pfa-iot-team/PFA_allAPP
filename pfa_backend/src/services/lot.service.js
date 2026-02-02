import Lot from "../models/Lot.js";
export const createLot=(data)=>{
    return Lot.createLot(data);
};
 

// CREATE a lot
export const getAllLots=()=>{
    return  Lot.find();
};
export const getLotById=(id)=>{
    return Lot.findById(id);
};
export const updateLot=(id,data)=>{
    return Lot.findByIdAndUpdate(id,data,{new:true});
};
export const deleteLot=(id)=>{
    return Lot.findByIdAndDelete(id);
};