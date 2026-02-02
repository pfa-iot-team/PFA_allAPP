import * as lotService from "../services/lot.service.js";
export const createLot=async(req,res)=>{
    const lot =await lotService.createLot(req.body);
    res.status(201).json(lot)
};
export const getLots=async(req,res)=>{
    const lots=await lotService.getAllLots();
    res.status(200).json(lots);
};
export const getLot=async(req,res)=>{
    try{
        const Lot= await lotService.getLotById(req.params.id);
        if(!Lot)return res.status(404).json({message:"Lot not found"});
        res.status(200).json(Lot);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const updateLotController=async(req,res)=>{
    try{
        const lot=await lotService.updateLot(req.params.id,req.body);
        if(!lot)return res.status(404).json({message:"Lot not found"});
        res.status(200).json(lot);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const deleteLotController=async(req,res)=>{
    try{
        const lot=await lotService.deleteLot(req.params.id);
        if(!lot)res.status(404).json({message:"Lot not found"});
        res.status(204).send();
    }catch(err){
        res.status(500).json({message:err.message});
    }
};