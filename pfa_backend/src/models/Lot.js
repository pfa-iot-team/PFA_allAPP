import mongoose from "mongoose";

const LotSchema = new mongoose.Schema({
  customId: { type: String, unique: true },
  products: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
      },
      quantity: {
        type: Number,
        default: 1
      }
    }
  ],
  productionDate: {
    type: Date,
    required: true
  },
  blockchainHash: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Lot = mongoose.model("Lot", LotSchema);

export default Lot;