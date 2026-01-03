// services/recommendationService.js
const { geminiClient } = require('../config/geminiClient.js');

async function getDressRecommendations({ gender, age, skinTone, undertone, event, imagePath }) {
  const prompt = `
You are a professional fashion stylist AI. Return ONLY a valid JSON object.

User:
- Gender: ${gender}
- Age: ${age}
- Skin tone: ${skinTone}
- Undertone: ${undertone}
- Event: ${event}

Return exactly this JSON:

{
  "imagePath": "${imagePath}",
  "analysis": {
    "skinTone": "${skinTone}",
    "undertone": "${undertone}"
  },
  "recommendations": [
    { "outfit": "string", "reason": "string" },
    { "outfit": "string", "reason": "string" },
    { "outfit": "string", "reason": "string" }
  ]
}

Rules:
- Raw JSON only
- No markdown
- Exactly 3 recommendations
`.trim();

  let rawText;

  try {
    const result = await geminiClient.generateContent(prompt);

    rawText = result?.response?.candidates?.[0]?.content?.parts
      ?.map(p => p.text)
      ?.join('');

    if (!rawText) {
      console.error("FULL GEMINI RESPONSE:", JSON.stringify(result, null, 2));
      throw new Error("Gemini returned empty response");
    }

    let cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/g, '')
      .trim();

    const jsonStart = cleaned.indexOf('{');
    const jsonEnd = cleaned.lastIndexOf('}');

    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error("No valid JSON found");
    }

    const data = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1));

    if (!Array.isArray(data.recommendations) || data.recommendations.length !== 3) {
      throw new Error("Must contain exactly 3 recommendations");
    }

    console.log("Gemini JSON parsed successfully");
    return data;

  } catch (err) {
    console.error("=== GEMINI ERROR ===");
    console.error("Raw text:", rawText);
    console.error(err.message);
    console.error("===================");

    throw err;
  }
}

module.exports = { getDressRecommendations };
