export type ReconLayer = 'business' | 'settlement' | 'funding'

export type BusinessReconStatus =
  | '已对平'
  | '跨日已平'
  | '跨日挂账'
  | '业务单边'
  | '渠道单边'
  | '金额不符'

export type SettlementReconStatus =
  | '已对平'
  | '结算差异'
  | '申诉中'
  | '待出账'
  | '缺计算依据'

export type FundingProgressStatus = '足额到账' | '部分到账' | '在途' | '待打款'

export type FundingReconStatus =
  | '已对平'
  | '部分到账 · 待核'
  | '资金短款'
  | '在途待核'
  | '待打款'
  | '孤立流水'

export interface BusinessReconRecord {
  id: string
  tradeDate: string
  entity: string
  channel: string
  currency: 'USD' | 'EUR'
  orderNo: string
  platformTxNo: string | null
  sku: string
  eventType: '销售' | '退款' | '冲正'
  bizQty: number
  platformQty: number | null
  bizAmount: number
  platformAmount: number | null
  /** 右侧实值减左侧预期；单边缺记录为 null */
  diffAmount: number | null
  status: BusinessReconStatus
  sourceBillFile: string
  omsSourceTable: string
  note: string
  relatedSettlementId: string | null
  crossDayAuditNote?: string
}

export interface SettlementFeeItem {
  id: string
  orderNo: string | null
  category: '销售收入' | '退款冲减' | '平台佣金' | '履约尾程' | '暂扣/释放'
  ruleBasis: string
  expectedAmount: number
  actualAmount: number
  diffAmount: number
  note?: string
}

export interface SettlementReconRecord {
  id: string
  settlementId: string
  periodRange: string
  billDate: string
  entity: string
  channel: string
  currency: 'USD' | 'EUR'
  ruleBasisLabel: string
  expectedAmount: number
  actualAmount: number
  /** 右侧实结减左侧应结 */
  diffAmount: number
  status: SettlementReconStatus
  disputedOrderNo: string | null
  sourceBillFile: string
  orderNos: string[]
  payoutIds: string[]
  feeLines: SettlementFeeItem[]
  note: string
}

export interface BankTxnAllocation {
  bankTxnId: string
  arrivedDate: string
  bankAccount: string
  allocatedAmount: number
  currency: 'USD' | 'EUR'
  bankStatementFile: string
  note: string
}

export interface FundingReconRecord {
  id: string
  payoutId: string | null
  payoutDate: string
  expectedArrivalDate: string
  entity: string
  channel: string
  bankAccount: string
  currency: 'USD' | 'EUR'
  payoutAmount: number | null
  arrivedAmount: number
  /** 打款金额减已匹配到账金额；孤立流水为 null */
  unarrivedAmount: number | null
  progressStatus: FundingProgressStatus
  reconStatus: FundingReconStatus
  relatedSettlementId: string | null
  relatedOrderNos: string[]
  batchTotalPayout: number | null
  bankAllocations: BankTxnAllocation[]
  sourceBillFile: string
  note: string
}

export interface OverviewChannelLayerRow {
  id: string
  entity: string
  channel: string
  mode: '3P' | 'DSV' | 'DI' | 'DTC'
  currency: 'USD' | 'EUR'
  completenessStatus: '账单齐全' | '待取数' | '校验阻断'
  completenessDetail: string
  missingBillFile?: string
  bizMatchedCount: number
  bizDiffCount: number
  settleMatchedCount: number
  settleDiffCount: number
  fundingMatchedCount: number
  fundingPendingOrDiffCount: number
  fundingStatusLabel: string
  agingOver7Count: number
  note: string
}

export interface ThreeLayerSnapshot {
  asOfDate: string
  businessRecords: BusinessReconRecord[]
  settlementRecords: SettlementReconRecord[]
  fundingRecords: FundingReconRecord[]
  overviewRows: OverviewChannelLayerRow[]
}

