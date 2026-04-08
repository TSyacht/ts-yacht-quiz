# Supabase 圖片批次上傳指南

如果您有大量的本地圖片需要上傳到 Supabase Storage，可以使用以下 Node.js 腳本進行批次上傳。

## 1. 準備工作

在您的本地電腦上建立一個新資料夾，並執行以下指令：

```bash
npm init -y
npm install @supabase/supabase-js fs path
```

## 2. 建立上傳腳本 (`upload.js`)

將以下程式碼儲存為 `upload.js`，並填入您的 Supabase 資訊：

```javascript
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// --- 請填入您的資訊 ---
const SUPABASE_URL = '您的_SUPABASE_URL'; // 例如 https://xyz.supabase.co
const SUPABASE_KEY = '您的_SERVICE_ROLE_KEY'; // 建議使用 service_role key 以跳過權限檢查
const BUCKET_NAME = 'quiz-images';
const LOCAL_IMAGE_DIR = './images'; // 本地圖片資料夾路徑
// ----------------------

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function uploadImages() {
  const files = fs.readdirSync(LOCAL_IMAGE_DIR);
  
  for (const file of files) {
    const filePath = path.join(LOCAL_IMAGE_DIR, file);
    const fileBuffer = fs.readFileSync(filePath);
    
    console.log(`正在上傳: ${file}...`);
    
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(file, fileBuffer, {
        upsert: true,
        contentType: 'image/jpeg' // 根據您的圖片格式調整
      });
      
    if (error) {
      console.error(`上傳失敗 ${file}:`, error.message);
    } else {
      console.log(`上傳成功 ${file}`);
    }
  }
}

uploadImages();
```

## 3. 執行上傳

將所有圖片放入 `./images` 資料夾，然後執行：

```bash
node upload.js
```

## 4. 題庫資料對應

上傳完成後，您的 Excel 題庫中的 `image_url` 欄位只需要填寫檔名（例如 `image1.jpg`），程式會自動對應到 Supabase 中的路徑。
