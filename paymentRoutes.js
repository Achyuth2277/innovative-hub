const express = require("express");
const Razorpay = require("razorpay");
const Payment = require("../models/Payment");
const Idea = require("../models/Idea");
const { auth } = require("../middleware/auth");

const router = express.Router();

function isRealKey(value) {
  if (!value) return false;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return false;
  if (normalized.includes("xxxxx")) return false;
  if (normalized.includes("your")) return false;
  if (normalized.includes("test_key")) return false;
  return true;
}

const hasRazorpayKeys =
  isRealKey(process.env.RAZORPAY_KEY_ID) && isRealKey(process.env.RAZORPAY_KEY_SECRET);

const razorpay = hasRazorpayKeys
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

router.post("/create-order", auth, async (req, res) => {
  try {
    const { ideaId, creatorId } = req.body;

    if (!ideaId || !creatorId) {
      return res.status(400).json({ message: "Missing data" });
    }

    const idea = await Idea.findById(ideaId);
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }

    if (!idea.reward || idea.reward <= 0) {
      return res.status(400).json({ message: "Invalid idea budget" });
    }

    if (!razorpay) {
      return res.json({
        mode: "manual",
        amount: idea.reward,
        ideaId,
        creatorId,
        order: {
          id: `manual_${Date.now()}`,
          amount: idea.reward * 100,
          currency: "INR"
        }
      });
    }

    const order = await razorpay.orders.create({
      amount: idea.reward * 100,
      currency: "INR",
    });

    res.json({
      mode: "razorpay",
      key: process.env.RAZORPAY_KEY_ID,
      order,
      amount: idea.reward,
      ideaId,
      creatorId
    });
  } catch (err) {
    console.error("CREATE ORDER ERROR:", err);
    res.status(500).json({ message: "Payment order creation failed" });
  }
});

router.post("/save", auth, async (req, res) => {
  try {
    const {
      ideaId,
      creatorId,
      amount,
      razorpayOrderId,
      razorpayPaymentId
    } = req.body;

    const payment = await Payment.create({
      companyId: req.user.id,
      creatorId,
      ideaId,
      amount,
      razorpayOrderId,
      razorpayPaymentId,
    });

    await Idea.findByIdAndUpdate(ideaId, { status: "sold" });

    res.json({ message: "Payment saved", payment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Payment save failed" });
  }
});

router.get("/mine", auth, async (req, res) => {
  try {
    const filter =
      req.user.role === "company"
        ? { companyId: req.user.id }
        : { creatorId: req.user.id };

    const payments = await Payment.find(filter)
      .populate("companyId", "name email")
      .populate("creatorId", "name email")
      .populate("ideaId", "title reward status")
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load payments" });
  }
});

module.exports = router;
