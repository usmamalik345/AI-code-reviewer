# Postman Examples for Code Quality Analysis

## Setup

1. **Base URL**: `http://localhost:3000/graphql`
2. **Method**: POST
3. **Headers**:
    - `Content-Type: application/json`

## Example 1: Analyze Code Quality Directly (Mutation)

This mutation allows you to analyze code directly without needing a submission in the database.

### Request

**URL**: `http://localhost:3000/graphql`

**Method**: POST

**Headers**:

```
Content-Type: application/json
```

**Body** (raw JSON):

```json
{
    "query": "mutation AnalyzeCodeQuality($code: String!, $language: String) { analyzeCodeQualityDirect(code: $code, language: $language) { overallScore scores { readability duplicates deadCode complexity size } readability { score issues { type severity message line } } duplicates { count duplicates { original { startLine endLine functionName } duplicate { startLine endLine functionName } similarity type } severity } complexity { averageComplexity maxComplexity issues { function complexity severity message startLine endLine } functions { name complexity startLine endLine } } size { fileLines functionCount longestFunction { name lines startLine endLine } issues { type severity message line value threshold functionName } } summary { totalIssues criticalIssues warnings } } }",
    "variables": {
        "code": "function calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price * items[i].quantity;\n  }\n  return total;\n}\n\nfunction calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price * items[i].quantity;\n  }\n  return total;\n}\n\nfunction processUserData(user, settings) {\n  if (user === null) return;\n  if (settings && settings.validate) {\n    if (user.email && user.email.includes('@')) {\n      if (user.age && user.age > 18) {\n        if (user.country === 'US' || user.country === 'CA') {\n          return { success: true };\n        }\n      }\n    }\n  }\n}",
        "language": "javascript"
    }
}
```

### Simplified Request (Minimal Fields)

```json
{
    "query": "mutation { analyzeCodeQualityDirect(code: $code, language: \"javascript\") { overallScore scores { readability duplicates complexity size } summary { totalIssues criticalIssues warnings } } }",
    "variables": {
        "code": "function test() { return 1; }"
    }
}
```

## Example 2: Analyze Code Quality for Submission (Query)

This query analyzes code quality for an existing submission in the database.

### Request

**URL**: `http://localhost:3000/graphql`

**Method**: POST

**Headers**:

```
Content-Type: application/json
```

**Body** (raw JSON):

```json
{
    "query": "query AnalyzeSubmissionQuality($submissionId: Int!) { analyzeCodeQuality(submission_id: $submissionId) { overallScore scores { readability duplicates deadCode complexity size } duplicates { count duplicates { original { startLine endLine functionName } duplicate { startLine endLine functionName } similarity } } complexity { averageComplexity maxComplexity issues { function complexity severity message } } size { fileLines functionCount issues { type severity message functionName } } summary { totalIssues criticalIssues warnings } } }",
    "variables": {
        "submissionId": 1
    }
}
```

## Example 3: Test with Large Function

```json
{
    "query": "mutation { analyzeCodeQualityDirect(code: $code, language: \"javascript\") { overallScore size { fileLines functionCount longestFunction { name lines } issues { type severity message functionName value threshold } } } }",
    "variables": {
        "code": "function largeFunction() {\n  let step1 = 1;\n  let step2 = 2;\n  let step3 = 3;\n  let step4 = 4;\n  let step5 = 5;\n  let step6 = 6;\n  let step7 = 7;\n  let step8 = 8;\n  let step9 = 9;\n  let step10 = 10;\n  let step11 = 11;\n  let step12 = 12;\n  let step13 = 13;\n  let step14 = 14;\n  let step15 = 15;\n  let step16 = 16;\n  let step17 = 17;\n  let step18 = 18;\n  let step19 = 19;\n  let step20 = 20;\n  let step21 = 21;\n  let step22 = 22;\n  let step23 = 23;\n  let step24 = 24;\n  let step25 = 25;\n  let step26 = 26;\n  let step27 = 27;\n  let step28 = 28;\n  let step29 = 29;\n  let step30 = 30;\n  let step31 = 31;\n  let step32 = 32;\n  let step33 = 33;\n  let step34 = 34;\n  let step35 = 35;\n  let step36 = 36;\n  let step37 = 37;\n  let step38 = 38;\n  let step39 = 39;\n  let step40 = 40;\n  let step41 = 41;\n  let step42 = 42;\n  let step43 = 43;\n  let step44 = 44;\n  let step45 = 45;\n  let step46 = 46;\n  let step47 = 47;\n  let step48 = 48;\n  let step49 = 49;\n  let step50 = 50;\n  let step51 = 51;\n  return step1 + step51;\n}"
    }
}
```

