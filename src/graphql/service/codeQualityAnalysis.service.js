const fs = require("fs");
const path = require("path");

/**
 * Code Quality Analysis Service
 * Analyzes code for:
 * - Readability (naming, formatting, structure)
 * - Duplicate/dead code detection
 * - Cyclomatic complexity
 * - Long functions & large files
 */

// Configuration thresholds
const CONFIG = {
    MAX_FUNCTION_LINES: 50,
    MAX_FILE_LINES: 1000,
    MAX_CYCLOMATIC_COMPLEXITY: 10,
    MIN_DUPLICATE_LINES: 5,
    MAX_FUNCTION_PARAMETERS: 5,
    MAX_NESTING_DEPTH: 4,
};

/**
 * Parse JavaScript code into AST-like structure
 * Simple parser for basic analysis (can be enhanced with proper AST parser)
 */
function parseCode(code, language = "javascript") {
    const lines = code.split("\n");
    const functions = [];
    const issues = [];
    let currentFunction = null;
    let braceDepth = 0;
    let parenDepth = 0;
    let functionStartLine = 0;
    let functionName = "";
    let inFunction = false;
    let nestingDepth = 0;
    let maxNestingDepth = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();
        const lineNum = i + 1;

        // Detect function declarations
        const functionMatch = trimmed.match(
            /^(async\s+)?(function\s+(\w+)|(\w+)\s*[:=]\s*(async\s+)?(function|\(|\w+\s*=>)|const\s+(\w+)\s*=\s*(async\s+)?(\(|function))/
        );
        if (functionMatch && !inFunction) {
            inFunction = true;
            functionStartLine = lineNum;
            functionName =
                functionMatch[3] ||
                functionMatch[4] ||
                functionMatch[7] ||
                "anonymous";
            braceDepth = 0;
            parenDepth = 0;
            nestingDepth = 0;
            maxNestingDepth = 0;
            currentFunction = {
                name: functionName,
                startLine: functionStartLine,
                endLine: null,
                lines: 0,
                complexity: 1, // Base complexity
                parameters: 0,
                nestingDepth: 0,
            };
        }

        if (inFunction && currentFunction) {
            // Count parameters (simple detection)
            if (
                currentFunction.parameters === 0 &&
                trimmed.includes("(") &&
                trimmed.includes(")")
            ) {
                const paramMatch = trimmed.match(/\(([^)]*)\)/);
                if (paramMatch && paramMatch[1]) {
                    currentFunction.parameters = paramMatch[1]
                        .split(",")
                        .filter((p) => p.trim()).length;
                }
            }

            // Count braces for nesting
            for (const char of line) {
                if (char === "{") {
                    braceDepth++;
                    nestingDepth++;
                    maxNestingDepth = Math.max(maxNestingDepth, nestingDepth);
                } else if (char === "}") {
                    braceDepth--;
                    nestingDepth--;
                }
            }

            // Increase complexity for control flow statements
            const complexityKeywords = [
                "if",
                "else if",
                "else",
                "for",
                "while",
                "do",
                "switch",
                "case",
                "catch",
                "&&",
                "||",
                "?",
                "??",
            ];
            for (const keyword of complexityKeywords) {
                if (trimmed.includes(keyword) && !trimmed.includes("//")) {
                    currentFunction.complexity++;
                }
            }

            currentFunction.lines++;
            currentFunction.nestingDepth = maxNestingDepth;

            // Function ends when brace depth returns to 0
            if (
                braceDepth === 0 &&
                trimmed.includes("}") &&
                functionStartLine !== lineNum
            ) {
                currentFunction.endLine = lineNum;
                functions.push(currentFunction);
                inFunction = false;
                currentFunction = null;
            }
        }
    }

    // Handle function that doesn't close properly
    if (currentFunction) {
        currentFunction.endLine = lines.length;
        functions.push(currentFunction);
    }

    return { functions, lines: lines.length };
}

/**
 * Analyze code readability
 */
