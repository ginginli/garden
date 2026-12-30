# GardenHorizons.org — GPT 流量增长执行任务清单

> 项目目标：AI Search / ChatGPT Referral Traffic　|　执行版 v1.0　|　适用于开发、内容和数据团队
>
> 本文件为原始任务清单的仓库存档 + 实时进度追踪。每完成一项将勾选 `[x]` 并在「交付记录」中补充上线 URL / 证据。

## 进度总览

| Sprint | 范围 | 状态 |
| --- | --- | --- |
| Sprint 1 | 技术和数据基础（GH-001 ~ GH-007） | 已完成（TASK-003 GSC/BWT 提交、TASK-001 日志确认待你在平台侧操作） |
| Sprint 2 | Calculator AI 答案资产（GH-008 ~ GH-014） | 进行中（TASK-010/011 待游戏内核实） |
| Sprint 3 | 问题答案页面（GH-015 ~ GH-021） | 已完成 |
| Sprint 4 | 数据开放与引用（GH-022 ~ GH-027） | 进行中（数据集/API/证据模板/引用政策/追踪模板已交付；真实游戏内测试、YouTube 频道与视频待外部操作） |
| Sprint 5 | AI Benchmark（GH-028 ~ GH-032） | 进行中（20 条 Prompt 与结果数据库模板已建立；实际 ChatGPT 测试运行待账号操作） |

## 任务状态清单

### 二、P0：技术抓取与 AI Search 入口
- [x] TASK-001：开放 OAI-SearchBot
- [x] TASK-002：建立 AI 可抓取页面标准
- [x] TASK-003：建立 AI 内容页面 Sitemap
- [x] TASK-004：建立页面抓取监控

### 三、P0：建立 Garden Horizons Verified Data Engine
- [x] TASK-005：建立统一游戏数据源
- [x] TASK-006：数据验证系统
- [x] TASK-007：建立公开数据变更日志

### 四、P0：重做 Calculator，形成 AI 答案核心资产
- [x] TASK-008：Calculator 首屏增加 Direct Answer
- [x] TASK-009：Calculator 增加公式分解
- [ ] TASK-010：明确 Weight 公式（进行中：公式行为测试已完成；实际游戏机制/base weight 适用范围/边界重量待游戏内测试 test-001）
- [ ] TASK-011：明确 Mutation Stacking 机制（进行中：计算器已对多变异叠加标注 Unverified/Conflicting 警告；/guides/mutation-stacking/ 规则页已上线；组合实测 test-005/006 待执行）
- [x] TASK-012：增加 Calculator 数据覆盖信息
- [x] TASK-013：增加 Calculator 自动化测试
- [x] TASK-014：增加 Calculation Methodology

### 五、P0：建立 AI 优先答案页面
- [x] TASK-015：建立核心页面与问题归属表
- [x] TASK-016：建立 Best Crops 页面
- [x] TASK-017：建立 Money Making Guide
- [x] TASK-018：建立 Mutation Database
- [x] TASK-019：建立 Mutation Stacking Guide
- [x] TASK-020：建立 Plant Data 页面

### 六、P1：独特证据
- [x] TASK-021：公开 Game Data Dataset
- [x] TASK-022：建立独立 Data API
- [ ] TASK-023：建立真实游戏测试证据（页面/证据模板/CLI 已交付：/data/testing/；真实 in-game 测试 test-001..010 待执行）
- [x] TASK-024：建立真实更新追踪

### 七、P1：外部引用网络建设
- [x] TASK-025：建立 Reddit 内容引用策略
- [ ] TASK-026：建立 YouTube 测试视频体系（体系文档/6 条视频规划/描述模板已交付：docs/youtube-video-system.md；频道与视频待站点所有者发布）
- [x] TASK-027：建立 Community Data Contribution

### 八、P1：AI Answer 页面模板
- [x] TASK-028：所有答案型页面统一模板
- [x] TASK-029：建立可引用的 Direct Answer 内容标准
- [x] TASK-030：增加来源和方法论组件
- [x] TASK-031：FAQ 建设

### 九、P1：站内链接和页面意图管理
- [x] TASK-032：建立 Topic Graph
- [x] TASK-033：建立页面 Intent Ownership

### 十、P1：AI 推荐测试与反馈循环
- [x] TASK-034：建立固定 ChatGPT Prompt Benchmark
- [ ] TASK-035：Benchmark 结果数据库（字段与 CSV 模板已建立：docs/benchmark-results.csv；尚无真实运行记录，待首次 ChatGPT 测试）
- [ ] TASK-036：根据 AI 回答反向补内容（每周流程已写入 docs/ai-prompt-benchmark.md；待首次真实运行后填写缺口 → 任务）

### 十一、P2：提升独立数据来源价值
- [x] TASK-037：建立可引用的数据卡片
- [x] TASK-038：建立数据引用说明
- [ ] TASK-039：建立社区数据引用追踪（字段与 CSV 模板已建立：docs/external-reference-tracking.md、docs/external-references.csv；尚无真实外部引用记录）

### 十二、P2：品牌与站点识别
- [x] TASK-040：建立一致的站点实体描述
- [x] TASK-041：完善 About / Editorial / Data Policy

---

## 交付记录

（每完成一项在此追加：任务、上线 URL、文件、验收证据）

### Sprint 1

