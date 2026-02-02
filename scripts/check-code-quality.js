// Code Quality Analysis Script
// Analyzes code files for:
// - Code readability (naming, formatting, structure)
// - Duplicate/dead code detection
// - Cyclomatic complexity
// - Long functions & large files

// Load env
try {
    require("dotenv").config();
} catch (_) {
    // dotenv optional
}

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const {
    analyzeCodeQuality,
    analyzeReadability,
    detectDuplicates,
    detectDeadCode,
    analyzeComplexity,
    checkSize,
} = require("../src/graphql/service/codeQualityAnalysis.service");

function getStagedFiles() {
    try {
        const output = execSync(
            "git diff --cached --name-only --diff-filter=ACM",
            {
                encoding: "utf8",
            }
        );
        return output
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
            .filter((file) => fs.existsSync(file))
            .filter((file) => {
                // Only analyze code files
                const ext = path.extname(file).toLowerCase();
                return [
                    ".js",
                    ".jsx",
                    ".ts",
                    ".tsx",
                    ".py",
                    ".java",
                    ".cpp",
                    ".c",
                    ".cs",
                ].includes(ext);
            });
    } catch (error) {
        // Not a git repo or no staged files
        return [];
    }
}

function getAllFiles(
    directory = ".",
    extensions = [".js", ".jsx", ".ts", ".tsx"]
) {
    const files = [];

    function walkDir(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);

            // Skip node_modules, .git, etc.
            if (entry.isDirectory()) {
                if (
                    ["node_modules", ".git", "dist", "build", ".next"].includes(
                        entry.name
                    )
                ) {
                    continue;
                }
                walkDir(fullPath);
            } else if (entry.isFile()) {
                const ext = path.extname(entry.name).toLowerCase();
                if (extensions.includes(ext)) {
                    files.push(fullPath);
                }
            }
        }
    }

    walkDir(directory);
    return files;
}

function readFileSafe(filePath) {
    try {
        return fs.readFileSync(filePath, "utf8");
    } catch (e) {
        console.warn(`⚠️  Could not read file: ${filePath}`, e.message);
        return "";
    }
}

function detectLanguage(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const langMap = {
        ".js": "javascript",
        ".jsx": "javascript",
        ".ts": "typescript",
        ".tsx": "typescript",
        ".py": "python",
        ".java": "java",
        ".cpp": "cpp",
        ".c": "c",
        ".cs": "csharp",
    };
    return langMap[ext] || "javascript";
}

function formatSeverity(severity) {
    const colors = {
        error: "🔴",
        high: "🔴",
        warning: "🟡",
        medium: "🟡",
        info: "🔵",
        low: "🔵",
    };
    return colors[severity] || "⚪";
}

function printAnalysisResults(filePath, analysis) {
    console.log(`\n${"=".repeat(80)}`);
    console.log(`📄 File: ${filePath}`);
    console.log(`${"=".repeat(80)}`);

    // Overall Score
    const scoreEmoji =
        analysis.overallScore >= 80
            ? "🟢"
            : analysis.overallScore >= 60
            ? "🟡"
            : "🔴";
    console.log(
        `\n${scoreEmoji} Overall Quality Score: ${analysis.overallScore}/100`
    );

    // Individual Scores
    console.log(`\n📊 Component Scores:`);
    console.log(`   Readability: ${analysis.scores.readability}/100`);
    console.log(`   Duplicates: ${analysis.scores.duplicates}/100`);
    console.log(`   Dead Code: ${analysis.scores.deadCode}/100`);
    console.log(`   Complexity: ${analysis.scores.complexity}/100`);
    console.log(`   Size: ${analysis.scores.size}/100`);

    // Summary
    console.log(`\n📋 Summary:`);
    console.log(`   Total Issues: ${analysis.summary.totalIssues}`);
    console.log(`   Critical Issues: ${analysis.summary.criticalIssues}`);
    console.log(`   Warnings: ${analysis.summary.warnings}`);

    // Readability Issues
    if (analysis.readability.issues.length > 0) {
        console.log(
            `\n📖 Readability Issues (${analysis.readability.issues.length}):`
        );
        analysis.readability.issues.slice(0, 10).forEach((issue) => {
            const lineInfo = issue.line ? `Line ${issue.line}: ` : "";
            console.log(
                `   ${formatSeverity(issue.severity)} ${lineInfo}${
                    issue.message
                }`
            );
        });
        if (analysis.readability.issues.length > 10) {
            console.log(
                `   ... and ${analysis.readability.issues.length - 10} more`
            );
        }
    }

    // Duplicate Code
    if (analysis.duplicates.count > 0) {
        console.log(`\n🔄 Duplicate Code (${analysis.duplicates.count}):`);
        analysis.duplicates.duplicates.slice(0, 10).forEach((dup) => {
            const funcInfo1 = dup.original.functionName
                ? `function "${dup.original.functionName}"`
                : "block";
            const funcInfo2 = dup.duplicate.functionName
                ? `function "${dup.duplicate.functionName}"`
                : "block";
            const typeInfo =
                dup.type === "function" ? "🔵 FUNCTION" : "📦 BLOCK";
            console.log(
                `   ${typeInfo} ${funcInfo1} (lines ${dup.original.startLine}-${dup.original.endLine}) duplicated as ${funcInfo2} (lines ${dup.duplicate.startLine}-${dup.duplicate.endLine}) - ${dup.similarity}% similar`
            );
        });
    }

    // Dead Code
    if (analysis.deadCode.count > 0) {
        console.log(`\n💀 Dead Code Issues (${analysis.deadCode.count}):`);
        analysis.deadCode.issues.slice(0, 5).forEach((issue) => {
            console.log(
                `   ${formatSeverity("warning")} Lines ${issue.startLine}-${
                    issue.endLine
                }: ${issue.message}`
            );
        });
    }

    // Complexity Issues
    if (analysis.complexity.issues.length > 0) {
        console.log(
            `\n🧮 Complexity Issues (${analysis.complexity.issues.length}):`
        );
        analysis.complexity.issues.forEach((issue) => {
            console.log(
                `   ${formatSeverity(issue.severity)} ${issue.message}`
            );
        });
    }

    // Size Issues
    if (analysis.size.issues.length > 0) {
        console.log(`\n📏 Size Issues (${analysis.size.issues.length}):`);
        analysis.size.issues.forEach((issue) => {
            const lineInfo = issue.line ? `Line ${issue.line}: ` : "";
            console.log(
                `   ${formatSeverity(issue.severity)} ${lineInfo}${
                    issue.message
                }`
            );
        });
    }

    // Complexity Details
    if (analysis.complexity.functions.length > 0) {
        console.log(`\n🔢 Function Complexity:`);
        console.log(
            `   Average: ${analysis.complexity.averageComplexity.toFixed(2)}`
        );
        console.log(`   Maximum: ${analysis.complexity.maxComplexity}`);
        const complexFunctions = analysis.complexity.functions
            .filter((f) => f.complexity > 10)
            .sort((a, b) => b.complexity - a.complexity)
            .slice(0, 5);
        if (complexFunctions.length > 0) {
            console.log(`   Most Complex Functions:`);
            complexFunctions.forEach((f) => {
                console.log(
                    `     - ${f.name}: ${f.complexity} (lines ${f.startLine}-${f.endLine})`
                );
            });
        }
    }

    // Size Details
    console.log(`\n📐 File Size:`);
    console.log(`   Total Lines: ${analysis.size.fileLines}`);
    console.log(`   Function Count: ${analysis.size.functionCount}`);
    if (analysis.size.longestFunction) {
        console.log(
            `   Longest Function: ${analysis.size.longestFunction.name} (${analysis.size.longestFunction.lines} lines)`
        );
    }
}

