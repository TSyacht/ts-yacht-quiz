
import React, { useState, useEffect, useRef } from 'react';
import { Question, HomepageConfig, ImportItem, QUIZ_CATEGORIES, CategoryItem } from '../types';
import * as Storage from '../services/storage';
import { getQuizImageUrl, supabase, fetchSiteSettings, fetchSyncUrl, saveSyncUrl, saveQuizQuestions, saveLatestQuizData, fetchLatestQuizData } from '../services/supabase';
import { Plus, Trash2, Edit2, Upload, Save, X, FileSpreadsheet, LayoutTemplate, List, Check, Download, Loader2, AlertTriangle, CheckCircle, XCircle, ChevronDown, ChevronRight, Folder, FileText, Menu, Home, Rocket, RefreshCw, Globe, AlertCircle } from 'lucide-react';
import HomePageSettings from './HomePageSettings';

// Declare XLSX globally
declare global {
  interface Window {
    XLSX: any;
  }
}

interface Props {
  onConfigUpdate?: () => void;
}

interface ImportResult {
  successCount: number;
  failureCount: number;
  logs: { row: number; message: string }[];
  dataToImport: ImportItem[];
}

// Define Top Level Tabs
const ADMIN_TABS = [
  { id: 'home', name: '首頁設定', icon: <LayoutTemplate size={18} /> },
  { id: 'sync', name: '數據更新中心', icon: <RefreshCw size={18} /> },
  { id: 'quiz', name: '題庫分類導航', icon: <List size={18} /> }
];

