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
export const getGlobalSeuilByLotProducts = async (req, res) => {
  try {
    const { lotId } = req.params;

    // 1️⃣ Get lot
    const lot = await Lot.findById(lotId);

    if (!lot) {
      return res.status(404).json({ message: "Lot not found" });
    }

    // 2️⃣ Extract product IDs
    const productIds = lot.products.map(p => p.productId);

    // 3️⃣ Get seuils
    const seuils = await Seuil.find({
      product: { $in: productIds }
    });

    if (!seuils.length) {
      return res.status(404).json({ message: "No seuils found" });
    }

    // 4️⃣ Compute global thresholds
    const global = {
      TempLow: Math.max(...seuils.map(s => s.TempLow)),
      TempHigh: Math.min(...seuils.map(s => s.TempHigh)),

      HumLow: Math.max(...seuils.map(s => s.HumLow)),
      HumHigh: Math.min(...seuils.map(s => s.HumHigh)),

      LightLow: Math.max(...seuils.map(s => s.LightLow)),
      LightHigh: Math.min(...seuils.map(s => s.LightHigh)),
    };

    // ⚠️ check impossible case
    if (global.TempLow > global.TempHigh) {
      return res.status(400).json({ message: "Incompatible thresholds" });
    }

    res.json(global);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};