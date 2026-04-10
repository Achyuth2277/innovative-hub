const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const ChatRoom = require("../models/ChatRoom");
const Message = require("../models/Message");
const Idea = require("../models/Idea");
const { auth, allow } = require("../middleware/auth");

function isValidObjectId(value) {
  return mongoose.Types.ObjectId.isValid(value);
}

async function openInterestChat(req, res) {
  try {
    const ideaId = req.params.ideaId || req.body.ideaId;
    const { creatorId } = req.body;
    const companyId = req.user?.id;

    if (!companyId) {
      return res.status(401).json({ message: "Unauthorized request" });
    }

    if (!ideaId) {
      return res.status(400).json({ message: "ideaId is required" });
    }

    if (!creatorId) {
      return res.status(400).json({ message: "creatorId is required" });
    }

    if (!isValidObjectId(ideaId)) {
      return res.status(400).json({ message: "Invalid ideaId" });
    }

    if (!isValidObjectId(creatorId)) {
      return res.status(400).json({ message: "Invalid creatorId" });
    }

    if (!isValidObjectId(companyId)) {
      return res.status(400).json({ message: "Invalid companyId in token" });
    }

    const idea = await Idea.findById(ideaId).select("_id createdBy status");
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }

    if (!idea.createdBy) {
      return res.status(400).json({ message: "Idea does not have a creator assigned" });
    }

    if (String(idea.createdBy) !== String(creatorId)) {
      return res.status(400).json({
        message: "creatorId does not match the owner of this idea"
      });
    }

    if (idea.status === "sold") {
      return res.status(409).json({ message: "This idea is no longer available for chat" });
    }

    const existing = await ChatRoom.findOne({
      ideaId,
      creatorId,
      companyId,
    });

    if (existing) {
      return res.status(200).json({
        message: "Chat already exists",
        chatRoom: existing
      });
    }

    const chatRoom = await ChatRoom.create({
      ideaId,
      creatorId,
      companyId,
      status: "active"
    });

    return res.status(201).json({
      message: "Chat created successfully",
      chatRoom
    });
  } catch (err) {
    console.error("POST /api/chat/interest failed:", err);

    if (err.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid chat room data",
        error: err.message
      });
    }

    if (err.name === "CastError") {
      return res.status(400).json({
        message: `Invalid ${err.path}`,
        error: err.message
      });
    }

    if (err.code === 11000) {
      return res.status(409).json({
        message: "A chat for this idea already exists for this company",
        error: err.message
      });
    }

    return res.status(500).json({
      message: "Failed to open chat",
      error: err.message
    });
  }
}

router.post("/interest", auth, allow("company"), openInterestChat);
router.post("/interest/:ideaId", auth, allow("company"), openInterestChat);

router.put("/accept/:chatId", auth, allow("creator"), async (req, res) => {
  try {
    const chat = await ChatRoom.findByIdAndUpdate(
      req.params.chatId,
      { status: "active" },
      { new: true }
    );
    res.json({ message: "Chat activated", chat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/message", auth, async (req, res) => {
  try {
    const { chatRoomId, message } = req.body;

    const chat = await ChatRoom.findById(chatRoomId);
    if (!chat || chat.status !== "active") {
      return res.status(403).json({ message: "Chat not active" });
    }

    const isParticipant =
      chat.creatorId.toString() === req.user.id ||
      chat.companyId.toString() === req.user.id;

    if (!isParticipant) {
      return res.status(403).json({ message: "Not allowed in this chat" });
    }

    const msg = new Message({
      chatRoomId,
      senderId: req.user.id,
      message,
    });

    await msg.save();
    res.json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/messages/:chatId", auth, async (req, res) => {
  try {
    const chat = await ChatRoom.findById(req.params.chatId);
    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const isParticipant =
      chat.creatorId.toString() === req.user.id ||
      chat.companyId.toString() === req.user.id;

    if (!isParticipant) {
      return res.status(403).json({ message: "Not allowed in this chat" });
    }

    const messages = await Message.find({
      chatRoomId: req.params.chatId,
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/my-chats", auth, async (req, res) => {
  try {
    const chats = await ChatRoom.find({
      $or: [{ creatorId: req.user.id }, { companyId: req.user.id }],
    }).populate("ideaId");

    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