## Example 4: Test with Complex Function

```json
{
    "query": "mutation { analyzeCodeQualityDirect(code: $code, language: \"javascript\") { overallScore complexity { averageComplexity maxComplexity issues { function complexity severity message } } } }",
    "variables": {
        "code": "function complexLogic(data) {\n  if (data) {\n    if (data.user) {\n      if (data.user.profile) {\n        if (data.user.profile.settings) {\n          if (data.user.profile.settings.active) {\n            if (data.user.profile.settings.premium) {\n              if (data.user.profile.settings.premium.valid) {\n                return true;\n              } else {\n                return false;\n              }\n            } else {\n              return false;\n            }\n          } else {\n            return false;\n          }\n        } else {\n          return false;\n        }\n      } else {\n        return false;\n      }\n    } else {\n      return false;\n    }\n  } else {\n    return false;\n  }\n}"
    }
}
```

## Example 5: Test with Duplicate Functions

```json
{
    "query": "mutation { analyzeCodeQualityDirect(code: $code, language: \"javascript\") { overallScore duplicates { count duplicates { original { startLine endLine functionName } duplicate { startLine endLine functionName } similarity type } } } }",
    "variables": {
        "code": "function calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price * items[i].quantity;\n  }\n  return total;\n}\n\nfunction calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price * items[i].quantity;\n  }\n  return total;\n}\n\nfunction computeSum(products) {\n  let sum = 0;\n  for (let j = 0; j < products.length; j++) {\n    sum += products[j].price * products[j].quantity;\n  }\n  return sum;\n}"
    }
}
```

## Testing with the Test File

You can test using the `test-code-quality.js` file:

1. Read the file content
2. Use it in the mutation:

```json
{
    "query": "mutation { analyzeCodeQualityDirect(code: $code, language: \"javascript\") { overallScore scores { readability duplicates complexity size } duplicates { count duplicates { original { startLine endLine functionName } duplicate { startLine endLine functionName } similarity type } } complexity { issues { function complexity severity message } } size { issues { type severity message functionName } } summary { totalIssues criticalIssues warnings } } }",
    "variables": {
        "code": "<paste content of test-code-quality.js here>"
    }
}
```

## Expected Response Format

```json
{
    "data": {
        "analyzeCodeQualityDirect": {
            "overallScore": 65,
            "scores": {
                "readability": 80,
                "duplicates": 50,
                "deadCode": 100,
                "complexity": 40,
                "size": 60
            },
            "duplicates": {
                "count": 3,
                "duplicates": [
                    {
                        "original": {
                            "startLine": 1,
                            "endLine": 7,
                            "functionName": "calculateTotal"
                        },
                        "duplicate": {
                            "startLine": 9,
                            "endLine": 15,
                            "functionName": "calculateTotal"
                        },
                        "similarity": 100,
                        "type": "function"
                    }
                ],
                "severity": "medium"
            },
            "complexity": {
                "averageComplexity": 8.5,
                "maxComplexity": 15,
                "issues": [
                    {
                        "function": "processUserData",
                        "complexity": 15,
                        "severity": "high",
                        "message": "Function \"processUserData\" has high cyclomatic complexity (15). Consider refactoring."
                    }
                ]
            },
            "size": {
                "fileLines": 250,
                "functionCount": 5,
                "issues": [
                    {
                        "type": "function_size",
                        "severity": "warning",
                        "message": "Function \"handleComplexBusinessLogic\" is too long (120 lines). Consider breaking it into smaller functions.",
                        "functionName": "handleComplexBusinessLogic",
                        "value": 120,
                        "threshold": 50
                    }
                ]
            },
            "summary": {
                "totalIssues": 12,
                "criticalIssues": 2,
                "warnings": 8
            }
        }
    }
}
```

## Quick Test Steps

1. **Start your server**: `npm start`
2. **Open Postman**
3. **Create a new POST request**
4. **Set URL**: `http://localhost:3000/graphql`
5. **Set Headers**: `Content-Type: application/json`
6. **Use Example 1** with the test code
7. **Send request**
8. **Check response** for:
    - `overallScore` (0-100)
    - `duplicates.count` (should be > 0 for test file)
    - `complexity.issues` (should have entries)
    - `size.issues` (should have large function warnings)

## Troubleshooting

-   **404 Error**: Make sure server is running on port 3000
-   **Empty Response**: Check GraphQL query syntax
-   **No Duplicates Found**: Make sure functions are actually duplicated (same logic)
-   **No Complexity Issues**: Increase complexity in test code (add more if/else)
