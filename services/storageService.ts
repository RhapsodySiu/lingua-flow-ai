
import { PracticeSession, GeneratedScript } from '../types';

const STORAGE_KEY = 'linguaflow_sessions_v2';
const PREF_KEY = 'linguaflow_user_pref_v1';
const PREF_TARGET_LANG_KEY = 'linguaflow_target_lang_v1';
const DB_NAME = 'LinguaFlowAudioDB';
const STORE_NAME = 'audio_blobs';

// --- IndexedDB Helper for Audio ---
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const saveAudioBlob = async (id: string, blob: Blob): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(blob, id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const getAudioBlob = async (id: string): Promise<Blob | null> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
};

export const deleteAudioBlob = async (id: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// --- LocalStorage Helpers ---

export const saveMotherTongue = (language: string) => {
  const existing = getPreferences();
  localStorage.setItem(PREF_KEY, JSON.stringify({ ...existing, motherTongue: language }));
};

export const getMotherTongue = (): string => {
  const prefs = getPreferences();
  return prefs.motherTongue || "Other";
};

export const saveTargetLanguage = (language: string) => {
  localStorage.setItem(PREF_TARGET_LANG_KEY, language);
};

export const getTargetLanguage = (): string => {
  return localStorage.getItem(PREF_TARGET_LANG_KEY) || "British English";
};

const getPreferences = (): any => {
  try {
    const data = localStorage.getItem(PREF_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
};

export const saveSession = (session: PracticeSession): void => {
  try {
    const existingData = localStorage.getItem(STORAGE_KEY);
    const sessions: PracticeSession[] = existingData ? JSON.parse(existingData) : [];
    sessions.push(session);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error("Failed to save session", error);
  }
};

export const getSessions = (): PracticeSession[] => {
  try {
    const existingData = localStorage.getItem(STORAGE_KEY);
    return existingData ? JSON.parse(existingData) : [];
  } catch (error) {
    console.error("Failed to load sessions", error);
    return [];
  }
};

export const deleteSession = async (sessionId: string): Promise<void> => {
  try {
    const sessions = getSessions();
    const sessionToDelete = sessions.find(s => s.id === sessionId);
    
    // Remove from LocalStorage
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSessions));

    // Remove Audio from IndexedDB
    if (sessionToDelete?.audioId) {
      await deleteAudioBlob(sessionToDelete.audioId);
    }
  } catch (error) {
    console.error("Failed to delete session", error);
  }
};

export const getDailyPracticeStats = (): { date: string; minutes: number }[] => {
  const sessions = getSessions();
  const statsMap = new Map<string, number>();

  // Initialize last 7 days with 0
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    statsMap.set(dateStr, 0);
  }

  sessions.forEach(session => {
    const dateStr = session.date.split('T')[0];
    const currentMinutes = statsMap.get(dateStr) || 0;
    statsMap.set(dateStr, currentMinutes + (session.durationSeconds / 60));
  });

  return Array.from(statsMap.entries()).map(([date, minutes]) => ({
    date,
    minutes: parseFloat(minutes.toFixed(1))
  })).sort((a, b) => a.date.localeCompare(b.date));
};
