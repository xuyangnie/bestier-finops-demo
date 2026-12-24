export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DTC'

export type DiffCategory = '无差异' | '时间差' | '争议款' | '数据缺失'

export interface CashflowKpiItem {
  id: string
  title: string
  value: string
  subtext: string
  tone: 'default' | 'emerald' | 'amber' | 'rose'
  businessView: string
  financeView: string
  formula?: string
}

export interface PayoutWaterfallStep {
  name: string
  shortName: string
  base: number
  value: number
  rawAmount: number
  ratioOfSales: number
  type: 'start' | 'deduction' | 'end'
  note: string
}

export interface ChannelSettlementRow {
  id: string
  channel: string
  mode: ChannelMode
  batchNo: string
  currency: 'USD' | 'CAD'
  grossSalesUsd: number
  expectedUsd: number
  statementNetUsd: number
  bankReceivedUsd: number | null
  bankStatusNote: string
  dsoDays: number
  netPayoutRate: number
  diffCategory: DiffCategory
  diffAmountUsd: number
  diffNote: string
  linkedRef?: string
}

export interface CadSettlementExample {
  batchNo: string
  channel: string
  settlementPeriod: string
  bookingDate: string
  settlementDate: string
  bankChannel: string
  originalCurrency: 'CAD'
  grossPayoutCad: number
  clearingFeeRate: string
  clearingFeeCad: number
  netConvertibleCad: number
  bookingRate: number
  actualBankRate: number
  rateSpread: number
  bookedRmb: number
  clearingFeeRmb: number
  actualReceivedRmb: number
  fxGainLossRmb: number
  fxGainLossUsd: number
  totalVarianceRmb: number
  accountingNote: string
}

export const CASHFLOW_PERIOD = '2026-02'

export const CASHFLOW_KPI_CARDS: CashflowKpiItem[] = [
  {
    id: 'dso',
    title: '综合应收账款周转天数 (DSO)',
    value: '34.2 天',
    subtext: '3P 14天 · DSV 38天 · DI 60天 · DTC 3天',
    tone: 'default',
    businessView:
      '运营和老板通常紧盯“下单当天 GMV 涨了多少”，默认订单成交就等于现金回笼。',
    financeView:
      '财务按“期末应收 ÷ 日均含税营收”衡量资金真实占用周期。Walmart DI 的 Net 60 账期与 Wayfair DSV 结算周期会显著拉长整体回款节奏，利润高不代表现金宽裕。',
    formula: 'DSO = 期末应收账款 ÷ (当期营收 ÷ 30)',
  },
  {
    id: 'net-payout-rate',
    title: '平台综合净回款率',
    value: '58.4%',
    subtext: '总销售 $1,480,000 → 实际净回款 $864,320',
    tone: 'emerald',
    businessView:
      '老板最常问：“这个月卖了 148 万（或 100 万），为什么银行账户里只收到 86 万（五六成）？”',
    financeView:
      '跨境平台实行“净额打款”机制：在放款前已直接抵扣平台佣金、站内广告、FBA/尾程物流、售后退款及风控预留金（Reserve），落袋金额仅为净结余。',
    formula: '净回款率 = 实际净回款金额 ÷ 平台总销售额',
  },
  {
    id: 'ending-ar',
    title: '期末未结应收账款 (AR)',
    value: '$312,400',
    subtext: 'Walmart DI Net 60 占 $210,000 · 待核到账 $48,200',
    tone: 'amber',
    businessView:
      '业务端看到平台已出结算单或商超已签收整柜，往往认为这笔钱已经“落袋为安”。',
    financeView:
      '只有银行水单实际入账并完成核销才算资金回笼。期末 $312,400 挂账中，67.2% 为 DI 未到期商业信用，另有 $48,200 处于银行跨境清算在途或待核到账状态。',
    formula: '期末 AR = 未到期应收 + 清算在途/待核到账 + 平台预留金',
  },
  {
    id: 'fx-pnl',
    title: '当期汇兑损益 (FX)',
    value: '-$4,280',
    subtext: '月度统一记账汇率 vs 实际银行结汇真实差额',
    tone: 'rose',
    businessView:
      '经营测算习惯用固定整数汇率（如 1 USD = 7.20 RMB）粗算人民币利润，忽略结汇时点汇率波动与银行买入点差。',
    financeView:
      '收入确认按月初统一记账汇率入账（USD 7.20 / CAD 5.18），实际结汇按回款日银行牌价折算并扣除清算费，两者差额真实计入当期汇兑损益。',
    formula: '汇兑损益 = 原币回款 × (实际结汇牌价 - 月初记账汇率)',
  },
]