function analyzeReadability(code, language = "javascript") {
    const issues = [];
    const lines = code.split("\n");
    const suggestions = [];

    // Check naming conventions
    const variablePattern = /(?:let|const|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g;
    const functionPattern =
        /function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)|const\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s+)?(?:function|\(|\([^)]*\)\s*=>)/g;

    let match;
    const variables = [];
    const functions = [];

    // Extract variables
    while ((match = variablePattern.exec(code)) !== null) {
        variables.push(match[1]);
    }

    // Extract functions
    while ((match = functionPattern.exec(code)) !== null) {
        functions.push(match[1] || match[2]);
    }

    // Check variable naming (camelCase for variables)
    variables.forEach((varName) => {
        if (varName.includes("_") && !varName.match(/^[A-Z_]+$/)) {
            issues.push({
                type: "naming",
                severity: "warning",
                message: `Variable "${varName}" uses snake_case. Consider camelCase for JavaScript.`,
                line: findLineNumber(code, varName),
            });
        }
        if (varName.length > 30) {
            issues.push({
                type: "naming",
                severity: "info",
                message: `Variable "${varName}" is very long (${varName.length} chars). Consider shortening.`,
                line: findLineNumber(code, varName),
            });
        }
        if (
            varName.length < 2 &&
            varName !== "i" &&
            varName !== "j" &&
            varName !== "x" &&
            varName !== "y"
        ) {
            issues.push({
                type: "naming",
                severity: "warning",
                message: `Variable "${varName}" is too short and may be unclear.`,
                line: findLineNumber(code, varName),
            });
        }
    });

    // Check function naming
    functions.forEach((funcName) => {
        if (funcName && !funcName.match(/^[a-z][a-zA-Z0-9]*$/)) {
            issues.push({
                type: "naming",
                severity: "warning",
                message: `Function "${funcName}" doesn't follow camelCase convention.`,
                line: findLineNumber(code, funcName),
            });
        }
    });

    // Check formatting issues
    lines.forEach((line, index) => {
        const lineNum = index + 1;

        // Trailing whitespace
        if (line.endsWith(" ") || line.endsWith("\t")) {
            issues.push({
                type: "formatting",
                severity: "info",
                message: "Trailing whitespace detected",
                line: lineNum,
            });
        }

        // Line too long
        if (line.length > 120) {
            issues.push({
                type: "formatting",
                severity: "warning",
                message: `Line is too long (${line.length} chars). Consider breaking it up.`,
                line: lineNum,
            });
        }

        // Inconsistent indentation (simple check)
        if (
            line.trim() &&
            !line.match(/^(\s{2}|\s{4}|\t)/) &&
            line.match(/^\s/)
        ) {
            issues.push({
                type: "formatting",
                severity: "info",
                message: "Inconsistent indentation detected",
                line: lineNum,
            });
        }
    });

    // Structure analysis
    const openingBraces = (code.match(/\{/g) || []).length;
    const closingBraces = (code.match(/\}/g) || []).length;
    if (openingBraces !== closingBraces) {
        issues.push({
            type: "structure",
            severity: "error",
            message: `Mismatched braces: ${openingBraces} opening, ${closingBraces} closing`,
            line: null,
        });
    }

    return {
        score: Math.max(0, 100 - issues.length * 2),
        issues,
        suggestions: [
            "Use consistent naming conventions (camelCase for variables/functions)",
            "Keep lines under 120 characters",
            "Use meaningful variable and function names",
            "Maintain consistent indentation (2 or 4 spaces)",
        ],
    };
}

/**
 * Detect duplicate code blocks
 */
