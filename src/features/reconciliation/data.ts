export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DTC'

export type ExceptionCategory =
  | '跨月部分退款'
  | 'DSV 破损索赔'
  | '孤儿 SKU 拦截'
  | '汇率尾差自动核销'

export type ExceptionStatus = 'pending' | 'resolved'

export interface ComparisonLine {
  label: string
  systemAmount: string
  platformAmount: string
  diff: string
  isHighlight?: boolean
}

export interface ReconciliationException {
  id: string
  orderNo: string
  relatedDocNo: string
  channelName: string
  channelMode: ChannelMode
  category: ExceptionCategory
  period: string
  diffAmountUsd: number
  summary: string
  status: ExceptionStatus
  resolvedNote?: string
  resolvedAt?: string
  systemReceivableUsd: number
  platformSettlementUsd: number
  comparisonLines: ComparisonLine[]
  aiAttribution: {
    confidence: number
    rootCause: string
    evidence: string[]
    recommendedAction: string
  }
  actionType: 'backfill' | 'claim_confirm' | 'sku_mapping' | 'auto_closed'
  orphanAsin?: string
  suggestedSku?: string
}

export type VoucherStatus = 'pending_review' | 'needs_attention' | 'posted' | 'manual_adjust'

export interface VoucherEntry {
  id: string
  accountCode: string
  accountName: string
  summary: string
  debitUsd: number
  creditUsd: number
}

export interface VoucherDraft {
  id: string
  voucherNo: string
  sourceDocNo: string
  channelName: string
  channelMode: ChannelMode
  postingDate: string
  period: string
  exchangeRate: number
  summary: string
  aiConfidence: number
  aiNote: string
  totalDebitUsd: number
  totalCreditUsd: number
  status: VoucherStatus
  hasUnresolvedException?: boolean
  relatedExceptionNo?: string
  bankReceiptStatus?: string
  adjustReason?: string
  entries: VoucherEntry[]
}

export const EXCHANGE_RATE_USD_TO_RMB = 7.2

export const STANDARD_SKU_OPTIONS = [
  { code: 'BS-DESK-001', name: 'Bestier 63" L 型电竞桌 (0.18 CBM)' },
  { code: 'BS-CAB-002', name: 'Bestier 工业风储物边柜 (0.11 CBM)' },
  { code: 'BS-TV-003', name: 'Bestier 70" LED 电视柜 (0.24 CBM)' },
  { code: 'BS-SHELF-004', name: 'Bestier 5 层客厅书架 (0.09 CBM)' },
  { code: 'BS-BAR-005', name: 'Bestier 家庭吧台酒柜 (0.16 CBM)' },
]

