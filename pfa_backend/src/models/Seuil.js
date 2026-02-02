import mongoose from 'mongoose';
const seuilSchema=new mongoose.Schema({
    product:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Product",
        required:true
    },
    TempHigh:Number,
    TempLow:Number,
    HumHigh:Number,
    HumLow:Number,
    LightHigh:Number,
    LightLow:Number,
});
export default mongoose.model("Seuil",seuilSchema);