function detectDuplicates(code, language = "javascript") {
    const lines = code.split("\n");
    const allDuplicates = [];

    // ========================================
    // SIMPLE APPROACH: FIND IDENTICAL FUNCTIONS
    // ========================================

    // Extract all functions with their exact content
    const functions = [];
    let inFunction = false;
    let functionStart = -1;
    let functionName = "";
    let braceCount = 0;
    let currentFunctionLines = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Detect function start
        if (!inFunction) {
            // Match: function name(...) or const name = function(...) or const name = (...) =>
            const funcMatch =
                trimmed.match(/^function\s+(\w+)\s*\(/) ||
                trimmed.match(
                    /^(?:const|let|var)\s+(\w+)\s*=\s*function\s*\(/
                ) ||
                trimmed.match(
                    /^(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/
                ) ||
                trimmed.match(/^(?:async\s+)?function\s+(\w+)\s*\(/);

            if (funcMatch) {
                inFunction = true;
                functionStart = i + 1; // Line numbers start at 1
                functionName = funcMatch[1];
                currentFunctionLines = [line];
                braceCount =
                    (line.match(/{/g) || []).length -
                    (line.match(/}/g) || []).length;
            }
        } else {
            // We're inside a function, collect lines
            currentFunctionLines.push(line);
            braceCount +=
                (line.match(/{/g) || []).length -
                (line.match(/}/g) || []).length;

            // Function ends when braces balance
            if (braceCount === 0) {
                const functionEnd = i + 1;
                const fullContent = currentFunctionLines.join("\n");

                // Extract just the function body (content between first { and last })
                const bodyMatch = fullContent.match(/\{([\s\S]*)\}/);
                const bodyContent = bodyMatch ? bodyMatch[1] : fullContent;

                functions.push({
                    name: functionName,
                    startLine: functionStart,
                    endLine: functionEnd,
                    fullContent: fullContent,
                    bodyContent: bodyContent,
                    lineCount: functionEnd - functionStart + 1,
                });

                // Reset
                inFunction = false;
                functionStart = -1;
                functionName = "";
                currentFunctionLines = [];
            }
        }
    }

    console.log(`📊 Found ${functions.length} functions to analyze`);

    // ========================================
    // COMPARE EVERY FUNCTION WITH EVERY OTHER
    // ========================================
    for (let i = 0; i < functions.length; i++) {
        for (let j = i + 1; j < functions.length; j++) {
            const func1 = functions[i];
            const func2 = functions[j];

            // Normalize both function bodies for comparison
            const normalize = (content) => {
                return content
                    .replace(/\/\*[\s\S]*?\*\//g, "") // Remove multi-line comments
                    .replace(/\/\/.*/g, "") // Remove single-line comments
                    .replace(/\s+/g, " ") // All whitespace becomes single space
                    .trim()
                    .toLowerCase();
            };

            const norm1 = normalize(func1.bodyContent);
            const norm2 = normalize(func2.bodyContent);

            // Calculate exact match
            if (norm1 === norm2 && norm1.length > 50) {
                console.log(`✅ EXACT MATCH: ${func1.name} === ${func2.name}`);
                allDuplicates.push({
                    type: "function",
                    severity: "critical",
                    original: {
                        startLine: func1.startLine,
                        endLine: func1.endLine,
                        functionName: func1.name,
                    },
                    duplicate: {
                        startLine: func2.startLine,
                        endLine: func2.endLine,
                        functionName: func2.name,
                    },
                    lines: func1.lineCount,
                    similarity: 100,
                    message: `Function "${func2.name}" is IDENTICAL to "${func1.name}" (${func1.lineCount} lines)`,
                });
            }
            // Calculate similarity for near-duplicates
            else if (norm1.length > 50 && norm2.length > 50) {
                const similarity = calculateStringSimilarity(norm1, norm2);

                if (similarity >= 90) {
                    console.log(
                        `⚠️  SIMILAR: ${func1.name} ≈ ${
                            func2.name
                        } (${Math.round(similarity)}%)`
                    );
                    allDuplicates.push({
                        type: "function",
                        severity: similarity >= 95 ? "high" : "medium",
                        original: {
                            startLine: func1.startLine,
                            endLine: func1.endLine,
                            functionName: func1.name,
                        },
                        duplicate: {
                            startLine: func2.startLine,
                            endLine: func2.endLine,
                            functionName: func2.name,
                        },
                        lines: func1.lineCount,
                        similarity: Math.round(similarity),
                        message: `Function "${func2.name}" is ${Math.round(
                            similarity
                        )}% similar to "${func1.name}"`,
                    });
                }
            }
        }
    }

    // ========================================
    // DETECT DUPLICATE CODE BLOCKS (SIMPLE)
    // ========================================
    const minBlockSize = 5;
    const blockMap = new Map();

    // Get all function line ranges to exclude them
    const functionLineRanges = new Set();
    functions.forEach((func) => {
        for (let i = func.startLine; i <= func.endLine; i++) {
            functionLineRanges.add(i);
        }
    });

    // Find duplicate blocks outside of functions
    for (let i = 0; i < lines.length - minBlockSize; i++) {
        const startLine = i + 1;
        const endLine = i + minBlockSize;

        // Skip if any line is part of a function
        let isInFunction = false;
        for (let line = startLine; line <= endLine; line++) {
            if (functionLineRanges.has(line)) {
                isInFunction = true;
                break;
            }
        }
        if (isInFunction) continue;

        const block = lines.slice(i, i + minBlockSize).join("\n");
        const normalized = block
            .replace(/\/\/.*/g, "")
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\s+/g, " ")
            .trim();

        if (normalized.length > 30) {
            if (blockMap.has(normalized)) {
                const original = blockMap.get(normalized);
                allDuplicates.push({
                    type: "block",
                    severity: "low",
                    original: {
                        startLine: original,
                        endLine: original + minBlockSize - 1,
                        functionName: null,
                    },
                    duplicate: {
                        startLine: startLine,
                        endLine: endLine,
                        functionName: null,
                    },
                    lines: minBlockSize,
                    similarity: 100,
                    message: `Duplicate code block (${minBlockSize} lines)`,
                });
            } else {
                blockMap.set(normalized, startLine);
            }
        }
    }

    // Sort: Critical first, then by line count
    allDuplicates.sort((a, b) => {
        const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        const severityDiff =
            severityOrder[a.severity] - severityOrder[b.severity];
        if (severityDiff !== 0) return severityDiff;
        return b.lines - a.lines;
    });

    console.log(`🎯 Total duplicates found: ${allDuplicates.length}`);

    return {
        count: allDuplicates.length,
        duplicates: allDuplicates,
        severity: allDuplicates.some((d) => d.severity === "critical")
            ? "critical"
            : allDuplicates.length > 10
            ? "high"
            : allDuplicates.length > 5
            ? "medium"
            : allDuplicates.length > 0
            ? "low"
            : "none",
        summary: generateSummary(allDuplicates),
    };
}

function generateSummary(duplicates) {
    const critical = duplicates.filter((d) => d.severity === "critical");
    const high = duplicates.filter((d) => d.severity === "high");
    const medium = duplicates.filter((d) => d.severity === "medium");
    const low = duplicates.filter((d) => d.severity === "low");

    const parts = [];
    if (critical.length) parts.push(`${critical.length} identical function(s)`);
    if (high.length) parts.push(`${high.length} highly similar function(s)`);
    if (medium.length) parts.push(`${medium.length} similar function(s)`);
    if (low.length) parts.push(`${low.length} duplicate block(s)`);

    return parts.join(", ") || "No duplicates detected";
}

// Simple string similarity using character comparison
function calculateStringSimilarity(str1, str2) {
    if (str1 === str2) return 100;

    const len1 = str1.length;
    const len2 = str2.length;
    const maxLen = Math.max(len1, len2);

    if (maxLen === 0) return 100;

    // Count matching characters in same positions
    let matches = 0;
    const minLen = Math.min(len1, len2);

    for (let i = 0; i < minLen; i++) {
        if (str1[i] === str2[i]) {
            matches++;
        }
    }

    // Also use Levenshtein distance for better accuracy
    const distance = levenshteinDistance(str1, str2);
    const levenSimilarity = ((maxLen - distance) / maxLen) * 100;

    // Average both methods
    const posSimilarity = (matches / maxLen) * 100;
    return (levenSimilarity + posSimilarity) / 2;
}

function levenshteinDistance(str1, str2) {
    const len1 = str1.length;
    const len2 = str2.length;
    const matrix = Array(len2 + 1)
        .fill(null)
        .map(() => Array(len1 + 1).fill(0));

    for (let i = 0; i <= len1; i++) matrix[0][i] = i;
    for (let j = 0; j <= len2; j++) matrix[j][0] = j;

    for (let j = 1; j <= len2; j++) {
        for (let i = 1; i <= len1; i++) {
            const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
            matrix[j][i] = Math.min(
                matrix[j][i - 1] + 1, // deletion
                matrix[j - 1][i] + 1, // insertion
                matrix[j - 1][i - 1] + cost // substitution
            );
        }
    }

    return matrix[len2][len1];
}

/**
 * Calculate similarity between two strings (simple Jaccard similarity)
 */
function calculateSimilarity(str1, str2) {
    const words1 = new Set(str1.toLowerCase().split(/\s+/));
    const words2 = new Set(str2.toLowerCase().split(/\s+/));

    const intersection = new Set([...words1].filter((x) => words2.has(x)));
    const union = new Set([...words1, ...words2]);

    return (intersection.size / union.size) * 100;
}

/**
 * Detect dead/unused code
 */
function detectDeadCode(code, language = "javascript") {
    const deadCode = [];
    const lines = code.split("\n");

    // Check for commented out code blocks
    let commentedBlockStart = null;
    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") && trimmed.length > 10) {
            if (commentedBlockStart === null) {
                commentedBlockStart = index + 1;
            }
        } else if (commentedBlockStart !== null) {
            if (trimmed.length === 0 || !trimmed.startsWith("//")) {
                if (index - commentedBlockStart > 3) {
                    deadCode.push({
                        type: "commented_code",
                        startLine: commentedBlockStart,
                        endLine: index,
                        message: "Large block of commented code detected",
                    });
                }
                commentedBlockStart = null;
            }
        }
    });

    // Check for unreachable code (simple detection)
    let returnFound = false;
    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("return") && !trimmed.includes("//")) {
            returnFound = true;
        } else if (
            returnFound &&
            trimmed &&
            !trimmed.startsWith("//") &&
            !trimmed.startsWith("}")
        ) {
            deadCode.push({
                type: "unreachable",
                startLine: index + 1,
                endLine: index + 1,
                message: "Code after return statement may be unreachable",
            });
            returnFound = false;
        }
    });

    return {
        count: deadCode.length,
        issues: deadCode,
    };
}

