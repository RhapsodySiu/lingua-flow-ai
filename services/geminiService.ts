

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GeneratedScript, EvaluationResult } from "../types";

const apiKey = process.env.API_KEY;

// Helper to get the AI client. 
const getAIClient = () => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please set the process.env.API_KEY.");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateScript = async (
  difficulty: string = 'Medium', 
  category: string = 'Tongue Twister',
  motherTongue: string = 'Other', 
  targetLanguage: string = 'British English'
): Promise<GeneratedScript> => {
  const ai = getAIClient();
  
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      text: { type: Type.STRING, description: `The full ${targetLanguage} practice sentence or short passage.` },
      targetLanguage: { type: Type.STRING, description: "The language of the script." },
      segments: {
        type: Type.ARRAY,
        description: "The sentence broken down into word/punctuation segments with intonation/tone guides.",
        items: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING, description: "The word or punctuation mark." },
            intonation: { 
              type: Type.STRING, 
              enum: ["rising", "falling", "rise-fall", "fall-rise", "level"],
              description: "Intonation or Tone direction. For Tonal languages (Chinese), map tones to closest direction (e.g., Tone 2 -> rising, Tone 4 -> falling)." 
            },
            isStressed: { type: Type.BOOLEAN, description: "True if this word carries primary stress or pitch accent." }
          },
          required: ["word"]
        }
      },
      difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
      category: { type: Type.STRING, description: "Category like Tongue Twister, Business, Casual, etc." },
      tips: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: `Specific pronunciation tips for a ${motherTongue} speaker practicing ${targetLanguage}.` 
      }
    },
    required: ["text", "targetLanguage", "segments", "difficulty", "category", "tips"]
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a ${difficulty} ${targetLanguage} practice script (one single sentence or short passage) in the category of "${category}".
      
      Crucially, analyze the ${targetLanguage} intonation, stress (or pitch accent/tones).
      Also, knowing the user's mother tongue is "${motherTongue}", provide 1-2 specific tips on common mistakes they might make.
      
      1. Break the text into segments (words/punctuation).
      2. Mark 'isStressed' for content words that carry sentence stress or high pitch accent.
      3. Mark 'intonation' (rising, falling, etc.) on the words where the pitch change happens.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        systemInstruction: `You are an expert ${targetLanguage} dialect coach.`
      }
    });

    if (response.text) {
      const script = JSON.parse(response.text) as GeneratedScript;
      script.targetLanguage = targetLanguage; // Ensure it matches
      return script;
    }
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error("Error generating script:", error);
    throw error;
  }
};

export const evaluateAudio = async (audioBase64: string, scriptText: string, targetLanguage: string = 'British English'): Promise<EvaluationResult> => {
  const ai = getAIClient();

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      pronunciationScore: { type: Type.NUMBER, description: "Score from 0-100 for pronunciation accuracy." },
      fluencyScore: { type: Type.NUMBER, description: "Score from 0-100 for fluency and speed." },
      intonationScore: { type: Type.NUMBER, description: "Score from 0-100 for correct intonation/tone/stress." },
      feedback: { type: Type.STRING, description: "General feedback on the performance." },
      wordBreakdown: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            status: { type: Type.STRING, enum: ["correct", "inaccurate", "wrong"] },
            expectedPhoneme: { type: Type.STRING, description: "IPA symbol expected" },
            actualPhoneme: { type: Type.STRING, description: "IPA symbol heard (approximate)" },
            explanation: { type: Type.STRING, description: "Short reason if wrong" },
            syllables: {
              type: Type.ARRAY,
              description: "Breakdown of word into syllables with intonation guidance",
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  expectedTone: { type: Type.STRING, enum: ["rising", "falling", "rise-fall", "fall-rise", "level"] },
                  actualTone: { type: Type.STRING, enum: ["rising", "falling", "rise-fall", "fall-rise", "level"] },
                  expectedStress: { type: Type.BOOLEAN, description: "True if this syllable should be stressed/high pitch." },
                  actualStress: { type: Type.BOOLEAN, description: "True if the user actually stressed it." }
                },
                required: ["text", "expectedTone", "actualTone", "expectedStress", "actualStress"]
              }
            }
          },
          required: ["word", "status", "expectedPhoneme", "actualPhoneme", "syllables"]
        }
      }
    },
    required: ["pronunciationScore", "fluencyScore", "intonationScore", "feedback", "wordBreakdown"]
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            text: `Evaluate this audio recording against the following ${targetLanguage} script: "${scriptText}". 
            
            Provide scores and a detailed word-by-word breakdown. 
            For the word breakdown:
            1. Determine if each word was pronounced correctly, inaccurately (minor error), or wrong.
            2. Provide IPA phonetics for errors.
            3. IMPORTANT: Break each word down into syllables.
            4. For EACH syllable, analyze the Intonation/Tone and Stress/Pitch based on standard ${targetLanguage} rules:
               - 'expectedTone': What the tone should be (rise, fall, rise-fall, fall-rise, level).
               - 'actualTone': What the user actually did.
               - 'expectedStress': True if this syllable receives primary/secondary stress or high pitch.
               - 'actualStress': True if the user stressed it.
               
               Use 'actualTone' and 'actualStress' to highlight where the user's intonation or stress went wrong.`
          },
          {
            inlineData: {
              mimeType: "audio/webm", 
              data: audioBase64
            }
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        systemInstruction: `You are a strict linguistics expert specializing in ${targetLanguage} pronunciation analysis.`
      }
    });

    if (response.text) {
      const res = JSON.parse(response.text) as EvaluationResult;
      res.timestamp = Date.now();
      return res;
    }
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error("Error evaluating audio:", error);
    throw error;
  }
};
