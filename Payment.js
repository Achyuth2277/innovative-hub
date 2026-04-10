const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  creatorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  ideaId: { type: mongoose.Schema.Types.ObjectId, ref: "Idea", required: true },

  amount: { type: Number, required: true },
  razorpayOrderId: String,
  razorpayPaymentId: String,

  status: { type: String, default: "SUCCESS" },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Payment", paymentSchema);
