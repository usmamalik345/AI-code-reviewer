const axios = require("axios");

/**
 * Advanced AI detection with line-by-line analysis
 * Shows percentage of code that's AI-generated and highlights suspicious sections
 */
async function detectAIAuthorship(code, language) {
    // Fallback helper: if the model response is not valid JSON, use heuristic detection
    const fallbackHeuristic = () => {
        const h = heuristicDetection(code, language);
        return {
            aiScore: h.aiScore ?? 0.5,
            humanScore: h.humanScore ?? 0.5,
            aiPercentage: h.aiPercentage ?? 50,
            confidence: h.confidence || "low",
            verdict: h.verdict || "Heuristic fallback",
            reasoning:
                h.reasoning ||
                "Used heuristic fallback because JSON parse failed",
            signals: h.signals || { aiIndicators: [], humanIndicators: [] },
            suspiciousLines: h.suspiciousLines || [],
            codeSegments: h.codeSegments || [],
        };
    };

    try {
        const prompt = `You are an expert AI code detector. Analyze this ${language} code LINE BY LINE and identify which parts were likely written by AI.

Analyze for AI patterns:
- Perfect formatting/consistency
- Generic variable names (result, data, response, item)
- Excessive try-catch blocks
- Overly descriptive comments
- Too many best practices together
- Generic error messages
- Boilerplate patterns

Code to analyze:
\`\`\`${language}
${code}
\`\`\`

Respond ONLY in this JSON format:
{
  "overallAiScore": 0.75,
  "overallHumanScore": 0.25,
  "confidence": "high",
  "reasoning": "Brief explanation",
  "suspiciousLines": [
    {"lineNumber": 5, "content": "const result = data.map(...)", "reason": "Generic variable naming", "aiProbability": 0.8},
    {"lineNumber": 12, "content": "try {", "reason": "Excessive error handling", "aiProbability": 0.7}
  ],
  "signals": {
    "aiIndicators": ["Perfect formatting", "Generic names"],
    "humanIndicators": ["Custom logic"]
  },
  "codeSegments": [
    {"startLine": 1, "endLine": 10, "aiProbability": 0.9, "reason": "Boilerplate setup"},
    {"startLine": 11, "endLine": 25, "aiProbability": 0.3, "reason": "Custom business logic"}
  ]
}

Return ONLY the JSON object above. No prose, no markdown, no code fences, no extra text before or after.`;

        const input = `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${prompt}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`;

        console.log("🔍 Performing advanced AI detection...");

        const aiResponse = await axios.post(
            "https://api.deepinfra.com/v1/inference/meta-llama/Meta-Llama-3-8B-Instruct",
            {
                input,
                stop: ["<|eot_id|>"],
                max_tokens: 2000,
                temperature: 0.3,
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
                    "Content-Type": "application/json",
                },
                timeout: 30000,
            }
        );

        const responseText = aiResponse.data.results[0].generated_text || "";
        // Clean common markdown fences/backticks the model might return
        const cleanedText = responseText
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        // Prefer full string if it already looks like JSON
        let jsonCandidate = null;
        if (cleanedText.startsWith("{") && cleanedText.trim().endsWith("}")) {
            jsonCandidate = cleanedText;
        } else {
            const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                jsonCandidate = jsonMatch[0];
            }
        }

        if (!jsonCandidate) {
            console.error(
                "❌ Invalid AI response format. Falling back to heuristic."
            );
            return fallbackHeuristic();
        }

        let parsed;
        try {
            parsed = JSON.parse(jsonCandidate);
        } catch (parseErr) {
            console.error(
                "❌ JSON parse failed. Snippet:",
                jsonCandidate.slice(0, 300)
            );
            return fallbackHeuristic();
        }

        // Normalize scores
        const aiScore = Math.max(0, Math.min(1, parsed.overallAiScore || 0));
        const humanScore = Math.max(
            0,
            Math.min(1, parsed.overallHumanScore || 0)
        );
        const total = aiScore + humanScore;
        const normalizedAiScore = total > 0 ? aiScore / total : 0.5;
        const normalizedHumanScore = 1 - normalizedAiScore;

        // Calculate percentage of code that's AI-generated
        const aiPercentage = Math.round(normalizedAiScore * 100);

        // Determine verdict
        let verdict;
        if (normalizedAiScore >= 0.8) verdict = "Highly likely AI-generated";
        else if (normalizedAiScore >= 0.6) verdict = "Likely AI-generated";
        else if (normalizedAiScore >= 0.4)
            verdict = "Mixed - possibly AI-assisted";
        else if (normalizedAiScore >= 0.2) verdict = "Likely human-written";
        else verdict = "Highly likely human-written";

        return {
            aiScore: normalizedAiScore,
            humanScore: normalizedHumanScore,
            aiPercentage,
            confidence: parsed.confidence || "medium",
            verdict,
            reasoning: parsed.reasoning || "Analysis completed",
            signals: parsed.signals || {
                aiIndicators: [],
                humanIndicators: [],
            },
            suspiciousLines: parsed.suspiciousLines || [],
            codeSegments: parsed.codeSegments || [],
        };
    } catch (error) {
        console.error("❌ AI Detection Error:", error.message);
        throw error;
    }
}

