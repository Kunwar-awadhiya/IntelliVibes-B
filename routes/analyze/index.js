const express = require("express");
const router = express.Router();
const Internship = require("../../models/Internship/Internship.model");
const analyzeInternship = require("../services/gemini.service");

// GET /api/analyze/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // ✅ Validate ID
    if (!id || id.length !== 24) {
      return res.status(400).json({
        message: "Invalid Internship ID",
      });
    }

    const internship = await Internship.findById(id);

    if (!internship) {
      return res.status(404).json({
        message: "Internship not found",
      });
    }

    // // ✅ Cache check
    // if (internship.analysis) {
    //   return res.json(internship.analysis);
    // }

    if (!internship.description) {
      return res.status(400).json({
        message: "No description available",
      });
    }

    // ✅ AI call
    const analysis = await analyzeInternship(internship.description);

    // ✅ Save in DB
    internship.analysis = analysis;
    await internship.save();

    res.json(analysis);

  } catch (err) {
    console.error("❌ Analyze Route Error:", err.message);

    res.status(500).json({
      message: "Analysis failed",
    });
  }
});

module.exports = router;