export type JobLayer = 'ODS' | 'DWD' | 'DWS' | 'ADS' | 'CHECK'
export type JobStatus = 'Success' | 'Failed' | 'Blocked' | 'Running'
export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DTC' | '全渠道'

export interface PipelineJob {
  id: string
  name: string
  label: string
  layer: JobLayer
  channel: ChannelMode
  schedule: string
  status: JobStatus
  lastRunAt: string
  duration: string
  rowsProcessed: number
  upstreamDeps: string[]
  summary: string
  errorBrief?: string
  hasAiDiagnosis?: boolean
}

export interface DagStage {
  id: string
  layer: JobLayer
  title: string
  subtitle: string
  normalBranches: string[]
  affectedBranch: string
  blockedReason: string
}

export interface AuditRecord {
  id: string
  type: 'backfill' | 'alert' | 'patch'
  title: string
  detail: string
  period: string
  channel: string
  operator: string
  timestamp: string
  status: 'Success' | 'Warning' | 'Failed'
}

export const INITIAL_PIPELINE_JOBS: PipelineJob[] = [
  {
    id: 'job-1',
    name: 'job_amazon_sp_orders_sync',
    label: 'Amazon 3P 订单与结算同步',
    layer: 'ODS',
    channel: '3P',
    schedule: '每日 02:00',
    status: 'Success',
    lastRunAt: '2026-02-28 02:04:12',
    duration: '3m 42s',
    rowsProcessed: 18420,
    upstreamDeps: ['SP-API'],
    summary: '增量拉取 Amazon US/EU 订单、退款与结算单 SET-AMZ-202602-01',
  },
  {
    id: 'job-2',
    name: 'job_wayfair_dsv_settlement_sync',
    label: 'Wayfair DSV 账单解析入库',
    layer: 'ODS',
    channel: 'DSV',
    schedule: '每日 02:15',
    status: 'Failed',
    lastRunAt: '2026-02-28 02:15:48',
    duration: '0m 48s',
    rowsProcessed: 0,
    upstreamDeps: ['Wayfair SFTP'],
    summary: '解析 Wayfair US 结算 CSV（wfr_set_202602.csv）并写入 ODS 层',
    errorBrief:
      "SchemaDrift: unexpected column 'damage_allowance_usd' in wfr_set_202602.csv",
    hasAiDiagnosis: true,
  },
  {
    id: 'job-3',
    name: 'job_walmart_di_po_sync',
    label: 'Walmart DI 采购单与发票同步',
    layer: 'ODS',
    channel: 'DI',
    schedule: '每日 02:20',
    status: 'Success',
    lastRunAt: '2026-02-28 02:21:05',
    duration: '1m 05s',
    rowsProcessed: 412,
    upstreamDeps: ['EDI 850/810'],
    summary: '同步 FOB 整柜采购单 WMT-DI-202602-007 与 Net 60 账期发票',
  },
  {
    id: 'job-4',
    name: 'job_shopify_dtc_ads_sync',
    label: 'Shopify 独立站与广告花费同步',
    layer: 'ODS',
    channel: 'DTC',
    schedule: '每日 02:30',
    status: 'Success',
    lastRunAt: '2026-02-28 02:31:54',
    duration: '1m 54s',
    rowsProcessed: 5680,
    upstreamDeps: ['Shopify API', 'Google Ads'],
    summary: '拉取独立站订单、支付手续费与 Google Ads 分系列投放花费',
  },
  {
    id: 'job-5',
    name: 'job_wms_package_bom_sync',
    label: 'WMS 包裹出库与拆箱 BOM 同步',
    layer: 'ODS',
    channel: '全渠道',
    schedule: '每日 02:45',
    status: 'Success',
    lastRunAt: '2026-02-28 02:47:19',
    duration: '2m 19s',
    rowsProcessed: 24310,
    upstreamDeps: ['WMS Webhook'],
    summary: '同步大件家具一单多箱包裹轨迹、尾程账单及补发配件箱明细',
  },
  {
    id: 'job-6',
    name: 'job_dwd_order_clean',
    label: 'DWD 订单与包裹明细清洗归一化',
    layer: 'DWD',
    channel: '全渠道',
    schedule: '依赖 ODS',
    status: 'Success',
    lastRunAt: '2026-02-28 03:05:11',
    duration: '2m 56s',
    rowsProcessed: 48822,
    upstreamDeps: ['ODS 3P/DI/DTC/WMS'],
    summary: '完成价外销售税剔除、汇率折算（7.20）与 SKU 映射（DSV 分支已隔离）',
  },
  {
    id: 'job-7',
    name: 'job_dws_order_sku_finance',
    label: 'DWS 订单-SKU 业财宽表汇总',
    layer: 'DWS',
    channel: '全渠道',
    schedule: '依赖 DWD',
    status: 'Blocked',
    lastRunAt: '已阻断（等待上游）',
    duration: '-',
    rowsProcessed: 0,
    upstreamDeps: ['job_wayfair_dsv_settlement_sync', 'job_dwd_order_clean'],
    summary: '按体积 CBM 分摊头程与尾程运费；因 Wayfair DSV 缺失已自动阻断写入',
  },
  {
    id: 'job-8',
    name: 'job_ads_sku_profit_monthly',
    label: 'ADS 月度 SKU 利润出表（2026-02）',
    layer: 'ADS',
    channel: '全渠道',
    schedule: '依赖 DWS',
    status: 'Blocked',
    lastRunAt: '已阻断（等待上游）',
    duration: '-',
    rowsProcessed: 0,
    upstreamDeps: ['job_dws_order_sku_finance'],
    summary: '生成管理层毛利看板与单 SKU 利润穿透视图，防推送残缺 DSV 数据',
  },
  {
    id: 'job-9',
    name: 'job_auto_reconciliation',
    label: '平台结算单与账面自动对账',
    layer: 'CHECK',
    channel: '全渠道',
    schedule: '依赖 ADS',
    status: 'Blocked',
    lastRunAt: '已阻断（等待上游）',
    duration: '-',
    rowsProcessed: 0,
    upstreamDeps: ['job_ads_sku_profit_monthly'],
    summary: '核对 3P/DSV/DI/DTC 结算回款与应收账面，差额非零自动发飞书告警',
  },
]

