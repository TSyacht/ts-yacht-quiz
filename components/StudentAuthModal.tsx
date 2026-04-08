
import React, { useState } from 'react';
import { X, LogIn, UserPlus, Eye, EyeOff } from 'lucide-react';
import * as Storage from '../services/storage';
import { StudentUser } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: StudentUser) => void;
}

const StudentAuthModal: React.FC<Props> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  
  // Login State
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register State
  const [regUsername, setRegUsername] = useState(''); // This acts as Phone
  const [regPassword, setRegPassword] = useState('');
  const [regName, setRegName] = useState('');
  
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    
    const result = Storage.loginStudent(loginUsername, loginPassword);
    if (result.success && result.user) {
      onLoginSuccess(result.user);
      onClose();
      // Reset
      setLoginUsername('');
      setLoginPassword('');
    } else {
      setLoginError(result.message);
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    // 1. Name Validation
    if (!regName.trim()) {
      setRegError('請輸入姓名');
      return;
    }

    // 2. Account (Phone) Validation: Must be 10 digits
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(regUsername)) {
      setRegError('帳號（手機號碼）格式錯誤，請輸入 10 位數字');
      return;
    }

    // 3. Password Validation: Must be 6 digits
    if (regPassword.length !== 6) {
      setRegError('密碼需為 6 位數');
      return;
    }

    const newUser: StudentUser = {
      username: regUsername,
      password: regPassword,
      name: regName,
      phone: regUsername // Username acts as phone
    };

    const result = Storage.registerStudent(newUser);
    if (result.success) {
      setRegSuccess(result.message);
      // Optional: Auto switch to login after delay
      setTimeout(() => {
        setActiveTab('login');
        setLoginUsername(regUsername);
        setRegSuccess('');
        setRegUsername('');
        setRegPassword('');
        setRegName('');
      }, 1500);
    } else {
      setRegError(result.message);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm transition-all animate-fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative transform transition-all scale-100">
        
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors z-10"
        >
          <X size={20} />
        </button>

        {/* Tabs */}
        <div className="flex border-b border-slate-100">
          <button 
            className={`flex-1 py-4 text-center font-bold text-sm transition-colors ${activeTab === 'login' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'bg-slate-50 text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('login')}
          >
            學員登入
          </button>
          <button 
            className={`flex-1 py-4 text-center font-bold text-sm transition-colors ${activeTab === 'register' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'bg-slate-50 text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('register')}
          >
            註冊帳號
          </button>
        </div>

        <div className="p-8">
          {activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">歡迎回來</h2>
                <p className="text-slate-500 text-sm mt-1">請登入以開始您的測驗</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">帳號</label>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="請輸入手機號碼"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">密碼</label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none pr-10"
                    placeholder="請輸入密碼"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="text-red-500 text-sm font-medium bg-red-50 p-3 rounded-lg">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-md mt-2"
              >
                <LogIn size={18} /> 登入
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">建立新帳號</h2>
                <p className="text-slate-500 text-sm mt-1">請填寫正確資訊以便紀錄成績</p>
              </div>

              {/* Field 1: Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">姓名</label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="請輸入姓名"
                />
                <p className="text-xs text-slate-400 mt-1">結算成積時會出現您的姓名</p>
              </div>

              {/* Field 2: Account (Phone) */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">帳號</label>
                <input
                  type="text"
                  value={regUsername}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    if (val.length <= 10) setRegUsername(val);
                  }}
                  maxLength={10}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="請輸入手機號碼"
                />
                 <p className="text-xs text-slate-400 mt-1">請輸入您的手機號碼共 10 位數</p>
              </div>

              {/* Field 3: Password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">密碼</label>
                <div className="relative">
                  <input
                    type={showRegPassword ? "text" : "password"}
                    value={regPassword}
                    onChange={(e) => {
                         if (e.target.value.length <= 6) setRegPassword(e.target.value);
                    }}
                    maxLength={6}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none pr-10"
                    placeholder="請輸入 6 位數密碼"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showRegPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-1">請輸入 6 位數密碼</p>
              </div>

              {regError && (
                <div className="text-red-500 text-sm font-medium bg-red-50 p-3 rounded-lg">
                  {regError}
                </div>
              )}
              {regSuccess && (
                <div className="text-green-600 text-sm font-medium bg-green-50 p-3 rounded-lg">
                  {regSuccess}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-[#C5A059] text-white font-bold rounded-lg hover:bg-[#B08D45] transition-all flex items-center justify-center gap-2 shadow-md mt-2"
              >
                <UserPlus size={18} /> 註冊並提交
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentAuthModal;
