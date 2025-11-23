import React from 'react';
import { Mic2, Moon, Sun } from 'lucide-react';
import { AppState } from '../types';

interface HeaderProps {
  activeTab: AppState;
  onTabChange: (tab: AppState) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange, isDarkMode, onToggleTheme }) => {
  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-50 transition-colors duration-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-sm">
              <Mic2 size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">LinguaFlow AI</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <nav className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => onTabChange(AppState.PRACTICE)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                  activeTab === AppState.PRACTICE 
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                Practice
              </button>
              <button
                onClick={() => onTabChange(AppState.DASHBOARD)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                  activeTab === AppState.DASHBOARD 
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                Dashboard
              </button>
            </nav>

            <button
              onClick={onToggleTheme}
              className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;