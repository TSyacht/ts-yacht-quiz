
import { Question, HomepageConfig, ImportItem, StudentUser, PERSISTENT_LOGO_BASE64 } from '../types';

// 更新 Key 名稱以重置使用者的 LocalStorage，確保新分類生效且資料不衝突
const STORAGE_KEY = 'yacht_quiz_questions_v5'; 
const CONFIG_KEY = 'yacht_quiz_config_v2'; 
const USERS_KEY = 'yacht_users_v1';
const CURRENT_USER_KEY = 'yacht_current_user_session';
const SYNC_URL_KEY = 'yacht_sync_url_v1';

// Default Homepage Config
const DEFAULT_CONFIG: HomepageConfig = {
  // 👇 新增圖片連結 https://s.snappable.media/nigy.jpg 設為預設值
  headerImageUrl: "https://s.snappable.media/nigy.jpg", 
  title: "通順國際股份有限公司",
  subtitle: "遊艇與動力小船駕駛測驗-營業級",
  navbarTitle: "通順國際 | 遊艇與動力小船駕駛測驗-營業級",
  footerText: "僅供模擬測驗使用，實際法規以主管機關公告為準。",
  startButtonText: "開始測驗",
  instructionText: "適用類別：遊艇駕駛、動力小船 (營業用)",
  logoUrl: "site/logo.png", // Default to the uploaded logo path
  logoHtml: "", // Default empty HTML
  useHtmlLogo: false, // Default to standard image mode
  logoHeight: 230,      // Default 230px as requested
  navbarLogoHeight: 40  // Default 40px (h-10)
};

// Initial seed data
const SEED_DATA: Question[] = [
  {
    question_id: 1,
    category: "1.船員證照資格等", 
    question_text: "動力小船駕駛人，應經體格檢查合格，並經主管機關測驗合格，領有駕駛執照後，始得駕駛。",
    options: { A: "對", B: "錯", C: "不一定", D: "視情況而定" },
    correct_answer: "A"
  },
  {
    question_id: 2,
    category: "1.各種航法",
    question_text: "兩動力船舶在航行中互見時，對遇或是近乎對遇，應各向哪一舷轉向，俾互在左舷通過？",
    options: { A: "左舷", B: "右舷", C: "任意一舷", D: "保持原航向" },
    correct_answer: "B"
  },
  {
    question_id: 3,
    category: "1. 特殊性及駕駛知識與作為", // Updated
    question_text: "夜間航行時，見到紅、綠兩盞舷燈，表示來船是？",
    options: { A: "船尾向我", B: "船首向我", C: "左舷向我", D: "右舷向我" },
    correct_answer: "B"
  },
  {
    question_id: 4,
    category: "1.氣象觀測",
    question_text: "氣壓的單位通常使用？",
    options: { A: "百帕 (hPa)", B: "牛頓", C: "焦耳", D: "瓦特" },
    correct_answer: "A"
  },
  {
    question_id: 5,
    category: "1. 內燃機基本知識", // Updated
    question_text: "二行程汽油引擎之潤滑方式通常為？",
    options: { A: "壓力式", B: "飛濺式", C: "混合油式", D: "乾式" },
    correct_answer: "C"
  },
  {
    question_id: 6,
    category: "1. 航行規劃與技術", // Updated
    question_text: "打繩結時，下列何種繩結最適合用於兩條粗細相同繩索之連接？",
    options: { A: "平結", B: "稱人結", C: "雙套結", D: "縮繩結" },
    correct_answer: "A"
  },
  {
    question_id: 7,
    category: "2. 緊急對策", // Updated
    question_text: "發送遇險信號時，無線電話應使用哪個頻道？",
    options: { A: "CH 06", B: "CH 13", C: "CH 16", D: "CH 72" },
    correct_answer: "C"
  },
  // Adding more dummy questions distributed across new categories
  ...Array.from({ length: 20 }).map((_, i) => ({
    question_id: 8 + i,
    category: "1.船員證照資格等",
    question_text: `這是模擬題目 #${8 + i}，歸類於「1.船員證照資格等」。`,
    options: { A: "選項 A", B: "選項 B", C: "選項 C", D: "選項 D" },
    correct_answer: (['A', 'B', 'C', 'D'][i % 4]) as 'A' | 'B' | 'C' | 'D'
  }))
];

