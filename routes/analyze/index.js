const express = require("express");
const router = express.Router();
const config = require("../../config/index");

router.post("/", async (req, res) => {
  try {
    const { description } = req.body;

    if (!description) {
      return res.status(400).json({
        success: false,
        message: "Description is required",
      });
    }

    // 🔥 Strong prompt (important)
    const prompt = `
You are a strict job scam detector.

Analyze the internship/job and return ONLY JSON:

{
  "score": number (0-100),
  "status": "safe" | "suspicious" | "scam",
  "reasons": ["short reason"]
}

Rules:
- Asking money = scam
- No company details = suspicious
- Unrealistic salary = suspicious

Text:
${description}
`;

    const geminiBody = {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    };

    // 🔥 Retry logic (fix rate limit)
    const callGemini = async (retries = 2) => {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": config.GEMINI_API_KEY,
          },
          body: JSON.stringify(geminiBody),
        }
      );

      if (response.status === 429 && retries > 0) {
        console.log("Rate limited... retrying");
        await new Promise((r) => setTimeout(r, 1500));
        return callGemini(retries - 1);
      }

      return response;
    };

    const response = await callGemini();

    // 🔥 fallback if still rate limited
    if (response.status === 429) {
      return res.json({
        success: true,
        fallback: true,
        data: {
          score: 40,
          status: "suspicious",
          reasons: ["AI temporarily unavailable"],
        },
      });
    }

    const data = await response.json();

    console.log("Gemini Response:", JSON.stringify(data, null, 2));

    let text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!text) {
      return res.json({
        success: false,
        message: "No response from AI",
      });
    }

    // 🔥 remove markdown formatting
    text = text.replace(/```json|```/g, "").trim();

    let parsed;

    try {
      parsed = JSON.parse(text);
    } catch (err) {
      parsed = {
        score: 50,
        status: "suspicious",
        reasons: ["Could not parse AI response"],
        raw: text,
      };
    }

    return res.json({
      success: true,
      data: parsed,
    });

  } catch (err) {
    console.error("Analyze API Error:", err);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});

module.exports = router;