- **TASK-001 开放 OAI-SearchBot**：`robots.txt` 显式允许 `OAI-SearchBot`、`ChatGPT-User`、`GPTBot`（按确认“两者都允许”），保留后台 `/admin/`、`/private/`、`/api/private/` 禁止规则与 `Sitemap: https://gardenhorizons.org/sitemap.xml`；此前已实测 robots.txt 200、OAI-SearchBot UA 获取核心页面 200。**待你在平台侧确认**：Vercel 日志出现 OAI-SearchBot 访问记录、WAF/防火墙无额外 Bot 规则。
- **TASK-002 AI 可抓取页面标准**：`scripts/build.js` 新增 `assertAnswerPageStandards()`，构建时强制校验生成页面必须有 `<title>`、`<h1>`、canonical、`Direct Answer`、`<main>` 正文；`scripts/monitor-crawl.js` 对线上页面做同一标准 + robots/indexable/正文长度检查；所有生成页面正文与数据表均为静态 HTML，不依赖 JS 执行；匿名无登录、无弹窗遮挡。
- **TASK-003 AI 内容页面 Sitemap**：`sitemap.xml`（索引）+ `sitemap-pages.xml`（26）、`sitemap-data.xml`（2）、`sitemap-guides.xml`（0）、`sitemap-tools.xml`（1）；生成页 `lastmod` 基于内容哈希 `scripts/page-lastmod.json`，仅内容变化时更新，手写页取 git 最后提交日期；排除后台与私有路径。**待你在平台侧操作**：将 `https://gardenhorizons.org/sitemap.xml` 提交到 Google Search Console 与 Bing Webmaster Tools（需账号权限）。
- **TASK-004 页面抓取监控**：`scripts/monitor-crawl.js`（`npm run monitor`）按 sitemap 逐页检查 HTTP 状态、robots(OAI-SearchBot) 允许、canonical、H1、Title、Direct Answer、正文可读长度、5xx/空白页，输出指定字段 JSON+Markdown 到 `reports/crawl-monitor-YYYY-MM-DD.{json,md}`；支持 `--local` 离线校验与 `--base` 指定站点；`.github/workflows/crawl-monitor.yml` 每日 06:00 UTC 自动运行并上传报告（推送后生效）。本地运行证据：`Checked 29 URL(s): 29 passed, 0 failed.`
- **TASK-005 统一游戏数据源**：`data/*.json`（`plants.json` 26、`mutations.json` 17、`mutation-combinations.json` 5、`weather.json` 7、`growth-stages.json` 3、`color-variants.json` 3、`sources.json`、`meta.json`、`game-versions.json`、`stacking-rules.json`、`verification-records.json` 10、`data-change-log.json`）；原数值全部保留并标注 `community_reported`、来源 `fandom-wiki`、`last_verified: null`；`calculator/calculator-data.js` 由 `npm run build` 自动生成并带“勿手改”注释；测试验证生成数据与 `/data/*.json` 深比较一致。
- **TASK-006 数据验证系统**：本地审核 CLI `scripts/verify-data.js`（`list` / `show` / `check` / `add` / `complete` / `set-status`），强制 pending 记录不得带观测值/证据/测试人/日期，`complete --result passed --verify-target plants:carrot ...` 有真实证据时才可将条目升级为 Verified，并自动追加 `data/data-change-log.json`；静态只读面板 `/data/verification/`（`scripts/pages/data-verification.js`）展示状态计数、四种状态定义、全部验证记录、来源类型与维护流程。`node scripts/verify-data.js check` 证据：`Verification records OK: 10 total, 10 pending, 0 completed.`
- **TASK-007 公开数据变更日志**：`/data/changelog/`（`scripts/pages/data-changelog.js`）按模板展示 Game Version / Verification Date / Changelog Date / Added & Removed Plants / Updated Base Values / Mutation Multipliers / Weather Rules / Stacking Rules / Seed Costs / Source / Related Pages，以及逐字段 Changes（previous → current + source + verification）；首条记录 `2026-12-30-unified-data-source`；无真实游戏版本/核验日期时显示 “Not recorded”，不伪造日期。

### Sprint 2

- **TASK-008 Calculator 首屏 Direct Answer**：`/calculator/`（`scripts/pages/calculator.js` 生成 `calculator/index.html`）Title/Meta Description/Direct Answer 三段与清单逐字一致；Direct Answer 位于 Calculator 上方且在初始 HTML 中；无 “100% accurate / most accurate” 表述（测试断言）。
- **TASK-009 公式分解**：`calculator/calculator.js` 结果面板展示 Plant / Base Value / Weight / Weight Factor / Ripeness Factor / Color Variant Factor / Mutation Calculation / Final Sell Value 8 步；每步可点击展开来源与公式说明（`window.GH_FACTOR_INFO` 与页面 `#formula` 表一致）。
- **TASK-010 Weight 公式（进行中）**：`calculator/calculator-core.js` 实现 `(weight ÷ base_weight)²` 并记录舍入规则 `Math.round`（仅最终一步）；`tests/calculator.test.js` 覆盖默认重量、Double/Half 权重、小数重量、最小/最大边界、非法输入。**未完成部分**：游戏内实际机制、base weight 是否适用于全部植物、真实边界重量需人工执行 `test-001`（不伪造）。
- **TASK-011 Mutation Stacking（进行中）**：单 Mutation 直接使用自身倍率；多 Mutation 采用加性假设并在结果面板与计算核心标记 `conflicting` + 警告文案；互斥组合 `soaked+flooded`、`chilled+snowy` 抛错并禁用；`/guides/mutation-stacking/` 规则页与组合实测仍待 Sprint 3（TASK-019、`test-005/006`）。
- **TASK-012 Calculator 数据覆盖信息**：Calculator 页面 `#data-coverage` 面板由 `dataCoverage()` 实时计算：Plants `0 verified / 26 total known`、Mutations `0 verified / 17 total known`、Mutation Combinations `0 tested / 5 documented`、Current Game Version `Not recorded`、Last Verification `Not recorded`、Data Status `Community Reported`；附说明“覆盖数量≠准确度”。
- **TASK-013 Calculator 自动化测试**：`tests/calculator.test.js`（`npm test` 入口 `node --test tests/*.test.js`）15 项全部通过，覆盖：26 种植物基础值/默认重量、不同重量输入、Unripe/Ripened/Lush、Silver/Gold、单 Mutation、组合 Mutation、多 Mutation 加性+未验证标记、互斥 Mutation 抛错、最小/最大输入、小数重量、非法/空输入、生成数据与 `/data/*.json` 同步、页面 Title/Meta/H1/Canonical/Direct Answer 先于 Calculator/覆盖计数/公式框。运行证据：`tests 15 pass 15 fail 0`。
- **TASK-014 Calculation Methodology**：`/calculator/#formula` 包含公式定义、8 个 FACTORS 参数表（含义/公式/来源/说明）、计算步骤、舍入规则、已验证 vs 未验证机制、Known Exceptions、数据来源（Fandom Wiki / Community Reported）与验证/测试入口链接。

### Sprint 3

- **TASK-015 核心页面与问题归属表**：新增 `docs/intent-ownership.md`（Target Query / Primary URL / Supporting URL / Current Content / Competitor / Missing Evidence / Last Reviewed，覆盖全部核心问题与归属冲突规则）与 `docs/topic-graph.md`（Topic Graph 与链接要求/证据）。各核心页面均为独立 Direct Answer、独立表格/事实、独立数据或计算依据，无重复 intent URL；mutation/plant 使用页面内稳定锚点而非薄页面。
- **TASK-016 Best Crops**：`/best-crops/`（`scripts/pages/best-crops.js` → `best-crops/index.html`）。包含 Sell Value、Seed Payback、Profit per Harvest、Repeat-Harvest（如实标注 “Not ranked yet”，harvest_type 未记录）、Beginners、Budget、Free/Seed Pack、Under Mutation Conditions 8 个排名；每个排名带游戏版本、重量、成熟度、颜色变体、Mutation 条件、Seed Cost、Harvest Type、排名公式、数据验证日期。共用计算在 `scripts/lib/rankings.js`。
- **TASK-017 Money Making Guide**：`/guides/make-money-fast/`（`scripts/pages/make-money-fast.js` → `guides/make-money-fast/index.html`）。结构覆盖 Quick Answer、Best Farming Method by Budget、Early/Mid/Late Game、Single vs Multi Harvest、Seed Payback、Profit per Hour（标注未记录/无法排名）、How Mutations Affect Profit（Onion 示例卡）、How to Calculate Crop Profit、Common Farming Mistakes、FAQ、Data Sources and Verification；所有策略均由同一数据进行 `round(...)` 计算或明确标注无数据。
- **TASK-018 Mutation Database**：`/mutations/`（`scripts/pages/mutations.js` → `mutations/index.html`）。17 个 mutation 全字段：名称/倍率/获取天气/获取条件/Event（数据集无 event 标签，如实记录）/Admin/组合条件/互斥/自然获得/数据状态/核验日期/来源；含组合表、互斥表与详情卡稳定锚点 `/mutations/#mutation-<id>`（替代薄页面）。
- **TASK-019 Mutation Stacking Guide**：`/guides/mutation-stacking/`（`scripts/pages/mutation-stacking.js` → `guides/mutation-stacking/index.html`）。含单 Mutation 倍率、Additive vs Multiplicative 示例（Ripened Carrot 75/72/147/90）、规则表、组合与互斥、天气规则、Calculator 使用、Methodology；每个组合标明 Tested / Game Version / Test Result / Status，未实测处标注 pending（test-005/006）不伪造结果。
- **TASK-020 Plant Data**：`/plants/`（`scripts/pages/plants.js` + `assets/plants.js` → `plants/index.html`）。26 植物表格列：Plant / Rarity / Base Value / Base Weight / Seed Cost / Harvest Type / Verified；支持搜索、稀有度/价值区间/收获类型筛选（`assets/plants.js`），每行/每卡可点击进入详情锚点 `#plant-<id>`，Calculator 链接 `/calculator/?plant=<id>` 自动载入植物（`calculator/calculator.js` 读取 `?plant=`），全部由 `/data/*.json` 生成。
- **TASK-032 Topic Graph**：`docs/topic-graph.md` 按清单建立 Plants / Crop Value / Mutations / Farming / Weather / Updates 结构，并记录核心入口与必选链接证据；构建期内部链接检查 40 页 0 断链；sitemap 分组 tools=1 / data=5 / guides=2 / pages=32。
- **TASK-033 Page Intent Ownership**：`docs/intent-ownership.md` 列出全部核心问题的主 URL、支持 URL、当前内容、竞品状态（未审计项如实标注，不编造竞品 URL）、缺失证据与复核日期；给出 best-crops vs profit、mutations vs stacking、calculator vs formula 等归属规则。

