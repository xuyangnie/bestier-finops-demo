# Bestier FinOps · 公共 UI 与静态数据契约规范

> 本文档为 7 个功能模块设计与开发的统一约束。所有模块必须先在 `docs/designs/` 下产出独立设计文档，再基于设计文档实现页面，确保 UI 一致性与跨模块单号可串联。

---

## 一、UI 与组件一致性硬性规范

1. **页面外框**：统一使用项目自带的 `<Header fixed>`（含 `<Search />`、`<ThemeSwitch />`、`<ConfigDrawer />`、`<ProfileDropdown />`）与 `<Main className='flex flex-1 flex-col gap-6'>`。
2. **严格复用内置组件**：仅允许从 `@/components/ui/*` 引入以下**已存在**组件：
   - `alert`, `alert-dialog`, `avatar`, `badge`, `button`, `card`, `checkbox`, `collapsible`, `dialog`, `dropdown-menu`, `input`, `label`, `popover`, `scroll-area`, `select`, `separator`, `sheet`, `switch`, `table`, `tabs`, `textarea`, `tooltip`
   - 图表仅用 `recharts`，图标仅用 `lucide-react`，轻提示用 `import { toast } from 'sonner'`。
   - **严禁**引入不存在的组件（如 `@/components/ui/progress`），如需进度条直接用 Tailwind `div` 实现。
3. **文案风格**：以干净、专业的中文为主，保留通用简洁英文或行业缩写（`Overview`、`SKU`、`3P`、`DSV`、`DI`、`DTC`、`CBM`、`USD/RMB`、`ODS/DWD/DWS/ADS`、`AI Copilot`、`Job`），禁止生硬的中英拼贴标题。
4. **财务数字规范**：所有金额、百分比、数量统一加 `tabular-nums`；正向/通过用 `emerald`，负向/异常/失败用 `rose`，待处理/警告用 `amber`。

---

## 一（续）、信息架构与页面层级铁律（v2 重构标准）

为避免“功能打平、三明治堆叠”，所有页面必须严格遵守以下层级规范：

1. **单页单焦点（One Page, One Focus）**：
   - 每个页面主画布（`<Main>`）只聚焦 **1 件核心事情**（如一张干净的数据表、一组核心图表、一个血缘画布或一个对话区）。
   - **禁止**在表格页顶部堆叠重复的 4 张 KPI 汇总卡（全局汇总归 `Overview`），**禁止**在页面底部平铺大段“规则/口径说明卡片”。
2. **原生二级路由拆分**：
   - 多子域模块通过侧边栏可折叠二级菜单拆分为独立单焦点子页，不再把多个独立列表硬塞在同一页的 `Tabs` 里：
     - `经营分析` → `/`（Overview 大盘）、`/analytics/sales-ads`（销售与广告）、`/analytics/inventory`（库存与履约）、`/analytics/cashflow`（资金与回款）
     - `对账与凭证` → `/reconciliation/exceptions`（对账差异）、`/reconciliation/vouchers`（AI 自动凭证）
     - `配置中心` → `/config-center/connectors`（渠道连接器）、`/config-center/sku-bom`（SKU 与拆箱 BOM）、`/config-center/rules`（汇率与分摊规则）
     - `数据治理` → `/data-governance/lineage`（数仓血缘）、`/data-governance/dictionary`（数据字典）、`/data-governance/metrics`（口径与验收）
3. **三层交互承载分工**：
   - **主画布（Main）**：干净的标题行 + 紧凑工具/筛选栏 + 唯一核心内容区。
   - **右侧抽屉（`Sheet`）**：单行数据的深度穿透查账、字段/表详情、AI 故障诊断、表单参数编辑、数据集与权限护栏面板。
   - **弹窗（`Dialog`）/ 轻量提示（`Popover`）**：强确认操作（凭证过账、触发历史回补、快速绑定 SKU）以及按需查看的「口径说明」。

---

## 二、跨模块统一静态数据契约

- **默认统计账期**：`2026-02`（月度统一记账汇率：`1 USD = 7.20 RMB`）
- **四大跨境渠道模式**：
  - `3P`（第三方平台零售）：Amazon US / Amazon EU / Walmart US
  - `DSV`（商超一件代发）：Wayfair US / Home Depot DSV / Walmart DSV
  - `DI`（商超直采 B2B）：Walmart DI Vendor / Office Depot
  - `DTC`（品牌独立站）：Shopify + Google Ads

### 标准核心 SKU（Bestier 家具）
| 内部标准 SKU | 商品名称 | 单件体积 (CBM) | 拆箱结构 (BOM) |
|---|---|---:|---|
| `BS-DESK-001` | Bestier 63" L 型电竞桌 | 0.18 | 拆 2 箱（`DESK-001-BOX1` + `DESK-001-BOX2`） |
| `BS-CAB-002` | Bestier 工业风储物边柜 | 0.11 | 单箱（`CAB-002-BOX1`） |
| `BS-TV-003` | Bestier 70" LED 电视柜 | 0.24 | 拆 2 箱（`TV-003-BOX1` + `TV-003-BOX2`） |
| `BS-SHELF-004` | Bestier 5 层客厅书架 | 0.09 | 单箱（`SHELF-004-BOX1`） |
| `BS-BAR-005` | Bestier 家庭吧台酒柜 | 0.16 | 拆 2 箱（`BAR-005-BOX1` + `BAR-005-BOX2`） |

### 跨模块串联的核心单号（单据追溯主线）
1. **经典拆箱 + 补发 + 跨月部分退款订单**：`AMZ-202601-8801`
   - 渠道：`Amazon US (3P)`，下单日 `2026-01-28`，含 `BS-DESK-001`（\$200）+ `BS-CAB-002`（\$100），价外销售税 \$24（已剔除）
   - 正常发货 3 包裹：`PKG-8801-A`（\$25）、`PKG-8801-B`（\$20）、`PKG-8801-C`（\$18）
   - 售后异常（`2026-02-03`）：桌板破损免费补发配件箱 `PKG-8801-D`（运费 \$15 + 配件 \$10）+ 部分退款 `REF-202602-104`（-\$30，退货数量 0）
   - 平台结算单：`SET-AMZ-202602-01`（2026-02-10 打款，跨月扣减部分退款 -\$30）
2. **DSV 破损索赔差异单**：`WFR-202602-3319`（`Wayfair US · DSV`，破损索赔扣款 -\$45 待确认）
3. **孤儿新品映射缺失单**：`AMZ-202602-9102`（外部 ASIN `B0D9NEW88X`，缺失内部 SKU 映射，质量校验拦截）
4. **DI 直采 B2B 采购单**：`WMT-DI-202602-007`（`Walmart DI Vendor`，FOB 整柜采购，Net 60 账期，无海外仓尾程与站内广告）
5. **调度失败待 AI Check 的 Job**：`job_wayfair_dsv_settlement_sync`（报错：Wayfair CSV 新增字段 `damage_allowance_usd` 导致解析异常）
