import React from 'react';
import { Anchor, Image as ImageIcon } from 'lucide-react';
import { HomepageConfig } from '../types';
import { getQuizImageUrl } from '../services/supabase';

interface Props {
  onStart: () => void;
  onStartImageQuiz: () => void;
  config: HomepageConfig;
}

const StartScreen: React.FC<Props> = ({ onStart, onStartImageQuiz, config }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] bg-gradient-to-b from-slate-50 to-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center animate-fade-in">
      
      {/* 標題區塊 */}
      <div className="flex flex-col items-center w-full max-w-4xl mb-16 mt-10">
        
        {/* Logic: Render HTML if enabled, otherwise render Image (Original Logo) */}
        {config.useHtmlLogo && config.logoHtml ? (
          <div 
            dangerouslySetInnerHTML={{ __html: config.logoHtml }}
            className="mb-24 animate-fade-in flex items-center justify-center w-full overflow-visible"
            style={{ height: `${config.logoHeight || 230}px` }}
          />
        ) : (
          <img 
            src={getQuizImageUrl(config.logoUrl)} 
            alt="Logo" 
            style={{ height: `${config.logoHeight || 230}px` }}
            className="w-auto object-contain mb-24 animate-fade-in" 
          />
        )}

        {/* 文字區塊獨立容器，增加頂部間距與 Z-index */}
        <div className="space-y-4 mt-8 w-full px-4 relative z-10">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-800 tracking-wide break-words">
            {config.title}
          </h1>
          <h2 className="text-lg md:text-xl font-medium text-slate-600 tracking-wider break-words">
            {config.subtitle}
          </h2>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={onStart}
          className="group relative inline-flex items-center justify-center px-12 py-4 text-lg font-bold text-white transition-all duration-200 bg-[#C5A059] rounded-full hover:bg-[#B08D45] hover:shadow-lg hover:-translate-y-1 focus:outline-none focus:ring-4 focus:ring-[#E8DCC0]"
        >
          <span className="mr-2">{config.startButtonText}</span>
          <Anchor className="w-5 h-5 transition-transform group-hover:rotate-45" />
        </button>

        <button
          onClick={onStartImageQuiz}
          className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-slate-600 transition-all duration-200 bg-slate-200 rounded-full hover:bg-slate-300 hover:shadow-lg hover:-translate-y-1 focus:outline-none focus:ring-4 focus:ring-slate-100"
        >
          <span className="mr-2">測驗含圖題目</span>
          <ImageIcon className="w-5 h-5 transition-transform group-hover:scale-110" />
        </button>
      </div>

      <div className="mt-12 text-sm text-slate-400">
        {config.instructionText}
      </div>
    </div>
  );
};

export default StartScreen;
