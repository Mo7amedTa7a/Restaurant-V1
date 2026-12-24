import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, default: undefined },
    order: { type: Number, default: 0 },
  },
  { timestamps: false },
);

export default mongoose.model("Category", categorySchema);