async function main() {
    try {
        const args = process.argv.slice(2);
        let files = [];

        if (args.length > 0) {
            // Analyze specific files or directories
            for (const arg of args) {
                if (fs.existsSync(arg)) {
                    const stat = fs.statSync(arg);
                    if (stat.isDirectory()) {
                        const dirFiles = getAllFiles(arg);
                        files.push(...dirFiles);
                    } else {
                        files.push(arg);
                    }
                } else {
                    console.warn(`⚠️  File/directory not found: ${arg}`);
                }
            }
        } else {
            // Analyze staged files (git)
            files = getStagedFiles();
            if (files.length === 0) {
                console.log(
                    "No staged files detected. Analyzing all JS files in current directory..."
                );
                files = getAllFiles(".");
            }
        }

        if (!files.length) {
            console.log("No files to analyze.");
            process.exit(0);
        }

        console.log(
            `\n🔍 Analyzing ${files.length} file(s) for code quality...\n`
        );
        files.forEach((f) => console.log(`  - ${f}`));

        const results = [];
        let totalScore = 0;
        let totalFiles = 0;

        for (const file of files) {
            const code = readFileSafe(file);
            if (!code.trim()) continue;

            const language = detectLanguage(file);
            console.log(`\n  → Analyzing ${file}...`);

            try {
                const analysis = analyzeCodeQuality(code, language);
                results.push({
                    file,
                    analysis,
                });

                printAnalysisResults(file, analysis);

                totalScore += analysis.overallScore;
                totalFiles++;
            } catch (error) {
                console.error(`\n❌ Error analyzing ${file}:`, error.message);
            }
        }

        if (totalFiles === 0) {
            console.log("\nNo analyzable code found.");
            process.exit(0);
        }

        // Overall Summary
        const avgScore = totalScore / totalFiles;
        const scoreEmoji = avgScore >= 80 ? "🟢" : avgScore >= 60 ? "🟡" : "🔴";

        console.log(`\n${"=".repeat(80)}`);
        console.log(`📊 OVERALL SUMMARY`);
        console.log(`${"=".repeat(80)}`);
        console.log(
            `\n${scoreEmoji} Average Quality Score: ${avgScore.toFixed(2)}/100`
        );
        console.log(`📁 Files Analyzed: ${totalFiles}`);

        const criticalFiles = results.filter(
            (r) => r.analysis.summary.criticalIssues > 0
        );
        if (criticalFiles.length > 0) {
            console.log(`\n🔴 Files with Critical Issues:`);
            criticalFiles.forEach((r) => {
                console.log(
                    `   - ${r.file} (${r.analysis.summary.criticalIssues} critical issues)`
                );
            });
        }

        const lowScoreFiles = results.filter(
            (r) => r.analysis.overallScore < 60
        );
        if (lowScoreFiles.length > 0) {
            console.log(`\n🟡 Files Needing Improvement (score < 60):`);
            lowScoreFiles.forEach((r) => {
                console.log(
                    `   - ${r.file} (score: ${r.analysis.overallScore})`
                );
            });
        }

        // Exit with error code if there are critical issues
        const totalCriticalIssues = results.reduce(
            (sum, r) => sum + r.analysis.summary.criticalIssues,
            0
        );
        if (totalCriticalIssues > 0) {
            console.log(
                `\n⚠️  Found ${totalCriticalIssues} critical issue(s) across all files.`
            );
            process.exit(1);
        }

        process.exit(0);
    } catch (err) {
        console.error("\n❌ Error while running code quality check:");
        console.error(err.message || err);
        if (err.stack) {
            console.error(err.stack);
        }
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { main };
