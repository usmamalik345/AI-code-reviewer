const axios = require('axios');

async function reviewCodeWithAI(code, language) {
  try {
    // AI ko prompt
    const prompt = `You are an expert code reviewer. Review this ${language} code and provide:
1. Overall review (2-3 sentences)
2. Rating out of 10
3. List of issues found (bugs, improvements, best practices)

Code:
\`\`\`${language}
${code}
\`\`\`

Respond ONLY in this JSON format (no extra text):
{
  "review": "Your review text here",
  "rating": 8,
  "issues": ["Issue 1", "Issue 2", "Issue 3"]
}`;

    // DeepInfra format
    const input = `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${prompt}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`;

    console.log('🤖 Sending request to DeepInfra...');

    // API call
    const aiResponse = await axios.post(
      'https://api.deepinfra.com/v1/inference/meta-llama/Meta-Llama-3-8B-Instruct',
      { 
        input, 
        stop: ['<|eot_id|>'],
        max_tokens: 1000,
        temperature: 0.7
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('✅ AI response received');

    // Response extract karo
    const responseText = aiResponse.data.results[0].generated_text;
    
    console.log('Raw AI response:', responseText);

    // JSON extract karo
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('AI ne valid JSON nahi diya');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate response
    if (!parsed.review || !parsed.rating || !parsed.issues) {
      throw new Error('AI response incomplete hai');
    }

    return {
      review: parsed.review,
      rating: Math.min(10, Math.max(1, parsed.rating)), // 1-10 range mein
      issues_found: Array.isArray(parsed.issues) 
        ? parsed.issues.join('\n• ') 
        : parsed.issues
    };

  } catch (error) {
    console.error('❌ AI Review Error:', error.message);
    
    // Detailed error logging
    if (error.response) {
      console.error('API Error Response:', error.response.data);
    }

    
    
    throw new Error('AI review failed: ' + error.message);
  }
}

module.exports = { reviewCodeWithAI };