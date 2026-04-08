
import React, { useState, useEffect } from 'react';
import { Question } from '../types';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import { getQuizImageUrl } from '../services/supabase';

interface Props {
  questions: Question[];
  onComplete: (answers: Record<number, 'A' | 'B' | 'C' | 'D'>) => void;
}

const QuizScreen: React.FC<Props> = ({ questions, onComplete }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});

  const currentQuestion = questions[currentIdx];
  const progress = ((currentIdx + 1) / questions.length) * 100;

  // Check if the current question has an answer selected
  const hasAnswered = !!answers[currentQuestion.question_id];

  const handleOptionSelect = (opt: 'A' | 'B' | 'C' | 'D') => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.question_id]: opt
    }));
  };

  const isLastQuestion = currentIdx === questions.length - 1;

  // Scroll to top when question changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentIdx]);

  return (
    <div className="max-w-3xl mx-auto w-full">
      {/* Progress Header */}
      <div className="bg-white sticky top-0 z-10 shadow-sm p-4 rounded-b-xl mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="font-bold text-blue-900 text-lg">
            第 {currentIdx + 1} 題 <span className="text-slate-400 text-sm">/ 共 {questions.length} 題</span>
          </span>
          <span className="text-sm font-medium px-3 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-100">
            {currentQuestion.category}
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5">
          <div 
            className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-out" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200 mb-20 md:mb-8">
        <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-6 leading-relaxed">
          {currentQuestion.question_text}
        </h2>

        {currentQuestion.image_url && (
          <div className="mb-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <img 
              src={getQuizImageUrl(currentQuestion.image_url)} 
              alt="Question Reference" 
              className="w-full h-auto max-h-[400px] object-contain mx-auto"
            />
          </div>
        )}

        <div className="space-y-3">
          {(['A', 'B', 'C', 'D'] as const).map((opt) => (
            <label 
              key={opt}
              className={`
                flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 select-none
                ${answers[currentQuestion.question_id] === opt 
                  ? 'border-blue-500 bg-blue-50 shadow-md ring-1 ring-blue-500' 
                  : 'border-slate-100 hover:border-blue-200 hover:bg-slate-50'}
              `}
            >
              <input 
                type="radio" 
                name={`q-${currentQuestion.question_id}`} 
                value={opt}
                checked={answers[currentQuestion.question_id] === opt}
                onChange={() => handleOptionSelect(opt)}
                className="hidden"
              />
              <div className={`
                w-8 h-8 rounded-full flex items-center justify-center mr-4 text-sm font-bold border flex-shrink-0
                ${answers[currentQuestion.question_id] === opt
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white border-slate-300 text-slate-500'}
              `}>
                {opt}
              </div>
              <span className={`text-lg ${answers[currentQuestion.question_id] === opt ? 'text-blue-900 font-medium' : 'text-slate-700'}`}>
                {currentQuestion.options[opt]}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Navigation Footer (Sticky Mobile) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 md:relative md:bg-transparent md:border-0 md:p-0">
        <div className="max-w-3xl mx-auto flex justify-between gap-4">
          <button
            onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
            disabled={currentIdx === 0}
            className="flex-1 flex items-center justify-center px-4 py-3 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <ChevronLeft size={20} className="mr-1" /> 上一題
          </button>

          {isLastQuestion ? (
            <button
              onClick={() => onComplete(answers)}
              disabled={!hasAnswered}
              className={`flex-[2] flex items-center justify-center px-4 py-3 rounded-lg font-bold shadow-lg transition-all
                ${hasAnswered 
                  ? 'bg-green-600 text-white hover:bg-green-700 shadow-green-200' 
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'}
              `}
            >
              <CheckCircle size={20} className="mr-2" /> 提交與查看結果
            </button>
          ) : (
            <button
              onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
              disabled={!hasAnswered}
              className={`flex-[2] flex items-center justify-center px-4 py-3 rounded-lg font-bold shadow-lg transition-all
                ${hasAnswered 
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200' 
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'}
              `}
            >
              下一題 <ChevronRight size={20} className="ml-1" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizScreen;
