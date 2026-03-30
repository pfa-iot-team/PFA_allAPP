import * as seuilService from "../services/seuil.service.js";
export const createSeuil=async(req,res)=>{
    const seuil=await seuilService.createSeuil(req.body);
    res.status(201).json(seuil);
};
export const getSeuils=async(req,res)=>{
    const seuils=await seuilService.getAllSeuils();
    res.status(200).json(seuils);
};
export const getSeuil=async(req,res)=>{
    try{
        const Seuil= await seuilService.getSeuilById(req.params.id);
        if(!Seuil)return res.status(404).json({message:"Seuil not found"});
        res.status(200).json(Seuil);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const updateSeuilController=async(req,res)=>{
    try{
        const Seuil=await seuilService.updateSeuil(req.params.id,req.body);
        if(!Seuil)return res.status(404).json({message:"Seuil not found"});
        res.status(200).json(Seuil);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const deleteSeuilController=async(req,res)=>{
    try{
        const Seuil=await seuilService.deleteSeuil(req.params.id);
        if(!Seuil)res.status(404).json({message:"Seuil not found"});
        res.status(204).send();
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
