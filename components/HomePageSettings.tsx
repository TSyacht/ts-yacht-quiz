
import React, { useState, useRef, useEffect } from 'react';
import { HomepageConfig } from '../types';
import * as Storage from '../services/storage';
import { getQuizImageUrl, supabase, saveSiteSettings } from '../services/supabase';
import { Save, Upload, X, LayoutTemplate, Image as ImageIcon, Maximize, Loader2, Check } from 'lucide-react';

interface Props {
  initialConfig: HomepageConfig;
  onSave: (config: HomepageConfig) => void;
}

const HomePageSettings: React.FC<Props> = ({ initialConfig, onSave }) => {
  const [config, setConfig] = useState<HomepageConfig>(initialConfig);
  
  // Local state for inputs
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Success Modal State
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync with prop updates if any
  useEffect(() => {
    setConfig(initialConfig);
    setLogoPreview(initialConfig.logoUrl || null);
  }, [initialConfig]);

  const persistConfig = async (newConfig: HomepageConfig) => {
      setIsLoading(true);
      try {
        // Save to LocalStorage for immediate UI feedback
        Storage.saveHomepageConfig(newConfig);
        
        // Save to Supabase for global persistence
        await saveSiteSettings(newConfig);
        
        onSave(newConfig); 
        // Show success modal
        setShowSuccessModal(true);
      } catch (e) {
        console.error("Save failed", e);
        alert("儲存失敗，請檢查網路連線。");
      } finally {
        setIsLoading(false);
      }
  };

  // File Upload Logic
  const uploadFile = async (file: File) => {
    setIsLoading(true);
    try {
      const fileExt = file.name.split('.').pop() || 'png';
      // Use fixed filename prefix as requested
      const filePath = `site/logo.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('quiz-images')
        .upload(filePath, file, {
          upsert: true // Overwrite existing file as requested
        });

      if (uploadError) {
        throw uploadError;
      }

      // Add timestamp for cache busting as requested
      const timestamp = Date.now();
      const pathWithTimestamp = `${filePath}?t=${timestamp}`;
      
      setLogoPreview(pathWithTimestamp);
      
      // Update config state immediately and persist
      const newConfig = { ...config, logoUrl: pathWithTimestamp, useHtmlLogo: false };
      setConfig(newConfig);
      
      // Save to LocalStorage
      Storage.saveHomepageConfig(newConfig);
      
      // Save to Supabase
      await saveSiteSettings(newConfig);
      
      onSave(newConfig);
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      alert(`圖片上傳失敗：${error.message || '請檢查 Supabase 設定與權限。'}`);
    } finally {
      setIsLoading(false);
      setIsDragging(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadFile(file);
    }
    // Reset input value so same file can be selected again
    if (e.target) e.target.value = '';
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        await uploadFile(file);
      } else {
        alert('請上傳圖片檔案 (JPG, PNG, SVG)。');
      }
    }
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    setConfig(prev => ({ ...prev, logoUrl: '', logoHtml: '', useHtmlLogo: false }));
  };

  const handleHeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value);
      setConfig(prev => ({ ...prev, logoHeight: val }));
  };

  // Final Save
  const handleSave = () => {
    persistConfig(config);
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 p-8 relative">
      
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-50 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl">
            <Loader2 size={40} className="animate-spin text-blue-600 mb-2" />
            <p className="text-sm font-medium text-slate-600">圖片上傳中...</p>
        </div>
      )}

      <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
        <LayoutTemplate className="text-blue-600" /> 首頁與全站設定
      </h2>
      
      <div className="space-y-8">
        
        {/* Logo Section */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <ImageIcon size={14} /> 網站 Logo 設定
          </h3>
          <div 
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`flex flex-col md:flex-row items-start gap-6 p-6 rounded-xl border-2 transition-all duration-200 ${
              isDragging 
                ? 'bg-blue-50 border-blue-400 border-dashed scale-[1.01] shadow-md' 
                : 'bg-slate-50 border-slate-100 border-solid'
            }`}
          >
            {/* Left: Preview Area */}
            <div className={`w-full md:w-48 h-48 flex-shrink-0 bg-white border rounded-lg flex items-center justify-center overflow-hidden relative group shadow-sm transition-colors ${
              isDragging ? 'border-blue-300' : 'border-slate-200'
            }`}>
              
              {isDragging ? (
                <div className="flex flex-col items-center gap-2 text-blue-500 animate-pulse">
                  <Upload size={32} />
                  <span className="text-xs font-bold text-center">放開以開始上傳</span>
                </div>
              ) : logoPreview ? (
                <img 
                  src={getQuizImageUrl(logoPreview)} 
                  alt="Logo Preview" 
                  style={{ maxHeight: '90%' }} 
                  className="object-contain p-2"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }} 
                />
              ) : (
                <div className="text-slate-300 text-xs text-center p-2 flex flex-col items-center gap-2">
                    <ImageIcon size={24} />
                    <span>無圖片</span>
                </div>
              )}

            </div>
            
            {/* Right: Controls */}
            <div className="flex-1 w-full space-y-5">
              
              {/* Dynamic Input Area */}
              <div className="space-y-4 animate-fade-in">
                  <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-700 flex items-center gap-2">
                        <Upload size={16} /> 本地圖檔上傳
                      </label>
                      <div className="flex gap-3">
                        <button 
                          onClick={() => fileInputRef.current?.click()} 
                          className="px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-2 shadow-sm transition-colors"
                        >
                          <Upload size={16} /> 選擇檔案
                        </button>
                        {logoPreview && (
                          <button 
                            onClick={handleRemoveLogo} 
                            className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-sm font-medium shadow-sm flex items-center gap-2 transition-colors"
                          >
                            <X size={16} /> 移除
                          </button>
                        )}
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          className="hidden" 
                          accept="image/png, image/jpeg, image/svg+xml" 
                          onChange={handleLogoUpload}
                        />
                      </div>
                      <p className="text-xs text-slate-400">
                        支援 JPG, PNG, SVG。檔案將上傳至雲端空間。
                      </p>
                  </div>
              </div>

              {/* Main Logo Slider */}
              <div className="bg-slate-100/50 p-4 rounded-lg border border-slate-100 mt-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                     <Maximize size={12} /> 首頁 Logo 高度 (px)
                  </label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="range" 
                      min="50" 
                      max="400" 
                      step="5"
                      value={config.logoHeight || 128} 
                      onChange={handleHeightChange}
                      className="flex-1 accent-blue-600"
                    />
                    <span className="text-sm font-mono text-slate-700 w-12 text-right">{config.logoHeight || 128}</span>
                  </div>
              </div>

            </div>
          </div>
        </div>

        {/* Text Settings */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">標題與文字</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">導航列標題 (左上角)</label>
              <input 
                type="text" 
                value={config.navbarTitle} 
                onChange={(e) => setConfig({ ...config, navbarTitle: e.target.value })} 
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">公司名稱 (首頁主標題)</label>
              <input 
                type="text" 
                value={config.title} 
                onChange={(e) => setConfig({ ...config, title: e.target.value })} 
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">測驗名稱 (首頁副標題)</label>
              <input 
                type="text" 
                value={config.subtitle} 
                onChange={(e) => setConfig({ ...config, subtitle: e.target.value })} 
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">開始按鈕文字</label>
              <input 
                type="text" 
                value={config.startButtonText} 
                onChange={(e) => setConfig({ ...config, startButtonText: e.target.value })} 
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">底部說明文字</label>
            <input 
              type="text" 
              value={config.instructionText} 
              onChange={(e) => setConfig({ ...config, instructionText: e.target.value })} 
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">頁尾版權文字</label>
            <input 
              type="text" 
              value={config.footerText} 
              onChange={(e) => setConfig({ ...config, footerText: e.target.value })} 
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
            />
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex justify-end">
          <button 
            onClick={handleSave} 
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold shadow-md flex items-center gap-2 transform active:scale-95 transition-all"
          >
            <Save size={18} /> 儲存所有設定
          </button>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl flex flex-col items-center text-center transform scale-100 transition-all">
               <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4 shadow-sm animate-bounce">
                  <Check size={32} strokeWidth={3} />
               </div>
               <h3 className="text-xl font-bold text-slate-800 mb-2">設定已儲存！</h3>
               <p className="text-slate-500 mb-6 text-sm">
                  您的首頁設定與 Logo 變更已成功套用。
               </p>
               <button 
                 onClick={() => setShowSuccessModal(false)}
                 className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-md transition-all active:scale-95"
               >
                 確認
               </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default HomePageSettings;