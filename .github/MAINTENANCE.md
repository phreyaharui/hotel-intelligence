# 網站發布與復原

## 接續查核

先看 [PROGRESS.md](../PROGRESS.md) 與目前工作分支。每次只取一個範圍和需要的欄位。以下指令在專案根目錄使用 Node 22 以上執行，離線讀取資料。外部資訊仍需另查原始公告。

| 工作 | 指令 |
| --- | --- |
| 列出所有範圍的即時待查數 | `node scripts/review.cjs summary` |
| 讀取單一範圍，預設列 5 筆 | `node scripts/review.cjs next SCOPE --limit 5` |
| 依識別碼讀取項目與編號來源 | `node scripts/review.cjs show SCOPE:ID` |
| 列出下一頁來源或讀取單筆全文 | `show SCOPE:ID --offset 5 --limit 5` 或 `show SCOPE:ID --data` |
| 登記已查核，保留所用網址 | `node scripts/review.cjs record SCOPE:ID done --source 1` |
| 記錄疑點與選填複查日 | `node scripts/review.cjs record SCOPE:ID issue --note "兩份公告日期不同" --due YYYY-MM-DD` |
| 將每週連線異常對回項目 | `node scripts/review.cjs alerts SCOPE` |
| 重新產生交接表 | `node scripts/review.cjs refresh`，可附單一範圍代碼 |

用進度表中的代碼替換 SCOPE，ID 從 next 取得。日期以台北時間為準。預設略過本月已有整筆查核日的項目，次月重新列出。可用 `--all` 瀏覽全部，或指定 `next SCOPE --round YYYY-MM-DD` 從該日另開一輪，續查時沿用同一天。新一輪只略過自起始日以來用 record 登記過的項目。變動與到期疑點優先。只在已查閱證據後登記 done，部分完成可用 issue 留下待查範圍。疑點若未填複查日會持續列出。

先更新需要修正的站內資料，再用 show 核對來源編號。可重複指定 `--source`，新增來源須先依發布流程存入對應資料。用 `--date YYYY-MM-DD` 可指定實際查核日。指定 `--due` 可提前或延後該項下一次複查，不影響另外要求的全站檢查。record 只寫入 `.github/review/<範圍>.json` 及進度表，網站資料和前台的更新日不會隨之更動。每筆保留最新結果、查核時的內容摘要值與證據網址，歷次變動由 Git 保存。儲存庫公開，請勿填入旅客資料、憑證或私人備註。

登記後的內容或網址變動會回到待查清單。更名或移除項目時，核對舊識別碼、搬移或結清原紀錄，避免遺留無法對應的查核結果。將資料、查核檔及進度表放在同一工作分支。結束一批時，更新進度表上方的交接文字，執行 refresh 和既有發布檢查。preflight 會驗證識別碼、日期、來源及登記格式，在 Actions 寫出最新統計，若表格落後則提示更新。

alerts 只讀取專案根目錄的 `source-review.json`，取自每週 Actions 的 source-review 產物。注意報告日期與輪查批次。連線結果不修改查核日或發布內容。

飯店開幕採用 checked，訂房採用 booking.checked。訂房涵蓋 2027 年有效項目及其他年份已有 booking 的項目。其他年份若要擴大訂房追蹤，請同步調整範圍與測試。篩選可加 `--year 2027` 或 `--status pending`。改名時保留 previousNames 且最早名稱放第一筆。品牌定位、星等或集團沿革的局部日期不套用到整筆品牌。

## 飯店開幕時間軸

每次開幕／重開／換牌時程有實質更新，先保留 `data/hotel-history.json` 既有事件，再追加有證據的新事件；日期是公告或事件日期，不是預計入住日。原預估與現行目標均寫在 summary 中；只有公告明示延期才使用「延期公告」或「開幕延後」。若兩個來源不同，並列並註明差異，不推定延期或取消。公告日期未標示時，`date: null`、`observed` 填入實際取得該資訊的日期；過往觀察日不可因新的查核而改寫。若只是工程、住宅或房價樣本，不視同正式飯店開幕。完整飯店沿革仍顯示全部事件，開幕時間軸自其中擷取與開幕時程相關的原始摘要及連結，不自動推定新日期。缺少明確時程的飯店保留待查標示。

## 首頁最近更新

每次實質異動準備發布時，於同一工作分支同步替換 `index.html` 中 `#startPrompt .latest-update` 的日期、標題、三行以內的摘要及對應站內連結。以已確認且實際納入本次發布的內容為準；若只有例行查核而資料未變動，或僅調整內部工具，不必改寫摘要。不要將查核日期誤作正式更新日期。首頁未設定搜尋或篩選條件時顯示此欄，查詢時由原有視圖邏輯收起。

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

## 親子權益與行政酒廊
依 2027/1/1 使用者決定，會員制度的兒童早餐、行政酒廊表格及完整規則只列會籍條款及其適用範圍，不加個別館的早餐價格、年齡、房型專案或時段等案例；會籍確實僅適用指定品牌、區域或參與館時需保留限制及官方來源。行政酒廊表格統一呈現「詳細使用規定請以各館別公告為準」。兩組表格及完整規則預設獨立收合，手機按欄分列且不壓縮中文字，未公布不代表免費、不代表禁止。過往館別研究保留於版本歷史供查證，勿重新顯示在公開會籍頁。
