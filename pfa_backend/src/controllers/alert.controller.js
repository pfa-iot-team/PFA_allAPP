import * as alertService from "../services/alert.service.js";
export const createAlert=async(req,res)=>{
    const alert =await alertService.createAlert(req.body);
    res.status(201).json(alert)
};
export const getAlerts=async(req,res)=>{
    const alerts=await alertService.getAllalerts();
    res.status(200).json(alerts);
};
export const getAlert=async(req,res)=>{
    try{
        const Alert= await alertService.getAlertById(req.params.id);
        if(!Alert)return res.status(404).json({message:"Alert not found"});
        res.status(200).json(Alert);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const updateAlertController=async(req,res)=>{
    try{
        const Alert=await alertService.updateAlert(req.params.id,req.body);
        if(!Alert)return res.status(404).json({message:"Alert not found"});
        res.status(200).json(Alert);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const deleteAlertController=async(req,res)=>{
    try{
        const Alert=await alertService.deleteAlert(req.params.id);
        if(!Alert)res.status(404).json({message:"Alert not found"});
        res.status(204).send();
    }catch(err){
        res.status(500).json({message:err.message});
    }
};