export const PAYOUT_WATERFALL_STEPS: PayoutWaterfallStep[] = [
  {
    name: '平台总销售额',
    shortName: '总销售额',
    base: 0,
    value: 1480000,
    rawAmount: 1480000,
    ratioOfSales: 100.0,
    type: 'start',
    note: '2026-02 全渠道含折扣后成交总额（已剔除美国州消费税等代收代缴税款）。',
  },
  {
    name: '平台佣金与交易费',
    shortName: '平台佣金',
    base: 1287600,
    value: 192400,
    rawAmount: -192400,
    ratioOfSales: 13.0,
    type: 'deduction',
    note: 'Amazon 15% 类目佣金、Shopify 支付通道费等由平台结算前直接扣减。',
  },
  {
    name: '站内广告代扣',
    shortName: '站内广告',
    base: 1139600,
    value: 148000,
    rawAmount: -148000,
    ratioOfSales: 10.0,
    type: 'deduction',
    note: 'Amazon Sponsored Ads 等站内推广费优先从当期回款池中直接抵扣。',
  },
  {
    name: 'FBA / 尾程履约扣费',
    shortName: '尾程履约',
    base: 1015280,
    value: 124320,
    rawAmount: -124320,
    ratioOfSales: 8.4,
    type: 'deduction',
    note: '大件家具（如双箱拆箱电竞桌 BS-DESK-001）的 FBA 配送费及平台代扣运费。',
  },
  {
    name: '售后退款与索赔',
    shortName: '退款索赔',
    base: 941280,
    value: 74000,
    rawAmount: -74000,
    ratioOfSales: 5.0,
    type: 'deduction',
    note: '含跨月部分退款（如 REF-202602-104）及 DSV 破损索赔（如 WFR-202602-3319）。',
  },
  {
    name: '预留金与在途轧差',
    shortName: '预留金/在途',
    base: 864320,
    value: 76960,
    rawAmount: -76960,
    ratioOfSales: 5.2,
    type: 'deduction',
    note: '平台风控滚动预留金（Reserve）及跨账期未放款结余，次期滚存释放。',
  },
  {
    name: '实际净回款',
    shortName: '实际净回款',
    base: 0,
    value: 864320,
    rawAmount: 864320,
    ratioOfSales: 58.4,
    type: 'end',
    note: '扣除平台全链路费用后的真实可支配净回款，占总销售额的 58.4%。',
  },
]