### Sprint 4

- **TASK-021 公开 Game Data Dataset**：`/data/`（`scripts/pages/data.js` → `data/index.html`，`scripts/lib/api.js` 生成静态文件）。8 个数据集（plants / mutations / weather / seed-costs / crop-values / mutation-compatibility / verification / changelog）同时提供可抓取 HTML 表格、JSON、CSV 下载；展示 Data Version / Schema Version / Game Data Version / Last Verified / Data Status / 数据来源 / License & Usage Policy / 更新记录；构建输出 `api: 17 static files under /data/api/`。
- **TASK-022 独立 Data API**：`/api/data/<dataset>.json` 与 `.csv`、`/api/data/index.json`（静态文件物理位于 `data/api/`，`vercel.json` rewrite `/api/data/:path*` → `/data/api/:path*`）。每个 JSON 含 `dataset / title / description / data_version / schema_version / game_version / last_verified / updated_at / verification_status / source_ids / sources / citation_url / license_url / record_count / records`；`/data/` 提供端点表、稳定字段、版本控制、更新日期与使用规则；无后台/私密字段。测试 `tests/site.test.js` 校验信封字段、CSV 行数、plants 记录与 `/data/*.json` 深相等。
- **TASK-024 真实更新追踪**：`scripts/check-data-freshness.js`（`npm run audit`）输出 Game Data Version / Data Version / Last Verified / Data Status / Update Announcement / 过期天数告警 / 验证与修改队列 / 重要更新日期；`scripts/verify-data.js record-version --version ... --date ... --announcement-url ...` 更新 `data/meta.json`、`data/game-versions.json` 与 changelog；`/data/` 展示同名字段与公告链接（当前如实为 Not recorded / 10 pending）。流程文档 `docs/update-tracking.md`；不把部署/构建日期伪装为验证日期。
- **TASK-025 Reddit 内容引用策略**：`docs/reddit-strategy.md`：问题发现主题、问题到 canonical URL 映射、回答结构、披露规则、subreddit 合规、手动记录要求；明确不自动发帖、不造假账号/测试/广告；未创建任何 Reddit 账号或内容。
- **TASK-027 Community Data Contribution**：`docs/community-contribution.md`：可提交字段、必需证据、`/feedback/` 人工收件（无后端自动入库）、防垃圾规则、审核流程、贡献者记录；只允许通过 `verify-data.js complete` 的通过且有证据测试升级 Verified，不会自动标 Verified；`/data/testing/` 与 `/data/citation-policy/` 公开说明提交与证据标准。
- **TASK-023 Testing Evidence（进行中）**：`/data/testing/`（`scripts/pages/data-testing.js` → `data/testing/index.html`）已上线：10 条 pending 测试卡按 Test / Game Version / Plant / Base Weight / Observed Weight / Observed Sell Value / Calculated Sell Value / Difference / Test Evidence / Result / Notes 模板展示；含 Required Evidence Standard、CLI 记录示例、汇总表、FAQ。**待完成**：真实游戏内测试 test-001..010（无实测数据，页面明确写 “No in-game test has been completed yet”，未伪造任何结果）。
- **TASK-026 YouTube 测试视频体系（进行中）**：`docs/youtube-video-system.md` 已建立 6 条视频规划、描述模板（canonical 链接 + 数据版本 + 免责声明）、测试同步回写流程与嵌入规则；无频道/视频发布，未伪造视频或嵌入。
- **TASK-028~031 模板/标准/组件/FAQ**：详见 `docs/ai-answer-page-standard.md`；`answerPage` + `assertAnswerPageStandards` 统一模板并构建期强制校验；7 个页面 Direct Answer 47–73 词（mutations 已从 85 词压缩至范围内）；`sourcesVerification` 输出 Game Version / Last Verified / Test Method / Source Type / Evidence / Known Exceptions / Data Status；所有答案页 6 条 FAQ 由数据生成并互相区分。
- **TASK-037 可引用数据卡片**：`/data/#data-cards` 7 张卡片（Carrot Base Value、Carrot Base Weight、Foggy Multiplier、Starstruck Multiplier、Ripened Multiplier、Gold Multiplier、Mutation Stacking Rule），每张含 Data Point / Value / Game Version / Last Verified / Test Method / Source / Verification Status；按钮 Copy Citation / Copy Data（`assets/data-cards.js`，带 clipboard fallback 与状态提示）/ Download CSV / View Verification Record / Link to Original Data。
- **TASK-038 数据引用说明**：`/data/citation-policy/`（`scripts/pages/data-citation-policy.js`）：如何引用数据（Dataset/Data Point/Calculator 示例）、如何链接具体页面（canonical URL 表）、如何引用游戏版本、Verified vs Community Reported 区分与引用措辞、如何报告数据错误、如何申请数据集使用；FAQ 6 条。
- **TASK-040 一致的站点实体描述**：`GardenHorizons.org is an independent Garden Horizons game data, calculator, and strategy resource for Roblox players.` 已统一出现在首页 `index.html` footer、About、Calculator、`/data/` 及所有生成页 footer/JSON-LD `about`；不冒充官方 Wiki/开发者/官方背书。
- **TASK-041 About / Editorial / Data Policy**：`/about/`（`scripts/pages/about.js`）：About GardenHorizons.org、Data Verification Policy、Editorial Policy、Correction Policy、Source Policy、Game Version Policy、更新流程与 Feedback；FAQ 6 条。
- **补充交付（英文旧页与多语言页接入）**：`/`, `/codes/`, `/updates/`, `/stock/`, `/secrets/`, `/adminabuse/`, `/feedback/` 及 `/ph/*`、`/vn/*` 全部 18 个多语言页面现由 `scripts/lib/legacy-pages.js` + `scripts/pages/legacy.js` / `localized.js` 从 `data/*.json`（含新增 `data/codes.json`、`data/sources.json` 的 `legacy-site-content`）统一生成；新增 `assets/copy-code.js` 复用复制交互，去掉手写页面里的实时库存/自动更新/未核实日期与“官方”宣称，保留 YouTube 嵌入、5 分钟计时器、Formspree 表单与 FAQ；统一输出 Direct Answer、canonical、hreflang（en/tl/vi/x-default）、本地化导航与页脚，并补充 7 项集成测试（共 32 项通过）与本地抓取监控 40/40 通过；`llms.txt` 与 `llms-full.txt` 现由 `scripts/lib/llms.js` 在构建时从 `data/*.json` 生成，不再保留手写旧宣称。
- **补充交付（Fandom Wiki 自动抓取）**：新增 `scripts/sync-fandom.js`（`npm run sync-fandom`，默认 dry-run，`--apply` 写回数据）通过 Fandom MediaWiki API 抓取 `Category:Plants` 全部 67 个植物页面与 `Mutations` 页面 23 行变异表，解析 `{{Seeds}}` 模板与变异倍率表；仅对已收录条目同步 `rarity / base_value / base_weight / seed_cost / multiplier`，Verified 条目跳过，新页面/新变异只在 `reports/fandom-sync-YYYY-MM-DD.{json,md}` 报告不自动新增；`--apply` 更新 `data/plants.json`、`data/mutations.json`、`data/meta.json`、`data/sources.json` 的 `retrieved_at`，并追加 `${date}-fandom-wiki-sync` 公开 changelog（保持 Community Reported，不伪造验证日期）；`/data/changelog/` 的 Direct Answer 与 FAQ 改为读取最新 changelog 条目。2026-12-30 首次运行更新 11 个植物字段与 2 个变异倍率（如 tomato base value 60→120、orange 1000→1800、olive 10000→9000、salad/banned 20→10）；随后按确认规则新增 `--include-new`：只自动收录字段完整的 26 个新植物（rarity + base_value + base_weight，seed_cost 可选，尝试下载 wiki 缩略图到 `calculator/images/plants/`，失败回退 `/icon.png`）和 4 个新非 Variant 变异（Strange ×2、Void ×4.5、Party ×11.5、Ancient ×7.5），写入现有 `/plants/` 与 `/mutations/` 页面（无新独立薄页面），总数从 26 植物/17 变异增至 52/21，16 个字段不完整/无模板的 wiki 植物页继续只留在报告；收录条目均为 Community Reported、`last_verified: null`，不伪造验证日期。定时方式改为 Qoder 本地 Agent 每周五 00:00 UTC 运行 crawl（`--apply --include-new`）→ build → test → 全部通过才 commit/push，失败不推送；`.github/workflows/fandom-sync.yml` 保留为 `workflow_dispatch` 手动备份。页面中硬编码的 26/17 数量已改为动态读取数据；新增 `tests/fandom-sync.test.js` 共 6 项解析/构建/防覆盖测试，`npm test` 38/38 通过，收录后二次 dry-run 显示 0 变更、剩余 15 个不完整植物页（幂等）。

