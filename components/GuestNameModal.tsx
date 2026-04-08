
import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (name: string) => void;
}

const GuestNameModal: React.FC<Props> = ({ isOpen, onClose, onConfirm }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('請告訴我們您的稱呼喔！');
      return;
    }
    onConfirm(name.trim());
    setName('');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all animate-scale-in">
        <div className="p-6 md:p-8">
          <div className="flex justify-end items-center mb-2">
            <button 
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <h3 className="text-2xl font-bold text-slate-800 mb-2">開始測驗</h3>
          <p className="text-slate-500 mb-8">請輸入您的稱呼，我們將為您產生成績單</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">您的姓名 / 稱呼</label>
              <div className="relative">
                <input
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="例如：王小明"
                  className={`w-full pl-4 pr-4 py-4 bg-slate-50 border-2 rounded-2xl outline-none transition-all text-lg font-medium
                    ${error ? 'border-red-200 focus:border-red-500' : 'border-slate-100 focus:border-blue-500 focus:bg-white'}
                  `}
                />
              </div>
              {error && (
                <p className="mt-2 text-sm font-medium text-red-500 ml-1 animate-shake">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-lg"
            >
              進入測驗
              <ArrowRight size={20} />
            </button>
          </form>
        </div>
        
        <div className="bg-slate-50 p-4 text-center border-t border-slate-100">
          <p className="text-xs text-slate-400 font-medium tracking-wider uppercase">
            Official Yacht Quiz System
          </p>
        </div>
      </div>
    </div>
  );
};

export default GuestNameModal;
