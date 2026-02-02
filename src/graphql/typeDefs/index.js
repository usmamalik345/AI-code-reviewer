const { gql } = require("apollo-server-express");

const typeDefs = gql`
    # User Type
    type User {
        id: Int!
        name: String!
        email: String!
        created_at: String
        submissions: [CodeSubmission]
        submissionCount: Int
    }

    type CodeReview {
        id: Int!
        submission_id: Int!
        review: String
        rating: Int
        issues_found: String
        created_at: String
        submission: CodeSubmission
    }

    # Code Submission Type
    type CodeSubmission {
        id: Int!
        user_id: Int!
        title: String!
        code: String!
        language: String
        created_at: String
        user: User
        reviews: [CodeReview]
    }

    # AI Detection Types
    type AIDetectionSignals {
        aiIndicators: [String!]!
        humanIndicators: [String!]!
    }

    type SuspiciousLine {
        lineNumber: Int!
        content: String!
        reason: String!
        aiProbability: Float!
    }

    type CodeSegment {
        startLine: Int!
        endLine: Int!
        aiProbability: Float!
        reason: String!
    }

    type AICodeAuthorship {
        submission_id: Int!
        ai_score: Int! # Percentage (0-100)
        human_score: Int! # Percentage (0-100)
        ai_percentage: Int! # % of code that's AI-written
        confidence: String! # "low", "medium", "high"
        verdict: String! # Human-readable verdict
        reasoning: String! # Why this decision was made
        ai_indicators: [String!]!
        human_indicators: [String!]!
        suspicious_lines: [SuspiciousLine!]! # Lines that look AI-generated
        code_segments: [CodeSegment!]! # Suspicious code blocks
    }

    type AIDetectionHistory {
        id: Int!
        submission_id: Int!
        ai_score: Int!
        human_score: Int!
        confidence: String!
        signals: AIDetectionSignals!
        created_at: String!
    }

    # Code Quality Analysis Types
    type QualityIssue {
        type: String!
        severity: String!
        message: String!
        line: Int
        value: Int
        threshold: Int
        functionName: String
    }

    type ReadabilityAnalysis {
        score: Int!
        issues: [QualityIssue!]!
        suggestions: [String!]!
    }

    type DuplicateBlock {
        original: CodeLocation!
        duplicate: CodeLocation!
        lines: Int!
        similarity: Int!
        type: String
        severity: String!
        message: String!
    }

    type CodeLocation {
        startLine: Int!
        endLine: Int!
        functionName: String
    }

    type DuplicateAnalysis {
        count: Int!
        duplicates: [DuplicateBlock!]!
        severity: String!
        summary: String!
    }

    type DeadCodeIssue {
        type: String!
        startLine: Int!
        endLine: Int!
        message: String!
    }

    type DeadCodeAnalysis {
        count: Int!
        issues: [DeadCodeIssue!]!
    }

    type FunctionComplexity {
        name: String!
        complexity: Int!
        startLine: Int!
        endLine: Int!
    }

    type ComplexityIssue {
        function: String!
        startLine: Int!
        endLine: Int!
        complexity: Int!
        severity: String!
        message: String!
    }

    type ComplexityAnalysis {
        averageComplexity: Float!
        maxComplexity: Int!
        issues: [ComplexityIssue!]!
        functions: [FunctionComplexity!]!
    }

    type SizeIssue {
        type: String!
        severity: String!
        message: String!
        line: Int
        value: Int!
        threshold: Int!
        functionName: String
    }

    type LongestFunction {
        name: String!
        lines: Int!
        startLine: Int!
        endLine: Int!
    }

    type SizeAnalysis {
        fileLines: Int!
        functionCount: Int!
        longestFunction: LongestFunction
        issues: [SizeIssue!]!
    }

    type QualityScores {
        readability: Int!
        duplicates: Int!
        deadCode: Int!
        complexity: Int!
        size: Int!
    }

    type QualitySummary {
        totalIssues: Int!
        criticalIssues: Int!
        warnings: Int!
    }

    type CodeQualityAnalysis {
        overallScore: Int!
        scores: QualityScores!
        readability: ReadabilityAnalysis!
        duplicates: DuplicateAnalysis!
        deadCode: DeadCodeAnalysis!
        complexity: ComplexityAnalysis!
        size: SizeAnalysis!
        summary: QualitySummary!
    }

    # Query Type (Read operations)
    type Query {
        # Get single user by ID
        user(id: Int!): User

        # Get all users
        users: [User]

        # Get single submission
        submission(id: Int!): CodeSubmission

        # Get all submissions
        submissions: [CodeSubmission]

        # Reviews
        review(id: Int!): CodeReview
        reviewsBySubmission(submission_id: Int!): [CodeReview]

        # AI Detection History
        getAIDetectionHistory(submission_id: Int!): [AIDetectionHistory!]!

        # Code Quality Analysis
        analyzeCodeQuality(submission_id: Int!): CodeQualityAnalysis!
    }

    # Mutation Type (Write operations)
    type Mutation {
        # Create new user
        createUser(
            name: String!
            email: String!
            title: String!
            password: String!
        ): User

        # Update user
        updateUser(id: Int!, name: String, email: String): User

        # Delete user
        deleteUser(id: Int!): Boolean

        # Create code submission
        createSubmission(
            user_id: Int!
            title: String!
            code: String!
            language: String
        ): CodeSubmission

        # Create review
        createReview(
            submission_id: Int!
            review: String
            rating: Int
            issues_found: String
        ): CodeReview

        # Request AI review
        requestAIReview(submission_id: Int!): CodeReview

        # Detect AI authorship
        detectAICodeAuthorship(submission_id: Int!): AICodeAuthorship!

        # Analyze code quality (direct code input)
        analyzeCodeQualityDirect(
            code: String!
            language: String
        ): CodeQualityAnalysis!
    }
`;

module.exports = typeDefs;
