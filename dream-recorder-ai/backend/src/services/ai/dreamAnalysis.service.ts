import OpenAI from 'openai';
import natural from 'natural';
import Sentiment from 'sentiment';
import { IDream } from '../../models/Dream.model';
import { Symbol } from '../../models';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const sentiment = new Sentiment();
const tokenizer = new natural.WordTokenizer();
const TfIdf = natural.TfIdf;

interface DreamAnalysisResult {
  summary: string;
  mainThemes: string[];
  emotionalTone: string;
  psychologicalInsights: string[];
  symbolInterpretations: Array<{
    symbol: string;
    interpretation: string;
    significance: string;
  }>;
  recurringPatterns?: string[];
  suggestedActions?: string[];
  confidenceScore: number;
  analyzedAt: Date;
  model: string;
}

export class DreamAnalysisService {
  /**
   * Analyze a dream using AI and psychological patterns
   */
  static async analyzeDream(dream: IDream): Promise<DreamAnalysisResult> {
    try {
      const dreamText = this.prepareDreamText(dream);

      // Perform multiple analyses in parallel
      const [
        aiAnalysis,
        sentimentAnalysis,
        symbolAnalysis,
        thematicAnalysis,
      ] = await Promise.all([
        this.performOpenAIAnalysis(dreamText, dream),
        this.performSentimentAnalysis(dreamText),
        this.detectAndAnalyzeSymbols(dreamText),
        this.performThematicAnalysis(dreamText),
      ]);

      return {
        summary: aiAnalysis.summary,
        mainThemes: thematicAnalysis.themes,
        emotionalTone: sentimentAnalysis.tone,
        psychologicalInsights: aiAnalysis.insights,
        symbolInterpretations: symbolAnalysis,
        recurringPatterns: aiAnalysis.patterns,
        suggestedActions: aiAnalysis.actions,
        confidenceScore: this.calculateConfidenceScore(aiAnalysis, sentimentAnalysis),
        analyzedAt: new Date(),
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      };
    } catch (error) {
      console.error('Error analyzing dream:', error);
      throw new Error('Failed to analyze dream');
    }
  }

  /**
   * Prepare dream text for analysis
   */
  private static prepareDreamText(dream: IDream): string {
    let text = `Title: ${dream.title}\n\n`;
    text += `Description: ${dream.description}\n\n`;

    if (dream.fragments && dream.fragments.length > 0) {
      text += 'Dream Fragments:\n';
      dream.fragments
        .sort((a, b) => a.order - b.order)
        .forEach((fragment, index) => {
          text += `${index + 1}. ${fragment.content}\n`;
        });
    }

    if (dream.emotions && dream.emotions.length > 0) {
      text += '\nEmotions: ' + dream.emotions.map(e => e.emotion).join(', ') + '\n';
    }

    if (dream.tags && dream.tags.length > 0) {
      text += 'Tags: ' + dream.tags.join(', ') + '\n';
    }

    return text;
  }

  /**
   * Perform OpenAI-based analysis
   */
  private static async performOpenAIAnalysis(dreamText: string, dream: IDream) {
    const prompt = `You are an expert dream analyst with knowledge of Jungian psychology, Freudian theory, and modern dream interpretation. Analyze the following dream in detail:

${dreamText}

Additional Context:
- Dream Date: ${dream.dreamDate}
- Lucid Dream: ${dream.lucidDream ? 'Yes' : 'No'}
- Nightmare: ${dream.nightmare ? 'Yes' : 'No'}
- Recurring: ${dream.recurring ? 'Yes' : 'No'}
${dream.sleepQuality ? `- Sleep Quality: ${dream.sleepQuality}/5` : ''}

Please provide:
1. A concise summary (2-3 sentences)
2. Psychological insights from multiple perspectives (Jungian, Freudian, modern cognitive)
3. Recurring patterns or themes
4. Suggested actions or reflections for the dreamer

Format your response as JSON with keys: summary, insights (array), patterns (array), actions (array)`;

    try {
      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert dream analyst. Provide insightful, compassionate analysis.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: parseFloat(process.env.AI_TEMPERATURE || '0.7'),
        max_tokens: parseInt(process.env.AI_MAX_TOKENS || '2000'),
        response_format: { type: 'json_object' },
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      return analysis;
    } catch (error) {
      console.error('OpenAI analysis error:', error);
      return {
        summary: 'Unable to generate AI summary at this time.',
        insights: [],
        patterns: [],
        actions: [],
      };
    }
  }

  /**
   * Perform sentiment analysis
   */
  private static performSentimentAnalysis(dreamText: string) {
    const result = sentiment.analyze(dreamText);

    let tone: string;
    if (result.score > 2) tone = 'Very Positive';
    else if (result.score > 0) tone = 'Positive';
    else if (result.score === 0) tone = 'Neutral';
    else if (result.score > -2) tone = 'Negative';
    else tone = 'Very Negative';

    return {
      tone,
      score: result.score,
      comparative: result.comparative,
      positive: result.positive,
      negative: result.negative,
    };
  }

  /**
   * Detect and analyze symbols in the dream
   */
  private static async detectAndAnalyzeSymbols(dreamText: string) {
    const words = tokenizer.tokenize(dreamText.toLowerCase());
    const symbolInterpretations: Array<{
      symbol: string;
      interpretation: string;
      significance: string;
    }> = [];

    try {
      // Get all symbols from database
      const allSymbols = await Symbol.find({ isVerified: true }).lean();

      // Find matching symbols
      const foundSymbols = allSymbols.filter(symbol =>
        words.some(word => symbol.name.toLowerCase().includes(word) ||
                          word.includes(symbol.name.toLowerCase()))
      );

      // Get interpretations for found symbols
      for (const symbol of foundSymbols.slice(0, 10)) { // Limit to top 10
        if (symbol.commonInterpretations && symbol.commonInterpretations.length > 0) {
          symbolInterpretations.push({
            symbol: symbol.name,
            interpretation: symbol.commonInterpretations[0].interpretation,
            significance: symbol.psychologicalMeaning?.modern ||
                         symbol.commonInterpretations[0].context ||
                         'Symbol holds personal significance',
          });
        }
      }
    } catch (error) {
      console.error('Symbol analysis error:', error);
    }

    return symbolInterpretations;
  }

