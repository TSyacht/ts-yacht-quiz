
import React, { useState } from 'react';
import { Question } from '../types';
import { AlertCircle, CheckCircle2, RotateCcw, Home, XCircle, User, Award } from 'lucide-react';
import { getQuizImageUrl } from '../services/supabase';

interface Props {
  questions: Question[];
  answers: Record<number, 'A' | 'B' | 'C' | 'D'>;
  onRestart: () => void;
  onHome: () => void;
  studentName?: string;
}

const ResultScreen: React.FC<Props> = ({ questions, answers, onRestart, onHome, studentName }) => {
  const [showDetails, setShowDetails] = useState(false);

  // Calculate score
  let correctCount = 0;
  questions.forEach(q => {
    if (answers[q.question_id] === q.correct_answer) {
      correctCount++;
    }
  });

  const total = questions.length;
  const score = Math.round((correctCount / total) * 100);
  const isPassed = score >= 75; // Assuming 75 is passing

  return (
    <div className="max-w-4xl mx-auto w-full pb-10">
      {/* Score Card */}
      <div className={`
        text-center p-8 md:p-12 rounded-[2.5rem] shadow-xl mb-8 border-4 relative overflow-hidden
        ${isPassed ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}
      `}>
        {/* Student Name Verification Header - Enhanced for "Ceremonial" feel */}
        {studentName && (
           <div className="flex flex-col items-center justify-center gap-3 mb-10 animate-fade-in bg-white/80 p-6 md:p-8 rounded-[2rem] border-2 border-white shadow-lg backdrop-blur-md">
              <div className="flex items-center gap-2 text-blue-600 mb-1">
                <Award size={20} className="animate-pulse" />
                <span className="text-sm font-black uppercase tracking-[0.2em]">測驗成績證明</span>
                <Award size={20} className="animate-pulse" />
              </div>
              <div className="h-px w-16 bg-blue-200 mb-2"></div>
              <div className="text-4xl md:text-5xl font-black text-slate-800 tracking-tight drop-shadow-sm">
                  {studentName}
              </div>
              <p className="text-slate-400 text-xs font-bold mt-2 tracking-widest uppercase">
                Official Yacht Knowledge Assessment
              </p>
           </div>
        )}

        <div className="mb-4 mt-2">
          {isPassed ? (
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <CheckCircle2 size={40} />
            </div>
          ) : (
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={40} />
            </div>
          )}
        </div>
        
        <h2 className="text-3xl font-bold text-slate-800 mb-2">
          {isPassed ? '恭喜通過測驗！' : '再接再厲！'}
        </h2>
        <div className="text-6xl font-black mb-4 tracking-tighter">
          <span className={isPassed ? 'text-green-600' : 'text-red-600'}>{score}</span>
          <span className="text-2xl text-slate-400 font-medium">分</span>
        </div>
        <p className="text-slate-600 mb-6 font-medium">
          答對 <span className="text-slate-900 font-bold">{correctCount}</span> 題 / 共 {total} 題
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => setShowDetails(!showDetails)}
            className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition-colors"
          >
            {showDetails ? '隱藏詳解' : '查看詳解'}
          </button>
          <button 
            onClick={onRestart}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md flex items-center justify-center gap-2"
          >
            <RotateCcw size={18} /> 重新測驗
          </button>
        </div>
      </div>

      {/* Detailed Review */}
      {showDetails && (
        <div className="space-y-6 animate-fade-in">
          {questions.map((q, idx) => {
            const userAnswer = answers[q.question_id];
            const isCorrect = userAnswer === q.correct_answer;

            return (
              <div 
                key={q.question_id} 
                className={`p-6 rounded-xl border bg-white shadow-sm ${!isCorrect ? 'border-red-200 bg-red-50/10' : 'border-slate-100'}`}
              >
                <div className="flex gap-4">
                  <div className="flex-shrink-0 mt-1">
                    {isCorrect ? (
                      <CheckCircle2 className="text-green-500" />
                    ) : (
                      <XCircle className="text-red-500" />
                    )}
                  </div>
                  <div className="flex-grow">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-bold text-slate-400">第 {idx + 1} 題</span>
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {q.category}
                      </span>
                    </div>
                    <p className="text-lg text-slate-800 font-medium mb-4">{q.question_text}</p>
                    
                    {q.image_url && (
                      <img src={getQuizImageUrl(q.image_url)} alt="Reference" className="mb-4 max-h-48 object-contain rounded-lg border" />
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(['A', 'B', 'C', 'D'] as const).map(opt => {
                        const isSelected = userAnswer === opt;
                        const isTheCorrectAnswer = q.correct_answer === opt;
                        
                        let styleClass = "border-slate-200 bg-white text-slate-500";
                        if (isTheCorrectAnswer) {
                          styleClass = "border-green-500 bg-green-50 text-green-700 font-medium";
                        } else if (isSelected && !isCorrect) {
                          styleClass = "border-red-500 bg-red-50 text-red-700";
                        }

                        return (
                          <div key={opt} className={`px-4 py-3 border rounded-lg flex items-center ${styleClass}`}>
                             <span className="w-6 h-6 rounded-full border flex items-center justify-center mr-3 text-xs flex-shrink-0 bg-white/50 border-current">
                                {opt}
                             </span>
                             {q.options[opt]}
                             {isTheCorrectAnswer && <CheckCircle2 size={16} className="ml-auto text-green-600" />}
                             {isSelected && !isCorrect && <XCircle size={16} className="ml-auto text-red-600" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ResultScreen;
