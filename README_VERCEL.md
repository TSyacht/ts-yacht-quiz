# 部署到 Vercel 指南

這份文件將引導您如何將此專案從 Google AI Studio 導出並部署到 Vercel。

## 第一步：導出程式碼
1. 在 Google AI Studio 的右上角，點擊 **「Settings」** (齒輪圖示) 或 **「Export」** 按鈕。
2. 選擇 **「Download ZIP」** 將完整的專案程式碼下載到您的電腦。
3. 解壓縮該 ZIP 檔案。

## 第二步：上傳到 GitHub (推薦)
1. 在您的 GitHub 帳號中建立一個新的私有或公開儲存庫 (Repository)。
2. 將解壓縮後的程式碼推送到該儲存庫。
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <您的儲存庫網址>
   git push -u origin main
   ```

## 第三步：在 Vercel 部署
1. 登入 [Vercel](https://vercel.com/)。
2. 點擊 **「Add New」** -> **「Project」**。
3. 匯入您剛才建立的 GitHub 儲存庫。
4. 在 **「Environment Variables」** (環境變數) 設定中，加入以下變數（可從 `.env.example` 複製）：
   - `VITE_SUPABASE_URL`: `https://hqzmmgfaxkqovzbcdcfl.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (完整的 Key)
5. 點擊 **「Deploy」**。

## 專案設定說明
- **Framework Preset**: Vercel 會自動偵測為 **Vite**。
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **vercel.json**: 專案中已包含此檔案，用於處理單頁應用 (SPA) 的路由跳轉。

## 常見問題
- **為什麼 Google Cloud 連結打不開？**
  Google Cloud 的預覽連結通常有權限限制或僅供開發者使用。部署到 Vercel 後，您將獲得一個公開且穩定的網址（例如 `your-project.vercel.app`）。
