# 模块 6 设计文档：调度监控与 AI 故障排查（Pipeline Monitor）

> **路由路径**：`/_authenticated/pipeline-monitor/`  
> **目标角色**：系统维护者 / 数据工程师 / FinOps 运维负责人  
> **对应核心能力**：多渠道增量同步监控、数仓 DAG 依赖阻断、AI 自动 Check 报错日志排障、按账期幂等历史回补  
> **架构版本**：v2（遵循单页单焦点与三层交互承载分工，去除顶部 KPI 卡堆叠与底部长列表）

---

## 一、模块定位与核心痛点

跨境家具业财平台每日需稳定拉取 `3P` / `DSV` / `DI` / `DTC` 四大渠道及 `WMS` 仓配数据，并按 `ODS → DWD → DWS → ADS → 自动对账` 的分层链路完成月度 SKU 利润核算。生产运维面临三大核心风险：

1. **上游账单 Schema 漂移**：商超或平台（如 Wayfair DSV）临时在结算 CSV 中新增扣款字段，导致解析任务报错中断。
2. **残缺数据污染下游报表**：若 ODS 拉取失败后下游仍继续跑批，管理层利润看板会出现“少计某渠道成本/收入”的静默错误。
3. **重跑与历史回补引发数据重复**：月末汇率调整、补发配件回溯或映射修复后需要按账期重跑，若缺乏幂等保护易导致重复记账。

本模块围绕 **“全链路可视化监控 + DAG 自动阻断 + AI 自动 Check 排障 + 幂等回补”** 四大机制构建紧凑、聚焦的运维台体验。

---

## 二、页面信息架构（v2 精简层级）

页面统一采用 `<Header fixed>` + `<Main className='flex flex-1 flex-col gap-6'>` 外框，严格区分 **主画布** 与 **次级交互层**，避免页面上下堆叠过长：

### （一）主画布（Main Canvas）

1. **紧凑标题行与右上角操作栏**
   - 左侧：模块标题 `调度监控与 AI 故障排查`、角色标识与统计账期 `2026-02`。
   - 右侧：
     - **「刷新状态」**（辅助按钮，同步调度心跳）
     - **「运维记录」**（次级抽屉入口按钮，附带记录条数角标，点击滑出右侧 `Sheet`）
     - **「触发历史回补」**（主操作按钮，点击弹出 `Dialog`）

2. **单行紧凑运行状态条（替代原 4 张大指标卡）**
   - 砍掉顶部占空间的 4 张 KPI 汇总卡，合并为 **1 行紧凑状态条**，数值统一使用 `tabular-nums`，状态色遵循 `emerald / rose / amber`：
     - `今日成功 11/12 · 失败阻断 1 · 飞书告警 3 次`（并附带平均跑批耗时 `2m 18s` 轻量信息）
   - 当存在失败任务时，`失败阻断 1` 标红高亮并支持一键快捷唤起 **AI 诊断排障**；修复后动态变为 `今日成功 12/12 · 失败阻断 0 · 飞书告警 3 次`（`emerald` 正常态）。
   - 点击 `飞书告警 3 次` 也可直接展开右侧 **运维记录** 抽屉。

3. **精简 DAG 流水线状态条（`DagPipelineBar`）**
   - 横向展示 5 个数仓与校验阶段：`ODS 增量拉取` → `DWD 清洗归一化` → `DWS 业财宽表` → `ADS 利润出表` → `自动对账校验`。
   - **阻断机制可视化**：
     - 当 `ODS` 层的 `job_wayfair_dsv_settlement_sync` 处于 `Failed` 状态时，卡片明确标红并触发熔断；
     - 下游 `DWS 业财宽表`、`ADS 利润出表`、`自动对账校验` 中的 DSV 分支节点自动标记为 `Blocked 已阻断`（`amber` 标识），明确说明 **“已阻断 DSV 汇总写入，防止向管理层看板推送残缺数据”**；
     - `3P / DI / DTC` 独立分支保持正常流转，互不干扰；
     - 当失败 Job 通过 AI 补丁修复并重试成功后，整条 DAG 实时解除阻断并切换为 `Success`。