### Sprint 5

- **TASK-034 固定 ChatGPT Prompt Benchmark**：`docs/ai-prompt-benchmark.md` 固定 GH-001 ~ GH-020 共 20 条 Prompt 与目标页面（逐字按清单），记录运行频率与需记录的模型/搜索模式/日期字段。
- **TASK-035 Benchmark 结果数据库（暂缓）**：`docs/benchmark-results.csv` 已按清单建立 14 列字段模板（Prompt ID / Prompt / Test Date / AI Platform / Model / Search Mode / GardenHorizons Mentioned / GardenHorizons URL Cited / Cited Page / Competitor Mentioned / Competitor URL / Answer Accuracy / Missing Content / Test Notes）；尚无真实 ChatGPT 运行记录，用户决定暂缓，不编造数据。
- **TASK-036 AI 回答反向补内容工作流（暂缓）**：8 步每周流程已写入 `docs/ai-prompt-benchmark.md`；依赖 TASK-035 真实结果，用户决定暂缓。
- **TASK-039 社区数据引用追踪（进行中）**：`docs/external-reference-tracking.md` + `docs/external-references.csv`（平台 / URL / 引用页面或 API / 是否署名 / 引用数据版本 / 状态标签是否保留 / 备注）；当前无真实外部引用记录，不编造。

---

## 原始任务清单全文

下面这份是直接交给开发执行的任务清单。目标不是传统 SEO 排名，而是：

**让 GardenHorizons.org 成为 ChatGPT 回答 Roblox Garden Horizons 玩家问题时，愿意检索、推荐、引用和链接的高可信信息来源。**

策略重点：建立竞品难以复制的结构化游戏数据、可验证计算结果、清晰的直接答案、公开更新记录和外部引用证据。不能保证 ChatGPT 一定推荐某网站，但可以系统性提高网站被检索、理解和引用的机会。

以下任务按优先级排序，开发可以直接拆成 GitHub Issues。

项目目标：AI Search / ChatGPT Referral Traffic　|　执行版 v1.0　|　适用于开发、内容和数据团队

### 一、项目 KPI：所有工作以 AI 引荐为最终目标

不要把“增加页面数量”“增加关键词”“Google 排名提高”作为项目最终成功标准。

North Star

**GardenHorizons.org 在 Garden Horizons 相关玩家问题的 ChatGPT 答案中，被推荐、链接或引用的频率持续增长。**

建立以下四类指标：

| KPI | 统计内容 | 目标 |
| --- | --- | --- |
| AI Mention Rate | 测试问题中提及 GardenHorizons.org 的比例 | 持续增长 |
| AI Citation Rate | 测试问题中直接引用本站 URL 的比例 | 持续增长 |
| AI Answer Ownership | 目标问题是否由本站对应页面提供最佳答案 | 核心问题尽可能覆盖 |
| AI Referral Sessions | 来自 ChatGPT、Perplexity 等 AI 平台的实际访问 | 持续增长 |

另外记录：

- ChatGPT 是否推荐竞争对手
- 是否推荐本站但未链接
- 是否链接本站，但没有引用核心数据
- 引用的是 Calculator、Wiki、Guide 还是 Data 页面
- 引用页面是否真的能满足问题

**执行原则：先建立可信的数据与答案资产，再建立引用网络。**

### 二、P0：技术抓取与 AI Search 入口

目标：让 ChatGPT Search 有机会发现、抓取、理解和引用网站内容。

#### TASK-001：开放 OAI-SearchBot

P0 / 必须完成

开发任务：

- 检查 `robots.txt`
- 允许 `OAI-SearchBot` 抓取公开答案页面
- 检查是否有 CDN、WAF、Cloudflare Bot Fight Mode 或安全规则拦截
- 检查页面是否返回正常 HTTP 200
- 不允许因为 User-Agent 是 AI Bot 就向其返回空白页面、验证码或异常内容
- 检查 OpenAI 官方公布的爬虫 IP 规则，确认站点允许其正常访问
- 不要为了 ChatGPT Search 而误开放后台、管理页面、用户私密数据