/**
 * Analyze cyclomatic complexity
 */
function analyzeComplexity(code, language = "javascript") {
    const parsed = parseCode(code, language);
    const complexityIssues = [];

    parsed.functions.forEach((func) => {
        if (func.complexity > CONFIG.MAX_CYCLOMATIC_COMPLEXITY) {
            complexityIssues.push({
                function: func.name,
                startLine: func.startLine,
                endLine: func.endLine,
                complexity: func.complexity,
                severity:
                    func.complexity > 20
                        ? "high"
                        : func.complexity > 15
                        ? "medium"
                        : "low",
                message: `Function "${func.name}" has high cyclomatic complexity (${func.complexity}). Consider refactoring.`,
            });
        }
    });

    const avgComplexity =
        parsed.functions.length > 0
            ? parsed.functions.reduce((sum, f) => sum + f.complexity, 0) /
              parsed.functions.length
            : 0;

    return {
        averageComplexity: Math.round(avgComplexity * 100) / 100,
        maxComplexity:
            parsed.functions.length > 0
                ? Math.max(...parsed.functions.map((f) => f.complexity))
                : 0,
        issues: complexityIssues,
        functions: parsed.functions.map((f) => ({
            name: f.name,
            complexity: f.complexity,
            startLine: f.startLine,
            endLine: f.endLine,
        })),
    };
}