/**
 * 按演示日期（默认 2026-02-18，支持 2026-02-16 / 2026-02-17 / 2026-02-18 等）
 * 严格遵循样例 A ~ F 生成三层独立对账视图数据，绝不把三层金额相加。
 */
export function buildThreeLayerSnapshot(
  asOfDate: string,
  appealedSettlementIds: Record<string, boolean> = {}
): ThreeLayerSnapshot {
  const isBeforeFeb17 = asOfDate < '2026-02-17'
  const isBeforeFeb18 = asOfDate < '2026-02-18'
  const isSet01Appealed = Boolean(appealedSettlementIds['SET-01'])

  // 1. 业务对账（交易层：每行一条销售/退款/冲正事件）
  const allBusinessRecords: BusinessReconRecord[] = [
    {
      id: 'BIZ-AMZ-001',
      tradeDate: '2026-02-01',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      orderNo: 'AMZ-001',
      platformTxNo: 'TXN-AMZ-20260201-001',
      sku: 'BS-DESK-001',
      eventType: '销售',
      bizQty: 1,
      platformQty: 1,
      bizAmount: 200,
      platformAmount: 200,
      diffAmount: 0,
      status: '已对平',
      sourceBillFile: 'AMZ-TXN-202602.csv',
      omsSourceTable: 'dwd_oms_order_event',
      note: '样例 A：中台与 Amazon 交易一致 $200.00（但结算层 SET-01 存在多扣佣金 -$10.00）',
      relatedSettlementId: 'SET-01',
    },
    {
      id: 'BIZ-AMZ-002',
      tradeDate: '2026-02-01',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      orderNo: 'AMZ-002',
      platformTxNo: 'TXN-AMZ-20260201-002',
      sku: 'BS-CAB-002',
      eventType: '销售',
      bizQty: 1,
      platformQty: 1,
      bizAmount: 200,
      platformAmount: 200,
      diffAmount: 0,
      status: '已对平',
      sourceBillFile: 'AMZ-TXN-202602.csv',
      omsSourceTable: 'dwd_oms_order_event',
      note: '样例 A/B：交易与佣金均正常，与 AMZ-001 同属结算批次 SET-01',
      relatedSettlementId: 'SET-01',
    },
    {
      id: 'BIZ-AMZ-005',
      tradeDate: '2026-02-05',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      orderNo: 'AMZ-005',
      platformTxNo: 'TXN-AMZ-20260205-005',
      sku: 'BS-SHELF-004',
      eventType: '销售',
      bizQty: 1,
      platformQty: 1,
      bizAmount: 200,
      platformAmount: 200,
      diffAmount: 0,
      status: '已对平',
      sourceBillFile: 'AMZ-TXN-202602.csv',
      omsSourceTable: 'dwd_oms_order_event',
      note: '样例 E：交易与结算均平（SET-02 应结/实结 $170），用于验证银行短款 -$20',
      relatedSettlementId: 'SET-02',
    },
    {
      id: 'BIZ-AMZ-004',
      tradeDate: '2026-02-16',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      orderNo: 'AMZ-004',
      platformTxNo: isBeforeFeb17 ? null : 'TXN-AMZ-20260217-004',
      sku: 'BS-TV-003',
      eventType: '销售',
      bizQty: 1,
      platformQty: isBeforeFeb17 ? null : 1,
      bizAmount: 200,
      platformAmount: isBeforeFeb17 ? null : 200,
      diffAmount: isBeforeFeb17 ? null : 0,
      status: isBeforeFeb17 ? '跨日挂账' : '跨日已平',
      sourceBillFile: 'AMZ-TXN-202602.csv',
      omsSourceTable: 'dwd_oms_order_event',
      note: isBeforeFeb17
        ? '样例 D：2/16 中台已记账，平台明细尚未到达，进入跨日挂账窗口（不记短款）'
        : '样例 D：2/17 平台明细补齐后自动平账关闭，保留 2/16 跨日挂账与平账留痕（重跑不新增差异）',
      relatedSettlementId: null,
      crossDayAuditNote: isBeforeFeb17
        ? '2026-02-16 23:30 自动转入跨日挂账（7天窗口）'
        : '2026-02-16 23:30 挂账 → 2026-02-17 06:08 平台补齐后自动平账关闭',
    },
    {
      id: 'BIZ-AMZ-003',
      tradeDate: '2026-02-18',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      orderNo: 'AMZ-003',
      platformTxNo: 'TXN-AMZ-20260218-003',
      sku: 'BS-BAR-005',
      eventType: '销售',
      bizQty: 1,
      platformQty: 1,
      bizAmount: 200,
      platformAmount: 200,
      diffAmount: 0,
      status: '已对平',
      sourceBillFile: 'AMZ-TXN-202602.csv',
      omsSourceTable: 'dwd_oms_order_event',
      note: '样例 C：业务已对平，尚未进入平台结算周期（结算待出账、资金待打款，不产生差异）',
      relatedSettlementId: null,
    },
    {
      id: 'BIZ-AMZ-8801-REF',
      tradeDate: '2026-02-04',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      orderNo: 'AMZ-202601-8801',
      platformTxNo: 'REF-202602-104',
      sku: 'BS-DESK-001',
      eventType: '退款',
      bizQty: 0,
      platformQty: 0,
      bizAmount: -30,
      platformAmount: -30,
      diffAmount: 0,
      status: '已对平',
      sourceBillFile: 'AMZ-TXN-202602.csv',
      omsSourceTable: 'dwd_oms_refund_event',
      note: '跨月部分退款独立列示并关联原单 AMZ-202601-8801（退货数 0，不按订单号去重）',
      relatedSettlementId: null,
    },
  ]

  const businessRecords: BusinessReconRecord[] = allBusinessRecords.filter(
    (r) => r.tradeDate <= asOfDate || asOfDate >= '2026-02-18'
  )

  // 2. 结算对账（账单批次层：每行一张平台结算单）
  const settlementRecords: SettlementReconRecord[] = [
    {
      id: 'REC-SET-01',
      settlementId: 'SET-01',
      periodRange: '2026-02-01 ~ 2026-02-14',
      billDate: '2026-02-15',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      ruleBasisLabel: '约定固定佣金 15%（规则 v2.4）',
      expectedAmount: 340,
      actualAmount: 330,
      diffAmount: -10,
      status: isSet01Appealed ? '申诉中' : '结算差异',
      disputedOrderNo: 'AMZ-001',
      sourceBillFile: 'SET-AMZ-202602-01.csv',
      orderNos: ['AMZ-001', 'AMZ-002'],
      payoutIds: ['PAY-01', 'PAY-02'],
      note: isSet01Appealed
        ? '已就 AMZ-001 平台多扣佣金 -$10.00 发起申诉（保留 -$10.00，未改为已平）'
        : '样例 A：按约定每单佣金 $30，平台对 AMZ-001 实扣 $40，批次多扣 -$10.00',
      feeLines: [
        {
          id: 'FEE-01',
          orderNo: 'AMZ-001',
          category: '销售收入',
          ruleBasis: '中台妥投订单净额',
          expectedAmount: 200,
          actualAmount: 200,
          diffAmount: 0,
        },
        {
          id: 'FEE-02',
          orderNo: 'AMZ-001',
          category: '平台佣金',
          ruleBasis: '合同固定费率 15%（规则 v2.4）',
          expectedAmount: -30,
          actualAmount: -40,
          diffAmount: -10,
          note: '平台误按 20% 类目费率扣款，多扣 $10.00',
        },
        {
          id: 'FEE-03',
          orderNo: 'AMZ-002',
          category: '销售收入',
          ruleBasis: '中台妥投订单净额',
          expectedAmount: 200,
          actualAmount: 200,
          diffAmount: 0,
        },
        {
          id: 'FEE-04',
          orderNo: 'AMZ-002',
          category: '平台佣金',
          ruleBasis: '合同固定费率 15%（规则 v2.4）',
          expectedAmount: -30,
          actualAmount: -30,
          diffAmount: 0,
        },
      ],
    },
    {
      id: 'REC-SET-02',
      settlementId: 'SET-02',
      periodRange: '2026-02-01 ~ 2026-02-14',
      billDate: '2026-02-15',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      currency: 'USD',
      ruleBasisLabel: '约定固定佣金 15%（规则 v2.4）',
      expectedAmount: 170,
      actualAmount: 170,
      diffAmount: 0,
      status: '已对平',
      disputedOrderNo: null,
      sourceBillFile: 'SET-AMZ-202602-02.csv',
      orderNos: ['AMZ-005'],
      payoutIds: ['PAY-03'],
      note: '样例 E：结算层应结与实结完全一致 $170.00（下游资金层 PAY-03 存在短款 -$20，不影响本层已平结论）',
      feeLines: [
        {
          id: 'FEE-05',
          orderNo: 'AMZ-005',
          category: '销售收入',
          ruleBasis: '中台妥投订单净额',
          expectedAmount: 200,
          actualAmount: 200,
          diffAmount: 0,
        },
        {
          id: 'FEE-06',
          orderNo: 'AMZ-005',
          category: '平台佣金',
          ruleBasis: '合同固定费率 15%（规则 v2.4）',
          expectedAmount: -30,
          actualAmount: -30,
          diffAmount: 0,
        },
      ],
    },
  ]

  // 3. 资金对账（打款与银行流水层）
  const pay01Arrived = !isBeforeFeb17
  const pay02Arrived = !isBeforeFeb18
  const pay03Overdue = !isBeforeFeb17

  const fundingRecords: FundingReconRecord[] = [
    {
      id: 'FND-PAY-01',
      payoutId: 'PAY-01',
      payoutDate: '2026-02-15',
      expectedArrivalDate: '2026-02-17',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      bankAccount: 'HSBC US USD-8821',
      currency: 'USD',
      payoutAmount: 200,
      arrivedAmount: pay01Arrived ? 200 : 0,
      unarrivedAmount: pay01Arrived ? 0 : 200,
      progressStatus: pay01Arrived ? '足额到账' : '在途',
      reconStatus: pay01Arrived ? '已对平' : '在途待核',
      relatedSettlementId: 'SET-01',
      relatedOrderNos: ['AMZ-001', 'AMZ-002'],
      batchTotalPayout: 330,
      sourceBillFile: 'HSBC-USD-202602.csv',
      note: pay01Arrived
        ? '样例 B：SET-01 拆分第一笔打款 $200.00，2/17 银行足额到账'
        : '样例 B：SET-01 拆分第一笔打款 $200.00，预计 2/17 到账（在途）',
      bankAllocations: pay01Arrived
        ? [
            {
              bankTxnId: 'BANK-HSBC-0217-01',
              arrivedDate: '2026-02-17',
              bankAccount: 'HSBC US USD-8821',
              allocatedAmount: 200,
              currency: 'USD',
              bankStatementFile: 'HSBC-USD-202602.csv',
              note: 'Amazon Payout PAY-01 银行入账流水（关联批次 SET-01）',
            },
          ]
        : [],
    },
    {
      id: 'FND-PAY-02',
      payoutId: 'PAY-02',
      payoutDate: '2026-02-15',
      expectedArrivalDate: '2026-02-18',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      bankAccount: 'HSBC US USD-8821',
      currency: 'USD',
      payoutAmount: 130,
      arrivedAmount: pay02Arrived ? 130 : 0,
      unarrivedAmount: pay02Arrived ? 0 : 130,
      progressStatus: pay02Arrived ? '足额到账' : '在途',
      reconStatus: pay02Arrived
        ? '已对平'
        : pay01Arrived
          ? '部分到账 · 待核'
          : '在途待核',
      relatedSettlementId: 'SET-01',
      relatedOrderNos: ['AMZ-001', 'AMZ-002'],
      batchTotalPayout: 330,
      sourceBillFile: 'HSBC-USD-202602.csv',
      note: pay02Arrived
        ? '样例 B：SET-01 拆分第二笔打款 $130.00，2/18 到账后批次 $330 足额对平（SET-01 结算 -$10 仍保留）'
        : '样例 B：预计 2/18 到账，当前 SET-01 批次部分到账 $200 / 在途 $130（未逾期不记短款）',
      bankAllocations: pay02Arrived
        ? [
            {
              bankTxnId: 'BANK-HSBC-0218-02',
              arrivedDate: '2026-02-18',
              bankAccount: 'HSBC US USD-8821',
              allocatedAmount: 130,
              currency: 'USD',
              bankStatementFile: 'HSBC-USD-202602.csv',
              note: 'Amazon Payout PAY-02 银行入账流水（关联批次 SET-01）',
            },
          ]
        : [],
    },
    {
      id: 'FND-PAY-03',
      payoutId: 'PAY-03',
      payoutDate: '2026-02-14',
      expectedArrivalDate: '2026-02-16',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      bankAccount: 'HSBC US USD-8821',
      currency: 'USD',
      payoutAmount: 170,
      arrivedAmount: 150,
      unarrivedAmount: 20,
      progressStatus: '部分到账',
      reconStatus: pay03Overdue ? '资金短款' : '部分到账 · 待核',
      relatedSettlementId: 'SET-02',
      relatedOrderNos: ['AMZ-005'],
      batchTotalPayout: 170,
      sourceBillFile: 'HSBC-USD-202602.csv',
      note: pay03Overdue
        ? '样例 E：预计 2/16 到账已逾期，无银行手续费依据，实到 $150 缺口 $20 确认为资金短款（不改 SET-02 结算已平）'
        : '样例 E：预计 2/16 到账，当前已到 $150，剩余 $20 未逾期暂列待核',
      bankAllocations: [
        {
          bankTxnId: 'BANK-HSBC-0216-03',
          arrivedDate: '2026-02-16',
          bankAccount: 'HSBC US USD-8821',
          allocatedAmount: 150,
          currency: 'USD',
          bankStatementFile: 'HSBC-USD-202602.csv',
          note: '实到 $150.00，较打款指令 $170.00 少到 $20.00（无手续费明细）',
        },
      ],
    },
  ]

  // 4. 概览表（主体 × 渠道店铺 × 币种，展示三层独立进度与对平笔数，绝不混加三层金额）
  const amzBizMatched = businessRecords.filter(
    (r) => r.status === '已对平' || r.status === '跨日已平'
  ).length
  const amzBizDiff = businessRecords.filter(
    (r) => r.status !== '已对平' && r.status !== '跨日已平'
  ).length
  const amzSettleMatched = settlementRecords.filter(
    (r) => r.status === '已对平'
  ).length
  const amzSettleDiff = settlementRecords.filter(
    (r) => r.status !== '已对平'
  ).length
  const amzFundMatched = fundingRecords.filter(
    (r) => r.reconStatus === '已对平'
  ).length
  const amzFundPendingOrDiff = fundingRecords.filter(
    (r) => r.reconStatus !== '已对平'
  ).length

  const overviewRows: OverviewChannelLayerRow[] = [
    {
      id: 'OV-AMZ-US',
      entity: 'Bestier US LLC',
      channel: 'Amazon US',
      mode: '3P',
      currency: 'USD',
      completenessStatus: '账单齐全',
      completenessDetail: '业务中台快照、Amazon 交易/结算单与 HSBC 银行流水均已齐备',
      bizMatchedCount: amzBizMatched,
      bizDiffCount: amzBizDiff,
      settleMatchedCount: amzSettleMatched,
      settleDiffCount: amzSettleDiff,
      fundingMatchedCount: amzFundMatched,
      fundingPendingOrDiffCount: amzFundPendingOrDiff,
      fundingStatusLabel: pay02Arrived
        ? 'SET-01 足额到账 · PAY-03 短款 $20'
        : 'SET-01 在途 $130 · PAY-03 短款 $20',
      agingOver7Count: 0,
      note: '主演示链路：结算多扣 -$10 与银行足额到账 $330 独立核对',
    },
    {
      id: 'OV-AMZ-EU',
      entity: 'Bestier EU GmbH',
      channel: 'Amazon EU (DE)',
      mode: '3P',
      currency: 'EUR',
      completenessStatus: '待取数',
      completenessDetail:
        '样例 F：当日平台交易与结算文件尚未到达（AMZ-EU-DE-20260218.csv 缺失），已暂停跑批，不制造整店单边账',
      missingBillFile: 'AMZ-EU-DE-20260218.csv',
      bizMatchedCount: 0,
      bizDiffCount: 0,
      settleMatchedCount: 0,
      settleDiffCount: 0,
      fundingMatchedCount: 0,
      fundingPendingOrDiffCount: 0,
      fundingStatusLabel: '待取数（未计入分母）',
      agingOver7Count: 0,
      note: '样例 F：账单缺失阻断，不计入已完成核对分母',
    },
    {
      id: 'OV-WFR-US',
      entity: 'Bestier US LLC',
      channel: 'Wayfair US',
      mode: 'DSV',
      currency: 'USD',
      completenessStatus: '校验阻断',
      completenessDetail:
        'WFR-DSV-202602-024.csv 新增未注册字段 damage_allowance_usd，门禁拦截（WFR-202602-3319 索赔 -$45 待审）',
      missingBillFile: 'WFR-DSV-202602-024.csv',
      bizMatchedCount: 184,
      bizDiffCount: 0,
      settleMatchedCount: 0,
      settleDiffCount: 1,
      fundingMatchedCount: 1,
      fundingPendingOrDiffCount: 0,
      fundingStatusLabel: '商超 Net 30 正常回款',
      agingOver7Count: 1,
      note: '既有 DSV 商超应收场景保留，门禁拦截待 AI Check',
    },
    {
      id: 'OV-WMT-DI',
      entity: 'Bestier US LLC',
      channel: 'Walmart DI Vendor',
      mode: 'DI',
      currency: 'USD',
      completenessStatus: '账单齐全',
      completenessDetail: 'FOB 提单发票与商超付款通知全部收齐并校验通过',
      bizMatchedCount: 18,
      bizDiffCount: 0,
      settleMatchedCount: 2,
      settleDiffCount: 0,
      fundingMatchedCount: 2,
      fundingPendingOrDiffCount: 0,
      fundingStatusLabel: 'Net 60 账期按期到账',
      agingOver7Count: 0,
      note: '既有 DI 直采场景，三层均已对平',
    },
    {
      id: 'OV-SHP-DTC',
      entity: 'Bestier US LLC',
      channel: 'Shopify DTC',
      mode: 'DTC',
      currency: 'USD',
      completenessStatus: '账单齐全',
      completenessDetail: 'Shopify 订单、Stripe 结算与银行流水均已齐备',
      bizMatchedCount: 628,
      bizDiffCount: 0,
      settleMatchedCount: 4,
      settleDiffCount: 0,
      fundingMatchedCount: 4,
      fundingPendingOrDiffCount: 0,
      fundingStatusLabel: 'T+3 足额到账（尾差自动核销）',
      agingOver7Count: 0,
      note: '既有 DTC 场景，汇率尾差 -$1.28 已按规则自动核销',
    },
  ]

  return {
    asOfDate,
    businessRecords,
    settlementRecords,
    fundingRecords,
    overviewRows,
  }
}

export function formatCurrencyAmount(
  amount: number | null,
  currency: 'USD' | 'EUR' = 'USD',
  signed = false
): string {
  if (amount === null) return '缺记录'
  const sym = currency === 'EUR' ? '€' : '$'
  const abs = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (amount < 0) return `-${sym}${abs}`
  if (signed && amount > 0) return `+${sym}${abs}`
  return `${sym}${abs}`
}
