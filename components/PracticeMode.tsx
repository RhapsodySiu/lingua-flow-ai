import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, RefreshCw, ArrowRight, Loader2, Volume2, AlertTriangle, Lightbulb, Globe } from 'lucide-react';
import { generateScript, evaluateAudio } from '../services/geminiService';
import { saveSession, saveAudioBlob, getMotherTongue, getTargetLanguage, saveTargetLanguage } from '../services/storageService';
import { GeneratedScript, EvaluationResult, IntonationPattern, PracticeSession, PRACTICE_CATEGORIES, DIFFICULTY_LEVELS, TARGET_LANGUAGES } from '../types';
import AudioVisualizer from './AudioVisualizer';
import EvaluationResultView from './EvaluationResultView';

const MAX_RECORDING_TIME = 30; // seconds
const EVALUATION_TIMEOUT_MS = 120000; // 120 seconds to be safe for generic languages/slow network

interface PracticeModeProps {
  initialSession?: PracticeSession | null; // For review mode
  isDarkMode?: boolean;
}

// Helper to render intonation symbol
const getIntonationSymbol = (pattern?: IntonationPattern) => {
  switch (pattern) {
    case 'rising': return '➚';
    case 'falling': return '➘';
    case 'rise-fall': return '➚➘';
    case 'fall-rise': return '➘➚';
    default: return null;
  }
};

