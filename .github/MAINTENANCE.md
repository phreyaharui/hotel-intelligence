# 網站發布與復原

## 發布

1. 從最新的 main 建立工作分支。修改資料後執行 `sh scripts/preflight.sh`，需有 Node 22 以上及 Python 3.11 以上。
2. 新增來源網域時，先核對航空公司、飯店或出版者的正式網址、所有權和連結用途。執行 `python3 scripts/site_guard.py --list-hosts` 比對現有清單，經核對後才編輯 `.github/source-hosts.txt`。清單只記錄基準網域，無法證明內容正確或安全。
3. 本機 Git 可先檢查既有 hooks，再啟用 `git config --local core.hooksPath .githooks`。這只會影響目前的工作副本。網頁及 API 寫入不會執行本機 hook。
4. 先把候選版本推到工作分支，在 Actions 確認 Site preflight 通過，並驗證手機、電腦主要操作。確認 main 沒有新變更再合併。GitHub Pages 從 main 自動發版，只有在 GitHub 設為必要檢查時，平台才會阻止不合格的合併。
5. 確認 Pages 建置成功，比對公開 HTML、程式與資料檔，抽查導覽、搜尋及來源。檢查外部連結與回復點時，勿把密鑰或個資放入公開儲存庫或執行報告。

## 定期檢查

每週離線檢查全部來源格式及基準網域，對穩定的網址清單分四週輪查 HTTPS。每個連結只送 HEAD，不自動造訪轉址目的地。可從 GitHub Actions 的 Site security 下載 source-review 報告。先查 blocked_destination、tls_review、changed_host、missing。拒絕 HEAD、流量限制與逾時需另查，不直接刪除。新增或重排資料可能改變分批結果。

內容安全政策與來源隱私政策由 HTML 載入。頁面禁止內嵌子頁面。若需禁止外部網站嵌入本站，須由提供 HTTP 回應的主機設定 frame-ancestors。Permissions-Policy 同樣須由主機設定。

## 回復

- 上線前基準分支為 `backup/before-security-20261220`。日常回復優先選擇最近一次通過驗收的版本，保留其後無關的資料更新。
- 如為單一異常提交，從最新 main 建立修復分支，用 `git revert` 還原該筆變更，重新測試再交付。若僅有資料錯誤，可從已驗證的提交取回指定檔案。避免強制覆寫 main。
- Site security 在 main 通過檢查後建立 snapshot，保存 30 天。可下載並解壓到新的空目錄，比對內容，依原發布流程復原。快照與備份分支皆在同一 GitHub 帳號，仍應保留獨立備份。
- 若懷疑帳號失守，先從可信裝置檢查 GitHub 工作階段、授權與金鑰，確認安全後再以可信版本復原。