// --- Question Management ---

const migrateFromOldVersion = () => {
    const v5Data = localStorage.getItem(STORAGE_KEY);
    if (!v5Data) {
        // Try V4
        const oldKey = 'yacht_quiz_questions_v4'; 
        const oldData = localStorage.getItem(oldKey);
        if (oldData) {
            console.log("Migrating data from V4 to V5...");
            try {
                // Here we might need to map old categories to new ones if we want to preserve old user data perfectly
                // For simplicity in this step, we just carry over the questions. 
                // Users might see old category names in the list until they re-import or edit them.
                const parsed = JSON.parse(oldData);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            } catch (e) {
                console.error("Migration failed", e);
            }
        }
    }
};
migrateFromOldVersion();


export const getQuestions = (): Question[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    return JSON.parse(data);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATA));
    return SEED_DATA;
  }
};

export const saveQuestion = (question: Omit<Question, 'question_id'> & { question_id?: number }): void => {
  const questions = getQuestions();
  
  if (question.question_id) {
    // Update existing
    const index = questions.findIndex(q => q.question_id === question.question_id);
    if (index !== -1) {
      questions[index] = question as Question;
    }
  } else {
    // Create new
    const newId = questions.length > 0 ? Math.max(...questions.map(q => q.question_id)) + 1 : 1;
    questions.push({ ...question, question_id: newId });
  }
  
  try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  } catch (e) {
      console.error("Save question failed", e);
      if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
           alert("儲存失敗：題目數量或圖片數據過大，已超出瀏覽器限制。");
      }
      throw e;
  }
};

export const saveAllQuestions = (questions: Question[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  } catch (e) {
    console.error("Save all questions failed", e);
  }
};

export const deleteQuestion = (id: number): void => {
  const questions = getQuestions();
  const filtered = questions.filter(q => q.question_id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
};

// UPSERT Logic
export const upsertQuestions = (category: string, importItems: ImportItem[]): boolean => {
    try {
        const allQuestions = getQuestions();
        
        // Filter by the specific sub-category string
        const categoryQuestions = allQuestions.filter(q => q.category === category);
        
        let maxGlobalId = allQuestions.length > 0 ? Math.max(...allQuestions.map(q => q.question_id)) : 0;

        importItems.forEach(item => {
            let targetQuestionId: number | null = null;

            // Excel ID #1 means categoryQuestions[0]
            if (item.excelId && item.excelId > 0 && item.excelId <= categoryQuestions.length) {
                targetQuestionId = categoryQuestions[item.excelId - 1].question_id;
            }

            if (targetQuestionId) {
                // UPDATE
                const realIndex = allQuestions.findIndex(q => q.question_id === targetQuestionId);
                if (realIndex !== -1) {
                    const existingImage = allQuestions[realIndex].image_url;
                    allQuestions[realIndex] = {
                        ...item,
                        question_id: targetQuestionId,
                        category: category, 
                        image_url: item.image_url || existingImage
                    };
                }
            } else {
                // INSERT
                maxGlobalId++;
                allQuestions.push({
                    ...item,
                    question_id: maxGlobalId,
                    category: category
                });
            }
        });

        localStorage.setItem(STORAGE_KEY, JSON.stringify(allQuestions));
        return true;
    } catch (e) {
        console.error("Upsert failed:", e);
        if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
             alert("匯入失敗：資料量過大，已超出瀏覽器限制。建議分批匯入或減少圖片。");
        }
        return false;
    }
};

export const getRandomQuizQuestions = (count: number = 50): Question[] => {
  const allQuestions = getQuestions();
  for (let i = allQuestions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allQuestions[i], allQuestions[j]] = [allQuestions[j], allQuestions[i]];
  }
  return allQuestions.slice(0, count);
};

// --- Config Methods ---