export const INITIAL_EXCEPTIONS: ReconciliationException[] = [
  {
    id: 'EXC-001',
    orderNo: 'AMZ-202601-8801',
    relatedDocNo: 'SET-AMZ-202602-01 / REF-202602-104',
    channelName: 'Amazon US',
    channelMode: '3P',
    category: '跨月部分退款',
    period: '2026-02',
    diffAmountUsd: -30.0,
    summary:
      '原应收 $255.00 勾稽 2026-02-04 部分退款 REF-202602-104（-$30.00，退货数 0）后预期净额 $225.00，与结算单一致（剩余未解释差异 $0.00）',
    status: 'pending',
    systemReceivableUsd: 255.0,
    platformSettlementUsd: 225.0,
    comparisonLines: [
      {
        label: '商品总售价 (BS-DESK-001 + BS-CAB-002)',
        systemAmount: '$300.00',
        platformAmount: '$300.00',
        diff: '$0.00',
      },
      {
        label: '价外销售税 (Marketplace Facilitator Tax)',
        systemAmount: '$0.00 (价外代收代缴)',
        platformAmount: '$24.00 (收扣抵销 $0.00)',
        diff: '$0.00',
      },
      {
        label: '平台佣金 (15%)',
        systemAmount: '-$45.00',
        platformAmount: '-$45.00',
        diff: '$0.00',
      },
      {
        label: '系统原应收净额 (1 月发货挂账)',
        systemAmount: '$255.00',
        platformAmount: '$255.00',
        diff: '$0.00',
      },
      {
        label: '勾稽 2026-02-04 已知部分退款 (REF-202602-104，退货数 0)',
        systemAmount: '-$30.00 (已勾稽)',
        platformAmount: '-$30.00',
        diff: '$0.00',
        isHighlight: true,
      },
      {
        label: '预期结算净额 vs 结算单 SET-AMZ-202602-01 净额',
        systemAmount: '$225.00',
        platformAmount: '$225.00',
        diff: '$0.00 (剩余未解释差异 $0.00)',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 97,
      rootCause:
        '该订单于 2026-01-28 发货并已于 1 月确认全额营收 $300.00 及系统原应收 $255.00（货款 $300.00 − 佣金 $45.00）。2026-02-03 因桌板破损补发配件箱 PKG-8801-D（运费 $15 + 配件 $10），2026-02-04 发生已知部分退款 REF-202602-104（-$30.00，退货数量 0）。勾稽该笔部分退款后，预期结算净额 $225.00 与 2026-02-10 结算单 SET-AMZ-202602-01 净额 $225.00 完全一致，剩余未解释差异为 $0.00（不会重复生成第二笔退款）。',
      evidence: [
        '2026-02-03 补发配件箱 PKG-8801-D（运费 $15 + 配件 $10，海外仓已签收）',
        '2026-02-04 部分退款流水 REF-202602-104（-$30.00，退货数量 0），属质量补偿折让而非整单退货',
        '系统原应收 $255.00 勾稽 2 月 4 日已知退款 -$30.00 后预期净额 $225.00，与结算单净额 $225.00 一致，剩余未解释差异 $0.00，不再重复生成第二笔退款',
      ],
      recommendedAction:
        '确认勾稽 2026-02-04 已知部分退款 REF-202602-104 归入 2026-02 销售退回与折让（不重复生单），闭环后解锁凭证 VCH-202602-001 过账。',
    },
    actionType: 'backfill',
  },
  {
    id: 'EXC-002',
    orderNo: 'WFR-202602-3319',
    relatedDocNo: 'job_wayfair_dsv_settlement_sync',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    category: 'DSV 破损索赔',
    period: '2026-02',
    diffAmountUsd: -45.0,
    summary:
      '单件 BS-TV-003 电视柜账单预扣破损索赔 -$45.00（系统预期 $202.40 vs 账单净额 $157.40），暂列待申诉争议款',
    status: 'pending',
    systemReceivableUsd: 202.4,
    platformSettlementUsd: 157.4,
    comparisonLines: [
      {
        label: 'DSV 供货价 (单件 BS-TV-003 电视柜)',
        systemAmount: '$220.00',
        platformAmount: '$220.00',
        diff: '$0.00',
      },
      {
        label: '协议折让 (8%)',
        systemAmount: '-$17.60',
        platformAmount: '-$17.60',
        diff: '$0.00',
      },
      {
        label: '系统预期应收净额',
        systemAmount: '$202.40',
        platformAmount: '$202.40',
        diff: '$0.00',
      },
      {
        label: '破损索赔预扣 (damage_allowance_usd · 待申诉争议款)',
        systemAmount: '$0.00',
        platformAmount: '-$45.00',
        diff: '-$45.00',
        isHighlight: true,
      },
      {
        label: '平台账单净额',
        systemAmount: '$202.40',
        platformAmount: '$157.40',
        diff: '-$45.00',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 84,
      rootCause:
        '本单为单件 BS-TV-003 电视柜（供货价 $220.00，8% 协议折让 -$17.60，系统预期应收 $202.40）。Wayfair 2 月结算 CSV 解析出新增字段 damage_allowance_usd 预扣 -$45.00，使平台账单净额降至 $157.40。注意：CSV 字段解析成功仅代表捕获扣款，不等同于最终确认承担索赔；当前按「待申诉争议款」暂挂其他应收款，需核验破损证据后再区分申诉追回或最终确认承担。',
      evidence: [
        '上游任务 job_wayfair_dsv_settlement_sync 仅完成字段 damage_allowance_usd 解析，未确认我方承担责任',
        '该笔预扣 $45.00 占单件供货价 $220.00 的 20.5%，显著高于常规 8% 协议折让及 3% 破损补贴基线',
        '海外仓 WMS 无对应退货入库记录，已按「待申诉争议款」暂挂其他应收款，严禁自动计入当期损益',
      ],
      recommendedAction:
        '区分「待申诉争议款」与「最终确认承担」：优先发起平台申诉并维持其他应收款挂账，仅在核实确属我方责任后方可确认承担并更新凭证 VCH-202602-002。',
    },
    actionType: 'claim_confirm',
  },
  {
    id: 'EXC-003',
    orderNo: 'AMZ-202602-9102',
    relatedDocNo: 'ASIN: B0D9NEW88X',
    channelName: 'Amazon US',
    channelMode: '3P',
    category: '孤儿 SKU 拦截',
    period: '2026-02',
    diffAmountUsd: 189.0,
    summary: '新品 ASIN B0D9NEW88X 缺失内部标准 SKU 映射，已被质量闸门拦截未入利润表',
    status: 'pending',
    systemReceivableUsd: 0.0,
    platformSettlementUsd: 189.0,
    comparisonLines: [
      {
        label: '平台订单成交额 (ASIN: B0D9NEW88X)',
        systemAmount: '$0.00 (质量闸门拦截)',
        platformAmount: '$189.00',
        diff: '+$189.00',
        isHighlight: true,
      },
      {
        label: '内部标准 SKU 成本 & CBM 分摊',
        systemAmount: '缺失映射 (无法挂接)',
        platformAmount: '-',
        diff: '阻断入仓',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 92,
      rootCause:
        '运营团队于 2026-02-14 上架新款 5 层胡桃木客厅书架（ASIN: B0D9NEW88X），尚未在主数据表维护外部 ASIN 到内部标准 SKU 的映射关系，DWD 层质量闸门触发阻断以防无成本营收流入 ADS 利润表。',
      evidence: [
        '商品标题包含 "Bestier 5-Tier Bookshelf"，尺寸与体积（0.09 CBM）高度匹配 BS-SHELF-004',
        '当前阻断 1 笔订单（$189.00），补录映射后可在 30 秒内完成幂等重跑',
      ],
      recommendedAction: '将 ASIN B0D9NEW88X 映射至标准 SKU BS-SHELF-004，并触发 DWD→ADS 增量重跑。',
    },
    actionType: 'sku_mapping',
    orphanAsin: 'B0D9NEW88X',
    suggestedSku: 'BS-SHELF-004',
  },
  {
    id: 'EXC-004',
    orderNo: 'SHP-202602-4410',
    relatedDocNo: 'STRIPE-PO-20260218',
    channelName: 'Shopify',
    channelMode: 'DTC',
    category: '汇率尾差自动核销',
    period: '2026-02',
    diffAmountUsd: -1.28,
    summary: 'Shopify 支付网关手续费及多币种结汇尾差 $1.28，低于 $5 阈值已自动归入汇兑损益',
    status: 'resolved',
    resolvedNote: '系统规则 AUTO-FX-01 自动核销，计入「财务费用-汇兑损益」',
    resolvedAt: '2026-02-19 03:12',
    systemReceivableUsd: 1223.46,
    platformSettlementUsd: 1222.18,
    comparisonLines: [
      {
        label: '独立站订单总额',
        systemAmount: '$1,260.00',
        platformAmount: '$1,260.00',
        diff: '$0.00',
      },
      {
        label: 'Stripe 支付网关手续费 (2.9%)',
        systemAmount: '-$36.54',
        platformAmount: '-$36.54',
        diff: '$0.00',
      },
      {
        label: '结汇汇率尾差 (CAD/USD 折算)',
        systemAmount: '$0.00',
        platformAmount: '-$1.28',
        diff: '-$1.28',
        isHighlight: true,
      },
      {
        label: '银行实收净额',
        systemAmount: '$1,223.46',
        platformAmount: '$1,222.18',
        diff: '-$1.28',
      },
    ],
    aiAttribution: {
      confidence: 99,
      rootCause:
        '加拿大买家通过 Shopify Payments 付款，Stripe 清算汇率与月度标准记账汇率存在 $1.28 尾差，绝对值低于财务制度设定的 $5.00 自动核销容差阈值。',
      evidence: [
        '命中自动对账规则 AUTO-FX-01（|差额| ≤ $5.00 且来源为支付网关汇兑）',
        '已自动生成凭证 VCH-202602-004 并完成过账闭环',
      ],
      recommendedAction: '无需人工介入，已自动闭环归档。',
    },
    actionType: 'auto_closed',
  },
]

export const INITIAL_VOUCHERS: VoucherDraft[] = [
  {
    id: 'VCH-001',
    voucherNo: 'VCH-202602-001',
    sourceDocNo: 'SET-AMZ-202602-01',
    channelName: 'Amazon US',
    channelMode: '3P',
    postingDate: '2026-02-10',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary:
      'Amazon US 2026-02 结算与跨月退款勾稽凭证（冲销 1 月已确认应收，无银行流水 · 待核到账）',
    aiConfidence: 98,
    aiNote:
      'AMZ-202601-8801 已于 1 月发货时确认主营业务收入 $300.00 与应收账款，2 月结算凭证不再重复贷记收入；本凭证冲销 1 月商品应收 $300.00，勾稽 2026-02-04 已知部分退款 REF-202602-104（$30.00）并完整列示 $24.00 平台代收代缴销售税收扣抵销，净结算额 $225.00 挂「应收账款-Amazon待核到账」（无银行流水，状态：待核到账）。因关联差异 EXC-001 尚未闭环，已禁止批量过账。',
    totalDebitUsd: 324.0,
    totalCreditUsd: 324.0,
    status: 'pending_review',
    hasUnresolvedException: true,
    relatedExceptionNo: 'EXC-001 (AMZ-202601-8801)',
    bankReceiptStatus: '无银行流水，状态：待核到账',
    entries: [
      {
        id: 'E-101',
        accountCode: '1122.01.02',
        accountName: '应收账款-Amazon待核到账',
        summary: 'SET-AMZ-202602-01 结算净额（无银行流水，状态：待核到账）',
        debitUsd: 225.0,
        creditUsd: 0,
      },
      {
        id: 'E-102',
        accountCode: '6601.01',
        accountName: '销售费用-平台佣金',
        summary: 'Amazon US 15% 平台销售佣金',
        debitUsd: 45.0,
        creditUsd: 0,
      },
      {
        id: 'E-103',
        accountCode: '6001.09',
        accountName: '销售退回与折让-部分退款',
        summary: 'AMZ-202601-8801 勾稽 2026-02-04 退款 REF-202602-104（退货数 0）',
        debitUsd: 30.0,
        creditUsd: 0,
      },
      {
        id: 'E-104',
        accountCode: '1221.05',
        accountName: '其他应收款-平台代扣销售税',
        summary: 'Amazon Marketplace 代收代缴销售税收扣抵销',
        debitUsd: 24.0,
        creditUsd: 0,
      },
      {
        id: 'E-105',
        accountCode: '1122.01.01',
        accountName: '应收账款-Amazon商品款',
        summary: '冲销 1 月发货已确认收入 $300.00 对应原应收（不重复贷记收入）',
        debitUsd: 0,
        creditUsd: 300.0,
      },
      {
        id: 'E-106',
        accountCode: '2221.05',
        accountName: '应交税费-代收美国销售税',
        summary: 'Amazon 平台代收美国销售税（价外收扣抵销）',
        debitUsd: 0,
        creditUsd: 24.0,
      },
    ],
  },
  {
    id: 'VCH-002',
    voucherNo: 'VCH-202602-002',
    sourceDocNo: 'WFR-202602-3319',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    postingDate: '2026-02-16',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary:
      'Wayfair DSV 单件 BS-TV-003 结算与破损索赔争议暂挂草稿（供货价 $220 / 折让 $17.60 / 争议 $45）',
    aiConfidence: 82,
    aiNote:
      '按单件 BS-TV-003 电视柜供货价 $220.00、8% 协议折让 $17.60 与平台账单净额 $157.40 编制草稿；破损索赔预扣 $45.00（damage_allowance_usd）仅完成 CSV 解析，尚未确认承担，已暂挂「其他应收款-待申诉争议款」。因关联差异 EXC-002 未闭环且置信度低于 90%，严禁自动或批量过账。',
    totalDebitUsd: 220.0,
    totalCreditUsd: 220.0,
    status: 'needs_attention',
    hasUnresolvedException: true,
    relatedExceptionNo: 'EXC-002 (WFR-202602-3319)',
    entries: [
      {
        id: 'E-201',
        accountCode: '1122.02',
        accountName: '应收账款-Wayfair DSV',
        summary: 'WFR-202602-3319 平台账单净额（预期 $202.40 − 预扣 $45.00）',
        debitUsd: 157.4,
        creditUsd: 0,
      },
      {
        id: 'E-202',
        accountCode: '6001.08',
        accountName: '销售折让-Wayfair 协议折让',
        summary: 'BS-TV-003 供货价 8% 协议折让',
        debitUsd: 17.6,
        creditUsd: 0,
      },
      {
        id: 'E-203',
        accountCode: '1221.08',
        accountName: '其他应收款-待申诉争议款',
        summary: 'Wayfair 破损索赔预扣（damage_allowance_usd，待核查申诉）',
        debitUsd: 45.0,
        creditUsd: 0,
      },
      {
        id: 'E-204',
        accountCode: '6001.02',
        accountName: '主营业务收入-DSV 渠道销售',
        summary: '单件 BS-TV-003 电视柜 DSV 供货价',
        debitUsd: 0,
        creditUsd: 220.0,
      },
    ],
  },
  {
    id: 'VCH-003',
    voucherNo: 'VCH-202602-003',
    sourceDocNo: 'WMT-DI-202602-007',
    channelName: 'Walmart DI Vendor',
    channelMode: 'DI',
    postingDate: '2026-02-18',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary: 'Walmart DI 整柜 FOB 采购发票收入确认（Net 60 账期，无对账差异）',
    aiConfidence: 99,
    aiNote:
      'DI 商超直采模式按 FOB 装船提单确认全额应收（Net 60），无对账差异、无海外仓尾程运费与站内广告扣款，科目匹配完全符合 B2B 收入准则，允许批量过账。',
    totalDebitUsd: 48600.0,
    totalCreditUsd: 48600.0,
    status: 'pending_review',
    hasUnresolvedException: false,
    entries: [
      {
        id: 'E-301',
        accountCode: '1122.03',
        accountName: '应收账款-Walmart DI',
        summary: 'WMT-DI-202602-007 整柜 FOB 采购应收（Net 60）',
        debitUsd: 48600.0,
        creditUsd: 0,
      },
      {
        id: 'E-302',
        accountCode: '6001.03',
        accountName: '主营业务收入-DI 电竞桌系列',
        summary: 'BS-DESK-001 × 180 件（FOB $150/件）',
        debitUsd: 0,
        creditUsd: 27000.0,
      },
      {
        id: 'E-303',
        accountCode: '6001.03',
        accountName: '主营业务收入-DI 电视柜系列',
        summary: 'BS-TV-003 × 120 件（FOB $180/件）',
        debitUsd: 0,
        creditUsd: 21600.0,
      },
    ],
  },
  {
    id: 'VCH-004',
    voucherNo: 'VCH-202602-004',
    sourceDocNo: 'SHP-202602-4410',
    channelName: 'Shopify',
    channelMode: 'DTC',
    postingDate: '2026-02-19',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary: 'Shopify 独立站收款结算及汇率尾差自动核销（关联差异已闭环）',
    aiConfidence: 97,
    aiNote:
      '已自动核对 Stripe 清算流水，网关手续费 2.9%（$36.54）与汇兑尾差（$1.28）均已闭环（EXC-004 已自动核销），凭证已完成过账。',
    totalDebitUsd: 1260.0,
    totalCreditUsd: 1260.0,
    status: 'posted',
    hasUnresolvedException: false,
    entries: [
      {
        id: 'E-401',
        accountCode: '1002.04',
        accountName: '银行存款-Stripe USD 账户',
        summary: 'SHP-202602-4410 独立站实收净额',
        debitUsd: 1222.18,
        creditUsd: 0,
      },
      {
        id: 'E-402',
        accountCode: '6603.02',
        accountName: '财务费用-支付网关手续费',
        summary: 'Stripe 支付网关手续费 (2.9%)',
        debitUsd: 36.54,
        creditUsd: 0,
      },
      {
        id: 'E-403',
        accountCode: '6603.01',
        accountName: '财务费用-汇兑损益',
        summary: '低于 $5 阈值汇兑尾差自动核销',
        debitUsd: 1.28,
        creditUsd: 0,
      },
      {
        id: 'E-404',
        accountCode: '6001.04',
        accountName: '主营业务收入-DTC 独立站销售',
        summary: 'Shopify 独立站商品销售收入',
        debitUsd: 0,
        creditUsd: 1260.0,
      },
    ],
  },
]