/**
 * Check for long functions and large files
 */
function checkSize(code, language = "javascript") {
    const parsed = parseCode(code, language);
    const lines = code.split("\n");
    const issues = [];

    // Check file size
    if (lines.length > CONFIG.MAX_FILE_LINES) {
        issues.push({
            type: "file_size",
            severity: "warning",
            message: `File is very large (${lines.length} lines). Consider splitting into smaller modules.`,
            line: null,
            value: lines.length,
            threshold: CONFIG.MAX_FILE_LINES,
        });
    }

    // Check function sizes
    parsed.functions.forEach((func) => {
        if (func.lines > CONFIG.MAX_FUNCTION_LINES) {
            issues.push({
                type: "function_size",
                severity: "warning",
                message: `Function "${func.name}" is too long (${func.lines} lines). Consider breaking it into smaller functions.`,
                line: func.startLine,
                value: func.lines,
                threshold: CONFIG.MAX_FUNCTION_LINES,
                functionName: func.name,
            });
        }

        if (func.parameters > CONFIG.MAX_FUNCTION_PARAMETERS) {
            issues.push({
                type: "function_parameters",
                severity: "warning",
                message: `Function "${func.name}" has too many parameters (${func.parameters}). Consider using an options object.`,
                line: func.startLine,
                value: func.parameters,
                threshold: CONFIG.MAX_FUNCTION_PARAMETERS,
                functionName: func.name,
            });
        }

        if (func.nestingDepth > CONFIG.MAX_NESTING_DEPTH) {
            issues.push({
                type: "nesting_depth",
                severity: "warning",
                message: `Function "${func.name}" has deep nesting (depth: ${func.nestingDepth}). Consider refactoring.`,
                line: func.startLine,
                value: func.nestingDepth,
                threshold: CONFIG.MAX_NESTING_DEPTH,
                functionName: func.name,
            });
        }
    });

    return {
        fileLines: lines.length,
        functionCount: parsed.functions.length,
        longestFunction:
            parsed.functions.length > 0
                ? parsed.functions.reduce(
                      (max, f) => (f.lines > max.lines ? f : max),
                      parsed.functions[0]
                  )
                : null,
        issues,
    };
}

