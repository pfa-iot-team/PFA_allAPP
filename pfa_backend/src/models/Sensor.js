import mongoose from "mongoose";
const SensorSchema=new mongoose.Schema({
    type:{
        type:String,
        enum:["TEMPERATURE","HUMIDITY","GPS","LIGHGT"],
        required:true

    },
    lotId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Lot",
        required:true
    },
    esp32Id: {
        type: String,
        required: true
    },
});
const Sensor=mongoose.model("Sensor",SensorSchema);
export default Sensor;