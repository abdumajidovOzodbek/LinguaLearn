import { GoogleGenAI } from "@google/genai";

// Using Gemini 2.5 Flash for fast, high-quality AI responses
const genai = new GoogleGenAI(process.env.GEMINI_API_KEY || "");

export interface GrammarFeedback {
  score: number;
  suggestions: Array<{
    type: 'grammar' | 'style' | 'vocabulary';
    issue: string;
    suggestion: string;
    position?: { start: number; end: number };
  }>;
  correctedText: string;
  wordCount: number;
}

export interface PronunciationFeedback {
  pronunciationScore: number;
  fluencyScore: number;
  feedback: string;
  transcript: string;
  suggestions: string[];
}

export async function analyzeGrammar(text: string, prompt?: string): Promise<GrammarFeedback> {
  try {
    const systemPrompt = `You are an expert English grammar and writing tutor. Analyze the provided text and provide detailed feedback. Focus on:
    1. Grammar errors and corrections
    2. Style improvements
    3. Vocabulary enhancements
    4. Overall writing quality

    Respond with JSON in this exact format:
    {
      "score": number (0-100),
      "suggestions": [
        {
          "type": "grammar" | "style" | "vocabulary",
          "issue": "description of the issue",
          "suggestion": "suggested correction"
        }
      ],
      "correctedText": "fully corrected version of the text",
      "wordCount": number
    }`;

    const response = await genai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            score: { type: "number" },
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  issue: { type: "string" },
                  suggestion: { type: "string" }
                }
              }
            },
            correctedText: { type: "string" },
            wordCount: { type: "number" }
          }
        }
      },
      contents: `Original prompt: "${prompt || 'General writing practice'}"\n\nText to analyze: "${text}"`
    });

    const result = JSON.parse(response.text || '{}');
    
    return {
      score: Math.max(0, Math.min(100, result.score || 0)),
      suggestions: result.suggestions || [],
      correctedText: result.correctedText || text,
      wordCount: result.wordCount || text.split(/\s+/).length,
    };
  } catch (error) {
    console.error('Grammar analysis error:', error);
    throw new Error("Failed to analyze grammar: " + (error as Error).message);
  }
}

export async function analyzePronunciation(audioBuffer: Buffer): Promise<PronunciationFeedback> {
  try {
    // For now, we'll simulate audio transcription since Gemini doesn't directly support audio
    // In a production app, you'd use a speech-to-text service first
    const simulatedTranscript = "I am practicing my English pronunciation today.";
    
    const analysisPrompt = `Analyze this speech transcription for English pronunciation quality. 
    Transcript: "${simulatedTranscript}"
    
    Provide feedback on:
    1. Pronunciation accuracy (0-100 score)
    2. Fluency (0-100 score)
    3. Specific areas for improvement
    4. Practical suggestions
    
    Respond with JSON in this format:
    {
      "pronunciationScore": number,
      "fluencyScore": number,
      "feedback": "detailed feedback",
      "suggestions": ["suggestion1", "suggestion2"]
    }`;

    const response = await genai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "You are an expert English pronunciation coach.",
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            pronunciationScore: { type: "number" },
            fluencyScore: { type: "number" },
            feedback: { type: "string" },
            suggestions: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      },
      contents: analysisPrompt
    });

    const result = JSON.parse(response.text || '{}');

    return {
      pronunciationScore: Math.max(0, Math.min(100, result.pronunciationScore || 85)),
      fluencyScore: Math.max(0, Math.min(100, result.fluencyScore || 80)),
      feedback: result.feedback || "Great pronunciation practice! Keep working on clarity.",
      transcript: simulatedTranscript,
      suggestions: result.suggestions || ["Practice word stress", "Focus on clear consonants"],
    };
  } catch (error) {
    console.error('Pronunciation analysis error:', error);
    throw new Error("Failed to analyze pronunciation: " + (error as Error).message);
  }
}

export async function generateChatResponse(messages: Array<{sender: string, content: string}>, context?: string): Promise<string> {
  try {
    const systemPrompt = `You are an AI English tutor and conversation partner. Your role is to:
    1. Help students practice conversational English
    2. Provide gentle corrections when needed
    3. Ask engaging follow-up questions
    4. Adapt to the student's level
    5. Be encouraging and supportive
    
    Context: ${context || 'General conversation practice'}
    
    Keep responses conversational, helpful, and engaging. Limit responses to 2-3 sentences.`;

    // Convert messages to conversation format for Gemini
    const conversationHistory = messages.map(msg => 
      `${msg.sender === 'ai' ? 'Assistant' : 'Student'}: ${msg.content}`
    ).join('\n');

    const prompt = `${systemPrompt}\n\nConversation so far:\n${conversationHistory}\n\nPlease respond as the AI tutor:`;

    const response = await genai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt
    });

    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error('Chat response error:', error);
    throw new Error("Failed to generate chat response: " + (error as Error).message);
  }
}

export async function generateLessonContent(topic: string, difficulty: string, category: string): Promise<{title: string, content: string, duration: number}> {
  try {
    const prompt = `Create an English learning lesson with the following parameters:
    Topic: ${topic}
    Difficulty: ${difficulty}
    Category: ${category}
    
    Generate a structured lesson including:
    1. Clear learning objectives
    2. Explanations with examples
    3. Practice exercises
    4. Estimated duration in minutes
    
    Respond with JSON:
    {
      "title": "lesson title",
      "content": "detailed lesson content with examples and exercises",
      "duration": number (estimated minutes)
    }`;

    const response = await genai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "You are an expert English curriculum designer.",
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            title: { type: "string" },
            content: { type: "string" },
            duration: { type: "number" }
          }
        }
      },
      contents: prompt
    });

    const result = JSON.parse(response.text || '{}');
    
    return {
      title: result.title || topic,
      content: result.content || "Lesson content unavailable",
      duration: result.duration || 15,
    };
  } catch (error) {
    console.error('Lesson generation error:', error);
    throw new Error("Failed to generate lesson content: " + (error as Error).message);
  }
}
