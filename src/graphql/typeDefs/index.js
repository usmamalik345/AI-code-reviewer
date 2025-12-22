const { gql } = require('apollo-server-express');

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
    ai_score: Int!              # Percentage (0-100)
    human_score: Int!           # Percentage (0-100)
    ai_percentage: Int!         # % of code that's AI-written
    confidence: String!         # "low", "medium", "high"
    verdict: String!            # Human-readable verdict
    reasoning: String!          # Why this decision was made
    ai_indicators: [String!]!
    human_indicators: [String!]!
    suspicious_lines: [SuspiciousLine!]!   # Lines that look AI-generated
    code_segments: [CodeSegment!]!         # Suspicious code blocks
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
    updateUser(
      id: Int!
      name: String
      email: String
    ): User
    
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
  }
`;

module.exports = typeDefs;