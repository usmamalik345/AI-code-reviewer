// Simple AI code usage checker for staged files (LLM-based)
// Flow:
// 1) Collect staged files from git
// 2) Read their contents
// 3) Run detectAIAuthorship (DeepInfra LLM) per file
// 4) Print overall % and which parts are AI-like

// Load env (so DEEPSEEK_API_KEY is available for DeepInfra calls)
try {
    require("dotenv").config();
} catch (_) {
    // dotenv optional; script can still run if env is set elsewhere
}

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const {
    detectAIAuthorship,
} = require("../src/graphql/service/aiHumanDetection.service");

function getStagedFiles() {
    const output = execSync("git diff --cached --name-only --diff-filter=ACM", {
        encoding: "utf8",
    });
    return output
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((file) => fs.existsSync(file));
}

function readFileSafe(filePath) {
    try {
        return fs.readFileSync(filePath, "utf8");
    } catch (e) {
        console.warn(`⚠️  Could not read file: ${filePath}`, e.message);
        return "";
    }
}

function printSegments(segments) {
    if (!segments || !segments.length) {
        console.log("    (no per-line / segment details provided by API)");
        return;
    }

    for (const seg of segments) {
        const start = seg.startLine ?? "?";
        const end = seg.endLine ?? "?";
        const percent = seg.aiPercent ?? seg.confidence ?? null;
        if (percent != null) {
            console.log(
                `    Lines ${start}-${end}: ~${percent.toFixed(1)}% AI-like`
            );
        } else {
            console.log(`    Lines ${start}-${end}: AI-like segment`);
        }
    }
}

async function main() {
    try {
        const files = getStagedFiles();

        if (!files.length) {
            console.log("No staged files detected. Skipping AI code check.");
            process.exit(0);
        }

        console.log("Checking AI usage for staged files:");
        files.forEach((f) => console.log(`  - ${f}`));

        const results = [];

        for (const file of files) {
            const code = readFileSafe(file);
            if (!code.trim()) continue;

            // You can change "javascript" to detect language dynamically if needed
            console.log(`\n  → Analyzing ${file} with AI detector...`);
            const detection = await detectAIAuthorship(code, "javascript");

            results.push({
                path: file,
                aiPercentage: detection.aiPercentage,
                codeSegments: detection.codeSegments,
            });
        }

        if (!results.length) {
            console.log("\nNo analyzable code found in staged files.");
            process.exit(0);
        }

        // Calculate overall average AI percentage
        const overallAiPercent =
            results.reduce((sum, r) => sum + (r.aiPercentage || 0), 0) /
            results.length;

        console.log("\n🔍 AI Code Checker Result\n");
        console.log(
            `  Overall AI-like code (staged files average): ${overallAiPercent.toFixed(
                1
            )}%`
        );

        console.log("\n  Per-file details:");
        for (const fileRes of results) {
            const relPath = path.normalize(fileRes.path || "");
            const aiPercent =
                typeof fileRes.aiPercentage === "number"
                    ? `${fileRes.aiPercentage.toFixed(1)}%`
                    : "N/A";
            console.log(`\n  • ${relPath}  (AI-like: ${aiPercent})`);
            printSegments(fileRes.codeSegments);
        }

        // OPTIONAL: block commit if AI percentage too high
        // const limit = 70; // percent
        // if (overallAiPercent > limit) {
        //   console.log(
        //     `\n❌ Commit blocked: AI-like code is above ${limit}% of staged changes.`
        //   );
        //   process.exit(1);
        // }

        process.exit(0);
    } catch (err) {
        console.error("\n❌ Error while running AI code check:");
        console.error(err.message || err);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}
