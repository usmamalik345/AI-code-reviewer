const userResolvers = require('./userResolvers');
const aiHumanDetectionResolver = require('./aiHumanDetection.resolver');
const codeQualityAnalysisResolver = require('./codeQualityAnalysis.resolver');

module.exports = {
  Query: {
    ...(userResolvers.Query || {}),
    ...(codeQualityAnalysisResolver.Query || {})
  },

  Mutation: {
    ...(userResolvers.Mutation || {}),
    ...(aiHumanDetectionResolver.Mutation || {}),
    ...(codeQualityAnalysisResolver.Mutation || {})
  },

  User: userResolvers.User,
  CodeSubmission: userResolvers.CodeSubmission,
  CodeReview: userResolvers.CodeReview
};
