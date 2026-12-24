export type JobStatus = 'Success' | 'Failed' | 'Blocked' | 'Running' | 'Warning' | 'Pending'
export type UpstreamDomain =
  | '电商平台'
  | 'ERP'
  | '自研中台'
  | '广告营销'
  | '支付与银行'

export type DailyRunStatus = 'Success' | 'Failed' | 'Delayed'

export interface DailyRunRecord {
  date: string // e.g. '02-28'
  fullDate: string // e.g. '2026-02-28'
  status: DailyRunStatus
  arrivedAt: string // e.g. '06:05:12'
  rowsProcessed: number
  duration: string
  note?: string
}

export interface UpstreamSyncJob {
  id: string
  name: string
  label: string
  domain: UpstreamDomain
  sourceSystem: string
  channel: string
  schedule: string
  status: 'Success' | 'Failed'
  lastRunAt: string
  duration: string
  rowsProcessed: number
  summary: string
  errorBrief?: string
  hasAiDiagnosis?: boolean
  dailyHistory14d: DailyRunRecord[]
}

export interface ReconJob {
  id: string
  name: string
  label: string
  cycle: '日对账' | '双周结算对账' | '月结对账' | '完整性门禁校验'
  schedule: string
  channel: string
  gateStatus: '通过' | '部分拦截' | '未通过'
  gateDetail: string
  matchedCount: number
  exceptionCount: number
  duration: string
  lastRunAt: string
  status: 'Success' | 'Warning' | 'Blocked'
  blockedBy?: string
  summary: string
}

export type DownstreamCategory =
  | '财务 ERP 凭证推送'
  | 'BI 经营看板刷新'
  | 'AI Copilot 指标库同步'

export interface PushRetryRecord {
  id: string
  timestamp: string
  trigger: '自动调度' | '手动重试'
  status: 'Success' | 'Blocked' | 'Failed'
  duration: string
  message: string
}