const PracticeMode: React.FC<PracticeModeProps> = ({ initialSession, isDarkMode }) => {
  const [script, setScript] = useState<GeneratedScript | null>(initialSession ? initialSession.script : null);
  const [isLoadingScript, setIsLoadingScript] = useState(false);
  
  // Selection States
  const [selectedDifficulty, setSelectedDifficulty] = useState(DIFFICULTY_LEVELS[1]); // Medium
  const [selectedCategory, setSelectedCategory] = useState(PRACTICE_CATEGORIES[0]); // Tongue Twister
  const [selectedTargetLanguage, setSelectedTargetLanguage] = useState(getTargetLanguage());
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  
  // History state for current session
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(initialSession ? initialSession.result : null);
  const [previousResults, setPreviousResults] = useState<EvaluationResult[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // If we are in review mode and have an initial session, we might need to fetch the audio if stored
  useEffect(() => {
    if (initialSession) {
      setScript(initialSession.script);
      setEvaluationResult(initialSession.result);
      // Note: We don't automatically load the blob for Review Mode to keep it simple unless requested
    }
  }, [initialSession]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Save target language change
  const handleTargetLanguageChange = (lang: string) => {
    setSelectedTargetLanguage(lang);
    saveTargetLanguage(lang);
  };

  const handleGenerateScript = async () => {
    setIsLoadingScript(true);
    setEvaluationResult(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setEvaluationError(null);
    setPreviousResults([]); // Reset history for new script
    
    try {
      const motherTongue = getMotherTongue();
      const newScript = await generateScript(
        selectedDifficulty, 
        selectedCategory, 
        motherTongue, 
        selectedTargetLanguage
      );
      setScript(newScript);
    } catch (error) {
      console.error(error);
      alert("Failed to generate script. Please check your API key.");
    } finally {
      setIsLoadingScript(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stopTimer();
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= MAX_RECORDING_TIME) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied. Please allow permission to record.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleEvaluate = async () => {
    if (!audioBlob || !script) return;

    setIsEvaluating(true);
    setEvaluationError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      await new Promise<void>((resolve, reject) => {
        reader.onloadend = async () => {
          try {
            const base64data = reader.result as string;
            const base64Content = base64data.split(',')[1]; 

            const timeoutPromise = new Promise<never>((_, rejectTimeout) => 
              setTimeout(() => rejectTimeout(new Error('TIMEOUT')), EVALUATION_TIMEOUT_MS)
            );

            const evalPromise = evaluateAudio(base64Content, script.text, script.targetLanguage);
            const result = await Promise.race([evalPromise, timeoutPromise]);
            
            // Handle History
            if (evaluationResult) {
              setPreviousResults(prev => [...prev, evaluationResult]);
            }
            setEvaluationResult(result);
            
            // Save Persistence
            const audioId = `audio_${Date.now()}`;
            await saveAudioBlob(audioId, audioBlob);

            saveSession({
              id: Date.now().toString(),
              date: new Date().toISOString(),
              durationSeconds: recordingTime,
              script: script,
              audioId: audioId,
              result: result
            });
            
            resolve();
          } catch (error: any) {
            reject(error);
          }
        };
        reader.onerror = () => reject(new Error("Failed to read audio file"));
      });

    } catch (error: any) {
      console.error("Evaluation failed:", error);
      if (error.message === 'TIMEOUT') {
        setEvaluationError("Server took too long to respond (timeout). Please try again.");
      } else {
        setEvaluationError("Evaluation failed. Please try again.");
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  const resetPractice = () => {
    // Don't clear script, just clear current recording
    setAudioBlob(null);
    setAudioUrl(null);
    if (evaluationResult) {
      setPreviousResults(prev => [...prev, evaluationResult]);
    }
    setEvaluationResult(null);
    setRecordingTime(0);
    setEvaluationError(null);
  };

  if (evaluationResult) {
    return (
      <EvaluationResultView 
        result={evaluationResult} 
        audioUrl={audioUrl}
        previousResult={previousResults.length > 0 ? previousResults[previousResults.length - 1] : null}
        history={previousResults}
        onReset={resetPractice} 
        targetLanguage={script?.targetLanguage}
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Controls and Script Section */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 text-center transition-colors duration-200">
        
        {/* Selection Controls - Only show if no script or user wants to change */}
        <div className="mb-8 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row gap-4 justify-between items-center transition-colors">
            <div className="w-full md:w-auto flex-1 min-w-[150px]">
               <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 text-left">Target Language</label>
               <select 
                  value={selectedTargetLanguage} 
                  onChange={(e) => handleTargetLanguageChange(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
               >
                 {TARGET_LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
               </select>
            </div>

            <div className="w-full md:w-auto flex-1 min-w-[150px]">
               <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 text-left">Category</label>
               <select 
                  value={selectedCategory} 
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
               >
                 {PRACTICE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
               </select>
            </div>

            <div className="w-full md:w-auto flex-1 min-w-[150px]">
               <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 text-left">Difficulty</label>
               <select 
                  value={selectedDifficulty} 
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
               >
                 {DIFFICULTY_LEVELS.map(d => <option key={d} value={d}>{d}</option>)}
               </select>
            </div>
        </div>

        {!script ? (
           <div className="py-8">
             <div className="mb-6 bg-indigo-50 dark:bg-indigo-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400 transition-colors">
                <RefreshCw size={32} />
             </div>
             <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Ready to practice?</h2>
             <p className="text-slate-500 dark:text-slate-400 mb-8">Generate a tailored script based on your settings.</p>
             <button 
              onClick={handleGenerateScript}
              disabled={isLoadingScript}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-6 py-3 rounded-full font-semibold transition-all disabled:opacity-50 shadow-lg hover:shadow-xl"
            >
              {isLoadingScript ? <Loader2 className="animate-spin" /> : <RefreshCw size={20} />}
              Generate Script
            </button>
           </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 dark:border-slate-700 pb-4">
               <div className="flex gap-2 flex-wrap">
                 <span className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full text-xs font-bold uppercase tracking-wider transition-colors">{script.category} • {script.difficulty}</span>
                 {script.targetLanguage && (
                   <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors">
                     <Globe size={12} /> {script.targetLanguage}
                   </span>
                 )}
               </div>
               <button onClick={handleGenerateScript} className="text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center gap-1 text-sm" title="Generate New">
                 <RefreshCw size={14} /> New
               </button>
            </div>

            {/* Tips Section */}
            {script.tips && script.tips.length > 0 && (
              <div className="mb-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/40 rounded-lg p-4 text-left transition-colors">
                <h4 className="text-amber-800 dark:text-amber-400 font-bold text-xs uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Lightbulb size={14} /> Speaking Tips
                </h4>
                <ul className="list-disc list-inside text-amber-900 dark:text-amber-300 text-sm space-y-1">
                  {script.tips.map((tip, i) => <li key={i}>{tip}</li>)}
                </ul>
              </div>
            )}
            
            {/* Enhanced Script Display */}
            <div className="mb-8 text-2xl md:text-3xl font-serif text-slate-800 dark:text-slate-100 leading-relaxed flex flex-wrap justify-center gap-x-2 gap-y-4 transition-colors">
              {script.segments.map((seg, idx) => {
                const symbol = getIntonationSymbol(seg.intonation);
                return (
                  <span key={idx} className="relative inline-block">
                    <span className={`${seg.isStressed ? 'font-bold text-slate-900 dark:text-white' : 'font-normal text-slate-700 dark:text-slate-300'}`}>
                      {seg.word}
                    </span>
                    {symbol && (
                      <sup className="ml-0.5 text-indigo-600 dark:text-indigo-400 text-lg font-sans select-none" title={`${seg.intonation} intonation`}>
                        {symbol}
                      </sup>
                    )}
                  </span>
                );
              })}
            </div>
            
            {/* Visualizer Area */}
            <div className="relative mb-8">
              {isRecording || audioUrl ? (
                <AudioVisualizer stream={streamRef.current} isRecording={isRecording} isDarkMode={isDarkMode} />
              ) : (
                <div className="w-full h-24 rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 transition-colors">
                  <Volume2 className="mr-2 opacity-50" /> Record to see waveform
                </div>
              )}
               {isRecording && (
                 <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded animate-pulse font-mono">
                   {recordingTime}s / {MAX_RECORDING_TIME}s
                 </span>
               )}
            </div>

            {/* Controls */}
            <div className="flex flex-col items-center justify-center gap-4">
              {evaluationError && (
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg text-sm border border-red-100 dark:border-red-800">
                  <AlertTriangle size={16} />
                  {evaluationError}
                </div>
              )}
              
              <div className="flex gap-4">
                {!audioUrl ? (
                  !isRecording ? (
                    <button 
                      onClick={startRecording}
                      className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
                    >
                      <Mic size={32} />
                    </button>
                  ) : (
                    <button 
                      onClick={stopRecording}
                      className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
                    >
                      <Square size={24} fill="currentColor" />
                    </button>
                  )
                ) : (
                  <>
                    <button 
                      onClick={() => {
                        const audio = new Audio(audioUrl);
                        audio.play();
                      }}
                      className="px-6 py-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-full font-semibold flex items-center gap-2 shadow-sm transition-colors"
                    >
                      <Play size={18} /> Playback
                    </button>
                    <button 
                      onClick={() => {
                        setAudioUrl(null);
                        setAudioBlob(null);
                        setEvaluationError(null);
                      }}
                      className="px-6 py-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-100 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 dark:hover:text-red-300 rounded-full font-semibold transition-colors"
                    >
                      Record Again
                    </button>
                    <button 
                      onClick={handleEvaluate}
                      disabled={isEvaluating}
                      className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded-full font-semibold flex items-center gap-2 shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-70"
                    >
                      {isEvaluating ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
                      Evaluate
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PracticeMode;