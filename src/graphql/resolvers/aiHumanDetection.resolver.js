const { detectAIAuthorship, heuristicDetection } = require('../service/aiHumanDetection.service');

const aiHumanDetectionResolver = {
  Query: {
    // Get previous detection results
    getAIDetectionHistory: async (parent, args, context) => {
      const { submission_id } = args;
      const { pool, sql } = context;


      

      try {
        const result = await pool
          .request()
          .input('submission_id', sql.Int, submission_id)
          .query(`
            SELECT 
              id,
              submission_id,
              ai_score,
              human_score,
              confidence,
              signals,
              created_at
            FROM dbo.ai_code_authorship
            WHERE submission_id = @submission_id
            ORDER BY created_at DESC
          `);

        return result.recordset.map(record => ({
          ...record,
          ai_score: Math.round(record.ai_score * 100),
          human_score: Math.round(record.human_score * 100),
          signals: JSON.parse(record.signals)
        }));

      } catch (error) {
        console.error('❌ History fetch error:', error.message);
        throw new Error(`Failed to fetch detection history: ${error.message}`);
      }
    }
  },

  Mutation: {
    detectAICodeAuthorship: async (parent, args, context) => {
      const { submission_id } = args;
      const { pool, sql } = context;

      try {
        // 1. Fetch submission
        const submissionResult = await pool
          .request()
          .input('id', sql.Int, submission_id)
          .query('SELECT * FROM dbo.code_submissions WHERE id = @id');

        if (submissionResult.recordset.length === 0) {
          throw new Error('Submission not found');
        }

        const submission = submissionResult.recordset[0];

        // 2. Try AI-powered detection, fallback to heuristic
        let result;
        try {
          result = await detectAIAuthorship(submission.code, submission.language);
          console.log('✅ AI-powered detection completed');
        } catch (aiError) {
          console.warn('⚠️ AI detection failed, using heuristic fallback:', aiError.message);
          result = heuristicDetection(submission.code, submission.language);
        }

        // 3. Save analysis result
        await pool
          .request()
          .input('submission_id', sql.Int, submission_id)
          .input('ai_score', sql.Float, result.aiScore)
          .input('human_score', sql.Float, result.humanScore)
          .input('confidence', sql.NVarChar, result.confidence)
          .input('signals', sql.NVarChar, JSON.stringify(result.signals))
          .query(`
            INSERT INTO dbo.ai_code_authorship
            (submission_id, ai_score, human_score, confidence, signals)
            VALUES (@submission_id, @ai_score, @human_score, @confidence, @signals)
          `);

        console.log(`✅ Detection saved for submission ${submission_id}: ${result.verdict}`);

        // 4. Return formatted result with detailed analysis
        return {
          submission_id,
          ai_score: Math.round(result.aiScore * 100),
          human_score: Math.round(result.humanScore * 100),
          ai_percentage: result.aiPercentage,
          confidence: result.confidence,
          verdict: result.verdict,
          reasoning: result.reasoning,
          ai_indicators: result.signals.aiIndicators || [],
          human_indicators: result.signals.humanIndicators || [],
          suspicious_lines: result.suspiciousLines || [],
          code_segments: result.codeSegments || []
        };

      } catch (error) {
        console.error('❌ AI Detection Error:', error.message);
        throw new Error(`AI code authorship detection failed: ${error.message}`);
      }
    }
  }
};

module.exports = aiHumanDetectionResolver;