const AdminDashboard: React.FC<Props> = ({ onConfigUpdate }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'quiz' | 'sync'>('quiz');

  // Question State
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Navigation State
  // Default to the first sub-category (A1)
  const defaultSubCat = QUIZ_CATEGORIES.find(c => !c.isParent);
  const [selectedSubCategory, setSelectedSubCategory] = useState<CategoryItem>(defaultSubCat || QUIZ_CATEGORIES[1]);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set(['A0'])); // Default expand first group

  const [isEditing, setIsEditing] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Partial<Question>>({});
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  // Sync State
  const [syncUrl, setSyncUrl] = useState('http://eu.tung-shun.com/etest/yacht/published_source_data_1765778');
  // New States for Sync Feedback Modals
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [syncTotalCount, setSyncTotalCount] = useState(0);
  const [syncImageCount, setSyncImageCount] = useState(0);
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);

  // Config State
  const [config, setConfig] = useState<HomepageConfig>(Storage.getHomepageConfig());

  // Loading States
  const [isLoading, setIsLoading] = useState(false);
  const [supabaseCount, setSupabaseCount] = useState<number | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile sidebar toggle

  // Drag and Drop States
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isDraggingExcel, setIsDraggingExcel] = useState(false);
  const [isDraggingJson, setIsDraggingJson] = useState(false);

  useEffect(() => {
    loadQuestions();
    loadConfig();
    loadSyncUrl();
    fetchSupabaseCount();
  }, []);

  const fetchSupabaseCount = async () => {
    try {
      const data = await fetchLatestQuizData();
      if (data && data.questions) {
        setSupabaseCount(data.questions.length);
      }
    } catch (e) {
      console.error("Failed to fetch supabase count", e);
    }
  };

  const loadQuestions = () => {
    const latestQuestions = Storage.getQuestions();
    setQuestions([...latestQuestions]);
  };

  const loadConfig = async () => {
    const remoteConfig = await fetchSiteSettings();
    if (remoteConfig) {
      Storage.saveHomepageConfig(remoteConfig);
      setConfig(remoteConfig);
    }
  };

  const loadSyncUrl = async () => {
    try {
      const remoteUrl = await fetchSyncUrl();
      if (remoteUrl) {
        setSyncUrl(remoteUrl);
      }
    } catch (error) {
      console.error('Error loading sync URL from Supabase:', error);
    }
  };

  const handleConfigSave = (newConfig: HomepageConfig) => {
      setConfig(newConfig);
      if (onConfigUpdate) onConfigUpdate();
  };

  // --- Navigation Helpers ---

  const toggleParent = (parentId: string) => {
    const newSet = new Set(expandedParents);
    if (newSet.has(parentId)) {
      newSet.delete(parentId);
    } else {
      newSet.add(parentId);
    }
    setExpandedParents(newSet);
  };

  const parentCategories = QUIZ_CATEGORIES.filter(c => c.isParent);
  
  const getChildren = (parentName: string) => {
    return QUIZ_CATEGORIES.filter(c => c.parentName === parentName);
  };

  // --- Handlers ---

  const handleDelete = (id: number) => {
    if (confirm('確定要刪除這道題目嗎？')) {
      Storage.deleteQuestion(id);
      
      // Also persist to Supabase
      const allQuestions = Storage.getQuestions();
      saveQuizQuestions(allQuestions);
      
      loadQuestions();
    }
  };

  const handleEdit = (q: Question) => {
    setCurrentQuestion(q);
    setImagePreview(q.image_url || null);
    setIsEditing(true);
  };

  const handleAddNew = () => {
    setCurrentQuestion({
      category: selectedSubCategory.name,
      question_text: '',
      options: { A: '', B: '', C: '', D: '' },
      correct_answer: 'A'
    });
    setImagePreview(null);
    setIsEditing(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement> | File) => {
    const file = e instanceof File ? e : e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('請上傳圖片檔案 (JPG, PNG, SVG)。');
        return;
      }
      setIsLoading(true);
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('quiz-images')
          .upload(filePath, file);

        if (uploadError) {
          throw uploadError;
        }

        setImagePreview(filePath);
        setCurrentQuestion(prev => ({ ...prev, image_url: filePath }));
      } catch (error) {
        console.error('Error uploading image:', error);
        alert('圖片上傳失敗，請檢查 Supabase 設定。');
      } finally {
        setIsLoading(false);
        setIsDraggingImage(false);
      }
    }
  };

  const handleSaveQuestion = () => {
    if (!currentQuestion.question_text || !currentQuestion.category) {
      alert("請填寫完整資訊");
      return;
    }
    if (!currentQuestion.options?.A || !currentQuestion.options?.B || !currentQuestion.options?.C || !currentQuestion.options?.D) {
      alert("請填寫所有選項");
      return;
    }
    
    Storage.saveQuestion(currentQuestion as Question);
    
    // Also persist to Supabase
    const allQuestions = Storage.getQuestions();
    saveQuizQuestions(allQuestions);
    
    alert(currentQuestion.question_id ? "題目更新成功！" : "題目新增成功！");
    setIsEditing(false);
    loadQuestions();
  };

  const parseOptionString = (optionsRawString: string) => {
    if (!optionsRawString) return null;
    let processedString = optionsRawString
        .replace(/（/g, '(').replace(/）/g, ')')
        .replace(/Ａ/g, 'A').replace(/Ｂ/g, 'B')
        .replace(/Ｃ/g, 'C').replace(/Ｄ/g, 'D')
        .replace(/\r\n/g, ' ').replace(/\n/g, ' ')
        .trim();

    const markers = ['(A)', '(B)', '(C)', '(D)'];
    const indices: Record<string, number> = {};
    for (const marker of markers) {
        indices[marker] = processedString.indexOf(marker);
    }
    if (Object.values(indices).some(idx => idx === -1)) return null;

    const options: {A: string, B: string, C: string, D: string} = { A: '', B: '', C: '', D: '' };
    const getSub = (startMarker: string, endMarker: string | null) => {
        const startIdx = indices[startMarker] + 3;
        const endIdx = endMarker ? indices[endMarker] : processedString.length;
        return processedString.substring(startIdx, endIdx).trim();
    };

    options.A = getSub('(A)', '(B)');
    options.B = getSub('(B)', '(C)');
    options.C = getSub('(C)', '(D)');
    options.D = getSub('(D)', null);

    return options;
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement> | File) => {
    const file = e instanceof File ? e : e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        alert('請上傳 Excel 檔案 (.xlsx, .xls)。');
        return;
    }

    setIsLoading(true);

    setTimeout(() => {
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const data = evt.target?.result;
            if (!window.XLSX) throw new Error("Excel 解析庫尚未載入");
            
            const workbook = window.XLSX.read(data, { type: 'binary' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData: any[][] = window.XLSX.utils.sheet_to_json(worksheet, { header: 1 });

            let startIndex = 0;
            if (jsonData.length > 0) {
                const headerStr = JSON.stringify(jsonData[0]).toLowerCase();
                if (headerStr.includes('id') || headerStr.includes('題目')) startIndex = 1;
            }

            const parsedQuestions: ImportItem[] = [];
            const errorLogs: { row: number, message: string }[] = [];

            for (let i = startIndex; i < jsonData.length; i++) {
                const row = jsonData[i];
                const rowNum = i + 1;
                if (!row || row.length < 2) continue;

                let excelId: number | undefined = undefined;
                if (row[0]) {
                    const idStr = String(row[0]).replace('#', '').trim();
                    const idNum = parseInt(idStr, 10);
                    if (!isNaN(idNum)) excelId = idNum;
                }

                const questionText = row[1] ? String(row[1]).trim() : "";
                const optionsString = row[2] ? String(row[2]).trim() : "";
                const imageUrl = row[4] ? String(row[4]).trim() : undefined; // Assume 5th column is image_url
                
                // If both are empty, it's likely a truly empty row at the end of the sheet
                if (!questionText && !optionsString) continue;

                let correctAnswer: 'A' | 'B' | 'C' | 'D' = 'A';
                if (row[3]) {
                    const ansRaw = String(row[3]).trim().toUpperCase().replace(/[()（）]/g, '');
                    if (['A','B','C','D'].includes(ansRaw)) correctAnswer = ansRaw as any;
                }

                const parsedOptions = parseOptionString(optionsString);
                
                if (parsedOptions && questionText) {
                    parsedQuestions.push({
                        excelId: excelId,
                        category: selectedSubCategory.name, // Use currently selected sub-category
                        question_text: questionText,
                        image_url: imageUrl,
                        options: parsedOptions,
                        correct_answer: correctAnswer,
                    });
                } else {
                    // Error Placeholder Mechanism
                    const errorMsg = !questionText ? "題目內容空白" : "選項格式錯誤";
                    errorLogs.push({ row: rowNum, message: errorMsg });
                    
                    parsedQuestions.push({
                        excelId: excelId,
                        category: selectedSubCategory.name,
                        question_text: "⚠️ 此題解析失敗，請手動輸入內容",
                        options: { A: "", B: "", C: "", D: "" },
                        correct_answer: "A",
                    });
                }
            }

            setImportResult({
                successCount: parsedQuestions.length - errorLogs.length,
                failureCount: errorLogs.length,
                logs: errorLogs,
                dataToImport: parsedQuestions
            });

          } catch (error) {
            console.error(error);
            alert("檔案處理失敗：請檢查 Excel 格式。");
          } finally {
            setIsLoading(false);
            setIsDraggingExcel(false);
            if (excelInputRef.current) excelInputRef.current.value = '';
          }
        };
        reader.readAsBinaryString(file);
    }, 100);
  };

  const handleConfirmImport = () => {
      if (importResult && importResult.dataToImport.length > 0) {
          const success = Storage.upsertQuestions(selectedSubCategory.name, importResult.dataToImport);
          if (success) {
              // Also persist to Supabase
              const allQuestions = Storage.getQuestions();
              saveQuizQuestions(allQuestions);
              
              const { successCount, failureCount, logs } = importResult;
              
              loadQuestions();
              setImportResult(null);

              // Show summary alert
              let message = `成功匯入 ${successCount} 題。`;
              if (failureCount > 0) {
                  const failedRows = logs.map(l => l.row).join(', ');
                  message += `\n\n其中第 ${failedRows} 題解析失敗已留空，請手動檢查。`;
              }
              alert(message);
          } else {
              alert("資料庫錯誤");
          }
      }
  };

  // --- Source Control Features ---

  const handleBackup = async () => {
    setIsLoading(true);
    try {
      // 確保從 Supabase 抓取所有資料列 (All Rows)
      const fullData = await fetchLatestQuizData();
      const questionsToBackup = fullData?.questions || questions;
      
      if (fullData?.questions) {
        setSupabaseCount(fullData.questions.length);
      }

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(questionsToBackup, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `yacht_quiz_backup_${new Date().toISOString().slice(0,10)}.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
    } catch (error) {
      console.error("Backup failed:", error);
      alert("備份失敗，請檢查網路連線或資料庫狀態。");
    } finally {
      setIsLoading(false);
    }
  };

  const publishToSourceCode = async () => {
      setIsLoading(true);
      try {
          // 確保從 Supabase 抓取所有資料列 (All Rows)
          const fullData = await fetchLatestQuizData();
          const latestQuestions = fullData?.questions || Storage.getQuestions();
          const latestConfig = fullData?.config || Storage.getHomepageConfig();
          
          if (fullData?.questions) {
            setSupabaseCount(fullData.questions.length);
          }

          const payload = {
              timestamp: new Date().toISOString(),
              description: "Full Source Data Export for Compilation",
              questions: latestQuestions,
              config: latestConfig
          };
          
          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
          const downloadAnchorNode = document.createElement('a');
          downloadAnchorNode.setAttribute("href", downloadAnchorNode.getAttribute("href") || dataStr);
          downloadAnchorNode.setAttribute("href", dataStr);
          downloadAnchorNode.setAttribute("download", `published_source_data_${new Date().getTime()}.json`);
          document.body.appendChild(downloadAnchorNode);
          downloadAnchorNode.click();
          downloadAnchorNode.remove();

          alert(`已成功發布最新題庫至源碼。\n\n本次發布共包含 ${latestQuestions.length} 題。\n\n下次分享時，您的朋友將會看到這份最新的題目。\n(請將下載的 JSON 檔案上傳至伺服器)`);
      } catch (error) {
          console.error("Publish failed:", error);
          alert("發布失敗，請檢查網路連線。");
      } finally {
          setIsLoading(false);
      }
  };

  const handleRemoteSync = async (targetUrlOverride?: string) => {
    const targetUrl = targetUrlOverride || syncUrl;
    if(!targetUrl) {
        setSyncErrorMsg("請輸入 JSON 檔案網址");
        return;
    }
    
    setIsLoading(true);
    setSyncErrorMsg(null); // Reset error
    
    try {
        // Save the URL to Supabase first so it's backed up
        await saveSyncUrl(targetUrl);

        let data;
        const isInternalSupabase = /^INTERNAL[_ ]+SUPABASE$/i.test(targetUrl.trim());
        console.log("Sync URL:", targetUrl, "Is Internal Supabase:", isInternalSupabase);
        
        if (isInternalSupabase) {
            console.log("Fetching latest data from Supabase...");
            data = await fetchLatestQuizData();
            if (!data) throw new Error("無法從 Supabase 讀取數據 (latest_quiz 不存在)");
            console.log(`Successfully fetched ${data.questions?.length || 0} questions from Supabase.`);
        } else {
            // Appending timestamp to prevent caching
            const finalUrl = targetUrl.includes('?') 
                ? `${targetUrl}&t=${new Date().getTime()}`
                : `${targetUrl}?t=${new Date().getTime()}`;
            
            console.log("Fetching from external URL:", finalUrl);
            const response = await fetch(finalUrl);
            
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            
            data = await response.json();
            console.log(`Successfully fetched ${data.questions?.length || 0} questions from external JSON.`);
        }
        
        // 使用 mergeRemoteData 並開啟 forceOverwrite (強制重整)
        // 這會確保本地舊數據被清空，完全以雲端最新數據為準
        if (isInternalSupabase) {
            // 如果是從 Supabase 同步，我們強制清空本地緩存以確保數據最新
            Storage.clearQuizData();
        }
        
        if (Storage.mergeRemoteData(data, true)) {
            console.log("Data merged successfully with forceOverwrite.");
            
            // Also persist the merged data back to Supabase (as a backup/sync)
            const mergedQuestions = Storage.getQuestions();
            const mergedConfig = Storage.getHomepageConfig();
            
            await saveLatestQuizData({
                questions: mergedQuestions,
                config: mergedConfig,
                timestamp: new Date().toISOString()
            });

            // Update local state
            loadQuestions();
            setConfig(Storage.getHomepageConfig());
            setSupabaseCount(mergedQuestions.length);
            
            // 即時計算總數與圖題數 (不寫死，從資料中 count)
            const totalCount = mergedQuestions.length;
            const imageCount = mergedQuestions.filter(q => {
                const possibleFields = [
                    'image_url', 'image', 'img', 'img_url', 'imageUrl', 
                    'image_path', 'imagePath', 'pic', 'picture', 'photo',
                    'attachment', 'file'
                ];
                const keys = Object.keys(q);
                for (const field of possibleFields) {
                    const matchingKey = keys.find(k => k.toLowerCase() === field.toLowerCase());
                    if (matchingKey) {
                        const val = (q as any)[matchingKey];
                        if (val && String(val).trim() !== '' && String(val).toLowerCase() !== 'null' && String(val).toLowerCase() !== 'none') {
                            return true;
                        }
                    }
                }
                return false;
            }).length;

            setSyncTotalCount(totalCount);
            setSyncImageCount(imageCount);
            
            if (onConfigUpdate) onConfigUpdate();
            
            // Show Success Modal
            console.log(`Sync successful. Total: ${totalCount}, Images: ${imageCount}`);
            setShowSyncSuccess(true);
        } else {
            console.error("Sync failed: Data format incorrect");
            setSyncErrorMsg("數據格式錯誤，請檢查 JSON 內容結構。");
        }
    } catch (error) {
        console.error("Update failed:", error);
        let msg = "未知錯誤";
        if (error instanceof Error) msg = error.message;
        
        // Detailed error message for Mixed Content
        if (msg.includes('Failed to fetch')) {
            setSyncErrorMsg(`無法連線至伺服器。\n\n可能原因：\n1. 您的網址是 HTTP，但本網頁是 HTTPS (安全性阻擋)。\n2. 網址輸入錯誤。\n3. 跨域 (CORS) 問題。\n\n建議：直接使用「Supabase 快速同步」按鈕。`);
        } else {
            setSyncErrorMsg(msg);
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleJsonBackupUpload = async (e: React.ChangeEvent<HTMLInputElement> | File) => {
    const file = e instanceof File ? e : e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
        alert('請上傳 JSON 備份檔案 (.json)。');
        return;
    }

    setIsLoading(true);
    try {
        const text = await file.text();
        const data = JSON.parse(text);

        // Basic validation
        if (!data.questions || !Array.isArray(data.questions)) {
            throw new Error("無效的題庫格式：找不到題目列表");
        }

        // 1. Write to Supabase (upsert latest_quiz)
        const success = await saveLatestQuizData(data);
        if (!success) throw new Error("寫入 Supabase 失敗");

        // 2. Trigger local sync logic (merge to local storage)
        if (Storage.mergeRemoteData(data, true)) {
            loadQuestions();
            setConfig(Storage.getHomepageConfig());
            setSupabaseCount(data.questions.length);
            if (onConfigUpdate) onConfigUpdate();
            setShowSyncSuccess(true);
        } else {
            throw new Error("本地數據合併失敗");
        }
    } catch (error) {
        console.error("JSON upload failed:", error);
        setSyncErrorMsg(error instanceof Error ? error.message : "檔案解析失敗");
    } finally {
        setIsLoading(false);
        setIsDraggingJson(false);
        if (jsonInputRef.current) jsonInputRef.current.value = '';
    }
  };

  // Filter questions for display
  const filteredQuestions = questions.filter(q => q.category === selectedSubCategory.name);

  // --- Render Editing Form ---
  if (isEditing) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-lg border border-slate-200 p-6 md:p-8 mt-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">
            {currentQuestion.question_id ? '編輯題目' : '新增題目'}
          </h2>
          <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-slate-100 rounded-full">
            <X size={24} className="text-slate-500" />
          </button>
        </div>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">分類</label>
            <div className="p-3 bg-blue-50 text-blue-700 font-medium rounded-lg border border-blue-100 flex items-center gap-2">
                <Folder size={18} /> {currentQuestion.category}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">題目內容</label>
            <textarea
              rows={3}
              value={currentQuestion.question_text}
              onChange={(e) => setCurrentQuestion({ ...currentQuestion, question_text: e.target.value })}
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">附圖 (選填)</label>
            <div 
              className={`flex items-start gap-4 p-4 rounded-xl border-2 transition-all ${
                isDraggingImage 
                  ? 'bg-blue-50 border-blue-400 border-dashed' 
                  : 'bg-slate-50 border-slate-100 border-solid'
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDraggingImage(true); }}
              onDragLeave={() => setIsDraggingImage(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingImage(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleImageUpload(file);
              }}
            >
              <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 bg-white shadow-sm">
                <Upload size={18} /> {isDraggingImage ? '放開以開始上傳' : '選擇圖片'}
              </button>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload}/>
              {imagePreview && (
                <div className="relative group">
                  <img src={getQuizImageUrl(imagePreview)} alt="Preview" className="h-24 w-auto object-cover rounded border" />
                  <button onClick={() => { setImagePreview(null); setCurrentQuestion(prev => ({ ...prev, image_url: undefined })) }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"><X size={14} /></button>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-2">支援拖曳上傳</p>
          </div>
          <div className="grid gap-4">
            <label className="block text-sm font-medium text-slate-700">選項與答案</label>
            {['A', 'B', 'C', 'D'].map((opt) => (
              <div key={opt} className="flex items-center gap-3">
                <input type="radio" name="correctAnswer" checked={currentQuestion.correct_answer === opt} onChange={() => setCurrentQuestion({ ...currentQuestion, correct_answer: opt as any })} className="w-5 h-5 text-blue-600" />
                <span className="font-bold text-slate-500 w-6">{opt}</span>
                <input type="text" value={currentQuestion.options?.[opt as 'A'|'B'|'C'|'D'] || ''} onChange={(e) => setCurrentQuestion({ ...currentQuestion, options: { ...currentQuestion.options!, [opt]: e.target.value } })} className="flex-1 p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-4 pt-6 border-t border-slate-100">
            <button onClick={() => setIsEditing(false)} className="px-6 py-2.5 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-medium">取消</button>
            <button onClick={handleSaveQuestion} className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold shadow-md flex items-center gap-2"><Save size={18} /> 儲存題目</button>
          </div>
        </div>
      </div>
    );
  }

  // --- Main Layout ---
  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      
      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white">
            <Loader2 size={48} className="animate-spin mb-4 text-blue-400" />
            <p className="text-xl font-medium">數據同步中，請稍候...</p>
        </div>
      )}

      {/* Sync Success Modal */}
      {showSyncSuccess && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl flex flex-col items-center text-center transform scale-100 transition-all">
               <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4 shadow-sm animate-bounce">
                  <Check size={32} strokeWidth={3} />
               </div>
               <h3 className="text-xl font-bold text-slate-800 mb-2">雲端同步完成！</h3>
               <div className="bg-slate-50 rounded-xl p-4 mb-6 w-full border border-slate-100">
                  <div className="flex justify-between items-center mb-2">
                     <span className="text-slate-500 text-sm">目前本地端題目總計：</span>
                     <span className="font-bold text-blue-600">{syncTotalCount} 題</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <span className="text-slate-500 text-sm">其中含圖片題目共：</span>
                     <span className="font-bold text-orange-600">{syncImageCount} 題</span>
                  </div>
               </div>
               <p className="text-slate-400 mb-6 text-[10px] italic">
                  * 以上數據為程式即時計算結果，非固定數值。
               </p>
               <button 
                 onClick={() => setShowSyncSuccess(false)}
                 className="w-full py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 shadow-md transition-all active:scale-95"
               >
                 好，確認
               </button>
            </div>
        </div>
      )}

      {/* Sync Error Modal */}
      {syncErrorMsg && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl flex flex-col items-center text-center transform scale-100 transition-all border-t-4 border-red-500">
               <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 shadow-sm">
                  <AlertCircle size={32} strokeWidth={2} />
               </div>
               <h3 className="text-xl font-bold text-slate-800 mb-2">更新失敗</h3>
               <p className="text-slate-600 mb-6 text-sm whitespace-pre-line text-left bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {syncErrorMsg}
               </p>
               <button 
                 onClick={() => setSyncErrorMsg(null)}
                 className="w-full py-3 bg-slate-700 text-white font-bold rounded-xl hover:bg-slate-800 shadow-md transition-all active:scale-95"
               >
                 關閉
               </button>
            </div>
        </div>
      )}

      {/* Import Result Modal */}
      {importResult && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <FileSpreadsheet className="text-blue-600" /> 匯入結果報告
                    </h3>
                    <button onClick={() => setImportResult(null)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button>
                </div>
                <div className="p-6 overflow-y-auto">
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-green-50 border border-green-100 rounded-xl p-4 flex items-center gap-4">
                            <div className="bg-green-100 p-2 rounded-full text-green-600"><CheckCircle size={24} /></div>
                            <div>
                                <div className="text-sm text-slate-500">解析成功</div>
                                <div className="text-2xl font-bold text-green-700">{importResult.successCount} 筆</div>
                            </div>
                        </div>
                        <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-center gap-4">
                            <div className="bg-red-100 p-2 rounded-full text-red-600"><XCircle size={24} /></div>
                            <div>
                                <div className="text-sm text-slate-500">解析失敗</div>
                                <div className="text-2xl font-bold text-red-700">{importResult.failureCount} 筆</div>
                            </div>
                        </div>
                    </div>
                    {importResult.failureCount > 0 && (
                        <div className="mb-6">
                            <h4 className="font-bold text-slate-700 mb-2 flex items-center gap-2">
                                <AlertTriangle size={18} className="text-orange-500" /> 錯誤日誌
                            </h4>
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 max-h-40 overflow-y-auto text-sm text-slate-600 font-mono">
                                {importResult.logs.map((log, i) => (
                                    <div key={i} className="mb-1 pb-1 border-b border-slate-100 last:border-0 last:mb-0">
                                        <span className="font-bold text-red-500">Row {log.row}:</span> {log.message}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="text-slate-600">
                        {importResult.successCount > 0 
                            ? `即將匯入至：「${selectedSubCategory.name}」。相同 ID 將更新，新 ID 將新增。`
                            : "無有效資料可匯入。"
                        }
                    </div>
                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                    <button onClick={() => setImportResult(null)} className="px-5 py-2.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100">取消</button>
                    {importResult.successCount > 0 && (
                        <button onClick={handleConfirmImport} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold">確認匯入</button>
                    )}
                </div>
            </div>
        </div>
      )}

      {/* --- Sidebar & Content Layout --- */}
      <div className="flex flex-1 overflow-hidden h-screen md:h-[calc(100vh-80px)]">
        
        {/* Mobile Sidebar Toggle */}
        <div className="md:hidden p-4 bg-white border-b border-slate-200 flex justify-between items-center">
            <span className="font-bold text-slate-700">後台選單</span>
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-slate-100 rounded">
                <Menu size={20} />
            </button>
        </div>

        {/* Sidebar */}
        <div className={`
            fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
            <div className="h-full flex flex-col">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h2 className="font-bold text-slate-800 flex items-center gap-2">
                      <LayoutTemplate size={20} className="text-blue-600" />
                      管理後台
                    </h2>
                </div>
                
                <div className="flex-1 overflow-y-auto py-2">
                    
                    {/* Top Level Navigation Tabs */}
                    <div className="px-3 mb-4 space-y-1">
                      {ADMIN_TABS.map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => { setActiveTab(tab.id as 'home' | 'quiz' | 'sync'); setIsSidebarOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all
                            ${activeTab === tab.id 
                              ? 'bg-blue-600 text-white shadow-md' 
                              : 'text-slate-600 hover:bg-slate-100'}
                          `}
                        >
                          {tab.icon}
                          {tab.name}
                        </button>
                      ))}
                    </div>

                    <div className="my-2 border-t border-slate-100 mx-4"></div>

                    {/* Conditional Sidebar Content */}
                    {activeTab === 'quiz' && (
                      <div className="animate-fade-in">
                        <div className="px-6 pb-2 text-xs font-bold text-slate-400 uppercase tracking-wider">題庫分類</div>
                        {parentCategories.map(parent => {
                            const isOpen = expandedParents.has(parent.id);
                            const children = getChildren(parent.name);
                            
                            return (
                                <div key={parent.id}>
                                    <button
                                        onClick={() => toggleParent(parent.id)}
                                        className="w-full flex items-center justify-between px-6 py-3 text-left font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                                    >
                                        <span className="flex items-center gap-2">
                                            <Folder size={18} className={isOpen ? 'text-blue-500' : 'text-slate-400'} />
                                            {parent.name}
                                        </span>
                                        {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                                    </button>
                                    
                                    {isOpen && (
                                        <div className="bg-slate-50/50">
                                            {children.map(child => (
                                                <button
                                                    key={child.id}
                                                    onClick={() => {
                                                        setSelectedSubCategory(child);
                                                        setIsSidebarOpen(false);
                                                    }}
                                                    className={`w-full flex items-center gap-3 pl-12 pr-4 py-2 text-sm text-left transition-colors
                                                        ${selectedSubCategory.id === child.id 
                                                            ? 'text-blue-700 bg-blue-100/50 font-bold border-r-2 border-blue-600' 
                                                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}
                                                    `}
                                                >
                                                    <FileText size={14} />
                                                    {child.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                      </div>
                    )}
                </div>
            </div>
        </div>

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
            <div className="fixed inset-0 bg-black/20 z-30 md:hidden" onClick={() => setIsSidebarOpen(false)}></div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-8">
            {activeTab === 'home' && (
              <HomePageSettings initialConfig={config} onSave={handleConfigSave} />
            )}

            {/* Sync Tab (New) */}
            {activeTab === 'sync' && (
                <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                     <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
                        <RefreshCw className="text-orange-600" /> 數據更新中心
                    </h2>
                    
                    <div className="space-y-6">
                        <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl">
                            <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                                <Globe size={18} /> 雲端同步說明
                            </h3>
                            <p className="text-sm text-blue-600 leading-relaxed">
                                此功能將從指定的網址下載最新的題庫與設定檔，並將其<b>合併</b>到目前的系統中。
                                <br/>
                                <span className="font-bold text-blue-700 block mt-2">
                                    ✓ 您自行上傳的 Excel 題目將會保留（不會被刪除）。
                                    <br/>
                                    ✓ 若雲端有相同的題目 ID，則會以雲端的版本為主進行更新。
                                </span>
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex flex-col justify-between">
                                <div>
                                    <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                                        <RefreshCw size={16} className="text-blue-600" /> 快速同步 (Supabase)
                                    </h4>
                                    <p className="text-xs text-slate-500 mb-4">
                                        直接從雲端資料庫 (Supabase) 抓取最新發布的數據並更新本地。
                                    </p>
                                </div>
                                <button 
                                    onClick={() => { setSyncUrl("INTERNAL SUPABASE"); handleRemoteSync("INTERNAL SUPABASE"); }}
                                    className="w-full py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95"
                                >
                                    <RefreshCw size={16} /> 立即從雲端同步
                                </button>
                            </div>

                            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex flex-col justify-between">
                                <div>
                                    <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                                        <Globe size={16} className="text-orange-600" /> 自定義網址同步
                                    </h4>
                                    <p className="text-xs text-slate-500 mb-4">
                                        從您指定的 JSON 網址獲取數據。
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={syncUrl}
                                        onChange={(e) => setSyncUrl(e.target.value)}
                                        placeholder="http://..."
                                        className="flex-1 p-2 border border-slate-300 rounded-lg text-xs font-mono outline-none focus:ring-1 focus:ring-orange-500"
                                    />
                                    <button 
                                        onClick={handleRemoteSync}
                                        className="px-4 py-2 bg-orange-600 text-white font-bold rounded-lg hover:bg-orange-700 shadow-sm text-xs transition-all active:scale-95"
                                    >
                                        同步
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="my-8 border-t border-slate-100"></div>

                        <div className="bg-slate-50 border border-slate-200 p-6 rounded-xl transition-all duration-200"
                             onDragOver={(e) => { e.preventDefault(); setIsDraggingJson(true); }}
                             onDragLeave={() => setIsDraggingJson(false)}
                             onDrop={(e) => {
                                 e.preventDefault();
                                 setIsDraggingJson(false);
                                 const file = e.dataTransfer.files?.[0];
                                 if (file) handleJsonBackupUpload(file);
                             }}
                             style={{
                                 backgroundColor: isDraggingJson ? '#eff6ff' : undefined,
                                 borderColor: isDraggingJson ? '#3b82f6' : undefined,
                                 borderStyle: isDraggingJson ? 'dashed' : 'solid'
                             }}
                        >
                            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <Upload size={18} className="text-blue-600" /> 上傳 JSON 備份檔
                            </h3>
                            <p className="text-sm text-slate-500 mb-6">
                                如果您手邊有導出的 JSON 備份檔案（例如：published_source_data_xxx.json），可以直接上傳。
                                系統會將檔案內容寫入雲端資料庫並立即同步。
                            </p>
                            
                            <input 
                                type="file" 
                                ref={jsonInputRef} 
                                className="hidden" 
                                accept=".json" 
                                onChange={handleJsonBackupUpload} 
                            />
                            
                            <button 
                                onClick={() => jsonInputRef.current?.click()}
                                className={`w-full py-4 border-2 border-dashed rounded-xl transition-all flex flex-col items-center justify-center gap-2 ${
                                    isDraggingJson 
                                        ? 'border-blue-400 text-blue-600 bg-blue-100/50' 
                                        : 'border-slate-300 text-slate-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50'
                                }`}
                            >
                                <FileText size={32} />
                                <span className="font-bold">{isDraggingJson ? '放開以開始上傳' : '點擊選擇 JSON 檔案或拖曳至此'}</span>
                                <span className="text-xs opacity-60">支援格式：.json</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'quiz' && (
                <div className="max-w-4xl mx-auto">
                    {/* Header with Actions */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                                {selectedSubCategory.name}
                            </h2>
                            <p className="text-slate-500 text-sm mt-1">
                                {selectedSubCategory.parentName} &gt; {selectedSubCategory.name} (共 {filteredQuestions.length} 題)
                            </p>
                        </div>
                            <div className="flex flex-wrap gap-2 items-center">
                                {supabaseCount !== null && (
                                    <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-100">
                                        雲端總計: {supabaseCount} 題
                                    </span>
                                )}
                                {/* Updated Button Group: Removed the orange Sync button from here */}
                                <button 
                                    onClick={publishToSourceCode} 
                                    disabled={isLoading}
                                    className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm text-sm disabled:opacity-50"
                                >
                                    {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Rocket size={16} />} 
                                    發布最新數據
                                </button>
                                <button 
                                    onClick={handleBackup} 
                                    disabled={isLoading}
                                    className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 text-sm shadow-sm disabled:opacity-50"
                                >
                                    {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} 
                                    備份
                                </button>
                            <button 
                                onClick={() => excelInputRef.current?.click()} 
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg shadow-sm text-sm transition-all border-2 ${
                                    isDraggingExcel 
                                        ? 'bg-green-100 border-green-500 text-green-700 border-dashed scale-105' 
                                        : 'bg-green-600 text-white border-transparent hover:bg-green-700'
                                }`}
                                onDragOver={(e) => { e.preventDefault(); setIsDraggingExcel(true); }}
                                onDragLeave={() => setIsDraggingExcel(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDraggingExcel(false);
                                    const file = e.dataTransfer.files?.[0];
                                    if (file) handleExcelUpload(file);
                                }}
                            >
                                <FileSpreadsheet size={16} /> {isDraggingExcel ? '放開以開始上傳' : '匯入 Excel'}
                            </button>
                            <input type="file" ref={excelInputRef} className="hidden" accept=".xlsx, .xls" onChange={handleExcelUpload} />
                            
                            <button onClick={handleAddNew} className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm text-sm">
                                <Plus size={16} /> 新增題目
                            </button>
                        </div>
                    </div>

                    {/* Questions Table */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                                <tr>
                                    <th className="p-4 w-16">ID</th>
                                    <th className="p-4">題目內容</th>
                                    <th className="p-4 w-20 text-center">圖片</th>
                                    <th className="p-4 w-28 text-center">管理</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredQuestions.length === 0 ? (
                                    <tr><td colSpan={4} className="p-12 text-center text-slate-400">此分類尚無題目，請點擊新增或匯入。</td></tr>
                                ) : (
                                    filteredQuestions.map((q, index) => (
                                        <tr key={q.question_id} className="hover:bg-slate-50">
                                            <td className="p-4 text-slate-400 font-mono text-sm">#{index + 1}</td>
                                            <td className="p-4">
                                                <div className="font-medium text-slate-700 line-clamp-2">{q.question_text}</div>
                                                <div className="text-xs text-slate-400 mt-1 flex gap-2">
                                                    <span>(A) {q.options.A.substring(0,10)}...</span>
                                                    <span className="font-bold text-blue-500">Ans: {q.correct_answer}</span>
                                                </div>
                                            </td>
                                            <td className="p-4 text-center">
                                                {q.image_url ? <Check size={16} className="text-green-500 mx-auto" /> : <span className="text-slate-300">-</span>}
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center gap-2">
                                                    <button onClick={() => handleEdit(q)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                                                    <button onClick={() => handleDelete(q.question_id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
