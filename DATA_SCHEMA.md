# V20 資料規格（Alpha 1）
data/upcoming/{region}.json 為新版候選資料；原 data/{region}.json 不變。
每筆包含 id（永久不透明識別碼，不重算、不重用）、region、name、country、city、brand、group、propertyType、openingKind、openingYear（整數或 null 表示 TBA）、timing、sources、sourceStatus、verificationStatus、lifecycle、dates、history、legacy。
group / propertyType / openingKind 未確認可為 null；不得以聯盟當集團。品牌合作不等於所有權。獨立品牌保留名稱。
sources: [{url,classification,verified}]；classification 可為 OFFICIAL、MEDIA_REPORTED、DEVELOPER_REPORTED 或 null（待查證）。品牌公告才屬 OFFICIAL；媒體轉述開發商仍屬 DEVELOPER_REPORTED。舊 official 僅存 legacy，不直接採信。
verificationStatus: PENDING / VERIFIED；lifecycle: ACTIVE / REVIEW / DORMANT / ON_HOLD / CANCELLED / OPENED。遷移初始 REVIEW，不表示已查證或停工。dates 包含 migrated、firstRecorded、lastVerified、lastMaterialProgress、archived；未知為 null。history 保留變更事件。legacy 完整保存原物件。
未查證資料不得計入已查證統計。正式趨勢預設排除開發商單一來源。ACTIVE/REVIEW 可追蹤；DORMANT/ON_HOLD/CANCELLED 封存不計；OPENED 移歷史。過期立即複查；依開幕距離動態複查（官方最長180天，媒體及開發商最長90天），36/24/12月無進展觸發人工審查，不自動淘汰。封存每年複查，可靠新證據可恢復同 ID。錯誤、重複、不合資格保留修正紀錄。

## Beta：依開幕距離與工程階段複查
官方來源複查上限：距預計開幕至少365天或TBA為180天，180–364天為90天，90–179天為30天，不足90天為14天。媒體及開發商最長90天。已知階段可縮短週期：裝修90天、籌備30天、即將開幕14天；未知不推測階段。
expectedOpeningStart / expectedOpeningEnd 為有證據支持的日期窗口；僅知年份時採該年起訖作保守複查窗口，不當作實際開幕日。重大異動 materialChangeAlert 立即排入優先複查，無新消息不表示停工或取消。
dates.lastSourceReview 為查閱日期；lastVerified 為支持目前紀錄的查證日期；lastEvidenceAsOf 為可確認的來源內容／快照日期（未知可省略，不可編造）；lastMaterialProgress 只在有新實質進展時更新。重讀舊公告不可冒充新進度或重設已知舊快照的時效。逾期仍保留紀錄及來源，等待複查。

## 集團與品牌百科
詳見 docs/brand-directory.md。data/directory/catalog.json 獨立管理 groups、brands、relationships、propertyLinks；候選名稱與關係必須標記 PENDING 或 PROVISIONAL，不能當作已確認所有權。

集團品牌百科僅公開已確認符合多旅宿品牌／營運體系的集團及其品牌。單體獨立飯店保留原有識別碼，背景直接整合至 propertyProfile（summary、history、design、positioning、features、officialWebsite、sources、lastVerified；未知可省略或為 null）。sources 僅為支持客觀介紹的來源（title、url、checkedAt），與開幕證據分開管理；不收錄住宿評論、評分、排名或另設 reviews 陣列。候選品牌 ID 不刪除，待查資格者不公開。

品牌百科涵蓋符合資格集團的完整住宿品牌體系（含平價、中階、高端、長住與奢華），與開幕資料庫收錄條件獨立。品牌可設 segment（官方定位文字）、openingCoverage（TRACKED / DIRECTORY_ONLY / PENDING）；未查證不推定。DIRECTORY_ONLY 不主動蒐集開幕紀錄，亦不顯示誤導性的零開幕統計；個別符合原收錄條件的飯店可經獨立審核。品牌目錄不得自動建立飯店紀錄。

## 第一層行政區
可選 adminArea1（英文或當地通用名稱）、adminArea1Zh（通用繁體中文）、adminArea1Type（當地行政區類型）、adminArea1Aliases（搜尋別名陣列）、locationSource（地理來源或推導依據）、locationVerification（VERIFIED / LOCALITY_MAPPING / PENDING / NOT_APPLICABLE）。僅第一層，不新增第二層。從既有城市推導的資料標為 LOCALITY_MAPPING，不視為已查證飯店地址；未確定地點留空。行政區查證獨立於開幕查證。索引保留雙語及別名，國家與行政區連動；中文優先顯示。
