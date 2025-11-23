import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import PracticeMode from './components/PracticeMode';
import { AppState, PracticeSession } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppState>(AppState.PRACTICE);
  const [reviewSession, setReviewSession] = useState<PracticeSession | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' ||
        (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const handleViewSession = (session: PracticeSession) => {
    setReviewSession(session);
    setActiveTab(AppState.PRACTICE);
  };

  const handleTabChange = (tab: AppState) => {
    if (tab === AppState.PRACTICE) {
      // If manually clicking Practice, clear review mode to start fresh
      setReviewSession(null);
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 transition-colors duration-200">
      <Header 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
      />
      
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === AppState.DASHBOARD ? (
          <Dashboard onViewSession={handleViewSession} />
        ) : (
          <PracticeMode 
            key={reviewSession?.id || 'new'} 
            initialSession={reviewSession} 
            isDarkMode={isDarkMode}
          />
        )}
      </main>
    </div>
  );
};

export default App;