const userResolvers = require('./userResolvers');
const aiHumanDetectionResolver = require('./aiHumanDetection.resolver');

module.exports = {
  Query: {
    ...(userResolvers.Query || {})
  },

  Mutation: {
    ...(userResolvers.Mutation || {}),
    ...(aiHumanDetectionResolver.Mutation || {})

    
  },

  User: userResolvers.User,
  CodeSubmission: userResolvers.CodeSubmission,
  CodeReview: userResolvers.CodeReview
};
