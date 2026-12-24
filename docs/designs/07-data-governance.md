# 模块 7：数据治理、口径字典与数仓血缘（Data Governance）设计文档（v2 单焦点二级路由版）

> 路由组：`/data-governance/*` · 角色：系统维护者 / 财务共用 · 默认账期：`2026-02`（记账汇率 `1 USD = 7.20 RMB`）· 生效口径版本：`v2.4`

---

## 一、模块定位与 v2 二级路由拆分架构

本模块是 Bestier FinOps 平台的**数据底座说明书与口径治理中心**，解决跨境大件家具企业在多渠道（`3P / DSV / DI / DTC`）、一单多箱拆箱发货、跨月退款与多系统异构数据下常见的“表粒度不清导致金额翻倍”“上游字段变更影响面难评估”“运营/供应链/财务三方口径扯皮”三大痛点。

遵循《公共 UI 与静态数据契约规范》v2 层级铁律（**单页单焦点**），本模块砍掉原有的顶部 4 张 KPI 概览卡与页面内大 `Tabs`，按侧边栏二级菜单拆分为 **3 个独立单焦点子页**，旧一级路由自动重定向：

| 路由 | 子页名称 | 主画布（Main）唯一焦点 | 右侧抽屉（`Sheet`）/ 交互承载 |
|---|---|---|---|
| `/data-governance` | 旧一级入口 | 自动 `redirect` 至 `/data-governance/lineage` | — |
| `/data-governance/lineage` | **数仓血缘** | PostgreSQL 四层数仓血缘画布（ODS → DWD → DWS → ADS）+ 顶部紧凑快捷视角/图例栏 | 点击任意表节点高亮全链路上下游，并从右侧 `Sheet` 打开该表的加工逻辑、防膨胀规则、调度 Job、直接上下游跳转与单据串联示例 |
| `/data-governance/dictionary` | **数据字典** | 6 张核心数仓表的粒度与主键规范数据表 + 紧凑检索/分层/脱敏筛选栏 | 点击表名或「查看字段」从右侧 `Sheet` 查看字段列表、主外键、`NUMERIC(14,2)` 财务精度红线与 L1/L2/L3 脱敏策略 |
| `/data-governance/metrics` | **口径与验收** | 运营/供应链/财务三方签字的指标口径验收台账表 + 紧凑搜索/状态筛选栏 | 点击行展开或查看单据验算示例、版本变更说明与三方签字明细，支持一键记录供应链复核签字确认 |

### 统一页面外框规范
- 3 个子页均采用 `<Header fixed>`（含 `Search`、`ThemeSwitch`、`ConfigDrawer`、`ProfileDropdown`）+ `<Main className='flex flex-1 flex-col gap-6'>`。
- 页头保持简洁：单行主标题 + 口径版本徽标（`v2.4 · 2026-02`）+ 副标题说明，不堆叠顶部 KPI 概览卡，不在主画布底部平铺大段规则说明卡片。

---

## 二、子页 1：数仓血缘（`/data-governance/lineage`）

聚焦 **PostgreSQL 四层数仓血缘画布（ODS → DWD → DWS → ADS）**，桌面端 4 列流向卡片布局、移动端自适应，画布下方不再堆叠大面板，保持画布极致干净。

| 分层 | 定位说明 | 核心代表表（共 16 张） |
|---|---|---|
| **ODS · 原始贴源层** | 原样落库平台 API/CSV/ERP 原始报文，保留 `raw_payload` 与拉取批次 | `ods_amz_order_raw`、`ods_wms_shipment_raw`、`ods_platform_settlement_raw`、`ods_wayfair_dsv_csv`、`ods_erp_sku_bom_raw` |
| **DWD · 清洗明细层** | 统一标准内部 SKU 映射、剔除价外税、汇率折算与质量校验拦截 | `dwd_order_item`、`dwd_shipment_package`、`dwd_refund`、`dwd_settlement_line` |
| **DWS · 聚合宽表层** | **先按 `(order_id, sku)` 聚合再 Join**，杜绝拆箱多包裹导致销售额膨胀 | `dws_order_sku_finance`、`dws_channel_freight_cbm`、`dws_inventory_transit_daily` |
| **ADS · 应用只读层** | 面向经营看板、财务对账、异常追溯与 AI Copilot 的只读结果表 | `ads_sku_profit_monthly`、`ads_recon_diff_ledger`、`ads_cashflow_forecast`、`ads_ai_copilot_readonly` |

### 交互与血缘高亮规则
1. **默认高亮视角**：默认选中 `dws_order_sku_finance`（展示防膨胀核心链路），初始不自动弹出抽屉以保证首屏画布视野完整；顶部工具栏提供快捷视角切换按钮（如 `dws_order_sku_finance`、`ads_sku_profit_monthly`、`dwd_shipment_package`、`ods_wayfair_dsv_csv`）及「查看当前表详情」入口。
2. **递归上下游高亮**：点击画布中任意一张表节点，自动递归计算其**全部上游源表**与**全部下游受影响表**：
   - **当前选中表**：高亮主色边框与 `当前` 徽标。
   - **上游依赖表**：高亮蓝色边框并标注 `上游`。
   - **下游受影响表**：高亮翠绿边框并标注 `下游`。
   - **无关表**：降低透明度（dimmed），视觉聚焦当前链路。
3. **右侧 `Sheet` 表详情抽屉**：点击画布中的任意表节点即打开右侧 `Sheet` 抽屉（抽屉内点击直接上游/下游表名可无缝切换抽屉内容并同步高亮画布），集中展示：
   - 表分层、中文名与关联调度 Job（如 `job_wayfair_dsv_settlement_sync`）
   - 上游 Schema 变更告警（如 `ods_wayfair_dsv_csv` 新增 `damage_allowance_usd`）与防膨胀规范说明
   - 表粒度、SQL 加工逻辑摘要与真实单据串联示例（如 `AMZ-202601-8801` 含 `PKG-8801-A/B/C` + 补发 `PKG-8801-D`）
   - 直接上游依赖与直接下游消费快速跳转按钮