export const DAG_STAGES: DagStage[] = [
  {
    id: 'ods',
    layer: 'ODS',
    title: 'ODS 增量拉取',
    subtitle: '5 个源同步任务',
    normalBranches: ['3P', 'DI', 'DTC', 'WMS'],
    affectedBranch: 'Wayfair DSV 结算 CSV 解析失败',
    blockedReason: '上游新增列触发 SchemaDrift',
  },
  {
    id: 'dwd',
    layer: 'DWD',
    title: 'DWD 清洗归一化',
    subtitle: '去税 · 汇率 · BOM',
    normalBranches: ['3P', 'DI', 'DTC', 'WMS'],
    affectedBranch: 'Wayfair DSV 分支隔离等待',
    blockedReason: '跳过残缺批次，保留其余渠道',
  },
  {
    id: 'dws',
    layer: 'DWS',
    title: 'DWS 业财宽表',
    subtitle: '订单-SKU 成本分摊',
    normalBranches: ['3P', 'DI', 'DTC'],
    affectedBranch: 'DSV 宽表汇总已阻断',
    blockedReason: '依赖 job_wayfair_dsv_settlement_sync',
  },
  {
    id: 'ads',
    layer: 'ADS',
    title: 'ADS 利润出表',
    subtitle: '2026-02 月度毛利',
    normalBranches: ['3P', 'DI', 'DTC'],
    affectedBranch: 'DSV 利润出表已阻断',
    blockedReason: '防止管理层看板展示残缺利润',
  },
  {
    id: 'check',
    layer: 'CHECK',
    title: '自动对账校验',
    subtitle: '结算回款 vs 账面',
    normalBranches: ['3P', 'DI', 'DTC'],
    affectedBranch: 'DSV 自动对账已阻断',
    blockedReason: '等待完整 DSV 结算单入库',
  },
]

