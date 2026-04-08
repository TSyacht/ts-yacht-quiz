
export interface Question {
  question_id: number;
  category: string;
  question_text: string;
  image_url?: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: 'A' | 'B' | 'C' | 'D';
}

export interface ImportItem {
  excelId?: number;
  category: string;
  question_text: string;
  image_url?: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: 'A' | 'B' | 'C' | 'D';
}

export interface UserAnswer {
  questionId: number;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
}

export interface QuizState {
  questions: Question[];
  currentQuestionIndex: number;
  userAnswers: Record<number, 'A' | 'B' | 'C' | 'D'>;
  isFinished: boolean;
  score: number;
}

export interface HomepageConfig {
  title: string;
  subtitle: string;
  footerText: string;
  navbarTitle: string;
  startButtonText: string;
  instructionText: string;
  logoUrl?: string;     
  logoHtml?: string;        // 新增：儲存 HTML 原始碼
  useHtmlLogo?: boolean;    // 新增：是否使用 HTML 模式
  logoHeight: number;       // 首頁 Logo 高度 (px)
  navbarLogoHeight: number; // 導覽列 Logo 高度 (px)
  headerImageUrl?: string;  // 新增：Header 圖片連結
}

export interface StudentUser {
  username: string; 
  password: string; 
  name: string;     
  phone: string;    
}

// --- Nested Category Structure ---

export interface CategoryItem {
  id: string;         // e.g. 'A1'
  name: string;       // e.g. '1.船員證照資格等'
  parentName?: string; // e.g. '海事法規' (Group key)
  isParent?: boolean; // True if it is a container
}

export const QUIZ_CATEGORIES: CategoryItem[] = [
  // A. 一、海事法規
  { id: 'A0', name: '一、海事法規', isParent: true },
  { id: 'A1', name: '1.船員證照資格等', parentName: '一、海事法規' },
  { id: 'A2', name: '2.船舶檢丈等', parentName: '一、海事法規' },
  { id: 'A3', name: '3.汙染、走私、毒品等', parentName: '一、海事法規' },
  { id: 'A4', name: '4.海洋保育', parentName: '一、海事法規' },
  
  // B. 二、避碰規則
  { id: 'B0', name: '二、避碰規則', isParent: true },
  { id: 'B1', name: '1.各種航法', parentName: '二、避碰規則' },
  { id: 'B2', name: '2.燈號、號標、號笛、旗號', parentName: '二、避碰規則' },
  { id: 'B3', name: '3. 水域人員安全與避碰規則', parentName: '二、避碰規則' },
  
  // C. 三、航海常識
  { id: 'C0', name: '三、航海常識', isParent: true },
  { id: 'C1', name: '1. 特殊性及駕駛知識與作為', parentName: '三、航海常識' },
  { id: 'C2', name: '2. 航儀及航路標誌', parentName: '三、航海常識' },
  
  // D. 四、氣(海)象常識
  { id: 'D0', name: '四、氣(海)象常識', isParent: true },
  { id: 'D1', name: '1.氣象觀測', parentName: '四、氣(海)象常識' },
  // 刪除：2.潮汐與海流
  
  // E. 五、船機常識
  { id: 'E0', name: '五、船機常識', isParent: true },
  { id: 'E1', name: '1. 內燃機基本知識', parentName: '五、船機常識' },
  { id: 'E2', name: '2. 操作運轉', parentName: '五、船機常識' },
  { id: 'E3', name: '3. 維修保養故障排除', parentName: '五、船機常識' }, // 新增
  
  // F. 六、船藝與操船
  { id: 'F0', name: '六、船藝與操船', isParent: true },
  { id: 'F1', name: '1. 航行規劃與技術', parentName: '六、船藝與操船' },
  { id: 'F2', name: '2. 小船之認識', parentName: '六、船藝與操船' },
  { id: 'F3', name: '3. 甲板設備與繩索', parentName: '六、船藝與操船' }, // 新增
  
  // G. 七、通訊與緊急措施
  { id: 'G0', name: '七、通訊與緊急措施', isParent: true },
  { id: 'G1', name: '1. 各種應變', parentName: '七、通訊與緊急措施' },
  { id: 'G2', name: '2. 緊急對策', parentName: '七、通訊與緊急措施' },
];

export const PERSISTENT_LOGO_BASE64 = "";