/**
 * Helper function to find line number of a variable/function
 */
function findLineNumber(code, searchText) {
    const lines = code.split("\n");
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(searchText)) {
            return i + 1;
        }
    }
    return null;
}

/**
 * Main analysis function
 */
function analyzeCodeQuality(code, language = "javascript") {
    try {
        const readability = analyzeReadability(code, language);
        const duplicates = detectDuplicates(code, language);
        const deadCode = detectDeadCode(code, language);
        const complexity = analyzeComplexity(code, language);
        const size = checkSize(code, language);

        // Calculate overall score
        const scores = {
            readability: readability.score,
            duplicates: Math.max(0, 100 - duplicates.count * 10),
            deadCode: Math.max(0, 100 - deadCode.count * 15),
            complexity: Math.max(
                0,
                100 - (complexity.averageComplexity - 5) * 10
            ),
            size: Math.max(0, 100 - size.issues.length * 5),
        };

        const overallScore = Math.round(
            scores.readability * 0.3 +
                scores.duplicates * 0.2 +
                scores.deadCode * 0.15 +
                scores.complexity * 0.2 +
                scores.size * 0.15
        );

        return {
            overallScore: Math.max(0, Math.min(100, overallScore)),
            scores,
            readability,
            duplicates,
            deadCode,
            complexity,
            size,
            summary: {
                totalIssues:
                    readability.issues.length +
                    duplicates.count +
                    deadCode.count +
                    complexity.issues.length +
                    size.issues.length,
                criticalIssues: [
                    ...readability.issues.filter((i) => i.severity === "error"),
                    ...complexity.issues.filter((i) => i.severity === "high"),
                    ...size.issues.filter((i) => i.severity === "error"),
                ].length,
                warnings: [
                    ...readability.issues.filter(
                        (i) => i.severity === "warning"
                    ),
                    ...complexity.issues.filter((i) => i.severity === "medium"),
                    ...size.issues.filter((i) => i.severity === "warning"),
                ].length,
            },
        };
    } catch (error) {
        console.error("Error analyzing code quality:", error);
        throw new Error("Failed to analyze code quality: " + error.message);
    }
}

module.exports = {
    analyzeCodeQuality,
    analyzeReadability,
    detectDuplicates,
    detectDeadCode,
    analyzeComplexity,
    checkSize,
    CONFIG,
};