建议 robots.txt：

```txt
User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/private/

Sitemap: https://gardenhorizons.org/sitemap.xml
```

说明：这里示例为允许 Search Bot、单独限制 GPTBot。是否允许 GPTBot 是另一个独立的内容训练授权决定，不是获得 ChatGPT Search 引荐的必要条件。OpenAI 官方明确区分两种 Bot。

官方文档：https://developers.openai.com/api/docs/bots

验收标准：

- `robots.txt` 可正常访问
- OAI-SearchBot 未被禁止
- Sitemap 地址正确
- 网站日志中可识别 OAI-SearchBot 访问
- CDN/WAF 不拦截正常抓取
- 核心页面能够被匿名访问

#### TASK-002：建立 AI 可抓取页面标准

所有主要答案页面必须符合：

- 首屏直接包含页面核心答案，不依赖用户点击后才出现
- 核心数据在初始 HTML 中可读取
- Calculator 的计算公式与数据表不能只存在 JavaScript 状态里
- 不使用图片替代关键文字表格
- 不把关键数据放在登录后或必须交互后才能显示的内容中
- 页面主内容不被广告、弹窗或 Cookie 层遮挡
- 页面有独立 URL 和正确的 canonical
- 页面有清晰 H1、H2、表格、FAQ
- 重要页面返回 200，而不是依赖前端路由后才显示内容
- 对于无效页面，正确返回 404 或 410

#### TASK-003：建立 AI 内容页面 Sitemap

为以下内容生成独立 Sitemap：

```plaintext
/sitemap.xml
/sitemap-pages.xml
/sitemap-data.xml
/sitemap-guides.xml
/sitemap-tools.xml
```

要求：

- 每个 Sitemap 只包含 canonical、可索引的正式页面
- 更新页面时更新 `lastmod`
- 不用每次部署都伪造更新时间
- 排除后台、搜索结果页、参数重复页、测试页
- 提交 Sitemap 到 Google Search Console 和 Bing Webmaster Tools
- 确保 AI 搜索引擎能够通过公开网页、链接和 Sitemap 发现内容

#### TASK-004：建立页面抓取监控

开发一个自动任务，每天检查：

- HTTP 状态
- robots 是否允许
- canonical 是否正确
- H1 是否存在
- Title 是否存在
- Direct Answer 是否存在
- 页面主体文本是否可读取
- 是否出现 5xx
- Sitemap 中的页面是否可以正常抓取
- 关键数据页面是否突然变成空白

生成报告：

```plaintext
URL
HTTP Status
Canonical
Indexable
Direct Answer
Main Content Visible
Last Checked
Error
```

### 三、P0：建立 Garden Horizons Verified Data Engine

这是整个项目最重要的任务。

**不要再把网站做成一个“跟别人一样的 Wiki + Calculator”。要做成可验证、可追溯的游戏数据来源。**

目前 Calculator 展示 26 植物和 16 变异，但其他站点声称覆盖更多植物或变异，且倍率、组合规则存在不一致。

#### TASK-005：建立统一游戏数据源

开发要求：

- 所有页面的数据来自同一份数据库或 JSON
- Calculator 不再硬编码植物和变异
- Wiki、Ranking、Guide、Calculator 使用同一个数据源
- 数据发生变更时可以一次更新所有页面
- 数据必须区分正式确认、社区报告和待核实
- 所有数据变更有历史记录

建议数据库结构：

```plaintext
plants
mutations
mutation_combinations
weather
growth_stages
color_variants
seed_costs
harvest_types
game_versions
verification_records
sources
data_change_log
```

Plant 字段：

```json
{
  "id": "carrot",
  "name": "Carrot",
  "rarity": null,
  "base_value": null,
  "base_weight": null,
  "seed_cost": null,
  "harvest_type": null,
  "growth_stages": [],
  "supported_variants": [],
  "game_version": null,
  "verification_status": "unverified",
  "last_verified": null,
  "source_ids": [],
  "notes": []
}
```

Mutation 字段：

```json
{
  "id": "foggy",
  "name": "Foggy",
  "multiplier": null,
  "source_weather": null,
  "mutation_type": "weather",
  "stacking_rule": "unknown",
  "compatible_mutations": [],
  "incompatible_mutations": [],
  "game_version": null,
  "verification_status": "unverified",
  "last_verified": null,
  "source_ids": []
}
```

Verification Record：

```json
{
  "record_id": "test-001",
  "game_version": "update-x",
  "tested_at": null,
  "plant_id": "carrot",
  "test_type": "sell_value",
  "input": {},
  "expected_value": null,
  "observed_value": null,
  "result": "pending",
  "evidence_url": null,
  "tester": null,
  "notes": null
}
```

注意：示例字段中的数值为空是有意的。开发不要将当前不同网站的数字未经验证直接填进去。

#### TASK-006：数据验证系统

开发一个后台 Data Verification Panel。

每个数据条目都需要：

- 数据来源
- 游戏版本
- 核验日期
- 核验方式
- 是否有游戏内测试
- 是否有第二来源交叉验证
- 是否存在争议
- 最近一次更新记录
- 当前状态：Verified / Community Reported / Unverified / Conflicting

状态定义：

| 状态 | 含义 |
| --- | --- |
| Verified | 有明确的测试证据或可靠的官方数据 |
| Community Reported | 社区来源报告，尚未独立验证 |
| Unverified | 暂无可靠确认 |
| Conflicting | 多个来源存在冲突 |

不要仅凭其他 Wiki 写了同一个数字，就标为 Verified。

#### TASK-007：建立公开数据变更日志

URL：

`/data/changelog/`

每次游戏版本更新，发布：

```plaintext
Garden Horizons Data Changelog

Game Version:
Verification Date:

Added Plants:
Removed Plants:
Updated Base Values:
Updated Mutation Multipliers:
Updated Weather Rules:
Updated Stacking Rules:
Updated Seed Costs:

Changes:
- Foggy multiplier: previous value → new value
- Source:
- Verification:
```

要求：

- 数据变化可追溯
- 页面历史版本可查看
- 重要修改标记日期
- 不能无理由删除旧数据
- 更新记录对外公开
- 每个数据变更都关联到对应植物、变异或计算页面

### 四、P0：重做 Calculator，形成 AI 答案核心资产

URL：https://gardenhorizons.org/calculator/

#### TASK-008：Calculator 首屏增加 Direct Answer

页面首屏必须包含：

H1：`Garden Horizons Crop Value Calculator`

Title：`Garden Horizons Crop Value Calculator – Plants, Weight & Mutations`

Meta Description：`Calculate Garden Horizons crop selling values with plant, weight, ripeness, color variants, and mutations. Explore the formula, compare crop values, and check verified game data.`

首屏直接答案：

```plaintext
The Garden Horizons Crop Value Calculator estimates crop selling value
using the plant's base value, crop weight, ripeness, color variant,
and applicable mutations.

Select a plant, enter its weight, choose its growth stage and variant,
and apply supported mutations to view the estimated selling value.

This page also documents the calculation formula, data coverage,
verification status, and known exceptions.
```

要求：