4. **干净的 Job 执行明细表（核心焦点区）**
   - 支持按数仓分层（`全部` / `ODS` / `DWD` / `DWS` / `ADS & 校验`）快速切换，并支持按 Job 名称/渠道搜索。
   - 覆盖 3P/DSV/DI/DTC 与数仓各层的 9 个核心 Job：

   | Job 名称 | 数仓分层 | 覆盖渠道 | 初始状态 | 说明 |
   |---|---|---|---|---|
   | `job_amazon_sp_orders_sync` | ODS | 3P | `Success` | Amazon US/EU 订单与结算增量拉取 |
   | `job_wayfair_dsv_settlement_sync` | ODS | DSV | `Failed` | Wayfair CSV 新增列触发 SchemaDrift，提供醒目 **“AI 诊断排障”** 按钮 |
   | `job_walmart_di_po_sync` | ODS | DI | `Success` | Walmart DI FOB 采购单与账期发票同步 |
   | `job_shopify_dtc_ads_sync` | ODS | DTC | `Success` | Shopify 订单与 Google Ads 投放花费同步 |
   | `job_wms_package_bom_sync` | ODS | 全渠道 | `Success` | WMS 包裹出库与拆箱 BOM 结构同步 |
   | `job_dwd_order_clean` | DWD | 全渠道 | `Success` | 订单/退货/包裹明细清洗与去税归一化（DSV 增量等待中） |
   | `job_dws_order_sku_finance` | DWS | 全渠道 | `Blocked` | 订单-SKU 业财宽表与运费分摊（上游 Wayfair ODS 失败阻断） |
   | `job_ads_sku_profit_monthly` | ADS | 全渠道 | `Blocked` | `2026-02` 月度 SKU 利润出表（等待 DSV 宽表就绪） |
   | `job_auto_reconciliation` | 校验层 | 全渠道 | `Blocked` | 平台结算单与账面自动对账（防残缺对账） |

---

### （二）次级交互层（Sheet 抽屉 & Dialog 弹窗）

1. **AI 自动 Check 故障诊断抽屉（右侧 `Sheet` · `AiDiagnoseSheet`）**
   - **触发方式**：点击 `job_wayfair_dsv_settlement_sync` 行的 **“AI 诊断排障”** 按钮、DAG 阻断区快捷按钮或顶部运行状态条失败入口。
   - **抽屉内三大核心模块**：
     1. **原始报错日志片段**：等宽代码块展示 `KeyError / SchemaDrift: unexpected column 'damage_allowance_usd' in Wayfair CSV (file: wfr_set_202602.csv)` 及上下文堆栈。
     2. **AI 自动 Check 分析报告**：
        - **结构化根因**：自动识别 Wayfair US (DSV) 账单新增“破损折让”列 `damage_allowance_usd`，并关联跨模块异常单 `WFR-202602-3319`（破损索赔扣款 `-\$45` 待确认）。
        - **影响范围评估**：精确列出被阻断的下游 3 个核心 Job 及受影响报表（`2026-02` DSV 利润表），确认 `3P / DI / DTC` 数据未受影响。
        - **建议字段映射补丁预览**：展示将 `damage_allowance_usd` 映射至 `dsv_damage_claim_deduction_usd` 的配置 diff，并默认开启 Schema 变更审计记录。
     3. **闭环操作按钮**：**“应用映射补丁并一键重试 Job”** —— 点击后模拟应用补丁并重跑，Job 状态更新为 `Success`，下游 `Blocked` 节点解除阻断并恢复 `Success`，同时自动写入运维记录并弹出 `toast.success` 反馈。

2. **按账期触发幂等历史回补弹窗（`Dialog` · `BackfillDialog`）**
   - **触发方式**：点击页面右上角 **“触发历史回补”** 主按钮。
   - **弹窗表单项**：
     - **目标账期**：`2026-02`、`2026-01`、`2025-12`
     - **渠道模式**：`全渠道`、`3P`、`DSV`、`DI`、`DTC`
     - **回补策略**：`Upsert（按业务主键幂等覆盖）` / `事务内先删后插（DELETE + INSERT）`
     - **幂等保护锁**：默认开启（防止同一账期并发重算与重复入账）
     - **回补原因备注**：记录变更审计原因（如“补录 AMZ-202601-8801 跨月部分退款”或“Wayfair DSV 补丁生效后重算”）
   - 提交后触发 `toast.success` 提示幂等保护已开启，并将本次操作实时追加到 **运维记录** 抽屉中。

3. **运维审计与飞书告警记录抽屉（右侧 `Sheet`）**
   - **触发方式**：点击页面右上角 **「运维记录」** 按钮（或点击紧凑状态条中的 `飞书告警 3 次`）。
   - **承载内容**：将原本平铺在页面底部的“近期回补、AI 补丁修复与飞书告警审计记录”全部收进右侧抽屉内，主页面不再被历史流水拖长。
   - 支持实时查看最新的 AI 补丁应用记录、幂等历史回补记录与飞书告警推送（含账期、渠道、操作人、时间戳与状态标识）。

---

## 三、组件与静态数据契约校验

- **仅使用白名单组件**：`Alert`, `Badge`, `Button`, `Card`, `Dialog`, `Input`, `Label`, `ScrollArea`, `Select`, `Separator`, `Sheet`, `Switch`, `Table`, `Tabs`, `Textarea`（均来自 `@/components/ui/*`），图标使用 `lucide-react`，轻提示使用 `sonner`。
- **数据契约对齐**：
  - 默认账期 `2026-02`，失败 Job 名 `job_wayfair_dsv_settlement_sync`，关联异常单 `WFR-202602-3319`，原始报错列 `damage_allowance_usd`（文件 `wfr_set_202602.csv`）。
  - 审计示例串联 `AMZ-202601-8801`、`AMZ-202602-9102`、`WMT-DI-202602-007`，确保全平台单号一致。
