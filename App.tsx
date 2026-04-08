
import React, { useState, useEffect } from 'react';
import StartScreen from './components/StartScreen';
import QuizScreen from './components/QuizScreen';
import ResultScreen from './components/ResultScreen';
import AdminDashboard from './components/AdminDashboard';
import LoginModal from './components/LoginModal';
import StudentAuthModal from './components/StudentAuthModal';
import GuestNameModal from './components/GuestNameModal';
import { Question, HomepageConfig, StudentUser } from './types';
import * as Storage from './services/storage';
import { getQuizImageUrl, fetchLatestQuizData } from './services/supabase';
import { Settings, LogOut, Home, UserCircle, LogIn } from 'lucide-react';

type ViewState = 'home' | 'quiz' | 'result' | 'admin';

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  
  // Admin Login State
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  
  // Student Login State
  const [isStudentAuthOpen, setIsStudentAuthOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<StudentUser | null>(null);
  
  // Guest Name State
  const [isGuestNameModalOpen, setIsGuestNameModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [isImageOnlyMode, setIsImageOnlyMode] = useState(false);

  // App-wide Config State
  const [appConfig, setAppConfig] = useState<HomepageConfig>(Storage.getHomepageConfig());

  useEffect(() => {
    // Check for existing session
    const sessionUser = Storage.getCurrentUser();
    if (sessionUser) {
      setCurrentUser(sessionUser);
    }

    // Fetch remote data on boot
    const loadRemoteData = async () => {
      try {
        console.log('正在從 Supabase 獲取最新數據...');
        const fullData = await fetchLatestQuizData();
        if (fullData) {
          if (fullData.config) {
            Storage.saveHomepageConfig(fullData.config);
            setAppConfig(fullData.config);
          }
          if (fullData.questions) {
            console.log(`從雲端獲取到 ${fullData.questions.length} 題，正在儲存至本地...`);
            Storage.saveAllQuestions(fullData.questions);
            
            // 驗證本地儲存是否成功
            const savedQuestions = Storage.getQuestions();
            console.log(`本地儲存驗證：目前共有 ${savedQuestions.length} 題`);
            
            if (savedQuestions.length < fullData.questions.length) {
              console.warn('警告：本地儲存數量少於雲端數量，可能是瀏覽器空間不足。');
            }
          }
        }
      } catch (error) {
        console.error('Error loading remote data:', error);
      }
    };
    loadRemoteData();
  }, []);

  // Refresh config when switching views or explicitly called
  const refreshConfig = () => {
    setAppConfig(Storage.getHomepageConfig());
  };

  const startQuiz = () => {
    setIsImageOnlyMode(false);
    // Instead of checking login, open name input modal
    setIsGuestNameModalOpen(true);
  };

  const startImageQuiz = () => {
    setIsImageOnlyMode(true);
    setIsGuestNameModalOpen(true);
  };

  const handleNameConfirm = (name: string) => {
    setGuestName(name);
    setIsGuestNameModalOpen(false);
    
    let questions: Question[] = [];
    
    if (isImageOnlyMode) {
      // Filter only questions with images
      const allQuestions = Storage.getQuestions();
      
      // 更加寬鬆且強健的過濾邏輯
      const imageQuestions = allQuestions.filter(q => {
        // 1. 檢查多個可能的欄位名稱 (不分大小寫)
        const possibleFields = [
          'image_url', 'image', 'img', 'img_url', 'imageUrl', 
          'image_path', 'imagePath', 'pic', 'picture', 'photo',
          'attachment', 'file'
        ];
        let foundUrl = '';
        
        // 取得該物件的所有鍵名
        const keys = Object.keys(q);
        
        for (const field of possibleFields) {
          // 尋找不分大小寫匹配的鍵名
          const matchingKey = keys.find(k => k.toLowerCase() === field.toLowerCase());
          if (matchingKey) {
            const val = (q as any)[matchingKey];
            if (val) {
              const trimmed = String(val).trim();
              const invalidValues = ['', 'null', 'undefined', 'none', 'false', 'n/a'];
              if (!invalidValues.includes(trimmed.toLowerCase())) {
                foundUrl = trimmed;
                break;
              }
            }
          }
        }
        
        // 如果找到有效的 URL，確保它被賦值給 image_url 以便後續渲染
        if (foundUrl && !q.image_url) {
          q.image_url = foundUrl;
        }
        
        return foundUrl.length > 0;
      });
      
      console.log(`[Image Quiz Debug] 總題數: ${allQuestions.length}, 偵測到含圖題目: ${imageQuestions.length}`);
      if (imageQuestions.length > 0) {
        console.log(`[Image Quiz Debug] 第一題圖片範例: ${imageQuestions[0].image_url}`);
      }
      
      // Shuffle all image questions
      for (let i = imageQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [imageQuestions[i], imageQuestions[j]] = [imageQuestions[j], imageQuestions[i]];
      }
      
      // 取消 50 題限制，確保所有含圖題目（如 56 題）都能出現
      questions = imageQuestions;
      
      if (questions.length === 0) {
        alert("目前題庫中沒有含圖題目喔！ (本地偵測到 0 題)");
        setView('home');
        return;
      }
    } else {
      questions = Storage.getRandomQuizQuestions(50);
    }

    setQuizQuestions(questions);
    setView('quiz');
    setUserAnswers({});
  };

  const handleQuizComplete = (answers: Record<number, 'A' | 'B' | 'C' | 'D'>) => {
    setUserAnswers(answers);
    setView('result');
  };

  const goHome = () => {
    setView('home');
  };

  const handleAdminClick = () => {
    setIsAdminLoginOpen(true);
  };

  const handleAdminLoginSuccess = () => {
    setIsAdminLoginOpen(false);
    setView('admin');
  };

  const handleStudentLoginSuccess = (user: StudentUser) => {
    setCurrentUser(user);
    // If the user was on home page and just logged in, we could potentially auto-start quiz, 
    // but usually it's better to let them click start again or just stay on home.
    // However, if the modal was opened via "Start Quiz" click, the user might expect it to start.
    // For now, we just close the modal and update state.
  };

  const handleStudentLogout = () => {
    Storage.logoutStudent();
    setCurrentUser(null);
    goHome();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 relative">
      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer" 
            onClick={goHome}
          >
            <img 
              src={getQuizImageUrl(appConfig.logoUrl)} 
              alt="Logo" 
              style={{ height: `${appConfig.navbarLogoHeight || 40}px` }}
              className="w-auto object-contain"
            />
            <span className="font-bold text-base md:text-lg text-slate-800 tracking-tight">
              {appConfig.navbarTitle}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Student Auth Area in Top Right */}
            {view !== 'admin' && (
              currentUser ? (
                <div className="flex items-center gap-4">
                   <div className="hidden sm:flex items-center gap-2 text-slate-600 font-medium">
                      <UserCircle size={20} className="text-blue-600" />
                      <span>{currentUser.name}</span>
                   </div>
                   <button 
                    onClick={handleStudentLogout}
                    className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-red-500 transition-colors"
                  >
                    <LogOut size={18} />
                    <span className="hidden sm:inline">登出</span>
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setIsStudentAuthOpen(true)}
                  className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-full"
                >
                  <LogIn size={18} />
                  <span>學員登入</span>
                </button>
              )
            )}

            {view === 'admin' && (
              <button 
                onClick={goHome}
                className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#C5A059] transition-colors"
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">退出管理</span>
              </button>
            )}
            
            {view !== 'home' && view !== 'admin' && (
               <button 
               onClick={goHome}
               className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#C5A059] transition-colors"
             >
               <Home size={18} />
             </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto p-4 md:p-6">
        {view === 'home' && (
          <StartScreen 
            onStart={startQuiz} 
            onStartImageQuiz={startImageQuiz}
            config={appConfig}
          />
        )}

        {view === 'quiz' && (
          <QuizScreen 
            questions={quizQuestions} 
            onComplete={handleQuizComplete} 
          />
        )}

        {view === 'result' && (
          <ResultScreen 
            questions={quizQuestions} 
            answers={userAnswers} 
            onRestart={startQuiz}
            onHome={goHome}
            studentName={guestName || currentUser?.name}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard onConfigUpdate={refreshConfig} />
        )}
      </main>

      {/* Floating Admin Button (Bottom Right) */}
      {view !== 'admin' && (
        <button
          onClick={handleAdminClick}
          className="fixed bottom-4 right-4 p-3 bg-slate-800 text-slate-400 hover:text-white rounded-full shadow-lg hover:shadow-xl transition-all opacity-50 hover:opacity-100 z-40"
          title="後台管理"
        >
          <Settings size={24} />
        </button>
      )}

      {/* Admin Login Modal */}
      <LoginModal 
        isOpen={isAdminLoginOpen} 
        onClose={() => setIsAdminLoginOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      {/* Student Auth Modal */}
      <StudentAuthModal 
        isOpen={isStudentAuthOpen}
        onClose={() => setIsStudentAuthOpen(false)}
        onLoginSuccess={handleStudentLoginSuccess}
      />

      {/* Guest Name Modal */}
      <GuestNameModal
        isOpen={isGuestNameModalOpen}
        onClose={() => setIsGuestNameModalOpen(false)}
        onConfirm={handleNameConfirm}
      />

      {/* Simple Footer */}
      <footer className="py-6 text-center text-slate-400 text-sm border-t border-slate-200 mt-auto bg-white">
        <p>© 2024 Tung-Shun Yachts. All rights reserved.</p>
        <p className="mt-1 text-xs">{appConfig.footerText}</p>
      </footer>
    </div>
  );
}
