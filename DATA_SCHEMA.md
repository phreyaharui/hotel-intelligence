# V20 資料規格（Alpha 1）
data/upcoming/{region}.json 為新版候選資料；原 data/{region}.json 不變。
每筆包含 id（永久不透明識別碼，不重算、不重用）、region、name、country、city、brand、group、propertyType、openingKind、openingYear（整數或 null 表示 TBA）、timing、sources、sourceStatus、verificationStatus、lifecycle、dates、history、legacy。
group / propertyType / openingKind 未確認可為 null；不得以聯盟當集團。品牌合作不等於所有權。獨立品牌保留名稱。
sources: [{url,classification,verified}]；classification 可為 OFFICIAL、MEDIA_REPORTED、DEVELOPER_REPORTED 或 null（待查證）。品牌公告才屬 OFFICIAL；媒體轉述開發商仍屬 DEVELOPER_REPORTED。舊 official 僅存 legacy，不直接採信。
verificationStatus: PENDING / VERIFIED；lifecycle: ACTIVE / REVIEW / DORMANT / ON_HOLD / CANCELLED / OPENED。遷移初始 REVIEW，不表示已查證或停工。dates 包含 migrated、firstRecorded、lastVerified、lastMaterialProgress、archived；未知為 null。history 保留變更事件。legacy 完整保存原物件。
未查證資料不得計入已查證統計。正式趨勢預設排除開發商單一來源。ACTIVE/REVIEW 可追蹤；DORMANT/ON_HOLD/CANCELLED 封存不計；OPENED 移歷史。過期立即複查；官方每6月、媒體及開發商每3月複查，36/24/12月無進展觸發人工審查，不自動淘汰。封存每年複查，可靠新證據可恢復同 ID。錯誤、重複、不合資格保留修正紀錄。