export interface DownstreamPushJob {
  id: string
  name: string
  label: string
  category: DownstreamCategory
  targetSystem: string
  channel: string
  period: string
  status: 'Success' | 'Blocked' | 'Pending'
  receiptId?: string
  lastPushAt: string
  duration: string
  summary: string
  gateBlockReason?: string
  unresolvedExceptions: string[]
  payloadPreview: Record<string, unknown>
  retryHistory: PushRetryRecord[]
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

export const UPSTREAM_DOMAINS: UpstreamDomain[] = [
  '电商平台',
  'ERP',
  '自研中台',
  '广告营销',
  '支付与银行',
]

function build14DayHistory(opts: {
  baseTime: string
  baseRows: number
  baseDuration: string
  failedDay?: string
  failedNote?: string
  delayedDay?: string
  delayedTime?: string
  delayedNote?: string
}): DailyRunRecord[] {
  const days = [
    '02-15',
    '02-16',
    '02-17',
    '02-18',
    '02-19',
    '02-20',
    '02-21',
    '02-22',
    '02-23',
    '02-24',
    '02-25',
    '02-26',
    '02-27',
    '02-28',
  ]

  return days.map((date, idx) => {
    const fullDate = `2026-${date}`
    const rowJitter = Math.round(opts.baseRows * (0.94 + ((idx * 7) % 13) * 0.01))
    if (opts.failedDay === date) {
      return {
        date,
        fullDate,
        status: 'Failed',
        arrivedAt: '02:15:48',
        rowsProcessed: 0,
        duration: '0m 48s',
        note: opts.failedNote ?? '解析失败',
      }
    }
    if (opts.delayedDay === date) {
      return {
        date,
        fullDate,
        status: 'Delayed',
        arrivedAt: opts.delayedTime ?? '06:48:22',
        rowsProcessed: rowJitter,
        duration: opts.baseDuration,
        note: opts.delayedNote ?? '上游账单延迟到达，自动重试后入库',
      }
    }
    return {
      date,
      fullDate,
      status: 'Success',
      arrivedAt: opts.baseTime,
      rowsProcessed: rowJitter,
      duration: opts.baseDuration,
    }
  })
}

export const INITIAL_UPSTREAM_JOBS: UpstreamSyncJob[] = [
  {
    id: 'up-wayfair',
    name: 'job_wayfair_dsv_settlement_sync',
    label: 'Wayfair DSV 结算账单同步',
    domain: '电商平台',
    sourceSystem: 'Wayfair SFTP',
    channel: 'DSV',
    schedule: '每日 02:15',
    status: 'Failed',
    lastRunAt: '2026-02-28 02:15:48',
    duration: '0m 48s',
    rowsProcessed: 0,
    summary:
      '拉取 Wayfair US 结算 CSV（wfr_set_202602.csv）并入库 ODS，当前阻断 2026-02 正式快照',
    errorBrief:
      "SchemaDrift: unexpected column 'damage_allowance_usd' in wfr_set_202602.csv",
    hasAiDiagnosis: true,
    dailyHistory14d: build14DayHistory({
      baseTime: '02:16:14',
      baseRows: 1260,
      baseDuration: '0m 51s',
      failedDay: '02-28',
      failedNote:
        "CSV 新增列 damage_allowance_usd 触发严格 Schema 熔断（关联 WFR-202602-3319）",
      delayedDay: '02-21',
      delayedTime: '03:12:05',
      delayedNote: 'Wayfair SFTP 文件延迟 55 分钟落地，自动重试成功',
    }),
  },
  {
    id: 'up-amazon',
    name: 'job_amazon_us_settlement_sync',
    label: 'Amazon US/EU 3P 订单与结算同步',
    domain: '电商平台',
    sourceSystem: 'Amazon SP-API',
    channel: '3P',
    schedule: '每日 06:00',
    status: 'Success',
    lastRunAt: '2026-02-28 06:05:12',
    duration: '3m 42s',
    rowsProcessed: 18420,
    summary:
      '增量拉取 Amazon US/EU 订单、跨月部分退款 REF-202602-104 与结算单 SET-AMZ-202602-01',
    dailyHistory14d: build14DayHistory({
      baseTime: '06:05:12',
      baseRows: 18420,
      baseDuration: '3m 42s',
      delayedDay: '02-19',
      delayedTime: '06:24:31',
      delayedNote: 'SP-API 限流触发退避重试（2 次后成功）',
    }),
  },
  {
    id: 'up-erp',
    name: 'job_erp_purchase_cost_sync',
    label: '金蝶 / ERP 采购与头程成本同步',
    domain: 'ERP',
    sourceSystem: '金蝶云星空 API',
    channel: '全渠道',
    schedule: '每日 05:30',
    status: 'Success',
    lastRunAt: '2026-02-28 05:32:18',
    duration: '2m 18s',
    rowsProcessed: 6420,
    summary:
      '同步家具 SKU 采购入库单价、海运整柜头程费用及月度统一记账汇率（7.20）',
    dailyHistory14d: build14DayHistory({
      baseTime: '05:32:18',
      baseRows: 6420,
      baseDuration: '2m 18s',
    }),
  },
  {
    id: 'up-oms-wms',
    name: 'job_oms_wms_shipment_sync',
    label: '自研 OMS/WMS 订单、拆箱包裹与补发单同步',
    domain: '自研中台',
    sourceSystem: '自研 OMS/WMS',
    channel: '全渠道',
    schedule: '每日 05:45',
    status: 'Success',
    lastRunAt: '2026-02-28 05:47:19',
    duration: '2m 19s',
    rowsProcessed: 24310,
    summary:
      '同步大件家具一单多箱 BOM 包裹轨迹、海外仓尾程账单及免费补发单 PKG-8801-D',
    dailyHistory14d: build14DayHistory({
      baseTime: '05:47:19',
      baseRows: 24310,
      baseDuration: '2m 19s',
    }),
  },
  {
    id: 'up-ads',
    name: 'job_ads_amazon_google_sync',
    label: 'Amazon PPC / Google Ads 消耗明细同步',
    domain: '广告营销',
    sourceSystem: 'Ads API',
    channel: '3P / DTC',
    schedule: '每日 06:10',
    status: 'Success',
    lastRunAt: '2026-02-28 06:11:54',
    duration: '1m 54s',
    rowsProcessed: 5680,
    summary:
      '同步 Amazon SP/SB 站内广告与 Shopify DTC Google Ads 分系列投放花费',
    dailyHistory14d: build14DayHistory({
      baseTime: '06:11:54',
      baseRows: 5680,
      baseDuration: '1m 54s',
      delayedDay: '02-24',
      delayedTime: '06:39:10',
      delayedNote: 'Google Ads 归因报告晚到 25 分钟，二次拉取补齐',
    }),
  },
  {
    id: 'up-bank',
    name: 'job_bank_stripe_payout_sync',
    label: 'Stripe / PingPong / 银行回款流水同步',
    domain: '支付与银行',
    sourceSystem: 'Stripe & PingPong',
    channel: '全渠道',
    schedule: '每日 06:20',
    status: 'Success',
    lastRunAt: '2026-02-28 06:21:05',
    duration: '1m 05s',
    rowsProcessed: 1840,
    summary:
      '拉取 Stripe 结算打款、PingPong 收款结汇与 Walmart DI 银行电汇流水',
    dailyHistory14d: build14DayHistory({
      baseTime: '06:21:05',
      baseRows: 1840,
      baseDuration: '1m 05s',
    }),
  },
]

export const INITIAL_RECON_JOBS: ReconJob[] = [
  {
    id: 'recon-wfr',
    name: 'recon_wayfair_dsv_biweekly',
    label: 'Wayfair US DSV 双周结算对账',
    cycle: '双周结算对账',
    schedule: '双周二 07:00（依赖 ODS）',
    channel: 'DSV',
    gateStatus: '未通过',
    gateDetail: '上游 job_wayfair_dsv_settlement_sync 解析失败，缺失 2026-02 结算明细',
    matchedCount: 0,
    exceptionCount: 1,
    duration: '-',
    lastRunAt: '上游阻断（02-28 02:15）',
    status: 'Blocked',
    blockedBy: 'job_wayfair_dsv_settlement_sync',
    summary:
      '核对 Wayfair 结算 CSV、OMS 出库成本与破损索赔（WFR-202602-3319），已阻断 2026-02 正式快照',
  },
  {
    id: 'recon-gate',
    name: 'recon_pre_integrity_gate',
    label: '对账前 5 源域完整性门禁校验',
    cycle: '完整性门禁校验',
    schedule: '每日 06:25',
    channel: '全渠道',
    gateStatus: '部分拦截',
    gateDetail: '4/5 上游源域就绪；电商平台（Wayfair DSV）触发 SchemaDrift 拦截',
    matchedCount: 5,
    exceptionCount: 1,
    duration: '0m 28s',
    lastRunAt: '2026-02-28 06:25:28',
    status: 'Warning',
    summary:
      '校验 5 大源域分区行数波动、汇率齐备度与 SKU 主数据映射完整性',
  },
  {
    id: 'recon-amz',
    name: 'recon_amazon_3p_daily',
    label: 'Amazon US/EU 3P 日度订单与结算对账',
    cycle: '日对账',
    schedule: '每日 06:30',
    channel: '3P',
    gateStatus: '通过',
    gateDetail: 'ODS 订单、结算单、OMS 包裹与头程成本齐备',
    matchedCount: 18418,
    exceptionCount: 2,
    duration: '2m 14s',
    lastRunAt: '2026-02-28 06:32:14',
    status: 'Warning',
    summary:
      '检出 2 笔待处理差异：AMZ-202601-8801（跨月部分退款）与 AMZ-202602-9102（孤儿新品 SKU 缺失）',
  },
  {
    id: 'recon-dtc',
    name: 'recon_shopify_dtc_daily',
    label: 'Shopify DTC 独立站与 Stripe 回款日对账',
    cycle: '日对账',
    schedule: '每日 06:40',
    channel: 'DTC',
    gateStatus: '通过',
    gateDetail: 'Shopify 订单、Google Ads 与 Stripe 流水全量就绪',
    matchedCount: 5680,
    exceptionCount: 0,
    duration: '1m 08s',
    lastRunAt: '2026-02-28 06:41:08',
    status: 'Success',
    summary: '独立站订单实收、支付网关手续费与银行到账 100% 勾稽一致',
  },
  {
    id: 'recon-di',
    name: 'recon_walmart_di_monthly',
    label: 'Walmart DI 直采 B2B 月结对账',
    cycle: '月结对账',
    schedule: '每月 1 日 08:00 / 增量触发',
    channel: 'DI',
    gateStatus: '通过',
    gateDetail: 'EDI 850/810 采购发票与 FOB 出柜单已齐备',
    matchedCount: 412,
    exceptionCount: 0,
    duration: '0m 42s',
    lastRunAt: '2026-02-28 06:45:42',
    status: 'Success',
    summary: '整柜采购单 WMT-DI-202602-007 与 Net 60 应收账面完全匹配',
  },
]

export const INITIAL_DOWNSTREAM_JOBS: DownstreamPushJob[] = [
  {
    id: 'ds-wfr-erp',
    name: 'push_erp_voucher_wfr_202602',
    label: 'Wayfair DSV 月度收入与索赔凭证推送',
    category: '财务 ERP 凭证推送',
    targetSystem: '财务 ERP（总账接口）',
    channel: 'DSV',
    period: '2026-02',
    status: 'Blocked',
    lastPushAt: '已拦截（02-28 06:50）',
    duration: '-',
    summary: '推送 2026-02 Wayfair DSV 销售收入、应收账款与破损索赔折让凭证',
    gateBlockReason:
      '门禁拦截：存在未核销差异 WFR-202602-3319（破损索赔 -$45.00）且上游结算账单未完成入库',
    unresolvedExceptions: ['WFR-202602-3319'],
    payloadPreview: {
      voucherBatchNo: 'VCH-WFR-202602-PENDING',
      erpTarget: 'Kingdee Cloud Galaxy',
      bookPeriod: '2026-02',
      currency: 'USD',
      exchangeRate: 7.2,
      gateCheck: 'BLOCKED',
      unresolvedExceptions: ['WFR-202602-3319'],
      entries: [
        { account: '1122.02 应收账款-Wayfair DSV', debit: 142680.0, credit: 0 },
        { account: '6001.02 主营业务收入-DSV', debit: 0, credit: 142725.0 },
        {
          account: '6001.99 售后折让与破损索赔（待核销）',
          debit: 45.0,
          credit: 0,
          refOrder: 'WFR-202602-3319',
        },
      ],
    },
    retryHistory: [
      {
        id: 'r-wfr-1',
        timestamp: '2026-02-28 06:50:02',
        trigger: '自动调度',
        status: 'Blocked',
        duration: '0m 01s',
        message: '门禁校验拦截：检测到 1 笔未核销异常单 WFR-202602-3319，禁止推送至财务 ERP',
      },
    ],
  },
  {
    id: 'ds-amz-erp',
    name: 'push_erp_voucher_amz_202602',
    label: 'Amazon 3P 结算与回款凭证推送',
    category: '财务 ERP 凭证推送',
    targetSystem: '财务 ERP（总账接口）',
    channel: '3P',
    period: '2026-02',
    status: 'Pending',
    lastPushAt: '待核到账（02-28 06:52）',
    duration: '-',
    summary:
      '待核对银行回款到账并关闭异常单 AMZ-202602-9102（孤儿 SKU 映射）后推送凭证',
    gateBlockReason:
      '门禁拦截：待核银行到账流水，且存在未解决异常单 AMZ-202602-9102（ASIN B0D9NEW88X 缺内部 SKU 映射）',
    unresolvedExceptions: ['AMZ-202602-9102'],
    payloadPreview: {
      voucherBatchNo: 'VCH-AMZ-202602-HOLD',
      erpTarget: 'Kingdee Cloud Galaxy',
      settlementId: 'SET-AMZ-202602-01',
      bookPeriod: '2026-02',
      currency: 'USD',
      exchangeRate: 7.2,
      gateCheck: 'PENDING_BANK_AND_EXCEPTION',
      unresolvedExceptions: ['AMZ-202602-9102'],
      entries: [
        { account: '1002.01 银行存款-PingPong USD', debit: 486210.5, credit: 0 },
        { account: '6601.03 平台佣金与 FBA 履约费', debit: 128430.0, credit: 0 },
        { account: '6001.01 主营业务收入-Amazon 3P', debit: 0, credit: 614640.5 },
      ],
    },
    retryHistory: [
      {
        id: 'r-amz-1',
        timestamp: '2026-02-28 06:52:14',
        trigger: '自动调度',
        status: 'Blocked',
        duration: '0m 02s',
        message: '挂起等待：银行到账待核，且存在未闭环差异 AMZ-202602-9102',
      },
    ],
  },
  {
    id: 'ds-di-erp',
    name: 'push_erp_voucher_di_202602',
    label: 'Walmart DI 整柜直采应收凭证推送',
    category: '财务 ERP 凭证推送',
    targetSystem: '财务 ERP（总账接口）',
    channel: 'DI',
    period: '2026-02',
    status: 'Success',
    receiptId: 'KD-202602-0184',
    lastPushAt: '2026-02-28 06:55:18',
    duration: '0m 04s',
    summary:
      '已成功推送 Walmart DI 采购单 WMT-DI-202602-007 对应收入与 Net 60 应收凭证',
    unresolvedExceptions: [],
    payloadPreview: {
      voucherBatchNo: 'VCH-DI-202602-001',
      erpTarget: 'Kingdee Cloud Galaxy',
      erpReceiptNo: 'KD-202602-0184',
      bookPeriod: '2026-02',
      refPoNo: 'WMT-DI-202602-007',
      currency: 'USD',
      exchangeRate: 7.2,
      entries: [
        { account: '1122.03 应收账款-Walmart DI (Net 60)', debit: 218400.0, credit: 0 },
        { account: '6001.03 主营业务收入-DI 商超直采', debit: 0, credit: 218400.0 },
      ],
    },
    retryHistory: [
      {
        id: 'r-di-1',
        timestamp: '2026-02-28 06:55:18',
        trigger: '自动调度',
        status: 'Success',
        duration: '0m 04s',
        message: 'ERP 异步接口返回新增成功（ERP ID 884 / 回执 ERP-202602-0184），待财务核实记账',
      },
    ],
  },
  {
    id: 'ds-dtc-erp',
    name: 'push_erp_voucher_dtc_202602',
    label: 'Shopify DTC 销售与收款凭证推送',
    category: '财务 ERP 凭证推送',
    targetSystem: '财务 ERP（总账接口）',
    channel: 'DTC',
    period: '2026-02',
    status: 'Success',
    receiptId: 'KD-202602-0185',
    lastPushAt: '2026-02-28 06:56:09',
    duration: '0m 05s',
    summary: '已推送 Shopify 独立站收入、Stripe 手续费与 Google Ads 营销费用凭证',
    unresolvedExceptions: [],
    payloadPreview: {
      voucherBatchNo: 'VCH-DTC-202602-001',
      erpTarget: 'Kingdee Cloud Galaxy',
      erpReceiptNo: 'KD-202602-0185',
      bookPeriod: '2026-02',
      currency: 'USD',
      exchangeRate: 7.2,
      entries: [
        { account: '1002.02 银行存款-Stripe USD', debit: 164920.0, credit: 0 },
        { account: '6601.08 支付网关手续费-Stripe', debit: 4910.0, credit: 0 },
        { account: '6001.04 主营业务收入-Shopify DTC', debit: 0, credit: 169830.0 },
      ],
    },
    retryHistory: [
      {
        id: 'r-dtc-1',
        timestamp: '2026-02-28 06:56:09',
        trigger: '自动调度',
        status: 'Success',
        duration: '0m 05s',
        message: 'ERP 异步接口返回新增成功（ERP ID 885 / 回执 ERP-202602-0185），待财务核实记账',
      },
    ],
  },
  {
    id: 'ds-bi-overview',
    name: 'refresh_ads_overview_snapshot',
    label: 'BI 经营概览看板暂估快照刷新',
    category: 'BI 经营看板刷新',
    targetSystem: 'Bestier FinOps BI',
    channel: '全渠道',
    period: '2026-02',
    status: 'Success',
    receiptId: 'SNAP-ADS-20260228-0658',
    lastPushAt: '2026-02-28 06:58:12',
    duration: '0m 18s',
    summary:
      '2026-02 暂估快照刷新成功（覆盖 3P / DI / DTC）；正式封账快照待 DSV 解除阻断',
    unresolvedExceptions: [],
    payloadPreview: {
      snapshotId: 'SNAP-ADS-20260228-0658',
      snapshotMode: 'PROVISIONAL_ESTIMATE',
      bookPeriod: '2026-02',
      refreshedViews: [
        'ads_overview_pnl_monthly',
        'ads_sales_ads_roi_daily',
        'ads_inventory_cbm_turnover',
      ],
      excludedChannels: ['Wayfair DSV (等待补丁修复)'],
    },
    retryHistory: [
      {
        id: 'r-bi-1',
        timestamp: '2026-02-28 06:58:12',
        trigger: '自动调度',
        status: 'Success',
        duration: '0m 18s',
        message: '暂估快照刷新完成，已通知经营分析模块更新缓存',
      },
    ],
  },
  {
    id: 'ds-copilot',
    name: 'sync_ai_copilot_semantic_layer',
    label: 'AI Copilot 业财指标语义库同步',
    category: 'AI Copilot 指标库同步',
    targetSystem: 'AI Copilot 语义层',
    channel: '全渠道',
    period: '2026-02',
    status: 'Success',
    receiptId: 'VEC-SEM-20260228-0700',
    lastPushAt: '2026-02-28 07:00:05',
    duration: '0m 11s',
    summary:
      '同步最新 SKU 毛利口径、异常单据索引与财务指标字典至 AI Copilot 问答引擎',
    unresolvedExceptions: [],
    payloadPreview: {
      syncBatchId: 'VEC-SEM-20260228-0700',
      indexedMetrics: 48,
      indexedExceptionOrders: ['AMZ-202601-8801', 'WFR-202602-3319', 'AMZ-202602-9102'],
      bookPeriod: '2026-02',
      status: 'READY',
    },
    retryHistory: [
      {
        id: 'r-ai-1',
        timestamp: '2026-02-28 07:00:05',
        trigger: '自动调度',
        status: 'Success',
        duration: '0m 11s',
        message: '语义层向量索引更新完成（48 项核心指标生效）',
      },
    ],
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
[2026-02-28 02:15:48] WARN  dag_orchestrator    - Upstream failed -> Marking downstream DSV nodes as BLOCKED (2026-02 formal snapshot held)
[2026-02-28 02:15:49] INFO  feishu_notifier     - Alert sent to #finops-oncall (AlertID: FS-20260228-01)`,
  rootCause:
    '上游 Wayfair US (DSV) 2026-02 结算账单 CSV 新增了“破损折让”字段 `damage_allowance_usd`，用于记录家具运输破损后的商超索赔扣款。系统在 ODS 层开启了严格 Schema 校验（防静默丢列导致账实不符），因此触发 SchemaDrift 熔断。',
  orderCorrelation:
    '经交叉比对，新增列在异常单 WFR-202602-3319（Wayfair US · DSV）中产生 -$45.00 的破损索赔扣款，属于有效财务扣减项，不可忽略。',
  impactScope: [
    '已阻断 2026-02 正式快照生成与 Wayfair DSV 双周结算对账（recon_wayfair_dsv_biweekly）',
    '已联动门禁拦截 Wayfair DSV 财务凭证推送（push_erp_voucher_wfr_202602），防止虚高毛利入账',
    'Amazon 3P、Walmart DI、Shopify DTC、ERP、OMS/WMS 与支付银行链路均正常同步，不受本次故障影响',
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
      'job_wayfair_dsv_settlement_sync 解析 wfr_set_202602.csv 失败（新增列 damage_allowance_usd），已阻断 2026-02 正式快照与下游 DSV 对账。',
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
