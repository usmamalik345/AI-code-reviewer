const bcrypt = require('bcrypt');
const { reviewCodeWithAI } = require('../service/aiReview');
const resolvers = {
  Query: {
    // ============================================
    // Get single user by ID
    // ============================================
    user: async (parent, args, context) => {
      const { id } = args;
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('id', sql.Int, id)
          .query('SELECT * FROM users WHERE id = @id');

        if (result.recordset.length === 0) {
          throw new Error(`User with ID ${id} nahi mila`);
        }

        return result.recordset[0];
      } catch (error) {
        console.error('❌ Error fetching user:', error);
        throw error;
      }
    },

    // ============================================
    // Get all users
    // ============================================
    users: async (parent, args, context) => {
      const { pool } = context;

      try {
        const result = await pool
          .request()
          .query('SELECT * FROM users ORDER BY created_at DESC');
        
        return result.recordset;
      } catch (error) {
        console.error('❌ Error fetching users:', error);
        throw error;
      }
    },

    // ============================================
    // Get single submission
    // ============================================
    submission: async (parent, args, context) => {
      const { id } = args;
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('id', sql.Int, id)
          .query('SELECT * FROM code_submissions WHERE id = @id');

        if (result.recordset.length === 0) {
          throw new Error(`Submission with ID ${id} nahi mila`);
        }

        return result.recordset[0];
      } catch (error) {
        console.error('❌ Error fetching submission:', error);
        throw error;
      }
    },

    // ============================================
    // Get all submissions
    // ============================================
    submissions: async (parent, args, context) => {
      const { pool } = context;

      try {
        const result = await pool
          .request()
          .query('SELECT * FROM code_submissions ORDER BY created_at DESC');
        
        return result.recordset;
      } catch (error) {
        console.error('❌ Error fetching submissions:', error);
        throw error;
      }
    },
    review: async (parent, args, context) => {
      const { id } = args;
      const { pool, sql } = context;
  
      try {
        const result = await pool
          .request()
          .input('id', sql.Int, id)
          .query('SELECT * FROM code_reviews WHERE id = @id');
  
        if (result.recordset.length === 0) {
          throw new Error('Review nahi mila');
        }
  
        return result.recordset[0];
      } catch (error) {
        console.error('❌ Error fetching review:', error);
        throw error;
      }
    },
  
    // All reviews for a submission
    reviewsBySubmission: async (parent, args, context) => {
      const { submission_id } = args;
      const { pool, sql } = context;
  
      try {
        const result = await pool
          .request()
          .input('submission_id', sql.Int, submission_id)
          .query(`
            SELECT * FROM code_reviews 
            WHERE submission_id = @submission_id 
            ORDER BY created_at DESC
          `);
  
        return result.recordset;
      } catch (error) {
        console.error('❌ Error fetching reviews:', error);
        return [];
      }
    }
  },

  Mutation: {
    // ============================================
    // Create new user
    // ============================================
    createUser: async (parent, args, context) => {
      const { name, email, password } = args;
      const { pool, sql } = context;

      try {
        // Check if email already exists
        const checkResult = await pool
          .request()
          .input('email', sql.NVarChar, email)
          .query('SELECT id FROM users WHERE email = @email');

        if (checkResult.recordset.length > 0) {
          throw new Error('Ye email pehle se registered hai');
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Insert user
        const insertResult = await pool
          .request()
          .input('name', sql.NVarChar, name)
          .input('email', sql.NVarChar, email)
          .input('password_hash', sql.NVarChar, passwordHash)
          .query(`
            INSERT INTO users (name, email, password_hash)
            OUTPUT INSERTED.*
            VALUES (@name, @email, @password_hash)
          `);

        console.log('✅ User created:', insertResult.recordset[0].email);
        return insertResult.recordset[0];
      } catch (error) {
        console.error('❌ Error creating user:', error.message);
        throw error;
      }
    },

    // ============================================
    // Update user
    // ============================================
    updateUser: async (parent, args, context) => {
      const { id, name, email } = args;
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('id', sql.Int, id)
          .input('name', sql.NVarChar, name)
          .input('email', sql.NVarChar, email)
          .query(`
            UPDATE users 
            SET name = @name, email = @email 
            OUTPUT INSERTED.*
            WHERE id = @id
          `);

        if (result.recordset.length === 0) {
          throw new Error('User nahi mila');
        }

        console.log('✅ User updated:', result.recordset[0].email);
        return result.recordset[0];
      } catch (error) {
        console.error('❌ Error updating user:', error);
        throw error;
      }
    },

    // ============================================
    // Delete user
    // ============================================
    deleteUser: async (parent, args, context) => {
      const { id } = args;
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('id', sql.Int, id)
          .query('DELETE FROM users WHERE id = @id');

        if (result.rowsAffected[0] === 0) {
          throw new Error('User nahi mila');
        }

        console.log('✅ User deleted with ID:', id);
        return true;
      } catch (error) {
        console.error('❌ Error deleting user:', error);
        throw error;
      }
    },

    // ============================================
    // Create code submission
    // ============================================
    createSubmission: async (parent, args, context) => {
      const { user_id, title, code, language } = args;
      const { pool, sql } = context;

      
    
      try {
        const insertResult = await pool
          .request()
          .input('user_id', sql.Int, user_id)
          .input('title', sql.NVarChar, title)
          
          .input('code', sql.NVarChar, code)
          .input('language', sql.NVarChar, language)
          .query(`
            INSERT INTO code_submissions (user_id, title, code, language)
            OUTPUT INSERTED.*
            VALUES (@user_id, @title, @code, @language)
          `);
    
        console.log('✅ Submission created for user:', user_id);
        return insertResult.recordset[0];
      } catch (error) {
        console.error('❌ Error creating submission:', error);
        throw error;
      }
    },

    createReview: async (parent, args, context) => {
      const { submission_id, review, rating, issues_found } = args;
      const { pool, sql } = context;
  
      try {
        // Check if submission exists
        const submissionCheck = await pool
          .request()
          .input('submission_id', sql.Int, submission_id)
          .query('SELECT id FROM code_submissions WHERE id = @submission_id');
  
        if (submissionCheck.recordset.length === 0) {
          throw new Error('Submission nahi mila');
        }
  
        // Insert review
        const result = await pool
          .request()
          .input('submission_id', sql.Int, submission_id)
          .input('review', sql.NVarChar, review)
          .input('rating', sql.Int, rating)

          .input('issues_found', sql.NVarChar, issues_found)

          .query(`
            INSERT INTO code_reviews (submission_id, review, rating, issues_found)
            OUTPUT INSERTED.*
            VALUES (@submission_id, @review, @rating, @issues_found)
          `);
  
        console.log('✅ Manual review created:', result.recordset[0].id);
        return result.recordset[0];
      } catch (error) {
        console.error('❌ Error creating review:', error);
        throw error;
      }
    },
  
    // 🔥 NEW: AI-powered review
    requestAIReview: async (parent, args, context) => {
      const { submission_id } = args;
      const { pool, sql } = context;
  
      try {
        // 1. Submission fetch karo
        const submissionResult = await pool
          .request()
          .input('id', sql.Int, submission_id)
          .query('SELECT * FROM code_submissions WHERE id = @id');
  
        if (submissionResult.recordset.length === 0) {
          throw new Error('Submission nahi mila');
        }
  
        const submission = submissionResult.recordset[0];
  
        console.log('🤖 AI review shuru ho raha hai...');
  
        // 2. AI se review lo
        const aiReview = await reviewCodeWithAI(
          submission.code, 
          submission.language
        );
  
        // 3. Database mein save karo
        const result = await pool
          .request()
          .input('submission_id', sql.Int, submission_id)
          .input('review', sql.NVarChar, aiReview.review)
          .input('rating', sql.Int, aiReview.rating)
          .input('issues_found', sql.NVarChar, aiReview.issues_found)
          .query(`
            INSERT INTO code_reviews (submission_id, review, rating, issues_found)
            OUTPUT INSERTED.*
            VALUES (@submission_id, @review, @rating, @issues_found)
          `);
  
        console.log('✅ AI review completed:', result.recordset[0].id);
        return result.recordset[0];
  
      } catch (error) {
        console.error('❌ Error in AI review:', error);
        throw error;
      }
    }



  },

  // ============================================
  // Nested resolvers for User type
  // ============================================
  User: {
    submissions: async (parent, args, context) => {
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('user_id', sql.Int, parent.id)
          .query(`
            SELECT * FROM code_submissions 
            WHERE user_id = @user_id 
            ORDER BY created_at DESC
          `);
        
        return result.recordset;
      } catch (error) {
        console.error('❌ Error fetching submissions:', error);
        return [];
      }
    },

    submissionCount: async (parent, args, context) => {
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('user_id', sql.Int, parent.id)
          .query(`
            SELECT COUNT(*) as count 
            FROM code_submissions 
            WHERE user_id = @user_id
          `);
        
        return result.recordset[0].count;
      } catch (error) {
        console.error('❌ Error fetching count:', error);
        return 0;
      }
    }
  },

  // ============================================
  // Nested resolver for CodeSubmission type
  // ============================================
  CodeSubmission: {
    user: async (parent, args, context) => {
      const { pool, sql } = context;

      try {
        const result = await pool
          .request()
          .input('user_id', sql.Int, parent.user_id)
          .query('SELECT * FROM users WHERE id = @user_id');
        
        return result.recordset[0] || null;
      } catch (error) {
        console.error('❌ Error fetching user:', error);
        return null;
      }
    },
    reviews: async (parent, args, context) => {
      const { pool, sql } = context;
  
      try {
        const result = await pool
          .request()
          .input('submission_id', sql.Int, parent.id)
          .query(`
            SELECT * FROM code_reviews 
            WHERE submission_id = @submission_id 
            ORDER BY created_at DESC
          `);
  
        return result.recordset;
      } catch (error) {
        console.error('❌ Error fetching reviews:', error);
        return [];
      }
    }
  },
  CodeReview: {
    // Get submission for this review
    submission: async (parent, args, context) => {
      const { pool, sql } = context;
  
      try {
        const result = await pool
          .request()
          .input('submission_id', sql.Int, parent.submission_id)
          .query('SELECT * FROM code_submissions WHERE id = @submission_id');
  
        return result.recordset[0] || null;
      } catch (error) {
        console.error('❌ Error fetching submission:', error);
        return null;
      }
    }
  }
};



module.exports = resolvers;