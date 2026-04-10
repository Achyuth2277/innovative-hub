const router = require("express").Router();
const Application = require("../models/Application");
const Requirement = require("../models/Requirement");
const { auth, allow } = require("../middleware/auth");

// APPLY TO REQUIREMENT (CREATOR)
router.post("/:id", auth, allow("creator"), async (req, res) => {
  try {
    const requirementId = req.params.id;

    const requirement = await Requirement.findById(requirementId).populate("postedBy");
    if (!requirement) {
      return res.status(404).json({ message: "Requirement not found" });
    }

    const alreadyApplied = await Application.findOne({
      requirement: requirementId,
      creator: req.user.id
    });

    if (alreadyApplied) {
      return res.status(400).json({
        message: "You have already applied to this requirement"
      });
    }

    const application = await Application.create({
      requirement: requirementId,
      creator: req.user.id,
      company: requirement.postedBy._id,
      message: "I am interested in working on this requirement."
    });

    res.status(201).json({
      message: "Application submitted successfully",
      application
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET APPLICATIONS FOR COMPANY
router.get("/company", auth, allow("company"), async (req, res) => {
  try {
    const applications = await Application.find({
      company: req.user.id
    })
      .populate("creator", "name email")
      .populate("requirement", "title budget")
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: "Error loading inbox" });
  }
});

// GET PROPOSAL COUNT PER CREATOR
router.get("/counts/creators", auth, allow("company"), async (req, res) => {
  try {
    const counts = await Application.aggregate([
      { $match: { company: req.user.id } },
      {
        $group: {
          _id: "$creator",
          total: { $sum: 1 }
        }
      }
    ]);

    res.json(counts);
  } catch (err) {
    res.status(500).json({ message: "Failed to load creator proposal counts" });
  }
});

// GET PROPOSAL COUNT PER REQUIREMENT
router.get("/counts/requirements", auth, allow("company"), async (req, res) => {
  try {
    const counts = await Application.aggregate([
      { $match: { company: req.user.id } },
      {
        $group: {
          _id: "$requirement",
          total: { $sum: 1 }
        }
      }
    ]);

    res.json(counts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load proposal counts" });
  }
});

module.exports = router;
