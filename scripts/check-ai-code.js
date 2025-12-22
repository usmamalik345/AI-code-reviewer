// Simple AI code usage checker for staged files
// Flow:
// 1) Collect staged files from git
// 2) Read their contents
// 3) Send to your AI checker API
// 4) Print overall % and which parts are AI-based
//
// IMPORTANT:
// - Set AI_CHECKER_URL in your .env (or change the URL below)
// - Adjust `buildPayload` and `handleResponse` according to
//   the exact API contract of your AI checker service.

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Load .env if available (optional)
try {
  require('dotenv').config();
} catch (_) {
  // dotenv not required for this script to run
}

const API_URL =
  process.env.AI_CHECKER_URL || 'https://your-ai-checker.example.com/check';

function getStagedFiles() {
  const output = execSync(
    'git diff --cached --name-only --diff-filter=ACM',
    { encoding: 'utf8' }
  );
  return output
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((file) => fs.existsSync(file));
}

function readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    console.warn(`⚠️  Could not read file: ${filePath}`, e.message);
    return '';
  }
}

function buildPayload(files) {
  // CHANGE THIS to match the API your AI checker expects.
  // Example payload:
  // {
  //   files: [
  //     { path: 'src/file.js', content: '...' }
  //   ]
  // }
  return {
    files: files.map((f) => ({
      path: f,
      content: readFileSafe(f),
    })),
  };
}

function printSegments(segments) {
  if (!segments || !segments.length) {
    console.log('    (no per-line / segment details provided by API)');
    return;
  }

  for (const seg of segments) {
    const start = seg.startLine ?? '?';
    const end = seg.endLine ?? '?';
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

function handleResponse(data) {
  // EXPECTED (example) shape – adjust to match your real API:
  // {
  //   overallAiPercent: 37.5,
  //   files: [
  //     {
  //       path: "src/file.js",
  //       aiPercent: 45.2,
  //       segments: [
  //         { startLine: 10, endLine: 20, aiPercent: 80.0 }
  //       ]
  //     }
  //   ]
  // }

  console.log('🔍 AI Code Checker Result\n');

  if (typeof data.overallAiPercent === 'number') {
    console.log(
      `  Overall AI-like code (staged): ${data.overallAiPercent.toFixed(1)}%`
    );
  } else {
    console.log('  Overall AI-like percentage not provided by API.');
  }

  if (!Array.isArray(data.files) || !data.files.length) {
    console.log('\n  No per-file details returned by API.');
    return;
  }

  console.log('\n  Per-file details:');
  for (const file of data.files) {
    const relPath = path.normalize(file.path || '');
    const aiPercent =
      typeof file.aiPercent === 'number'
        ? `${file.aiPercent.toFixed(1)}%`
        : 'N/A';
    console.log(`\n  • ${relPath}  (AI-like: ${aiPercent})`);
    printSegments(file.segments);
  }
}

async function main() {
  try {
    const files = getStagedFiles();

    if (!files.length) {
      console.log('No staged files detected. Skipping AI code check.');
      process.exit(0);
    }

    console.log('Checking AI usage for staged files:');
    files.forEach((f) => console.log(`  - ${f}`));

    const payload = buildPayload(files);

    console.log('\nCalling AI checker API...');
    const res = await axios.post(API_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 60_000,
    });

    handleResponse(res.data || {});

    // OPTIONAL: block commit if AI percentage too high
    // Uncomment and adjust threshold if you want:
    //
    // const limit = 70; // percent
    // if (typeof res.data.overallAiPercent === 'number' &&
    //     res.data.overallAiPercent > limit) {
    //   console.log(
    //     `\n❌ Commit blocked: AI-like code is above ${limit}% of staged changes.`
    //   );
    //   process.exit(1);
    // }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Error while running AI code check:');
    console.error(err.message || err);
    // Decide: fail closed (block commit) or open (allow commit)
    // For safety, we block by default:
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}


