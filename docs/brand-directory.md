# Hotel Groups & Brands｜集團與品牌百科
獨立目錄 data/directory/catalog.json；目前為既有資料標籤的候選索引，不代表已驗證的品牌所有權或集團關係。
groups / brands：各有永久 ID、名稱、別名、簡介、成立年、發源地、總部、創辦人、官方網站、來源、查證日期。未查證資料維持 null / PENDING，不推測。
relationships：以獨立紀錄描述 fromId、toId、type（OWNS_BRAND、OPERATES_BRAND、MANAGES_PROPERTY、LICENSES_BRAND、MARKETING_AFFILIATION、PARTNERSHIP）、effectiveFrom、effectiveTo、sources、verificationStatus。禁止以飯店聯盟推導所有權；企業母公司與營運集團分開。未經證據支持不建立 VERIFIED 關係。
propertyLinks：以永久 propertyId 連結集團與品牌；既有名稱映射均為 PROVISIONAL，需逐筆確認。品牌更名以 alias 與有效期間處理；ID 不因排序、名稱或集團變更而重算。
前端：新增獨立集團與品牌分頁、搜尋、集團與品牌詳情、開幕及歷史紀錄交叉連結；暫不顯示未經查證的公司背景或所有權。以本機靜態 JSON、textContent、安全 HTTP(S) 連結呈現，不增加追蹤器。集團及品牌資料定期複查，重大併購、品牌轉換優先處理。發布前測試去重、ID、關係方向、連結完整性、資料來源及瀏覽器操作。

## 目錄收錄界線（使用者確認）
集團品牌百科限具有多旅宿品牌或營運體系的飯店集團及其品牌（含獨立連鎖集團）。單體獨立飯店、單一旅宿品牌不建立公開品牌百科專頁；飯店聯盟不視為集團。既有候選 ID 保留，未確認是否符合目錄資格者不公開，避免僅憑名稱或目前資料庫飯店數推定。單體獨立飯店的歷史、特色、定位、官方網站及多筆外部 Review（具名旅遊媒體、專業評鑑、住宿評論等）直接呈現在飯店介紹。未開幕飯店不捏造入住評論；預覽或開發報導明確標示。Review 與開幕查證來源分開，不將評論直接當成開幕證據。