  /**
   * Perform thematic analysis
   */
  private static performThematicAnalysis(dreamText: string) {
    const tfidf = new TfIdf();
    tfidf.addDocument(dreamText);

    const themes: string[] = [];
    const terms = tfidf.listTerms(0);

    // Common dream themes
    const themeKeywords = {
      'transformation': ['change', 'transform', 'metamorphosis', 'evolution'],
      'anxiety': ['fear', 'worry', 'anxious', 'stressed', 'nervous'],
      'loss': ['lost', 'missing', 'gone', 'disappeared', 'alone'],
      'pursuit': ['chase', 'run', 'escape', 'pursue', 'follow'],
      'achievement': ['success', 'win', 'accomplish', 'achieve', 'victory'],
      'relationships': ['love', 'friend', 'family', 'partner', 'together'],
      'death': ['die', 'death', 'dead', 'funeral', 'grave'],
      'flying': ['fly', 'float', 'soar', 'levitate', 'air'],
      'falling': ['fall', 'drop', 'descend', 'plunge'],
      'water': ['water', 'ocean', 'sea', 'river', 'rain', 'flood'],
    };

    const words = tokenizer.tokenize(dreamText.toLowerCase());

    for (const [theme, keywords] of Object.entries(themeKeywords)) {
      if (keywords.some(keyword => words.includes(keyword))) {
        themes.push(theme);
      }
    }

    return {
      themes: themes.length > 0 ? themes : ['personal exploration'],
      keywords: terms.slice(0, 10).map(term => term.term),
    };
  }

  /**
   * Calculate confidence score for the analysis
   */
  private static calculateConfidenceScore(aiAnalysis: any, sentimentAnalysis: any): number {
    let score = 0.5; // Base score

    // Increase confidence if AI provided detailed analysis
    if (aiAnalysis.insights && aiAnalysis.insights.length > 2) score += 0.2;
    if (aiAnalysis.patterns && aiAnalysis.patterns.length > 0) score += 0.1;
    if (aiAnalysis.actions && aiAnalysis.actions.length > 0) score += 0.1;

    // Sentiment analysis adds confidence
    if (Math.abs(sentimentAnalysis.score) > 1) score += 0.1;

    return Math.min(score, 1.0);
  }

  /**
   * Generate psychological insights based on dream content
   */
  static async generatePsychologicalInsights(
    dream: IDream,
    userDreams: IDream[]
  ): Promise<string[]> {
    const insights: string[] = [];

    // Analyze recurring themes
    if (dream.recurring) {
      insights.push(
        'This recurring dream may indicate an unresolved issue or important life lesson that requires attention.'
      );
    }

    // Analyze lucid dreams
    if (dream.lucidDream) {
      insights.push(
        'Lucid dreaming suggests a high level of self-awareness and may indicate personal growth or spiritual development.'
      );
    }

    // Analyze nightmares
    if (dream.nightmare) {
      insights.push(
        'Nightmares often process fears and anxieties. Consider what stressors in your waking life might be manifesting in this dream.'
      );
    }

    // Analyze emotional patterns
    if (dream.emotions && dream.emotions.length > 0) {
      const dominantEmotion = dream.emotions.reduce((prev, current) =>
        prev.intensity > current.intensity ? prev : current
      );
      insights.push(
        `The dominant emotion of ${dominantEmotion.emotion} (intensity: ${dominantEmotion.intensity}/10) suggests this dream is processing significant emotional content.`
      );
    }

    // Frequency analysis
    const recentDreams = userDreams.filter(d =>
      d.dreamDate > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );

    if (recentDreams.length > 15) {
      insights.push(
        'Your consistent dream recording practice enhances dream recall and provides valuable self-insight.'
      );
    }

    return insights;
  }

  /**
   * Compare dreams to find patterns
   */
  static async findDreamPatterns(dreams: IDream[]): Promise<any> {
    if (dreams.length < 2) return null;

    const patterns = {
      commonSymbols: {} as Record<string, number>,
      commonEmotions: {} as Record<string, number>,
      commonThemes: {} as Record<string, number>,
      timePatterns: {} as Record<string, number>,
    };

    dreams.forEach(dream => {
      // Count symbols
      dream.detectedSymbols?.forEach(symbol => {
        patterns.commonSymbols[symbol.symbol] =
          (patterns.commonSymbols[symbol.symbol] || 0) + 1;
      });

      // Count emotions
      dream.emotions?.forEach(emotion => {
        patterns.commonEmotions[emotion.emotion] =
          (patterns.commonEmotions[emotion.emotion] || 0) + 1;
      });

      // Count themes
      dream.aiAnalysis?.mainThemes?.forEach(theme => {
        patterns.commonThemes[theme] =
          (patterns.commonThemes[theme] || 0) + 1;
      });

      // Time patterns
      const dayOfWeek = new Date(dream.dreamDate).toLocaleDateString('en-US', { weekday: 'long' });
      patterns.timePatterns[dayOfWeek] =
        (patterns.timePatterns[dayOfWeek] || 0) + 1;
    });

    return patterns;
  }
}

export default DreamAnalysisService;
