import mongoose from "mongoose";

const pointsHistorySchema = new mongoose.Schema(
  {
    delta: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    reason: { type: String, default: "", trim: true, maxlength: 160 },
    byAdmin: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
    address: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },
    pointsHistory: {
      type: [pointsHistorySchema],
      default: [],
    },
  },
  { timestamps: true },
);

userSchema.methods.toPublic = function () {
  return {
    id: this._id.toString(),
    userName: this.name,
    userPhoneNumber: this.phone,
    points: this.points,
    address: this.address,
    role: this.role,
  };
};

export default mongoose.model("User", userSchema);
