# VERITY / Health Claims Intelligence · 健康理赔智控

[**Open interactive prototype**](https://dennis-nmlee.github.io/verity-health-claims/) · No sign-in, install, API key or backend.

A browser-local, synthetic regional health-claims payment integrity workbench, based on a three-column settlement dashboard concept. English / Simplified Chinese labelling, original HTML/CSS/JS, deterministic integer-cents calculations, no dependency on remote services.

![Actual desktop application screenshot](desktop.png)

## Try the demo
1. Open the default CN claim. The actual calculation is RMB32,000 billed, RMB13,000 other payer, RMB3,000 excluded, RMB2,000 deductible, RMB1,400 co-pay, RMB12,600 commercial benefit and RMB6,400 patient responsibility. All figures are fictional policy examples.
2. Set co-pay to 0% under Benefits & Cost. Commercial benefit becomes RMB14,000 and patient responsibility RMB5,000. Change a line quantity, unit price, other-payer value or coverage flag; totals, waterfall, signals and reconciliation recompute.
3. Investigate the matching invoice and illustrative cost benchmark exceptions. Review evidence; record reasons for legitimate variances. Missing documents, payee verification, eligibility and required clinical review must be corrected through their source controls; the prototype does not infer medical necessity or fraud.
4. Submit as Analyst Chen, switch the simulated role to Reviewer Wang, approve, then switch to Finance Lee and simulate settlement. All events are recorded locally; no actual transfer occurs. Paid records are immutable via the interface.
5. Switch SG/HK/CN; inspect 12 seeded synthetic claims, create more, edit policy/claims/evidence, review pre-authorisation variance, run FWA and provider queue filters, export JSON settlement package/CSV reconciliation, create/resolve appeals, inspect audit history. Reset restores seeds.
6. Select EN/中文 for bilingual headings and key controls. Some detailed English form labels and narrative signals remain English.
   
## Implemented vs illustrative
- Real logic: validated monetary input, line-level indemnity allocation, other-payer coordination, exclusions, waiting/coverage dates, deductible, co-pay, annual limit, fixed benefit, duplicate candidate identification, peer reference / procedure frequency / pre-authorisation variance checks, approval gate, event log, appeal register, provider aggregates and local persistence.
- Policy order is explicit: other payer, exclusions, deductible, co-pay, remaining limit. Fixed benefits are separate from reimbursement and subject to eligibility and limits. Reference data and policy terms are synthetic and not jurisdictional regulatory formulas.
- A risk signal is not fraud. The prototype deliberately demands human review; no automatic charge denial, blacklist, or clinical decision.
- "Evidence" previews are generated from the current fictional record; they are not independent source files, OCR, verified e-invoices or authority integrations. Benchmarks are seeded illustrative values, not empirical provider comparisons. Simulated roles are not authentication. Local audit data can be edited through developer tools; no cryptographic integrity claim. Provider/network analytics are limited to the local synthetic set. No live AI model, live clinical rules or production integrations.
- No personal data, analytics, remote scripts, external APIs, real claims, payments or regulatory certification. For enterprise use, authentication/RBAC, immutable audit, validated insurer policy configuration, consent and privacy controls, source integration, clinical adjudication validation, secure infrastructure and independent testing would be required.

## Files / reproducibility
- index.html, style.css: UI frame and responsive styling.
- engine.js: pure deterministic calculation and workflow checks.
- app.js: interface and local persistence.
- test-engine.js: run `node test-engine.js` (15 grouped checks, including 500 seeded invariant scenarios).
- test-browser.js: run with Playwright/Chromium installed, `CHROMIUM_PATH=/absolute/path/to/chromium node test-browser.js` (19 browser groups; desktop/mobile, financial edits, workflow, export, evidence, role gate, navigation, reload, reset and no unexpected external requests).
- desktop.png / mobile.png: screenshots of actual running prototype, not design images.
- Open index.html locally or serve this directory using any static web server.
- AI-assisted implementation directed by a business/product owner. Prototype, not production, not clinical/financial advice.

## Design references (not compliance claims)
- Singapore MOH: [claims management](https://www.moh.gov.sg/managing-expenses/claims-management/)
- Hong Kong IA: [medical claim tips](https://www.ia.org.hk/en/medical_insurance/tips_on_making_claims.html) and [handling expectations](https://www.ia.org.hk/en/legislative_framework/Conduct_in_Focus_Issue_07_%28Special_Supplement_02%29.html)
- China NFRA: [commercial medical insurance guidance](https://www.nfra.gov.cn/cn/view/pages/governmentDetail.html?docId=1253070&generaltype=1&itemId=861)

## 中文概述
本应用为浏览器端健康险支付完整性演示。全部案件、缴费资料、费率及同业对比为虚构；可编辑保障、费用及凭证状态，自动重新计算费用补偿与定额给付，核查潜在重复申请及异常费用，模拟人工经办、独立复核、付款、申诉、审计及数据导出。异常信号不等于欺诈。无实际人工智能推理、真实电子票据核验、身份鉴别、资金支付或监管认证。禁止输入真实患者或商业敏感信息。
