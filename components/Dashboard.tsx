import React, { useEffect, useState } from 'react';
import { getDailyPracticeStats, getSessions, getMotherTongue, saveMotherTongue, deleteSession } from '../services/storageService';
import { PracticeSession, LANGUAGES } from '../types';
import { Clock, Award, Activity, Flower2, ChevronLeft, ChevronRight, Trash2, Eye, Globe } from 'lucide-react';

interface DashboardProps {
  onViewSession?: (session: PracticeSession) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onViewSession }) => {
  const [stats, setStats] = useState<Map<string, number>>(new Map());
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [sessionsCount, setSessionsCount] = useState(0);
  const [avgScore, setAvgScore] = useState(0);
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [allSessions, setAllSessions] = useState<PracticeSession[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  
  const [motherTongue, setMotherTongue] = useState<string>(getMotherTongue());

  const loadData = () => {
    // Load stats
    const rawStats = getDailyPracticeStats();
    const statsMap = new Map<string, number>();
    rawStats.forEach(s => statsMap.set(s.date, s.minutes));
    setStats(statsMap);

    // Load Totals & Sessions
    const sessions = getSessions();
    // Sort by date desc
    sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setAllSessions(sessions);
    setSessionsCount(sessions.length);
    const totalSecs = sessions.reduce((acc, curr) => acc + curr.durationSeconds, 0);
    setTotalMinutes(Math.round(totalSecs / 60));

    if (sessions.length > 0) {
      const totalScore = sessions.reduce((acc, curr) => {
        const r = curr.result;
        if (r) {
          return acc + ((r.pronunciationScore + r.fluencyScore + r.intonationScore) / 3);
        }
        return acc;
      }, 0);
      setAvgScore(Math.round(totalScore / sessions.length));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMotherTongueChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const lang = e.target.value;
    setMotherTongue(lang);
    saveMotherTongue(lang);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this practice record?")) {
      await deleteSession(id);
      loadData(); // Refresh UI
    }
  };

  // Calendar Helpers
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    
    const days = [];
    const monthNames = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    // Header
    const header = (
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
          {monthNames[month]} {year}
        </h3>
        <div className="flex gap-2">
          <button 
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <button 
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    );

    // Weekdays
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
      <div key={d} className="text-center text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider py-2">
        {d}
      </div>
    ));

    // Days
    const calendarGrid = [];
    
    for (let i = 0; i < firstDay; i++) {
      calendarGrid.push(<div key={`empty-${i}`} className="h-24 bg-slate-50/50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-lg m-1 transition-colors"></div>);
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const minutes = stats.get(dateStr) || 0;
      const isToday = new Date().toDateString() === new Date(year, month, i).toDateString();
      const isSelected = selectedDate === dateStr;

      calendarGrid.push(
        <button 
          key={i} 
          onClick={() => setSelectedDate(isSelected ? null : dateStr)}
          className={`relative h-24 border rounded-lg m-1 p-2 flex flex-col items-center justify-between transition-all hover:shadow-md group text-left w-full
            ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-800 z-10' : ''}
            ${isToday ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/30 dark:bg-indigo-900/20' : 'border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800'}
          `}
        >
          <span className={`text-sm font-medium ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}>{i}</span>
          
          {minutes > 0 ? (
            <div className="group relative">
              <Flower2 className="text-pink-400 dark:text-pink-500 w-8 h-8 animate-in zoom-in duration-300" fill="currentColor" fillOpacity={0.2} />
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 dark:bg-slate-700 text-white text-xs py-1 px-2 rounded whitespace-nowrap pointer-events-none z-10">
                {minutes.toFixed(1)} mins
              </div>
            </div>
          ) : (
             <div className="w-8 h-8"></div> 
          )}
        </button>
      );
    }

    return (
      <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm transition-colors duration-200">
        {header}
        <div className="grid grid-cols-7 gap-1">
          {weekDays}
          {calendarGrid}
        </div>
      </div>
    );
  };

  const filteredSessions = selectedDate 
    ? allSessions.filter(s => s.date.startsWith(selectedDate))
    : allSessions;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center space-x-4 transition-colors">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Total Practice</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white">{totalMinutes} <span className="text-sm font-normal text-slate-400 dark:text-slate-500">mins</span></h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center space-x-4 transition-colors">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Activity size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Sessions Completed</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white">{sessionsCount}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center space-x-4 transition-colors">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl text-emerald-600 dark:text-emerald-400">
            <Award size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Avg. Score</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white">{avgScore} <span className="text-sm font-normal text-slate-400 dark:text-slate-500">/ 100</span></h3>
          </div>
        </div>
      </div>

      {/* Settings Section */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm transition-colors">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-lg"><Globe size={20}/></div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">Your Native Language</h3>
        </div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Mother Tongue (for customized tips)</label>
        <select 
          value={motherTongue}
          onChange={handleMotherTongueChange}
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-white transition-colors"
        >
          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {/* Calendar */}
      {renderCalendar()}

      {/* Practice History List */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm transition-colors">
        <div className="flex items-center justify-between mb-6">
           <h3 className="text-lg font-bold text-slate-800 dark:text-white">
             {selectedDate ? `Practice History: ${selectedDate}` : 'Recent Practice History'}
           </h3>
           {selectedDate && (
             <button onClick={() => setSelectedDate(null)} className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline">View All</button>
           )}
        </div>

        {filteredSessions.length === 0 ? (
          <div className="text-center py-12 text-slate-400 dark:text-slate-500">
            <p>No practice sessions found for this period.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSessions.map((session) => (
              <div key={session.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/30 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-700 transition-colors gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded">{session.script.difficulty}</span>
                    {session.script.targetLanguage && (
                      <span className="text-xs font-bold px-2 py-0.5 bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 rounded">{session.script.targetLanguage}</span>
                    )}
                    <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(session.date).toLocaleString()}</span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 font-medium truncate max-w-lg">{session.script.text}</p>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="flex gap-4 text-sm">
                    <div className="flex flex-col items-center">
                      <span className="text-slate-400 dark:text-slate-500 text-xs">Pron</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{session.result.pronunciationScore}</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-slate-400 dark:text-slate-500 text-xs">Flu</span>
                      <span className="font-bold text-purple-600 dark:text-purple-400">{session.result.fluencyScore}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 pl-4 border-l border-slate-200 dark:border-slate-600">
                    <button 
                      onClick={() => onViewSession && onViewSession(session)}
                      className="p-2 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-full transition-colors" 
                      title="View Analysis"
                    >
                      <Eye size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(session.id)}
                      className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-full transition-colors" 
                      title="Delete Session"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;