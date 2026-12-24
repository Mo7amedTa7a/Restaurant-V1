import mongoose from "mongoose";

const optionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    categoryId: { type: Number, required: true, index: true },
    group: { type: String, default: undefined },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    options: { type: [optionSchema], default: undefined },
    image: { type: String, default: "" },
    imagePublicId: { type: String, default: "" },
    available: { type: Boolean, default: true },
  },
  { timestamps: false },
);

export default mongoose.model("Product", productSchema);