export const WAYFAIR_AI_DIAGNOSIS = {
  jobName: 'job_wayfair_dsv_settlement_sync',
  fileName: 'wfr_set_202602.csv',
  period: '2026-02',
  relatedOrderNo: 'WFR-202602-3319',
  failedAt: '2026-02-28 02:15:48 UTC+8',
  retryCount: '3 / 3（已达自动重试上限）',
  rawLog: `[2026-02-28 02:15:46] INFO  wayfair_sftp_loader - Downloaded wfr_set_202602.csv (1,284 rows, 412 KB)
[2026-02-28 02:15:47] INFO  schema_validator    - Validating columns against ods_wayfair_dsv_settlement_v2
[2026-02-28 02:15:48] ERROR parser_engine       - KeyError / SchemaDrift: unexpected column 'damage_allowance_usd' in Wayfair CSV (file: wfr_set_202602.csv)
Traceback (most recent call last):
  File "/opt/finops/etl/ods/wayfair_dsv_settlement.py", line 142, in parse_settlement_csv
    schema.validate_strict(df.columns, allow_extra=False)
  File "/opt/finops/etl/core/schema.py", line 89, in validate_strict
    raise SchemaDriftError(f"unexpected column '{col}' in Wayfair CSV (file: {filename})")
SchemaDriftError: unexpected column 'damage_allowance_usd' in Wayfair CSV (file: wfr_set_202602.csv)
[2026-02-28 02:15:48] WARN  dag_orchestrator    - Upstream failed -> Marking downstream DSV nodes as BLOCKED (3 jobs)
[2026-02-28 02:15:49] INFO  feishu_notifier     - Alert sent to #finops-oncall (AlertID: FS-20260228-01)`,
  rootCause:
    '上游 Wayfair US (DSV) 2026-02 结算账单 CSV 新增了“破损折让”字段 `damage_allowance_usd`，用于记录家具运输破损后的商超索赔扣款。系统在 ODS 层开启了严格 Schema 校验（防静默丢列导致账实不符），因此触发 SchemaDrift 熔断。',
  orderCorrelation:
    '经交叉比对，新增列在异常单 WFR-202602-3319（Wayfair US · DSV）中产生 -$45.00 的破损索赔扣款，属于有效财务扣减项，不可忽略。',
  impactScope: [
    '已阻断 2026-02 账期 DSV 渠道利润表更新（job_dws_order_sku_finance → job_ads_sku_profit_monthly → job_auto_reconciliation）',
    '防止管理层看板在缺失破损扣款的情况下推送虚高毛利数据',
    'Amazon 3P、Walmart DI、Shopify DTC 分支均已完成同步，不受本次故障影响',
  ],
  patchPreview: `# schema_mappings/wayfair_dsv_settlement.yaml
version: "2.1"
table: ods.wayfair_dsv_settlement
on_unknown_column: alert_and_quarantine
columns:
  - source: "wholesale_price_usd"
    target: "gross_revenue_usd"
    type: "numeric(14,2)"
+ - source: "damage_allowance_usd"
+   target: "dsv_damage_claim_deduction_usd"
+   type: "numeric(14,2)"
+   default: 0.00
+   finance_category: "售后折让与破损索赔"
+   audit_note: "AI Auto-Patch for WFR-202602-3319"`,
}

export const INITIAL_AUDIT_RECORDS: AuditRecord[] = [
  {
    id: 'aud-1',
    type: 'alert',
    title: '飞书 P1 告警 · Wayfair DSV 账单 SchemaDrift 阻断',
    detail:
      'job_wayfair_dsv_settlement_sync 解析 wfr_set_202602.csv 失败（新增列 damage_allowance_usd），已自动阻断下游 3 个节点。',
    period: '2026-02',
    channel: 'DSV',
    operator: '飞书机器人（自动）',
    timestamp: '2026-02-28 02:15:49',
    status: 'Failed',
  },
  {
    id: 'aud-2',
    type: 'alert',
    title: '飞书数据质量提醒 · 孤儿新品 SKU 映射拦截',
    detail:
      '订单 AMZ-202602-9102（外部 ASIN B0D9NEW88X）缺失内部标准 SKU 映射，已写入异常队列等待维护。',
    period: '2026-02',
    channel: '3P',
    operator: '质量监控引擎',
    timestamp: '2026-02-28 02:09:14',
    status: 'Warning',
  },
  {
    id: 'aud-3',
    type: 'backfill',
    title: '幂等历史回补 · 跨月部分退款与补发配件重算',
    detail:
      '针对订单 AMZ-202601-8801 补发配件箱 PKG-8801-D 及部分退款 REF-202602-104，采用 Upsert 策略完成 2026-01 账期幂等回补。',
    period: '2026-01',
    channel: '3P',
    operator: '张明（FinOps 运维）',
    timestamp: '2026-02-26 16:42:10',
    status: 'Success',
  },
]