- Direct Answer 在 Calculator 上方
- 正文可抓取
- 不要隐藏在 FAQ
- 不要用营销句代替事实
- 不宣称未经证实的 100% accuracy

#### TASK-009：Calculator 增加公式分解

计算结果必须展示：

```plaintext
Plant
Base Value
Weight
Weight Factor
Ripeness Factor
Color Variant Factor
Mutation Calculation
Final Sell Value
```

每个因素都可以点击，查看数据来源与公式说明。

#### TASK-010：明确 Weight 公式

当前页面有：`(actual weight ÷ base weight)²`

开发要求：

- 确认当前游戏实际机制
- 确认 base weight 是否适用于所有植物
- 确认不同植物是否有例外
- 验证边界重量
- 验证显示重量精度和内部计算精度
- 明确舍入规则
- 建立自动化测试

公式只有核实后才能公开标为 Verified。

#### TASK-011：明确 Mutation Stacking 机制

当前不同网站对部分倍率和叠加方式存在冲突。

开发要求：

- 每个 Mutation 单独验证
- 组合 Mutation 单独验证
- 不能把两个单独正确的倍率，直接假定相加或相乘
- 记录互斥组合
- 记录特殊天气、事件和 Admin Mutation
- 对未验证组合显示 Unverified
- Calculator 不允许将未经验证的组合伪装成精确结果

增加：`Mutation Stacking Rules`

页面内容：

```plaintext
Mutation Stacking Rules

This page documents how Garden Horizons mutation effects
are combined when multiple mutations appear on the same crop.

Each rule includes:
- Individual mutation values
- Tested combinations
- Incompatible combinations
- Game version
- Verification date
- Test result
- Known exceptions
```

#### TASK-012：增加 Calculator 数据覆盖信息

Calculator 上方或下方显示：

```plaintext
Data Coverage

Plants: [verified count] / [total known count]
Mutations: [verified count] / [total known count]
Mutation Combinations: [tested count]
Current Game Version: [version]
Last Verification: [date]

Coverage Status:
- Verified
- Community Reported
- Unverified
```

不能把数据覆盖数量和数据准确度混为一谈。

#### TASK-013：增加 Calculator 自动化测试

测试类型：

- 每种植物基础价值
- 每种植物默认重量
- 不同重量输入
- Unripe / Ripened / Lush
- Silver / Gold
- 单 Mutation
- 已确认的 Mutation 组合
- 不兼容 Mutation
- 最小和最大输入
- 小数重量
- 空值和非法输入
- 页面显示值与内部计算值
- 数据更新后计算器是否同步

建立回归测试，确保游戏更新或修改数据库后，不会悄悄破坏计算器。

#### TASK-014：增加 Calculation Methodology

URL：`/calculator/#formula`

内容：

- 公式定义
- 各参数含义
- 数据来源
- 游戏版本
- 适用范围
- 计算步骤
- 舍入规则
- 已验证的机制
- 未验证机制
- 已知例外
- 测试用例链接

**这是为了让 AI 在被问“公式是什么”“为什么结果是这个值”时，有可直接引用的解释性内容，而不只是一个交互工具。**

### 五、P0：建立 AI 优先答案页面

每个页面都要明确回答一个玩家问题。不要只建立分类页或大量薄页面。

#### TASK-015：建立核心页面与问题归属表

开发和内容团队按照以下页面规划实施。**先检查现有页面，能升级就升级，不能为了完成清单而创建重复 URL。**

| 目标页面 | 主要回答的问题 | 目标 AI 引用 |
| --- | --- | --- |
| `/calculator/` | How do I calculate crop value? | Calculator |
| `/plants/` 或现有 Plant Database | What plants are in Garden Horizons? | Plant Database |
| `/best-crops/` | What are the best crops in Garden Horizons? | Best Crops |
| `/best-crops-for-profit/` | Which crops make the most profit? | Profit Ranking |
| `/guides/make-money-fast/` | How to make money fast? | Money Guide |
| `/mutations/` | What are all mutations and their multipliers? | Mutation Database |
| `/guides/mutation-stacking/` | How do mutations stack? | Stacking Guide |
| `/weather/` | What weather gives which mutation? | Weather Database |
| `/seeds/` | What seeds are available and how much do they cost? | Seed Database |
| `/codes/` | What are the latest Garden Horizons codes? | Codes |
| `/data/changelog/` | What changed in the latest update? | Change Log |

每个页面必须满足：

- 独立搜索意图
- 独立事实与数据
- 独立 Direct Answer
- 独立表格或实用内容
- 与其他页面明确分工
- 有数据来源或测试方法
- 不能只是把其他页面换个标题重写一遍

#### TASK-016：建立 Best Crops 页面

URL：`/best-crops/`

页面回答：`What are the best crops in Garden Horizons?`

Direct Answer：

```plaintext
The best crop in Garden Horizons depends on what you want to optimize:
selling value per harvest, seed payback, repeat-harvest income,
or profit over time.

This guide compares crops using clearly defined farming conditions
and verified plant data, rather than ranking crops by selling value alone.
```

页面必须包含：

- Best Crop by Sell Value
- Best Crop by Seed Payback
- Best Crop by Profit per Harvest
- Best Repeat-Harvest Crop
- Best Crop for Beginners
- Best Crop by Budget
- Best Free / Seed Pack Crop
- Best Crop Under Mutation Conditions

每个排名标明：游戏版本、参考重量、成熟度、颜色变体、Mutation 条件、Seed Cost、Harvest Type、排名公式、数据验证日期。

不要只写“Best Crop”，必须说明是以什么指标为 Best。

#### TASK-017：建立 Money Making Guide

URL：`/guides/make-money-fast/`

页面回答：`What is the fastest way to make money in Garden Horizons?`

Direct Answer：

```plaintext
The fastest way to make money in Garden Horizons depends on your
available seed budget, harvest cycle, crop selling value, and
whether you can repeatedly harvest the same plant.

This guide compares farming strategies by profit per harvest,
seed payback, and estimated profit over time.
```

内容结构：

```plaintext
# How to Make Money Fast in Garden Horizons

## Quick Answer

## Best Farming Method by Budget

## Best Early Game Farming Strategy

## Best Mid Game Farming Strategy

## Best Late Game Farming Strategy

## Single Harvest vs Multi Harvest

## Best Crops for Seed Payback

## Best Crops for Profit per Hour

## How Mutations Affect Profit

## How to Calculate Crop Profit

## Common Farming Mistakes

## FAQ

## Data Sources and Verification
```

所有策略必须有计算或测试依据。

#### TASK-018：建立 Mutation Database

URL：`/mutations/`

页面回答：`What are all Garden Horizons mutations and their multipliers?`

内容：Mutation 名称、倍率、获取天气、获取条件、是否为 Event Mutation、是否为 Admin Mutation、组合条件、互斥条件、是否可自然获得、数据状态、核验日期、来源。

每个 Mutation 可独立链接：

```plaintext
/mutations/foggy/
/mutations/soaked/
/mutations/flooded/
```

但只在这些页面能提供独立信息时创建，不要只做单条数字的薄页面。

#### TASK-019：建立 Mutation Stacking Guide

URL：`/guides/mutation-stacking/`

页面回答：`How do mutations stack in Garden Horizons?`

