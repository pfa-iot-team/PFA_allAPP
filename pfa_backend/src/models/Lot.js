import mongoose from "mongoose";
const LotSchema=new mongoose.Schema({
    productId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Product",
        required:true
    },
    productionDate: {
        type: Date,
        required: true
    },

    blockchainHash: {
        type: String
    },
    createdAt:{
        type:Date,
        default:Date.now
    }


});
const Lot = mongoose.model("Lot", LotSchema);

export default Lot;
