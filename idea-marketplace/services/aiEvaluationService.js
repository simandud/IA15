const { OpenAI } = require('openai');
const natural = require('natural');
const sentiment = require('sentiment');
const Idea = require('../models/Idea');
const logger = require('../utils/logger');

class AIEvaluationService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.tfidf = new natural.TfIdf();
    this.sentimentAnalyzer = new sentiment();
    this.tokenizer = new natural.WordTokenizer();
  }

  /**
   * Main method to evaluate an idea comprehensively
   */
  async evaluateIdea(idea) {
    try {
      logger.info(`Starting AI evaluation for idea: ${idea._id}`);

      const [
        originalityResult,
        valueEstimation,
        feasibilityAnalysis,
        pitchGeneration,
        sentimentAnalysis,
        keywordExtraction,
        marketTrends
      ] = await Promise.all([
        this.evaluateOriginality(idea),
        this.estimateValue(idea),
        this.analyzeFeasibility(idea),
        this.generatePitch(idea),
        this.analyzeSentiment(idea),
        this.extractKeywords(idea),
        this.analyzeMarketTrends(idea)
      ]);

      const aiEvaluation = {
        completed: true,
        completedAt: new Date(),
        originality: originalityResult,
        value: valueEstimation,
        feasibility: feasibilityAnalysis,
        pitch: pitchGeneration,
        sentiment: sentimentAnalysis,
        keywords: keywordExtraction,
        marketTrends: marketTrends
      };

      // Update idea with AI evaluation
      idea.aiEvaluation = aiEvaluation;
      await idea.save();

      logger.info(`AI evaluation completed for idea: ${idea._id}`);

      return aiEvaluation;

    } catch (error) {
      logger.error('AI evaluation error:', error);
      throw error;
    }
  }

  /**
   * Evaluate originality by checking similarity with existing ideas
   */
  async evaluateOriginality(idea) {
    try {
      // Get similar ideas from database
      const similarIdeas = await this.findSimilarIdeas(idea);

      // Use OpenAI to evaluate originality
      const prompt = `
        Analyze the originality of this idea:

        Title: ${idea.title}
        Description: ${idea.description.detailed}
        Type: ${idea.type}
        Category: ${idea.category}

        ${similarIdeas.length > 0 ? `
        Similar existing ideas found:
        ${similarIdeas.map((s, i) => `${i + 1}. ${s.idea.title}: ${s.idea.description.short} (Similarity: ${(s.similarity * 100).toFixed(1)}%)`).join('\n')}
        ` : 'No similar ideas found in the database.'}

        Provide:
        1. Originality score (0-100, where 100 is completely original)
        2. Detailed analysis explaining what makes it original or derivative
        3. Key differentiating factors

        Format your response as JSON:
        {
          "score": <number>,
          "analysis": "<detailed analysis>",
          "differentiatingFactors": ["<factor1>", "<factor2>", ...]
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at evaluating the originality and uniqueness of creative ideas. Provide objective, detailed assessments.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3
      });

      const result = JSON.parse(response.choices[0].message.content);

      return {
        score: result.score,
        analysis: result.analysis,
        similarIdeas: similarIdeas.map(s => ({
          ideaId: s.idea._id,
          similarity: s.similarity,
          explanation: `Similar in concept and approach (${(s.similarity * 100).toFixed(1)}% match)`
        }))
      };

    } catch (error) {
      logger.error('Originality evaluation error:', error);
      return {
        score: 50,
        analysis: 'Unable to perform detailed originality analysis at this time.',
        similarIdeas: []
      };
    }
  }

  /**
   * Estimate the market value of an idea
   */
  async estimateValue(idea) {
    try {
      // Get historical data for similar ideas
      const historicalData = await this.getHistoricalPricing(idea);

      const prompt = `
        Estimate the market value of this idea:

        Title: ${idea.title}
        Description: ${idea.description.detailed}
        Type: ${idea.type}
        Category: ${idea.category}

        ${historicalData.length > 0 ? `
        Historical pricing data for similar ideas:
        Average price: $${historicalData.avgPrice}
        Price range: $${historicalData.minPrice} - $${historicalData.maxPrice}
        Number of sales: ${historicalData.count}
        ` : ''}

        Consider:
        1. Market demand for this type of idea
        2. Implementation difficulty
        3. Potential ROI for buyers
        4. Current market trends
        5. Uniqueness and innovation level

        Provide:
        1. Estimated price range (min, max, recommended)
        2. Market demand level (very_low, low, moderate, high, very_high)
        3. Detailed analysis
        4. Value factors (positive and negative)

        Format as JSON:
        {
          "estimatedPrice": {
            "min": <number>,
            "max": <number>,
            "recommended": <number>
          },
          "marketDemand": "<level>",
          "analysis": "<detailed analysis>",
          "factors": [
            {
              "name": "<factor name>",
              "impact": "positive|negative",
              "description": "<description>"
            }
          ]
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert market analyst specializing in intellectual property valuation and creative asset pricing.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.4
      });

      const result = JSON.parse(response.choices[0].message.content);

      return {
        estimatedPrice: {
          min: Math.max(result.estimatedPrice.min, 5), // Minimum $5
          max: result.estimatedPrice.max,
          recommended: result.estimatedPrice.recommended
        },
        marketDemand: result.marketDemand,
        analysis: result.analysis,
        factors: result.factors
      };

    } catch (error) {
      logger.error('Value estimation error:', error);
      return {
        estimatedPrice: {
          min: 50,
          max: 500,
          recommended: 200
        },
        marketDemand: 'moderate',
        analysis: 'Unable to perform detailed value analysis at this time.',
        factors: []
      };
    }
  }

  /**
   * Analyze feasibility of implementing the idea
   */
  async analyzeFeasibility(idea) {
    try {
      const prompt = `
        Analyze the feasibility of implementing this idea:

        Title: ${idea.title}
        Description: ${idea.description.detailed}
        Type: ${idea.type}

        Evaluate:
        1. Technical feasibility (0-100)
        2. Market feasibility (0-100)
        3. Legal/regulatory considerations (0-100)

        Provide detailed analysis for each aspect.

        Format as JSON:
        {
          "score": <overall score 0-100>,
          "technical": "<analysis of technical feasibility>",
          "market": "<analysis of market feasibility>",
          "legal": "<analysis of legal considerations>"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert business analyst evaluating the feasibility of new ideas and concepts.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3
      });

      return JSON.parse(response.choices[0].message.content);

    } catch (error) {
      logger.error('Feasibility analysis error:', error);
      return {
        score: 50,
        technical: 'Analysis unavailable',
        market: 'Analysis unavailable',
        legal: 'Analysis unavailable'
      };
    }
  }

  /**
   * Generate compelling pitch for the idea
   */
  async generatePitch(idea) {
    try {
      const prompt = `
        Create a compelling pitch for this idea:

        Title: ${idea.title}
        Description: ${idea.description.detailed}
        Type: ${idea.type}

        Generate:
        1. A full pitch (200-300 words)
        2. An elevator pitch (50 words)
        3. 5 key selling points
        4. Target audience
        5. Unique selling points (USPs)

        Format as JSON:
        {
          "generated": "<full pitch>",
          "elevator": "<elevator pitch>",
          "keyPoints": ["<point1>", "<point2>", ...],
          "targetAudience": ["<audience1>", "<audience2>", ...],
          "uniqueSellingPoints": ["<usp1>", "<usp2>", ...]
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert pitch writer and marketing strategist. Create compelling, persuasive pitches that highlight value and uniqueness.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7
      });

      return JSON.parse(response.choices[0].message.content);

    } catch (error) {
      logger.error('Pitch generation error:', error);
      return {
        generated: idea.description.detailed,
        elevator: idea.description.short,
        keyPoints: [],
        targetAudience: [],
        uniqueSellingPoints: []
      };
    }
  }

  /**
   * Analyze sentiment of idea description
   */
  async analyzeSentiment(idea) {
    try {
      const text = `${idea.title} ${idea.description.detailed}`;
      const result = this.sentimentAnalyzer.analyze(text);

      let label;
      if (result.score >= 3) label = 'very_positive';
      else if (result.score >= 1) label = 'positive';
      else if (result.score <= -3) label = 'very_negative';
      else if (result.score <= -1) label = 'negative';
      else label = 'neutral';

      // Normalize score to -1 to 1 range
      const normalizedScore = Math.max(-1, Math.min(1, result.score / 10));

      return {
        score: normalizedScore,
        label: label
      };

    } catch (error) {
      logger.error('Sentiment analysis error:', error);
      return {
        score: 0,
        label: 'neutral'
      };
    }
  }

  /**
   * Extract keywords from idea
   */
  async extractKeywords(idea) {
    try {
      const text = `${idea.title} ${idea.description.detailed}`;

      // Tokenize and get word frequency
      const tokens = this.tokenizer.tokenize(text.toLowerCase());

      // Remove common stop words
      const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'it', 'its']);

      const filteredTokens = tokens.filter(token =>
        token.length > 3 && !stopWords.has(token) && /^[a-z]+$/.test(token)
      );

      // Count frequency
      const frequency = {};
      filteredTokens.forEach(token => {
        frequency[token] = (frequency[token] || 0) + 1;
      });

      // Get top 10 keywords
      const keywords = Object.entries(frequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([word]) => word);

      return keywords;

    } catch (error) {
      logger.error('Keyword extraction error:', error);
      return [];
    }
  }

  /**
   * Analyze market trends related to the idea
   */
  async analyzeMarketTrends(idea) {
    try {
      const prompt = `
        Identify current market trends related to this idea:

        Title: ${idea.title}
        Description: ${idea.description.short}
        Type: ${idea.type}
        Category: ${idea.category}

        List 3-5 relevant market trends that could impact the value or demand for this idea.

        Format as JSON array of trend names:
        ["<trend1>", "<trend2>", "<trend3>"]
      `;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a market research expert tracking current trends and their business implications.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.5
      });

      const result = JSON.parse(response.choices[0].message.content);
      return result.trends || [];

    } catch (error) {
      logger.error('Market trends analysis error:', error);
      return [];
    }
  }

  /**
   * Find similar ideas using text similarity
   */
  async findSimilarIdeas(idea, limit = 5) {
    try {
      // Get all active ideas in the same category
      const allIdeas = await Idea.find({
        category: idea.category,
        _id: { $ne: idea._id },
        'saleInfo.status': { $in: ['active', 'sold'] }
      }).select('title description.short description.detailed type');

      if (allIdeas.length === 0) {
        return [];
      }

      // Calculate similarity scores
      const similarities = [];

      const ideaText = `${idea.title} ${idea.description.detailed}`.toLowerCase();

      for (const otherIdea of allIdeas) {
        const otherText = `${otherIdea.title} ${otherIdea.description.detailed}`.toLowerCase();

        // Simple cosine similarity calculation
        const similarity = this.calculateCosineSimilarity(ideaText, otherText);

        if (similarity > 0.3) { // Only include if similarity is above threshold
          similarities.push({
            idea: otherIdea,
            similarity: similarity
          });
        }
      }

      // Sort by similarity and return top results
      return similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);

    } catch (error) {
      logger.error('Find similar ideas error:', error);
      return [];
    }
  }

  /**
   * Calculate cosine similarity between two texts
   */
  calculateCosineSimilarity(text1, text2) {
    const tokens1 = this.tokenizer.tokenize(text1);
    const tokens2 = this.tokenizer.tokenize(text2);

    // Create word frequency vectors
    const allWords = new Set([...tokens1, ...tokens2]);
    const vector1 = {};
    const vector2 = {};

    allWords.forEach(word => {
      vector1[word] = tokens1.filter(t => t === word).length;
      vector2[word] = tokens2.filter(t => t === word).length;
    });

    // Calculate dot product and magnitudes
    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    allWords.forEach(word => {
      dotProduct += vector1[word] * vector2[word];
      magnitude1 += vector1[word] ** 2;
      magnitude2 += vector2[word] ** 2;
    });

    magnitude1 = Math.sqrt(magnitude1);
    magnitude2 = Math.sqrt(magnitude2);

    if (magnitude1 === 0 || magnitude2 === 0) {
      return 0;
    }

    return dotProduct / (magnitude1 * magnitude2);
  }

  /**
   * Get historical pricing data for similar ideas
   */
  async getHistoricalPricing(idea) {
    try {
      const soldIdeas = await Idea.find({
        category: idea.category,
        type: idea.type,
        'saleInfo.status': 'sold',
        'saleInfo.finalPrice': { $exists: true }
      }).select('saleInfo.finalPrice');

      if (soldIdeas.length === 0) {
        return {
          avgPrice: 0,
          minPrice: 0,
          maxPrice: 0,
          count: 0
        };
      }

      const prices = soldIdeas.map(i => i.saleInfo.finalPrice);

      return {
        avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        count: prices.length
      };

    } catch (error) {
      logger.error('Historical pricing error:', error);
      return {
        avgPrice: 0,
        minPrice: 0,
        maxPrice: 0,
        count: 0
      };
    }
  }

  /**
   * Quick evaluation for real-time feedback
   */
  async quickEvaluation(title, description) {
    try {
      const prompt = `
        Provide a quick assessment of this idea:

        Title: ${title}
        Description: ${description}

        Give:
        1. Initial impression (score 0-100)
        2. Brief feedback (50 words)
        3. One suggestion for improvement

        Format as JSON:
        {
          "score": <number>,
          "feedback": "<brief feedback>",
          "suggestion": "<improvement suggestion>"
        }
      `;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a creative consultant providing quick feedback on ideas.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.5,
        max_tokens: 200
      });

      return JSON.parse(response.choices[0].message.content);

    } catch (error) {
      logger.error('Quick evaluation error:', error);
      return {
        score: 50,
        feedback: 'Unable to provide feedback at this time.',
        suggestion: 'Please try again later.'
      };
    }
  }
}

module.exports = new AIEvaluationService();
