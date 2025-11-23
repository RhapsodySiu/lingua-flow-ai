

export enum AppState {
  DASHBOARD = 'DASHBOARD',
  PRACTICE = 'PRACTICE'
}

export type IntonationPattern = 'rising' | 'falling' | 'rise-fall' | 'fall-rise' | 'level';

export interface SyllableData {
  text: string;
  expectedTone: IntonationPattern;
  actualTone: IntonationPattern;
  expectedStress: boolean; // True if stressed
  actualStress: boolean;   // True if user stressed it
}

export interface WordAnalysis {
  word: string;
  status: 'correct' | 'inaccurate' | 'wrong';
  expectedPhoneme: string;
  actualPhoneme: string;
  explanation?: string;
  syllables?: SyllableData[];
}

export interface EvaluationResult {
  timestamp?: number; // For history tracking
  pronunciationScore: number;
  fluencyScore: number;
  intonationScore: number;
  feedback: string;
  wordBreakdown: WordAnalysis[];
}

export interface PracticeSession {
  id: string;
  date: string; // ISO string
  durationSeconds: number;
  script: GeneratedScript; // Store full script object
  audioId?: string; // ID for IndexedDB
  result: EvaluationResult; // The final result
}

export interface ScriptSegment {
  word: string;
  intonation?: IntonationPattern;
  isStressed?: boolean;
}

export interface GeneratedScript {
  text: string;
  targetLanguage: string; // The language of this script
  segments: ScriptSegment[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  tips?: string[]; // Specific tips based on mother tongue
}

export const TARGET_LANGUAGES = [
  "American English",
  "British English",
  "Mandarin Chinese",
  "Hindi",
  "Spanish",
  "German",
  "French",
  "Arabic",
  "Russian",
  "Korean",
  "Japanese"
];

export const LANGUAGES = [
  "Mandarin Chinese",
  "American English",
  "Australian English",
  "British English",
  "Spanish",
  "Hindi",
  "Arabic",
  "Portuguese",
  "Bengali",
  "Russian",
  "Japanese",
  "German",
  "French",
  "Korean",
  "Vietnamese",
  "Italian",
  "Turkish",
  "Cantonese",
  "Marathi",
  "Malay"
];

export const PRACTICE_CATEGORIES = [
  "Tongue Twister",
  "Quote",
  "Motivation Speech",
  "Business",
  "Legal",
  "Medical",
  "Technical",
  "Scientific",
  "Fantasy",
  "Casual Conversation",
  "News Broadcast"
];

export const DIFFICULTY_LEVELS = ["Easy", "Medium", "Hard"];