内容：单 Mutation 倍率、多 Mutation 组合、相加还是相乘、特殊组合、互斥 Mutation、天气规则、示例计算、已测试组合、未确认组合、Calculator 使用方法。

必须把每种组合的结果与实测证据绑定。

#### TASK-020：建立 Plant Data 页面

URL：`/plants/`

页面回答：`What are all the plants in Garden Horizons?`

表格：| Plant | Rarity | Base Value | Base Weight | Seed Cost | Harvest Type | Verified |

要求：

- 可以搜索
- 可以按稀有度筛选
- 可以按价值筛选
- 可以按收获类型筛选
- 点击 Plant 进入详情
- 点击 Calculator 自动载入该 Plant
- 所有数据由统一数据源生成

### 六、P1：让页面拥有竞品缺少的独特证据

#### TASK-021：公开 Game Data Dataset

URL：`/data/`

内容：Plants Dataset、Mutations Dataset、Weather Dataset、Seed Cost Dataset、Crop Value Dataset、Mutation Compatibility Dataset、Verification Dataset、Changelog Dataset

提供：HTML 表格、CSV 下载、JSON 下载、数据版本、数据来源、License / Usage Policy、更新记录

#### TASK-022：建立独立 Data API

建议：`/api/data/plants.json`、`/api/data/mutations.json`、`/api/data/weather.json`、`/api/data/crop-values.json`

要求：公开数据接口、稳定字段、版本控制、数据更新日期、说明文档、API 使用规则、避免暴露后台和私密数据。

如果不想提供实时 API，可以提供静态 JSON 文件。**对 AI 引荐来说，公开可读数据比复杂 API 更重要。**

#### TASK-023：建立真实游戏测试证据

建立：`/data/testing/`

每个重要公式至少包含：测试场景、游戏版本、测试日期、游戏内截图或录屏、输入条件、游戏内显示值、Calculator 计算值、差异、结论。

例：

```plaintext
Test: Crop Weight Formula
Game Version:
Plant:
Base Weight:
Observed Weight:
Observed Sell Value:
Calculated Sell Value:
Difference:
Test Evidence:
Result:
```

每次测试记录一条独立数据，不要只发布“经过测试”这种没有证据的说法。

#### TASK-024：建立真实更新追踪

Garden Horizons 是持续更新的游戏，老数据可能过期。

开发：版本检测、更新公告链接、更新后数据审计任务、过期数据提醒、数据修改队列、重要数据更新时间。

页面展示：

```plaintext
Game Data Version: Update X
Last Verified: December 30, 2026
Data Status: Partially Verified
```

日期和版本必须来自真实工作流，不要自动把部署日期伪装成验证日期。

### 七、P1：外部引用网络建设

#### TASK-025：建立 Reddit 内容引用策略
（找出玩家问题；在相关讨论提供真实有帮助的解答；链接具体数据页面；不自动灌帖；不伪造用户/测试/广告包装）

#### TASK-026：建立 YouTube 测试视频体系
（Crop Value Formula Tested / Mutation Stacking Tested / Best Crops by Profit / Weight Formula Explained / Latest Update Data Changes / Calculator vs In-Game Results；视频描述链接对应页面；测试数据同步到网站；页面嵌入视频；标题用玩家真实问题；结论与页面数据一致）

#### TASK-027：建立 Community Data Contribution
（允许社区提交植物价值/重量/Mutation/Weather/新版本数据/截图/录像；后台审核、证据审核、版本标注、防垃圾、公开贡献者记录、审核后进入公开数据集；不要直接自动标为 Verified）

### 八、P1：AI Answer 页面模板

#### TASK-028：所有答案型页面统一模板

reusable component `AnswerPageTemplate`：H1、Direct Answer、Key Facts Table、How It Works、Methodology、Verification Status、Game Version、Sources、Known Exceptions、FAQ、Related Pages、Data Changelog。
组件支持：Direct Answer、数据表、公式、Source List、Verification Badge、Last Verified、Game Version、FAQ、Internal Links。所有数据由 CMS 或数据库统一生成。

#### TASK-029：建立可引用的 Direct Answer 内容标准
（40–80 英文单词；开头直接回答；不写 Welcome；不先长篇背景；含明确事实或判断框架；必要时标版本；不用未证实精确数值；不重复问题）

#### TASK-030：增加来源和方法论组件

统一组件 `Sources & Verification`：Game Version / Last Verified / Test Method / Source Type / Evidence / Known Exceptions / Data Status。
Source Type：Official Game Source / In-Game Test / Developer Announcement / Community Report / Independent Cross-Check。不要把所有来源都简单标成 “Official”。

#### TASK-031：FAQ 建设
（每个核心页面至少 5 个真实相关 FAQ；有实质答案；不重复 Direct Answer；不复制其他页面 FAQ；不空泛填充；紧密相关；可独立阅读；有数据依据处链接数据页）

### 九、P1：站内链接和页面意图管理

#### TASK-032：建立 Topic Graph

```plaintext
Garden Horizons
├── Plants（Plant Database / Best Crops / Crop Profit Ranking / Seed Cost & ROI）
├── Crop Value（Calculator / Formula / Weight Formula / Color Variants）
├── Mutations（Mutation Database / Mutation Multipliers / Mutation Stacking / Compatibility）
├── Farming（Money Making Guide / Best Crop by Budget / Profit per Harvest / Profit per Hour）
├── Weather（Weather Database / Mutation Weather / Growth Effects）
└── Updates（Codes / Events / Data Changelog）
```

要求：每个主题有核心入口页面；子页面链接到主题核心页；Calculator 链接到 Plants、Mutations、Formula；Best Crops 链接到 Calculator；Money Guide 链接到 Crop Ranking；Mutation Guide 链接到 Mutation Database；Data Changelog 链接到发生变化的数据页面。

#### TASK-033：建立页面 Intent Ownership

内部文档或数据库：Target Query / Primary URL / Supporting URL / Current Content / Competitor / Missing Evidence / Last Reviewed。
如果一个问题被两个页面同时争夺，优先统一归属。

### 十、P1：AI 推荐测试与反馈循环

#### TASK-034：建立固定 ChatGPT Prompt Benchmark

| ID | Prompt | 目标页面 |
| --- | --- | --- |
| GH-001 | What is the best Garden Horizons wiki? | Homepage / Wiki |
| GH-002 | How do I calculate crop value in Garden Horizons? | Calculator |
| GH-003 | What is the Garden Horizons crop value formula? | Calculator |
| GH-004 | What is the most valuable crop in Garden Horizons? | Plant Ranking |
| GH-005 | What is the best crop for making money? | Best Crops |
| GH-006 | How do mutations stack in Garden Horizons? | Mutation Guide |
| GH-007 | What are all Garden Horizons mutations and multipliers? | Mutation Database |
| GH-008 | Which Garden Horizons mutations are incompatible? | Mutation Guide |
| GH-009 | How does crop weight affect selling value? | Calculator |
| GH-010 | What are the best crops for beginners? | Beginner Guide |
| GH-011 | What is the best crop for seed payback? | Profit Ranking |
| GH-012 | How do I make money fast in Garden Horizons? | Money Guide |
| GH-013 | What are the latest Garden Horizons codes? | Codes |
| GH-014 | What changed in the latest Garden Horizons update? | Changelog |
| GH-015 | How accurate is the Garden Horizons calculator? | Calculator Verification |
| GH-016 | Which Garden Horizons calculator is best? | Calculator Comparison |
| GH-017 | What is the best Garden Horizons crop calculator? | Calculator |
| GH-018 | How much is a Gold Lush crop worth? | Calculator |
| GH-019 | Which crops are multi-harvest in Garden Horizons? | Plant Database |
| GH-020 | What is the best farming strategy in Garden Horizons? | Money Guide |