export const getHomepageConfig = (): HomepageConfig => {
  const data = localStorage.getItem(CONFIG_KEY);
  if (!data) {
    if (PERSISTENT_LOGO_BASE64) {
         return { ...DEFAULT_CONFIG, logoUrl: PERSISTENT_LOGO_BASE64 };
    }
    return DEFAULT_CONFIG;
  }
  try {
    const parsed = JSON.parse(data);
    const config = { ...DEFAULT_CONFIG, ...parsed };
    // Fallback if local storage has empty logo but source has persistent logo
    if (!parsed.hasOwnProperty('logoUrl') && PERSISTENT_LOGO_BASE64) {
        config.logoUrl = PERSISTENT_LOGO_BASE64;
    }
    return config;
  } catch {
    return DEFAULT_CONFIG;
  }
};

export const saveHomepageConfig = (config: HomepageConfig): void => {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error("Failed to save homepage config (likely quota exceeded):", e);
    if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
         alert("儲存失敗：圖片檔案過大，超出瀏覽器儲存限制 (約 5MB)。請使用壓縮後的圖片或較小的 Logo。");
    }
    throw e;
  }
};

// --- User (Student) Management ---

export const getStudents = (): StudentUser[] => {
  const data = localStorage.getItem(USERS_KEY);
  if (!data) return [];
  return JSON.parse(data);
};

export const registerStudent = (newUser: StudentUser): { success: boolean; message: string } => {
  const users = getStudents();
  if (users.find(u => u.username === newUser.username)) {
    return { success: false, message: '該帳號已被註冊' };
  }
  
  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  return { success: true, message: '註冊成功！請登入。' };
};

export const loginStudent = (username: string, password: string): { success: boolean; user?: StudentUser; message: string } => {
  const users = getStudents();
  const user = users.find(u => u.username === username && u.password === password);
  
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    return { success: true, user, message: '登入成功' };
  }
  return { success: false, message: '帳號或密碼錯誤' };
};

export const logoutStudent = () => {
  localStorage.removeItem(CURRENT_USER_KEY);
};

export const getCurrentUser = (): StudentUser | null => {
  const data = localStorage.getItem(CURRENT_USER_KEY);
  if (!data) return null;
  return JSON.parse(data);
};

// --- Full System Merge (From JSON) ---
export const clearQuizData = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(CONFIG_KEY);
    localStorage.removeItem(SYNC_URL_KEY);
    console.log("[Storage] Quiz data cleared from localStorage.");
};

export const mergeRemoteData = (data: any, forceOverwrite: boolean = false): boolean => {
    try {
        if (!data || !data.questions) return false;

        const newQuestions = data.questions as Question[];
        const questionMap = new Map<number, Question>();

        if (!forceOverwrite) {
            // 1. 載入當前所有題目到 Map 中 (以 ID 為 Key)
            const currentQuestions = getQuestions();
            currentQuestions.forEach(q => questionMap.set(q.question_id, q));
        } else {
            console.log(`[Merge] Force overwrite enabled. Clearing local questions.`);
        }

        // 2. 遍歷新的雲端題目：
        //    如果 ID 存在 -> 覆蓋 (更新)
        //    如果 ID 不存在 -> 新增
        newQuestions.forEach(q => {
             // 如果不是強制覆蓋，則保留本地圖片 (如果雲端沒有圖片，但本地有，則保留本地)
             if (!forceOverwrite) {
                 const existing = questionMap.get(q.question_id);
                 if (existing && existing.image_url && !q.image_url) {
                     q.image_url = existing.image_url;
                 }
             }
             questionMap.set(q.question_id, q);
        });

        console.log(`[Merge] Processed ${newQuestions.length} remote questions. Total now: ${questionMap.size}`);
        
        // 3. 儲存回 LocalStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(questionMap.values())));

        // 4. 更新 Config (如果有的話，通常這部分覆蓋比較合理，確保首頁同步)
        if (data.config) {
            console.log(`[Merge] Updating homepage config...`);
            localStorage.setItem(CONFIG_KEY, JSON.stringify(data.config));
        }

        return true;
    } catch (e) {
        console.error("Merge remote data failed:", e);
        return false;
    }
};
