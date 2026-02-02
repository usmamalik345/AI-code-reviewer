# Quick Test Guide for Code Quality Analysis

## 1. Test with Command Line

```bash
# Test the test file directly
node scripts/check-code-quality.js test-code-quality.js
```

This will show:

-   ✅ Duplicate functions detected
-   ✅ Complex functions flagged
-   ✅ Large functions warned
-   ✅ Overall quality score

## 2. Test with Postman

### Step 1: Start Server

```bash
npm start
```

### Step 2: Open Postman

-   Create new POST request
-   URL: `http://localhost:3000/graphql`
-   Headers: `Content-Type: application/json`

### Step 3: Use This Request Body

```json
{
    "query": "mutation { analyzeCodeQualityDirect(code: $code, language: \"javascript\") { overallScore scores { readability duplicates complexity size } duplicates { count duplicates { original { startLine endLine functionName } duplicate { startLine endLine functionName } similarity type } } complexity { issues { function complexity severity message } } size { issues { type severity message functionName } } summary { totalIssues criticalIssues warnings } } }",
    "variables": {
        "code": "function calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price * items[i].quantity;\n  }\n  return total;\n}\n\nfunction calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price * items[i].quantity;\n  }\n  return total;\n}\n\nfunction processUserData(user, settings) {\n  if (user === null) return;\n  if (settings && settings.validate) {\n    if (user.email && user.email.includes('@')) {\n      if (user.age && user.age > 18) {\n        if (user.country === 'US' || user.country === 'CA') {\n          return { success: true };\n        }\n      }\n    }\n  }\n}\n\nfunction largeFunction() {\n  let step1 = 1;\n  let step2 = 2;\n  let step3 = 3;\n  let step4 = 4;\n  let step5 = 5;\n  let step6 = 6;\n  let step7 = 7;\n  let step8 = 8;\n  let step9 = 9;\n  let step10 = 10;\n  let step11 = 11;\n  let step12 = 12;\n  let step13 = 13;\n  let step14 = 14;\n  let step15 = 15;\n  let step16 = 16;\n  let step17 = 17;\n  let step18 = 18;\n  let step19 = 19;\n  let step20 = 20;\n  let step21 = 21;\n  let step22 = 22;\n  let step23 = 23;\n  let step24 = 24;\n  let step25 = 25;\n  let step26 = 26;\n  let step27 = 27;\n  let step28 = 28;\n  let step29 = 29;\n  let step30 = 30;\n  let step31 = 31;\n  let step32 = 32;\n  let step33 = 33;\n  let step34 = 34;\n  let step35 = 35;\n  let step36 = 36;\n  let step37 = 37;\n  let step38 = 38;\n  let step39 = 39;\n  let step40 = 40;\n  let step41 = 41;\n  let step42 = 42;\n  let step43 = 43;\n  let step44 = 44;\n  let step45 = 45;\n  let step46 = 46;\n  let step47 = 47;\n  let step48 = 48;\n  let step49 = 49;\n  let step50 = 50;\n  let step51 = 51;\n  return step1 + step51;\n}"
    }
}
```

### Step 4: Check Response

You should see:

-   `duplicates.count` > 0 (duplicate functions detected)
-   `complexity.issues` array with complex functions
-   `size.issues` array with large function warnings
-   `overallScore` between 0-100

## 3. Expected Results for test-code-quality.js

When testing `test-code-quality.js`, you should see:

-   **Duplicates**: At least 2-3 duplicate functions detected

    -   `calculateTotal` appears twice (exact duplicate)
    -   `computeSum` is similar to `calculateTotal` (fuzzy match)
    -   `handleComplexBusinessLogic` and `processItems` are similar (fuzzy match)

-   **Complexity Issues**:
    -   `processUserData` has high complexity (>10)
-   **Size Issues**:
    -   `handleComplexBusinessLogic` is too long (>50 lines)
    -   `processItems` is too long (>50 lines)
    -   `createReport` has too many parameters (>5)
    -   `deeplyNestedFunction` has deep nesting (>4 levels)

## 4. Troubleshooting

**No duplicates found?**

-   Make sure functions have the same logic (not just same name)
-   Check that functions are at least 5 lines long
-   Verify the code is properly formatted

**No complexity issues?**

-   Add more if/else statements
-   Add more nested conditions
-   Add loops and switches

**No size issues?**

-   Make functions longer than 50 lines
-   Add more than 5 parameters
-   Increase nesting depth beyond 4 levels
