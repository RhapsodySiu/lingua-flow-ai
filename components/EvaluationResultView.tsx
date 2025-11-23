import React, { useState, useEffect } from 'react';
import { EvaluationResult, WordAnalysis, IntonationPattern } from '../types';
import { CheckCircle, AlertCircle, Info, Play, Pause, Clock, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Minus, Globe } from 'lucide-react';

interface EvaluationResultViewProps {
  result: EvaluationResult;
  audioUrl: string | null;
  previousResult?: EvaluationResult | null; // For comparison
  history?: EvaluationResult[]; // For toggle list
  onReset: () => void;
  targetLanguage?: string;
}

// Helper to render intonation symbol
const getIntonationSymbol = (pattern?: IntonationPattern) => {
  switch (pattern) {
    case 'rising': return '➚';
    case 'falling': return '➘';
    case 'rise-fall': return '➚➘';
    case 'fall-rise': return '➘➚';
    case 'level': return '→';
    default: return '';
  }
};

const ScoreDifference: React.FC<{ current: number; previous: number }> = ({ current, previous }) => {
  const diff = current - previous;
  if (diff === 0) return <span className="text-xs text-slate-400 dark:text-slate-500 font-medium flex items-center"><Minus size={12} /> 0</span>;
  
  const isPositive = diff > 0;
  return (
    <span className={`text-xs font-bold flex items-center ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
      {isPositive ? <TrendingUp size={12} className="mr-0.5" /> : <TrendingDown size={12} className="mr-0.5" />}
      {isPositive ? '+' : ''}{diff}
    </span>
  );
};

const ScoreCard: React.FC<{ title: string; score: number; color: string; previousScore?: number }> = ({ title, score, color, previousScore }) => (
  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center relative overflow-hidden transition-colors">
    <div className="relative w-20 h-20 flex items-center justify-center mb-2">
       <svg className="w-full h-full transform -rotate-90">
         <circle cx="40" cy="40" r="36" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-100 dark:text-slate-700" />
         <circle 
          cx="40" 
          cy="40" 
          r="36" 
          stroke="currentColor" 
          strokeWidth="8" 
          fill="transparent" 
          strokeDasharray={226} 
          strokeDashoffset={226 - (226 * score) / 100} 
          className={color} 
          strokeLinecap="round"
        />
       </svg>
       <div className="absolute flex flex-col items-center">
          <span className="text-xl font-bold text-slate-700 dark:text-slate-200">{score}</span>
          {previousScore !== undefined && <ScoreDifference current={score} previous={previousScore} />}
       </div>
    </div>
    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</span>
  </div>
);

const WordBadge: React.FC<{ wordData: WordAnalysis }> = ({ wordData }) => {
  const [showPopover, setShowPopover] = useState(false);

  let colorClass = "";
  let borderColorClass = "";
  
  if (wordData.status === 'correct') {
    colorClass = "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50";
    borderColorClass = "border-green-200 dark:border-green-800";
  } else if (wordData.status === 'inaccurate') {
    colorClass = "bg-yellow-100 text-yellow-800 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:hover:bg-yellow-900/50";
    borderColorClass = "border-yellow-200 dark:border-yellow-800";
  } else {
    colorClass = "bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50";
    borderColorClass = "border-red-200 dark:border-red-800";
  }

  return (
    <div className="relative inline-block mx-1 my-3 align-top">
      <button
        onClick={() => setShowPopover(!showPopover)}
        onBlur={() => setTimeout(() => setShowPopover(false), 200)}
        className={`flex items-end px-2 pt-5 pb-1 rounded-md border transition-colors cursor-pointer font-medium group ${colorClass} ${borderColorClass}`}
      >
        {wordData.syllables ? (
          wordData.syllables.map((syl, idx) => {
            const isStressError = syl.expectedStress !== syl.actualStress;
            const isToneError = syl.expectedTone !== syl.actualTone && syl.expectedTone !== 'level';
            
            return (
              <div key={idx} className="flex flex-col items-center mx-[1px] relative">
                <div className="absolute -top-5 left-0 right-0 flex justify-center items-center h-4">
                  {syl.expectedTone !== 'level' && (
                    <span className={`text-lg leading-none ${isToneError ? 'text-red-500 dark:text-red-400 font-bold' : 'text-indigo-600 dark:text-indigo-400 opacity-60 group-hover:opacity-100'}`}>
                      {getIntonationSymbol(syl.expectedTone)}
                    </span>
                  )}
                </div>
                <span className={`
                  ${syl.expectedStress ? 'font-bold border-b-2 border-indigo-400 dark:border-indigo-500' : 'font-normal'}
                  ${isStressError ? 'text-red-700 dark:text-red-400 decoration-wavy underline' : ''}
                `}>
                  {syl.text}
                </span>
              </div>
            );
          })
        ) : (
          <span>{wordData.word}</span>
        )}
      </button>
      
      {showPopover && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 bg-slate-800 dark:bg-slate-700 text-white text-xs rounded-lg py-3 px-4 shadow-xl z-20">
          <div className="flex justify-between items-center mb-2 border-b border-slate-600 pb-1">
            <span className="font-bold capitalize flex items-center gap-2">
              {wordData.status === 'correct' ? <CheckCircle size={14} className="text-green-400"/> : <AlertCircle size={14} className="text-red-400"/>}
              {wordData.word}
            </span>
          </div>
          
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <div>
              <span className="block text-slate-400 text-[10px] uppercase tracking-wider">Expected</span>
              <span className="font-mono text-base text-green-400">/{wordData.expectedPhoneme}/</span>
            </div>
            <div>
              <span className="block text-slate-400 text-[10px] uppercase tracking-wider">Actual</span>
              <span className={`font-mono text-base ${wordData.status === 'correct' ? 'text-green-400' : 'text-red-400'}`}>
                /{wordData.actualPhoneme}/
              </span>
            </div>
          </div>

          {wordData.syllables?.some(s => s.expectedTone !== s.actualTone || s.expectedStress !== s.actualStress) && (
            <div className="mt-3 border-t border-slate-600 pt-2">
              <span className="block text-slate-400 text-[10px] uppercase tracking-wider mb-1">Detected Mismatches</span>
              {wordData.syllables.map((s, i) => (
                (s.expectedTone !== s.actualTone || s.expectedStress !== s.actualStress) && (
                  <div key={i} className="text-[11px] text-slate-300 mb-1">
                     <span className="font-bold text-white">{s.text}</span>: 
                     {s.expectedStress !== s.actualStress && (
                       <span> Stress {s.actualStress ? 'added' : 'missed'}.</span>
                     )}
                     {s.expectedTone !== s.actualTone && (
                       <span> Tone {getIntonationSymbol(s.actualTone)} vs exp {getIntonationSymbol(s.expectedTone)}.</span>
                     )}
                  </div>
                )
              ))}
            </div>
          )}

          {wordData.explanation && (
            <div className="mt-2 text-slate-300 italic border-t border-slate-600 pt-2">
              "{wordData.explanation}"
            </div>
          )}
          
          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-slate-800 dark:bg-slate-700"></div>
        </div>
      )}
    </div>
  );
};

const EvaluationResultView: React.FC<EvaluationResultViewProps> = ({ result, audioUrl, previousResult, history = [], onReset, targetLanguage }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if(audioUrl) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlaying(false);
    }
    return () => {
      if(audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Scores */}
      <div className="flex flex-col space-y-4">
        {targetLanguage && (
           <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-sm font-medium">
              <Globe size={16} />
              Evaluating for: <span className="text-indigo-600 dark:text-indigo-400">{targetLanguage}</span>
           </div>
        )}
        <div className="grid grid-cols-3 gap-4">
          <ScoreCard 
            title="Pronunciation" 
            score={result.pronunciationScore} 
            color="text-indigo-500 dark:text-indigo-400" 
            previousScore={previousResult?.pronunciationScore}
          />
          <ScoreCard 
            title="Fluency" 
            score={result.fluencyScore} 
            color="text-purple-500 dark:text-purple-400"
            previousScore={previousResult?.fluencyScore}
          />
          <ScoreCard 
            title="Intonation" 
            score={result.intonationScore} 
            color="text-pink-500 dark:text-pink-400"
            previousScore={previousResult?.intonationScore}
          />
        </div>
      </div>

      {/* Audio Player */}
      {audioUrl && (
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-4">
            <button 
              onClick={togglePlay}
              className="w-12 h-12 bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/40 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-full flex items-center justify-center transition-colors"
            >
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
            </button>
            <div>
               <h4 className="text-sm font-bold text-slate-800 dark:text-white">Your Recording</h4>
               <p className="text-xs text-slate-500 dark:text-slate-400">Listen while reviewing feedback</p>
            </div>
          </div>
        </div>
      )}

      {/* History Accordion */}
      {history.length > 0 && (
         <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
           <button 
             onClick={() => setShowHistory(!showHistory)}
             className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors text-left"
           >
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-semibold">
                <Clock size={18} />
                <span>Previous Attempts ({history.length})</span>
              </div>
              {showHistory ? <ChevronUp size={18} className="text-slate-500" /> : <ChevronDown size={18} className="text-slate-500" />}
           </button>
           {showHistory && (
             <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {history.map((h, idx) => (
                  <div key={idx} className="p-4 flex items-center justify-between text-sm">
                     <span className="text-slate-500 dark:text-slate-400">Attempt #{idx + 1}</span>
                     <div className="flex gap-3">
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">P: {h.pronunciationScore}</span>
                        <span className="font-medium text-purple-600 dark:text-purple-400">F: {h.fluencyScore}</span>
                        <span className="font-medium text-pink-600 dark:text-pink-400">I: {h.intonationScore}</span>
                     </div>
                  </div>
                ))}
             </div>
           )}
         </div>
      )}

      {/* Detailed Breakdown */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <Info size={20} className="text-indigo-600 dark:text-indigo-400" />
            Analysis Breakdown
          </h3>
          
          <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg">
             <div className="flex items-center gap-1">
               <span className="font-bold text-slate-900 dark:text-slate-200">Bold</span> = Stressed/High Pitch
             </div>
             <div className="flex items-center gap-1">
               <span className="text-indigo-600 dark:text-indigo-400 text-base">➚</span> = Tone/Pitch
             </div>
             <div className="flex items-center gap-1">
               <span className="text-red-500 dark:text-red-400 font-bold text-base">➚</span> = Error
             </div>
          </div>
        </div>
        
        <div className="mb-6 text-slate-600 dark:text-slate-300 text-sm leading-relaxed bg-slate-50 dark:bg-slate-900/30 p-4 rounded-lg border border-slate-100 dark:border-slate-700">
          {result.feedback}
        </div>

        <div className="flex flex-wrap items-end leading-loose">
          {result.wordBreakdown.map((word, idx) => (
            <WordBadge key={idx} wordData={word} />
          ))}
        </div>

        <div className="mt-6 flex gap-4 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-700 pt-4">
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-100 border border-green-200 dark:bg-green-900/50 dark:border-green-800 rounded"></div> Correct</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-yellow-100 border border-yellow-200 dark:bg-yellow-900/50 dark:border-yellow-800 rounded"></div> Inaccurate</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-100 border border-red-200 dark:bg-red-900/50 dark:border-red-800 rounded"></div> Mispronounced</div>
        </div>
      </div>

      <div className="flex justify-center pb-8">
        <button 
          onClick={onReset}
          className="bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold py-3 px-8 rounded-full transition-all shadow-lg hover:shadow-xl active:scale-95"
        >
          Practice Again
        </button>
      </div>
    </div>
  );
};

export default EvaluationResultView;