export const CHANNEL_SETTLEMENTS: ChannelSettlementRow[] = [
  {
    id: 'amz-us-3p',
    channel: 'Amazon US 3P',
    mode: '3P',
    batchNo: 'SET-AMZ-202602-01',
    currency: 'USD',
    grossSalesUsd: 620000,
    expectedUsd: 332400,
    statementNetUsd: 332370,
    bankReceivedUsd: 332370,
    bankStatusNote: '2026-02-10 已到账核销',
    dsoDays: 14,
    netPayoutRate: 53.6,
    diffCategory: '时间差',
    diffAmountUsd: -30,
    diffNote: '订单 AMZ-202601-8801 跨月部分退款 REF-202602-104 扣减 -$30',
    linkedRef: 'REF-202602-104',
  },
  {
    id: 'wayfair-us-dsv',
    channel: 'Wayfair US DSV',
    mode: 'DSV',
    batchNo: 'SET-WFR-202602-04',
    currency: 'USD',
    grossSalesUsd: 310000,
    expectedUsd: 218500,
    statementNetUsd: 218455,
    bankReceivedUsd: 218455,
    bankStatusNote: '2026-02-22 已到账核销',
    dsoDays: 38,
    netPayoutRate: 70.5,
    diffCategory: '争议款',
    diffAmountUsd: -45,
    diffNote: '破损索赔单 WFR-202602-3319 扣款 -$45，已提交申诉凭证待平台复核',
    linkedRef: 'WFR-202602-3319',
  },
  {
    id: 'walmart-di',
    channel: 'Walmart DI Vendor',
    mode: 'DI',
    batchNo: 'WMT-DI-202602-007',
    currency: 'USD',
    grossSalesUsd: 217000,
    expectedUsd: 210000,
    statementNetUsd: 210000,
    bankReceivedUsd: null,
    bankStatusNote: 'Net 60 未到期（预计 2026-04-15）',
    dsoDays: 60,
    netPayoutRate: 96.8,
    diffCategory: '时间差',
    diffAmountUsd: 0,
    diffNote: 'FOB 整柜直采无站内广告与尾程，属正常 60 天账期挂账',
    linkedRef: 'WMT-DI-202602-007',
  },
  {
    id: 'shopify-dtc',
    channel: 'Shopify DTC',
    mode: 'DTC',
    batchNo: 'SET-SHP-202602-28',
    currency: 'USD',
    grossSalesUsd: 288000,
    expectedUsd: 265300,
    statementNetUsd: 265300,
    bankReceivedUsd: 265300,
    bankStatusNote: 'Stripe T+2 自动清算已入账',
    dsoDays: 3,
    netPayoutRate: 92.1,
    diffCategory: '无差异',
    diffAmountUsd: 0,
    diffNote: '独立站仅扣 2.9%+$0.30 支付网关费，三单完全一致',
  },
  {
    id: 'amz-ca-3p',
    channel: 'Amazon CA',
    mode: '3P',
    batchNo: 'SET-AMZCA-202602-02',
    currency: 'CAD',
    grossSalesUsd: 93000,
    expectedUsd: 48650,
    statementNetUsd: 48200,
    bankReceivedUsd: null,
    bankStatusNote: 'CAD 结汇在途（见右上角清算示例）',
    dsoDays: 16,
    netPayoutRate: 51.8,
    diffCategory: '数据缺失',
    diffAmountUsd: -450,
    diffNote: '含孤儿新品 ASIN 映射缺失（AMZ-202602-9102）及 CAD 银行清算费待补录',
    linkedRef: 'AMZ-202602-9102',
  },
]

export const CAD_SETTLEMENT_EXAMPLE: CadSettlementExample = {
  batchNo: 'SET-AMZCA-202602-02',
  channel: 'Amazon CA (3P 加拿大站)',
  settlementPeriod: '2026-02-08 ~ 2026-02-21',
  bookingDate: '2026-02-01（月初统一记账汇率）',
  settlementDate: '2026-02-24',
  bankChannel: 'PingPong → 招商银行离岸户 (RMB 结汇)',
  originalCurrency: 'CAD',
  grossPayoutCad: 68000.0,
  clearingFeeRate: '0.29%',
  clearingFeeCad: 200.0,
  netConvertibleCad: 67800.0,
  bookingRate: 5.18,
  actualBankRate: 5.125,
  rateSpread: -0.055,
  bookedRmb: 352240.0,
  clearingFeeRmb: 1025.0,
  actualReceivedRmb: 347475.0,
  fxGainLossRmb: -3740.0,
  fxGainLossUsd: -519.44,
  totalVarianceRmb: -4765.0,
  accountingNote:
    '借：银行存款 ¥347,475.00 / 财务费用-汇兑损益 ¥3,740.00 / 财务费用-手续费 ¥1,025.00；贷：应收账款-Amazon CA ¥352,240.00。',
}

export function formatUsd(amount: number, opts?: { signed?: boolean }): string {
  const abs = Math.abs(amount)
  const formatted = `$${abs.toLocaleString('en-US', {
    maximumFractionDigits: 0,
  })}`
  if (amount < 0) return `-${formatted}`
  if (opts?.signed && amount > 0) return `+${formatted}`
  return formatted
}

export function formatRmb(amount: number, opts?: { signed?: boolean }): string {
  const abs = Math.abs(amount)
  const formatted = `¥${abs.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
  if (amount < 0) return `-${formatted}`
  if (opts?.signed && amount > 0) return `+${formatted}`
  return formatted
}