/**
 * Advanced heuristic detection with line-by-line analysis
 */
function heuristicDetection(code, language) {
    const lines = code.split("\n");
    const totalLines = lines.length;

    let aiScore = 0;
    let aiLineCount = 0;
    const signals = {
        aiIndicators: [],
        humanIndicators: [],
    };
    const suspiciousLines = [];
    const codeSegments = [];

    // Analyze each line
    lines.forEach((line, index) => {
        let lineAiScore = 0;
        const reasons = [];

        // Check for AI patterns
        if (line.match(/^\s*\/\/ .{40,}/)) {
            lineAiScore += 0.3;
            reasons.push("Verbose comment");
        }

        if (line.match(/const (result|data|response|item|temp|value) =/)) {
            lineAiScore += 0.25;
            reasons.push("Generic variable name");
        }

        if (line.includes("try {") || line.includes("catch (")) {
            lineAiScore += 0.2;
            reasons.push("Error handling pattern");
        }

        if (line.match(/console\.log\(['"].*['"],/)) {
            lineAiScore += 0.15;
            reasons.push("Descriptive logging");
        }

        if (line.match(/async.*=>|await /)) {
            lineAiScore += 0.1;
            reasons.push("Modern async pattern");
        }

        // Check for human patterns (negative score)
        if (line.match(/\/\/ TODO|\/\/ FIXME|\/\/ HACK/i)) {
            lineAiScore -= 0.3;
            reasons.push("Developer notes");
        }

        if (line.match(/\b[a-z]\d+\b/)) {
            lineAiScore -= 0.2;
            reasons.push("Short variable name");
        }

        if (line.trim().length > 0 && lineAiScore > 0.2) {
            aiLineCount++;
            suspiciousLines.push({
                lineNumber: index + 1,
                content: line.trim().substring(0, 80),
                reason: reasons.join(", "),
                aiProbability: Math.min(0.9, lineAiScore),
            });
        }

        aiScore += lineAiScore;
    });

    // Calculate segments (group consecutive suspicious lines)
    let currentSegment = null;
    suspiciousLines.forEach((line) => {
        if (!currentSegment || line.lineNumber > currentSegment.endLine + 3) {
            if (currentSegment) codeSegments.push(currentSegment);
            currentSegment = {
                startLine: line.lineNumber,
                endLine: line.lineNumber,
                aiProbability: line.aiProbability,
                reason: line.reason,
            };
        } else {
            currentSegment.endLine = line.lineNumber;
            currentSegment.aiProbability = Math.max(
                currentSegment.aiProbability,
                line.aiProbability
            );
        }
    });
    if (currentSegment) codeSegments.push(currentSegment);

    // Global indicators
    if (code.includes("try {") && code.includes("catch")) {
        aiScore += 0.15;
        signals.aiIndicators.push("Comprehensive error handling");
    }

    const commentCount = (code.match(/\/\/ .{30,}/g) || []).length;
    if (commentCount > 3) {
        aiScore += 0.15;
        signals.aiIndicators.push(`${commentCount} verbose comments`);
    }

    if (code.match(/const \w+ = \w+\.\w+/g)?.length > 5) {
        aiScore += 0.1;
        signals.aiIndicators.push("Consistent const usage");
    }

    if (code.match(/\/\/ TODO|\/\/ FIXME/gi)) {
        aiScore -= 0.15;
        signals.humanIndicators.push("TODO/FIXME comments");
    }

    if (!code.includes("try") && code.length > 200) {
        aiScore -= 0.1;
        signals.humanIndicators.push("Missing error handling");
    }

    // Normalize to 0-1 range
    const normalizedAiScore = Math.max(
        0,
        Math.min(1, 0.5 + aiScore / totalLines)
    );
    const normalizedHumanScore = 1 - normalizedAiScore;
    const aiPercentage = Math.round((aiLineCount / totalLines) * 100);

    let confidence, verdict;
    const diff = Math.abs(normalizedAiScore - 0.5);

    if (diff < 0.15) {
        confidence = "low";
        verdict = "Uncertain - insufficient signals";
    } else if (diff < 0.3) {
        confidence = "medium";
        verdict =
            normalizedAiScore > 0.5
                ? "Possibly AI-assisted"
                : "Possibly human-written";
    } else {
        confidence = "high";
        verdict =
            normalizedAiScore > 0.5
                ? "Likely AI-generated"
                : "Likely human-written";
    }

    return {
        aiScore: normalizedAiScore,
        humanScore: normalizedHumanScore,
        aiPercentage,
        confidence,
        verdict,
        reasoning: `Detected ${aiLineCount} suspicious lines out of ${totalLines} total (${aiPercentage}% AI probability)`,
        signals,
        suspiciousLines: suspiciousLines.slice(0, 10), // Top 10 most suspicious
        codeSegments,
    };
}

function heuristicDetection(code, language) {
    const lines = code.split("\n");
    const totalLines = lines.length;

    let aiScore = 0;
    let aiLineCount = 0;
    const signals = {
        aiIndicators: [],
        humanIndicators: [],
    };
    const suspiciousLines = [];
    const codeSegments = [];

    // Analyze each line
    lines.forEach((line, index) => {
        let lineAiScore = 0;
        const reasons = [];

        // Check for AI patterns
        if (line.match(/^\s*\/\/ .{40,}/)) {
            lineAiScore += 0.3;
            reasons.push("Verbose comment");
        }

        if (line.match(/const (result|data|response|item|temp|value) =/)) {
            lineAiScore += 0.25;
            reasons.push("Generic variable name");
        }

        if (line.includes("try {") || line.includes("catch (")) {
            lineAiScore += 0.2;
            reasons.push("Error handling pattern");
        }

        if (line.match(/console\.log\(['"].*['"],/)) {
            lineAiScore += 0.15;
            reasons.push("Descriptive logging");
        }

        if (line.match(/async.*=>|await /)) {
            lineAiScore += 0.1;
            reasons.push("Modern async pattern");
        }

        // Check for human patterns (negative score)
        if (line.match(/\/\/ TODO|\/\/ FIXME|\/\/ HACK/i)) {
            lineAiScore -= 0.3;
            reasons.push("Developer notes");
        }

        if (line.match(/\b[a-z]\d+\b/)) {
            lineAiScore -= 0.2;
            reasons.push("Short variable name");
        }

        if (line.trim().length > 0 && lineAiScore > 0.2) {
            aiLineCount++;
            suspiciousLines.push({
                lineNumber: index + 1,
                content: line.trim().substring(0, 80),
                reason: reasons.join(", "),
                aiProbability: Math.min(0.9, lineAiScore),
            });
        }

        aiScore += lineAiScore;
    });

    // Calculate segments (group consecutive suspicious lines)
    let currentSegment = null;
    suspiciousLines.forEach((line) => {
        if (!currentSegment || line.lineNumber > currentSegment.endLine + 3) {
            if (currentSegment) codeSegments.push(currentSegment);
            currentSegment = {
                startLine: line.lineNumber,
                endLine: line.lineNumber,
                aiProbability: line.aiProbability,
                reason: line.reason,
            };
        } else {
            currentSegment.endLine = line.lineNumber;
            currentSegment.aiProbability = Math.max(
                currentSegment.aiProbability,
                line.aiProbability
            );
        }
    });
    if (currentSegment) codeSegments.push(currentSegment);

    // Global indicators
    if (code.includes("try {") && code.includes("catch")) {
        aiScore += 0.15;
        signals.aiIndicators.push("Comprehensive error handling");
    }

    const commentCount = (code.match(/\/\/ .{30,}/g) || []).length;
    if (commentCount > 3) {
        aiScore += 0.15;
        signals.aiIndicators.push(`${commentCount} verbose comments`);
    }

    if (code.match(/const \w+ = \w+\.\w+/g)?.length > 5) {
        aiScore += 0.1;
        signals.aiIndicators.push("Consistent const usage");
    }

    if (code.match(/\/\/ TODO|\/\/ FIXME/gi)) {
        aiScore -= 0.15;
        signals.humanIndicators.push("TODO/FIXME comments");
    }

    if (!code.includes("try") && code.length > 200) {
        aiScore -= 0.1;
        signals.humanIndicators.push("Missing error handling");
    }

    // Normalize to 0-1 range
    const normalizedAiScore = Math.max(
        0,
        Math.min(1, 0.5 + aiScore / totalLines)
    );
    const normalizedHumanScore = 1 - normalizedAiScore;
    const aiPercentage = Math.round((aiLineCount / totalLines) * 100);

    let confidence, verdict;
    const diff = Math.abs(normalizedAiScore - 0.5);

    if (diff < 0.15) {
        confidence = "low";
        verdict = "Uncertain - insufficient signals";
    } else if (diff < 0.3) {
        confidence = "medium";
        verdict =
            normalizedAiScore > 0.5
                ? "Possibly AI-assisted"
                : "Possibly human-written";
    } else {
        confidence = "high";
        verdict =
            normalizedAiScore > 0.5
                ? "Likely AI-generated"
                : "Likely human-written";
    }

    return {
        aiScore: normalizedAiScore,
        humanScore: normalizedHumanScore,
        aiPercentage,
        confidence,
        verdict,
        reasoning: `Detected ${aiLineCount} suspicious lines out of ${totalLines} total (${aiPercentage}% AI probability)`,
        signals,
        suspiciousLines: suspiciousLines.slice(0, 10), // Top 10 most suspicious
        codeSegments,
    };
}

module.exports = {
    detectAIAuthorship,
    heuristicDetection,
};
