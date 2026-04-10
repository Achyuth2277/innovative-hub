const mongoose = require("mongoose");

const proposalSchema = new mongoose.Schema(
  {
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      default: "",
    },
    budget: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const requirementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    industry: { type: String },
    budget: { type: Number },
    deadline: { type: Date },
    status: { type: String, enum: ["open", "closed"], default: "open" },

    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ✅ ADD THIS
    applications: [proposalSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Requirement", requirementSchema);