# Code Quality Analysis Feature

This feature provides comprehensive code quality analysis including:

1. **Code Readability** - Analyzes naming conventions, formatting, and code structure
2. **Duplicate Code Detection** - Identifies duplicate code blocks
3. **Dead Code Detection** - Finds commented-out code and unreachable code
4. **Cyclomatic Complexity** - Calculates complexity metrics for functions
5. **Size Analysis** - Warns about long functions and large files

## Usage

### Command Line Script

Analyze staged files (git):
```bash
npm run check-code-quality
```

Analyze specific files:
```bash
node scripts/check-code-quality.js path/to/file.js
```

Analyze a directory:
```bash
node scripts/check-code-quality.js src/
```

Analyze multiple files:
```bash
node scripts/check-code-quality.js file1.js file2.js src/
```

### GraphQL API

#### Query: Analyze code quality for a submission

```graphql
query {
  analyzeCodeQuality(submission_id: 1) {
    overallScore
    scores {
      readability
      duplicates
      deadCode
      complexity
      size
    }
    readability {
      score
      issues {
        type
        severity
        message
        line
      }
    }
    duplicates {
      count
      duplicates {
        original {
          startLine
          endLine
        }
        duplicate {
          startLine
          endLine
        }
        similarity
      }
    }
    complexity {
      averageComplexity
      maxComplexity
      issues {
        function
        complexity
        severity
        message
      }
    }
    size {
      fileLines
      functionCount
      issues {
        type
        severity
        message
        line
      }
    }
    summary {
      totalIssues
      criticalIssues
      warnings
    }
  }
}
```

#### Mutation: Analyze code directly

```graphql
mutation {
  analyzeCodeQualityDirect(code: "function test() { return 1; }", language: "javascript") {
    overallScore
    scores {
      readability
      duplicates
      deadCode
      complexity
      size
    }
    summary {
      totalIssues
      criticalIssues
      warnings
    }
  }
}
```

## Configuration

You can adjust thresholds in `src/graphql/service/codeQualityAnalysis.service.js`:

```javascript
const CONFIG = {
  MAX_FUNCTION_LINES: 50,           // Maximum lines per function
  MAX_FILE_LINES: 1000,             // Maximum lines per file
  MAX_CYCLOMATIC_COMPLEXITY: 10,    // Maximum complexity score
  MIN_DUPLICATE_LINES: 5,           // Minimum lines to consider duplicate
  MAX_FUNCTION_PARAMETERS: 5,       // Maximum function parameters
  MAX_NESTING_DEPTH: 4              // Maximum nesting depth
};
```

## Output Format

The analysis returns:

- **Overall Score** (0-100): Weighted average of all metrics
- **Component Scores**: Individual scores for each metric
- **Issues**: Detailed list of problems found
- **Summary**: Count of total, critical, and warning issues

## Severity Levels

- **error/critical**: Critical issues that should be fixed immediately
- **warning/medium**: Issues that should be addressed
- **info/low**: Suggestions for improvement

## Example Output

```
📄 File: src/example.js
================================================================================

🟢 Overall Quality Score: 75/100

📊 Component Scores:
   Readability: 80/100
   Duplicates: 90/100
   Dead Code: 100/100
   Complexity: 70/100
   Size: 65/100

📋 Summary:
   Total Issues: 8
   Critical Issues: 1
   Warnings: 5

📖 Readability Issues (3):
   🟡 Line 15: Variable "user_name" uses snake_case. Consider camelCase for JavaScript.
   🔵 Line 23: Trailing whitespace detected
   🟡 Line 45: Line is too long (125 chars). Consider breaking it up.

🧮 Complexity Issues (2):
   🟡 Function "processData" has high cyclomatic complexity (12). Consider refactoring.
   🔴 Function "complexLogic" has high cyclomatic complexity (25). Consider refactoring.

📏 Size Issues (3):
   🟡 Line 10: Function "longFunction" is too long (65 lines). Consider breaking it into smaller functions.
   🟡 Line 50: Function "manyParams" has too many parameters (7). Consider using an options object.
```

## Integration with Git Hooks

You can integrate this into a pre-commit hook:

```bash
# .git/hooks/pre-commit
#!/bin/sh
npm run check-code-quality
```

This will prevent commits if critical issues are found.

