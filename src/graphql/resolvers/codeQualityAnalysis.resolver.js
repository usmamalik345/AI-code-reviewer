const { analyzeCodeQuality } = require('../service/codeQualityAnalysis.service');
const { sql, poolPromise } = require('../../db');

const resolvers = {
  Query: {
    analyzeCodeQuality: async (parent, args, context) => {
      const { submission_id } = args;
      const { pool } = context;

      try {
        // Fetch submission from database
        const submissionResult = await pool
          .request()
          .input('id', sql.Int, submission_id)
          .query('SELECT * FROM code_submissions WHERE id = @id');

        if (submissionResult.recordset.length === 0) {
          throw new Error('Submission not found');
        }

        const submission = submissionResult.recordset[0];
        const code = submission.code;
        const language = submission.language || 'javascript';

        console.log(`🔍 Analyzing code quality for submission ${submission_id}...`);

        // Perform code quality analysis
        const analysis = analyzeCodeQuality(code, language);

        return analysis;
      } catch (error) {
        console.error('❌ Error in code quality analysis:', error);
        throw error;
      }
    }
  },

  Mutation: {
    analyzeCodeQualityDirect: async (parent, args, context) => {
      const { code, language = 'javascript' } = args;

      try {
        console.log(`🔍 Analyzing code quality directly...`);

        // Perform code quality analysis
        const analysis = analyzeCodeQuality(code, language);

        return analysis;
      } catch (error) {
        console.error('❌ Error in code quality analysis:', error);
        throw error;
      }
    }
  }
};

module.exports = resolvers;