---

## 三、子页 2：数据字典（`/data-governance/dictionary`）

聚焦 **核心表粒度与主键规范清单**，提供按分层（DWD / DWS / ADS）、脱敏等级（`L1 公开` / `L2 内部` / `L3 敏感脱敏`）与关键词的紧凑筛选栏，直接呈现 6 张主干财务数仓表：

| 表名 | 分层 | 一行代表什么（粒度） | 主键（PK） | 更新策略 | 脱敏等级 |
|---|---|---|---|---|---|
| `dwd_order_item` | DWD | **1 笔订单 × 1 个内部标准 SKU** | `(order_id, sku)` | Upsert（`ON CONFLICT DO UPDATE`） | `L2 内部` |
| `dwd_shipment_package` | DWD | **1 个实际发运包裹**（含拆箱多箱与售后补发箱） | `package_id` | Upsert（按 `tracking_no` 幂等） | `L2 内部` |
| `dwd_refund` | DWD | **1 笔平台退款/索赔事件 × 1 个 SKU** | `(refund_id, sku)` | Upsert（支持跨月回溯归集） | `L2 内部` |
| `dwd_settlement_line` | DWD | **1 张平台结算单 × 1 条费用明细行** | `(settlement_id, line_seq)` | 按月分区先删后插（`DELETE + INSERT`） | `L3 敏感脱敏` |
| `dws_order_sku_finance` | DWS | **1 笔订单 × 1 个 SKU 的完整财税汇总**（先聚合再 Join） | `(order_id, sku)` | 按月分区先删后插（重跑幂等） | `L3 敏感脱敏` |
| `ads_sku_profit_monthly` | ADS | **1 个统计月 × 1 个渠道 × 1 个内部标准 SKU** | `(stat_month, channel_code, sku)` | 按月分区先删后插（关账后锁定） | `L1 公开` |

### 右侧 `Sheet` 字段详情与精度红线
- 点击任意表行或「查看」按钮打开右侧 `Sheet`，展示表粒度、主键与更新策略、防膨胀约束以及完整字段表（字段名、PostgreSQL 数据类型、`PK/FK/NOT NULL` 标识、脱敏等级、业务说明与真实单号示例）。
- 精度红线在抽屉顶部明确标示（主画布页头亦提供轻量 `Popover`「精度规范」按需查阅，不占画布空间）：**所有金额字段一律使用 `NUMERIC(14,2)`，体积/分摊系数使用 `NUMERIC(10,4)`，严禁使用 `FLOAT / DOUBLE PRECISION` 浮点类型。**

---

## 四、子页 3：口径与验收（`/data-governance/metrics`）

聚焦 **运营、供应链、财务三方签字的指标口径验收台账**，页头保留「导出口径手册」按钮，主画布提供关键词与验收状态（全部 / 三方已全签 / 待复核确认）筛选，直接展示 6 项核心指标：

| 指标名称 | 适用渠道 | 当前版本 | 核心口径公式 | 三方签字（运营 / 供应链 / 财务） | 最近验收日期 |
|---|---|---|---|---|---|
| **净销售额（剔税口径）** | `3P / DTC` | `v2.4` | `商品成交额 - 促销折扣 - 退款额`（严格剔除价外销售税 Sales Tax，如 `AMZ-202601-8801` 剔除 `\$24`） | 运营 ✓ · 供应链 ✓ · 财务 ✓ | `2026-02-18` |
| **SKU 净利润** | `全渠道` | `v2.4` | `净销售额 - 采购成本 - 头程分摊 - 尾程运费 - 平台佣金 - 站内广告 - 售后补发与索赔` | 运营 ✓ · 供应链 ✓ · 财务 ✓ | `2026-02-20` |
| **头程 CBM 分摊** | `3P / DSV / DTC` | `v2.4` | `整柜海运+关税总额 × (单件 CBM × 发货件数 / 同柜总 CBM)`（如 `BS-DESK-001` 为 `0.18 CBM`） | 运营 ✓ · 供应链 ✓ · 财务 ✓ | `2026-02-15` |
| **DSV 批发价收入确认** | `DSV` | `v2.4` | 按商超 PO 约定批发价（Wholesale Cost）于发货交接日确认收入；破损索赔（如 `WFR-202602-3319` `-\$45`）单列冲减 | 运营 ✓ · 供应链 ✓ · 财务 ✓ | `2026-02-19` |
| **DI FOB 账期确认** | `DI` | `v2.4` | 按 FOB 离港提单日（如 `WMT-DI-202602-007`）确认 B2B 应收，账期 `Net 60`，不计海外仓尾程与站内广告 | 运营 ✓ · 供应链 ✓ · 财务 ✓ | `2026-02-16` |
| **拆箱补发售后成本归集** | `3P / DSV / DTC` | `v2.4` | 免费补发配件箱运费与配件成本（如 `PKG-8801-D` `\$15 + \$10`）按原 `order_id` 回溯归集至对应 SKU 售后成本，不计入发货件数 | 运营 ✓ · 供应链 待复核 · 财务 ✓ | `2026-02-21` |

### 交互能力
- 点击任意指标条目可展开查看口径约束说明、真实单号验算示例、`v2.4` 变更记录与三方业务确认明细。
- 针对待复核条目，提供「记录供应链复核签字」按钮（触发 `toast` 提示并更新本地演示状态为全员签字通过），形成治理闭环。