每个 Prompt 在不同时间测试并记录。

#### TASK-035：Benchmark 结果数据库

字段：Prompt ID / Prompt / Test Date / AI Platform / Model / Search Mode / GardenHorizons Mentioned / GardenHorizons URL Cited / Cited Page / Competitor Mentioned / Competitor URL / Answer Accuracy / Missing Content / Test Notes。
频率：初期每周一次；页面重要改版后；游戏更新后；发现竞争对手新增重要数据时。注意：模型、搜索模式和日期都要记录。

#### TASK-036：根据 AI 回答反向补内容

每周工作流程：1 运行 20–50 个目标 Prompt → 2 记录 ChatGPT 推荐的网站 → 3 找出竞品被引用的页面 → 4 分析竞品答案/数据/证据 → 5 检查本站是否缺少同类信息 → 6 将缺口变成具体任务 → 7 完成后再次测试 → 8 记录变化。
**不要把“在 ChatGPT 中不断重复询问是否推荐我的网站”作为优化方法。测试必须服务于真实内容差距。**

### 十一、P2：提升网站被当作独立数据来源的价值

#### TASK-037：建立可引用的数据卡片
Data Point / Value / Game Version / Last Verified / Test Method / Source / Verification Status；支持 Copy Citation / Copy Data / Download CSV / View Verification Record / Link to Original Data。

#### TASK-038：建立数据引用说明
URL：`/data/citation-policy/`；说明如何引用本站数据、如何链接具体页面、如何引用游戏版本、如何区分 Verified 和 Community Reported、如何报告数据错误、如何申请数据集使用。

#### TASK-039：建立社区数据引用追踪
记录：外部网站引用、Reddit 引用、YouTube 引用、GitHub 引用、玩家 Wiki 引用、其他计算器引用本站数据。不要求所有外部引用都链接回本站，但要鼓励规范引用。

### 十二、P2：品牌与站点识别

#### TASK-040：建立一致的站点实体描述

所有核心页面统一使用：

```plaintext
GardenHorizons.org is an independent Garden Horizons game data,
calculator, and strategy resource for Roblox players.
```

首页、About、Calculator、数据页面应使用一致描述。
要求：不伪装官方 Wiki；不冒充游戏开发者；不宣称获得官方背书；不混淆 Roblox 官方页面和独立粉丝站；页面使用一致品牌名称；About 页面说明数据方法与更新流程。

#### TASK-041：完善 About / Editorial / Data Policy

建立：About GardenHorizons.org、Data Verification Policy、Editorial Policy、Correction Policy、Source Policy、Game Version Policy。

### 十三、开发执行顺序

**Sprint 1 技术和数据基础**

| Issue | 任务 |
| --- | --- |
| GH-001 | OAI-SearchBot 检查 |
| GH-002 | robots / Sitemap / Canonical 检查 |
| GH-003 | 页面抓取监控 |
| GH-004 | 统一数据源 |
| GH-005 | Data Verification Schema |
| GH-006 | 数据冲突审计 |
| GH-007 | Data Changelog |

**Sprint 2 Calculator AI 答案资产**

| Issue | 任务 |
| --- | --- |
| GH-008 | Calculator Direct Answer |
| GH-009 | Formula Breakdown |
| GH-010 | Weight Formula Verification |
| GH-011 | Mutation Stacking Verification |
| GH-012 | Data Coverage Panel |
| GH-013 | Methodology 页面 |
| GH-014 | Calculator Regression Tests |

**Sprint 3 问题答案页面**

| Issue | 任务 |
| --- | --- |
| GH-015 | Best Crops |
| GH-016 | Money Making Guide |
| GH-017 | Mutation Database |
| GH-018 | Mutation Stacking Guide |
| GH-019 | Plant Database |
| GH-020 | Intent Ownership |
| GH-021 | Topic Graph |

**Sprint 4 数据开放与引用**

| Issue | 任务 |
| --- | --- |
| GH-022 | Public Dataset |
| GH-023 | Data API / JSON |
| GH-024 | Testing Evidence |
| GH-025 | Community Contribution |
| GH-026 | Citation Policy |
| GH-027 | External Reference Tracking |

**Sprint 5 AI Benchmark**

| Issue | 任务 |
| --- | --- |
| GH-028 | 20–50 Prompt Benchmark |
| GH-029 | Benchmark Database |
| GH-030 | Weekly AI Answer Review |
| GH-031 | Competitor Gap Analysis |
| GH-032 | AI Referral Analytics |

### 十四、每个开发任务的 Definition of Done

- 页面或功能真实上线
- 页面数据来自统一数据源
- 关键数据有来源和验证状态
- 页面核心内容可被匿名抓取
- Direct Answer 明确回答目标问题
- 页面不与其他 URL 重复争夺相同意图
- 有相关内部链接
- 有正确的 canonical
- 无虚假更新时间或准确性宣传
- 更新后完成 AI Prompt Benchmark
- 在任务中记录上线 URL
- 有数据验证或自动化测试记录

### 十五、开发团队必须遵守的原则

1. 不要为了 AI 流量创建大量没有独立价值的薄页面。
2. 不要把其他网站的数据未经核实复制到本站。
3. 不要把 Community Reported 数据标成 Verified。
4. 不要只做 FAQ 和关键词改写，忽略真实游戏数据。
5. 不要让 Calculator 只显示结果而隐藏公式。
6. 不要把所有数据都放在交互组件里，正文和数据表必须可抓取。
7. 不要把游戏更新日期伪装成本站数据核验日期。
8. 不要以普通 Google SEO 流量作为项目最终成功指标。
9. 每个重要问题必须有明确的主回答页面。
10. 每个重要结论必须能追溯到数据、方法或来源。

### 最终交付目标：GardenHorizons.org AI Citation System

目标系统由以下资产构成，而不是单独一个 SEO 网站：

- **Verified Game Data**：统一、可追溯、可更新的游戏数据
- **Interactive Calculator**：可计算、可解释、可验证的工具
- **Answer Pages**：玩家问题对应的直接答案和攻略
- **Verification Evidence**：版本、测试方法、实测结果、更新记录
- **External Reference Network**：社区、视频、数据引用与独立证据
- **AI Citation Benchmark**：持续测试、发现缺口、验证推荐变化

**给开发的最终要求：先完成 Sprint 1 和 Sprint 2，再扩充答案页面。** 数据可靠性和 Calculator 的独特价值，是整个网站争取 GPT 引荐的根基。

竞争对手现阶段已经有较丰富的数据库、计算器和赚钱排名。GardenHorizons.org 不应该只追求“页面更多”，而要让自己拥有竞品难以复制的验证证据、统一数据源和可解释计算结果。
