# 教會詩歌譜庫

教會用的歌譜網站。這裡只有網站程式；歌譜、成員名單和權限都在 Firebase。有連結就能看歌譜，修改要用編輯或管理員的帳號登入。

- 根目錄：網站本身。`main` 一更新，GitHub 會自動放上 Firebase Hosting：https://church-songs-4b217.web.app/
- 舊網址（GitHub Pages）會自動轉到新網址，所以 GitHub Pages 不要關掉
- `firebase.json`：Firebase Hosting 設定。字型會在瀏覽器留 7 天，換字型時請改檔名
- `source/setup-hosting.sh`：自動上線的一次性設定
- `source/`：原始程式和 Firestore 權限規則範本
