export type PeriodKey = '2026-02' | '2026-01'
export type TimeRangeKey = 'last_6m' | 'last_3m' | '2026-02' | '2026-01'
export type PeriodReleaseStatus = 'provisional' | 'closed'

export interface TrendPoint {
  label: string
  gmv: number
  netSales: number
  netProfit: number
  isProvisional?: boolean
}

/** 各月基准权重（相对于 2026-02），真实体现跨境家居 Q4 黑五/圣诞旺季 -> 1月回落 -> 2月企稳 */
const MONTHLY_WEIGHTS: Array<{
  label: string
  factor: number
  profitFactor: number
  isProvisional?: boolean
}> = [
  { label: '2025-09', factor: 0.86, profitFactor: 0.84 },
  { label: '2025-10', factor: 0.94, profitFactor: 0.91 },
  { label: '2025-11', factor: 1.32, profitFactor: 1.24 },
  { label: '2025-12', factor: 1.18, profitFactor: 1.15 },
  { label: '2026-01', factor: 0.94, profitFactor: 0.91 },
  { label: '2026-02', factor: 1.0, profitFactor: 1.0, isProvisional: true },
]

/** 单月按周拆解权重（W1~W4 合计 = 1.0） */
const WEEKLY_SPLITS = [
  { label: 'W1', factor: 0.24, profitFactor: 0.23 },
  { label: 'W2', factor: 0.27, profitFactor: 0.28 },
  { label: 'W3', factor: 0.26, profitFactor: 0.26 },
  { label: 'W4', factor: 0.23, profitFactor: 0.23 },
]

export const TIME_RANGE_OPTIONS: Array<{
  value: TimeRangeKey
  label: string
  shortLabel: string
}> = [
  { value: 'last_6m', label: '近 6 个月 (2025-09 ~ 2026-02)', shortLabel: '近 6 个月' },
  { value: 'last_3m', label: '近 3 个月 (2025-12 ~ 2026-02)', shortLabel: '近 3 个月' },
  { value: '2026-02', label: '2026-02（本月暂估 · 按周）', shortLabel: '2026-02 本月' },
  { value: '2026-01', label: '2026-01（上月已关账 · 按周）', shortLabel: '2026-01 上月' },
]

export function getRangeMultiplier(range: TimeRangeKey): number {
  if (range === 'last_6m') {
    return MONTHLY_WEIGHTS.reduce((s, m) => s + m.factor, 0)
  }
  if (range === 'last_3m') {
    return MONTHLY_WEIGHTS.slice(-3).reduce((s, m) => s + m.factor, 0)
  }
  return 1
}

export interface DatePresetOption {
  id: 'last_7d' | 'last_30d' | 'this_month' | 'last_month' | 'last_3m' | 'last_6m'
  label: string
  from: Date
  to: Date
}

export const DATE_RANGE_PRESETS: DatePresetOption[] = [
  {
    id: 'last_7d',
    label: '近 7 天',
    from: new Date(2026, 1, 22),
    to: new Date(2026, 1, 28),
  },
  {
    id: 'last_30d',
    label: '近 30 天',
    from: new Date(2026, 0, 30),
    to: new Date(2026, 1, 28),
  },
  {
    id: 'this_month',
    label: '本月（2026-02）',
    from: new Date(2026, 1, 1),
    to: new Date(2026, 1, 28),
  },
  {
    id: 'last_month',
    label: '上月（2026-01 已关账）',
    from: new Date(2026, 0, 1),
    to: new Date(2026, 0, 31),
  },
  {
    id: 'last_3m',
    label: '近 3 个月',
    from: new Date(2025, 11, 1),
    to: new Date(2026, 1, 28),
  },
  {
    id: 'last_6m',
    label: '近 6 个月',
    from: new Date(2025, 8, 1),
    to: new Date(2026, 1, 28),
  },
]

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatDateYMD(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function calcDaysInclusive(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime()
  return Math.max(1, Math.round((end - start) / 86400000) + 1)
}

/** 按任意起止日期动态生成按天 / 按周 / 按月趋势点与区间汇总倍率 */
export function buildDateRangeAnalytics(
  from: Date,
  to: Date,
  mode: ChannelMode,
  fxRate: number,
  channelId: ChannelFilterId = 'ALL'
): {
  points: TrendPoint[]
  granularityLabel: '按天' | '按周' | '按月'
  rangeMultiplier: number
  basePeriod: PeriodKey
} {
  const days = calcDaysInclusive(from, to)
  const isJanOnly =
    from.getFullYear() === 2026 &&
    from.getMonth() === 0 &&
    to.getFullYear() === 2026 &&
    to.getMonth() === 0
  const basePeriod: PeriodKey = isJanOnly ? '2026-01' : '2026-02'
  const base = aggregateMetrics(PERIOD_DATASETS[basePeriod], mode, channelId)

  // <= 14 天：精确按天展示
  if (days <= 14) {
    const dailyGmv = base.gmv / 28
    const dailyNet = base.netSales / 28
    const dailyProfit = base.netProfit / 28
    const points: TrendPoint[] = []
    let factorSum = 0

    for (let i = 0; i < days; i++) {
      const cur = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)
      const dow = cur.getDay()
      // 家具电商周末略高、周中平稳的真实日波浪
      const wave =
        dow === 0 || dow === 6
          ? 1.12
          : dow === 1
            ? 0.96
            : dow === 5
              ? 1.05
              : 0.94 + ((cur.getDate() % 5) * 0.025)
      factorSum += wave
      points.push({
        label: `${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`,
        gmv: Math.round(dailyGmv * wave * fxRate),
        netSales: Math.round(dailyNet * wave * fxRate),
        netProfit: Math.round(dailyProfit * (wave * 0.98) * fxRate),
        isProvisional: cur.getFullYear() === 2026 && cur.getMonth() === 1,
      })
    }

    return {
      points,
      granularityLabel: '按天',
      rangeMultiplier: factorSum / 28,
      basePeriod,
    }
  }

  // 15 ~ 45 天：按周展示
  if (days <= 45) {
    const weeks = Math.max(2, Math.min(6, Math.ceil(days / 7)))
    const points: TrendPoint[] = []
    const scale = days / 28
    let sumWeight = 0
    const weights = Array.from({ length: weeks }, (_, idx) => {
      const w = 0.92 + ((idx * 3 + 1) % 5) * 0.045
      sumWeight += w
      return w
    })

    for (let i = 0; i < weeks; i++) {
      const startD = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i * 7)
      const ratio = (weights[i] / sumWeight) * scale
      points.push({
        label: `${pad2(startD.getMonth() + 1)}/${pad2(startD.getDate())} 周`,
        gmv: Math.round(base.gmv * ratio * fxRate),
        netSales: Math.round(base.netSales * ratio * fxRate),
        netProfit: Math.round(base.netProfit * ratio * fxRate),
        isProvisional: !isJanOnly && i === weeks - 1,
      })
    }

    return {
      points,
      granularityLabel: '按周',
      rangeMultiplier: scale,
      basePeriod,
    }
  }

  // > 45 天：按月展示
  const is3m = days <= 110
  const slice = is3m ? MONTHLY_WEIGHTS.slice(-3) : MONTHLY_WEIGHTS
  const febBase = aggregateMetrics(PERIOD_DATASETS['2026-02'], mode, channelId)
  const janBase = aggregateMetrics(PERIOD_DATASETS['2026-01'], mode, channelId)
  const rangeMultiplier = slice.reduce((s, m) => s + m.factor, 0)

  const points: TrendPoint[] = slice.map((m) => {
    if (m.label === '2026-02') {
      return {
        label: m.label,
        gmv: Math.round(febBase.gmv * fxRate),
        netSales: Math.round(febBase.netSales * fxRate),
        netProfit: Math.round(febBase.netProfit * fxRate),
        isProvisional: true,
      }
    }
    if (m.label === '2026-01') {
      return {
        label: m.label,
        gmv: Math.round(janBase.gmv * fxRate),
        netSales: Math.round(janBase.netSales * fxRate),
        netProfit: Math.round(janBase.netProfit * fxRate),
      }
    }
    return {
      label: m.label,
      gmv: Math.round(febBase.gmv * m.factor * fxRate),
      netSales: Math.round(febBase.netSales * m.factor * fxRate),
      netProfit: Math.round(febBase.netProfit * m.profitFactor * fxRate),
    }
  })

  return {
    points,
    granularityLabel: '按月',
    rangeMultiplier,
    basePeriod: '2026-02',
  }
}

export function buildTrendSeries(
  range: TimeRangeKey,
  mode: ChannelMode,
  fxRate: number
): TrendPoint[] {
  if (range === '2026-02' || range === '2026-01') {
    const base = aggregateMetrics(PERIOD_DATASETS[range], mode)
    return WEEKLY_SPLITS.map((w, idx) => ({
      label: `${range} ${w.label}`,
      gmv: Math.round(base.gmv * w.factor * fxRate),
      netSales: Math.round(base.netSales * w.factor * fxRate),
      netProfit: Math.round(base.netProfit * w.profitFactor * fxRate),
      isProvisional: range === '2026-02' && idx === 3,
    }))
  }

  const febBase = aggregateMetrics(PERIOD_DATASETS['2026-02'], mode)
  const janBase = aggregateMetrics(PERIOD_DATASETS['2026-01'], mode)
  const slice = range === 'last_3m' ? MONTHLY_WEIGHTS.slice(-3) : MONTHLY_WEIGHTS

  return slice.map((m) => {
    if (m.label === '2026-02') {
      return {
        label: m.label,
        gmv: Math.round(febBase.gmv * fxRate),
        netSales: Math.round(febBase.netSales * fxRate),
        netProfit: Math.round(febBase.netProfit * fxRate),
        isProvisional: true,
      }
    }
    if (m.label === '2026-01') {
      return {
        label: m.label,
        gmv: Math.round(janBase.gmv * fxRate),
        netSales: Math.round(janBase.netSales * fxRate),
        netProfit: Math.round(janBase.netProfit * fxRate),
      }
    }
    return {
      label: m.label,
      gmv: Math.round(febBase.gmv * m.factor * fxRate),
      netSales: Math.round(febBase.netSales * m.factor * fxRate),
      netProfit: Math.round(febBase.netProfit * m.profitFactor * fxRate),
    }
  })
}
export type ConcreteMode = '3P' | 'DSV' | 'DI' | 'DTC'
export type ChannelMode = 'ALL' | ConcreteMode
export type Currency = 'USD' | 'RMB'

export type ChannelId =
  | 'amazon-us-3p'
  | 'amazon-eu-3p'
  | 'walmart-us-3p'
  | 'wayfair-us-dsv'
  | 'homedepot-dsv'
  | 'walmart-di'
  | 'officedepot-di'
  | 'shopify-dtc'

export type ChannelFilterId = 'ALL' | ChannelId

export interface ChannelDefinition {
  id: ChannelId
  name: string
  shortName: string
  platform: string
  mode: ConcreteMode
  /** 在所属结算模式内的份额（同模式下之和严格为 1.0） */
  shareOfMode: number
  highlight: string
  settlementTerm: string
}

export const CHANNEL_DEFINITIONS: ChannelDefinition[] = [
  {
    id: 'amazon-us-3p',
    name: 'Amazon US (3P)',
    shortName: 'Amazon US',
    platform: 'Amazon',
    mode: '3P',
    shareOfMode: 0.6765,
    highlight: '北美主力零售渠道，体量最大，需紧盯 FBA/海外仓尾程与 PPC 广告费比',
    settlementTerm: '14 天滚动结算',
  },
  {
    id: 'amazon-eu-3p',
    name: 'Amazon EU (3P)',
    shortName: 'Amazon EU',
    platform: 'Amazon',
    mode: '3P',
    shareOfMode: 0.2,
    highlight: '欧区多站点（DE/UK/FR），涉 EUR/GBP 多币种及 VAT 价外税剔除',
    settlementTerm: '14 天滚动结算',
  },
  {
    id: 'walmart-us-3p',
    name: 'Walmart US (3P)',
    shortName: 'Walmart 3P',
    platform: 'Walmart',
    mode: '3P',
    shareOfMode: 0.1235,
    highlight: '沃尔玛线上第三方零售，佣金略低于 Amazon，增速快',
    settlementTerm: '14 天滚动结算',
  },
  {
    id: 'wayfair-us-dsv',
    name: 'Wayfair US (DSV)',
    shortName: 'Wayfair US',
    platform: 'Wayfair',
    mode: 'DSV',
    shareOfMode: 0.7,
    highlight: '家居垂类核心商超代发，需严控破损索赔（如 WFR-202602-3319）',
    settlementTerm: 'Net 30 结算',
  },
  {
    id: 'homedepot-dsv',
    name: 'Home Depot (DSV)',
    shortName: 'Home Depot',
    platform: 'Home Depot',
    mode: 'DSV',
    shareOfMode: 0.3,
    highlight: '线下商超线上代发渠道，客单价高、退货率相对稳定',
    settlementTerm: 'Net 30 结算',
  },
  {
    id: 'walmart-di',
    name: 'Walmart DI Vendor (DI)',
    shortName: 'Walmart DI',
    platform: 'Walmart',
    mode: 'DI',
    shareOfMode: 0.75,
    highlight: 'FOB 整柜直采主力客户，无尾程与广告，净利率最高但占 Net 60 应收',
    settlementTerm: 'Net 60 账期',
  },
  {
    id: 'officedepot-di',
    name: 'Office Depot (DI)',
    shortName: 'Office Depot',
    platform: 'Office Depot',
    mode: 'DI',
    shareOfMode: 0.25,
    highlight: '办公家居大客户直采，订单稳定、履约费用极轻',
    settlementTerm: 'Net 60 账期',
  },
  {
    id: 'shopify-dtc',
    name: 'Shopify 独立站 (DTC)',
    shortName: 'Shopify DTC',
    platform: 'Shopify',
    mode: 'DTC',
    shareOfMode: 1.0,
    highlight: '品牌官网直营，无平台高额佣金，核心看 Google Ads 净额 ROAS',
    settlementTerm: 'T+3 网关回款',
  },
]

export function getChannelDefinition(
  channelId: ChannelFilterId
): ChannelDefinition | undefined {
  if (channelId === 'ALL') return undefined
  return CHANNEL_DEFINITIONS.find((c) => c.id === channelId)
}

export function getChannelsByMode(mode: ChannelMode): ChannelDefinition[] {
  if (mode === 'ALL') return CHANNEL_DEFINITIONS
  return CHANNEL_DEFINITIONS.filter((c) => c.mode === mode)
}

export const FX_RATE_USD_TO_RMB = 7.2
export const FX_DISPLAY_NOTE =
  '汇率切换仅作报表展示折算（月度统一记账汇率 1 USD = 7.20 RMB），不改变底层原币入账金额'

export interface ModeMetrics {
  mode: ConcreteMode
  label: string
  channels: string
  highlight: string
  settlementTerm: string
  gmv: number
  netSales: number
  excludedTax: number
  procurement: number
  firstLeg: number
  commission: number
  lastMile: number
  ads: number
  afterSales: number
  ar: number
}

export interface PeriodDataset {
  period: PeriodKey
  prevPeriod: string
  label: string
  releaseStatus: PeriodReleaseStatus
  statusBadgeText: string
  exportButtonLabel: string
  alertTitle: string
  alertDescription: string
  reconActionLabel: string
  exchangeRateNote: string
  modes: Record<ConcreteMode, ModeMetrics>
  /** 上一期基数（用于计算环比，2026-02 对标 2026-01，2026-01 对标 2025-12） */
  prevTotals: Record<
    ChannelMode,
    {
      netSales: number
      grossProfit: number
      netProfit: number
      ar: number
    }
  >
  reconExceptionCount: number
  failedJobCount: number
}

export const MODE_ORDER: ConcreteMode[] = ['3P', 'DSV', 'DI', 'DTC']

export const PERIOD_DATASETS: Record<PeriodKey, PeriodDataset> = {
  '2026-02': {
    period: '2026-02',
    prevPeriod: '2026-01',
    label: '2026-02（暂估快照）',
    releaseStatus: 'provisional',
    statusBadgeText:
      '2026-02 暂估快照（Wayfair DSV 同步阻断，暂沿用 02-23 快照，未正式发布）',
    exportButtonLabel: '导出暂估简报（非正式）',
    alertTitle:
      '2026-02 暂估快照（Wayfair DSV 同步阻断，暂沿用 02-23 快照，未正式发布）',
    alertDescription:
      '调度任务 job_wayfair_dsv_settlement_sync 失败已阻断 Wayfair DSV 正式出表，且存在 3 条未核销对账差异；正式版发布门禁已拦截，当前仅开放非正式暂估简报导出。',
    reconActionLabel: '查看 3 条对账差异',
    exchangeRateNote: FX_DISPLAY_NOTE,
    reconExceptionCount: 3,
    failedJobCount: 1,
    modes: {
      '3P': {
        mode: '3P',
        label: '3P 平台零售',
        channels: 'Amazon US / Amazon EU / Walmart US',
        highlight: '零售价高、体量最大，但佣金与广告占比重',
        settlementTerm: '14 天滚动结算',
        gmv: 824000,
        netSales: 680000,
        excludedTax: 54400,
        procurement: 238000,
        firstLeg: 74800,
        commission: 102000,
        lastMile: 108800,
        ads: 68000,
        afterSales: 20400,
        ar: 112500,
      },
      DSV: {
        mode: 'DSV',
        label: 'DSV 商超代发',
        channels: 'Wayfair US / Home Depot DSV / Walmart DSV',
        highlight: '无高额站内广告，需严控尾程与破损索赔',
        settlementTerm: 'Net 30 结算',
        gmv: 390000,
        netSales: 360000,
        excludedTax: 0,
        procurement: 169200,
        firstLeg: 46800,
        commission: 18000,
        lastMile: 61200,
        ads: 7200,
        afterSales: 14400,
        ar: 128400,
      },
      DI: {
        mode: 'DI',
        label: 'DI 商超直采',
        channels: 'Walmart DI Vendor / Office Depot',
        highlight: 'FOB 整柜供货价低，无尾程与广告，净利率最高',
        settlementTerm: 'Net 60 账期',
        gmv: 287000,
        netSales: 280000,
        excludedTax: 0,
        procurement: 190400,
        firstLeg: 16800,
        commission: 5600,
        lastMile: 0,
        ads: 0,
        afterSales: 2800,
        ar: 215000,
      },
      DTC: {
        mode: 'DTC',
        label: 'DTC 独立站',
        channels: 'Shopify + Google Ads',
        highlight: '无平台高额佣金、毛利高，站外获客广告投入大',
        settlementTerm: 'T+3 网关回款',
        gmv: 191000,
        netSales: 160000,
        excludedTax: 11200,
        procurement: 52800,
        firstLeg: 17600,
        commission: 4800,
        lastMile: 25600,
        ads: 32000,
        afterSales: 4800,
        ar: 14100,
      },
    },
    prevTotals: {
      ALL: {
        netSales: 1390000,
        grossProfit: 625800,
        netProfit: 179100,
        ar: 448200,
      },
      '3P': {
        netSales: 645000,
        grossProfit: 345075,
        netProfit: 61275,
        ar: 108400,
      },
      DSV: {
        netSales: 340000,
        grossProfit: 136000,
        netProfit: 39100,
        ar: 122800,
      },
      DI: {
        netSales: 260000,
        grossProfit: 65000,
        netProfit: 57200,
        ar: 204000,
      },
      DTC: {
        netSales: 145000,
        grossProfit: 79725,
        netProfit: 21525,
        ar: 13000,
      },
    },
  },
  '2026-01': {
    period: '2026-01',
    prevPeriod: '2025-12',
    label: '2026-01（已关账正式版）',
    releaseStatus: 'closed',
    statusBadgeText: '2026-01 已关账正式版',
    exportButtonLabel: '导出经营简报（正式版）',
    alertTitle: '2026-01 已关账正式版 · 全链路任务已闭环',
    alertDescription:
      '2026-01 账期调度任务 0 失败并已完成关账发布；另有 1 条跨月售后补发/退款（AMZ-202601-8801）在 2026-02 结算单中持续跟踪。',
    reconActionLabel: '查看 1 条跨月追溯对账',
    exchangeRateNote: FX_DISPLAY_NOTE,
    reconExceptionCount: 1,
    failedJobCount: 0,
    modes: {
      '3P': {
        mode: '3P',
        label: '3P 平台零售',
        channels: 'Amazon US / Amazon EU / Walmart US',
        highlight: '零售价高、体量最大，但佣金与广告占比重',
        settlementTerm: '14 天滚动结算',
        gmv: 782000,
        netSales: 645000,
        excludedTax: 51600,
        procurement: 228975,
        firstLeg: 70950,
        commission: 96750,
        lastMile: 103200,
        ads: 64500,
        afterSales: 19350,
        ar: 108400,
      },
      DSV: {
        mode: 'DSV',
        label: 'DSV 商超代发',
        channels: 'Wayfair US / Home Depot DSV / Walmart DSV',
        highlight: '无高额站内广告，需严控尾程与破损索赔',
        settlementTerm: 'Net 30 结算',
        gmv: 369000,
        netSales: 340000,
        excludedTax: 0,
        procurement: 159800,
        firstLeg: 44200,
        commission: 17000,
        lastMile: 57800,
        ads: 6800,
        afterSales: 15300,
        ar: 122800,
      },
      DI: {
        mode: 'DI',
        label: 'DI 商超直采',
        channels: 'Walmart DI Vendor / Office Depot',
        highlight: 'FOB 整柜供货价低，无尾程与广告，净利率最高',
        settlementTerm: 'Net 60 账期',
        gmv: 267000,
        netSales: 260000,
        excludedTax: 0,
        procurement: 179400,
        firstLeg: 15600,
        commission: 5200,
        lastMile: 0,
        ads: 0,
        afterSales: 2600,
        ar: 204000,
      },
      DTC: {
        mode: 'DTC',
        label: 'DTC 独立站',
        channels: 'Shopify + Google Ads',
        highlight: '无平台高额佣金、毛利高，站外获客广告投入大',
        settlementTerm: 'T+3 网关回款',
        gmv: 173000,
        netSales: 145000,
        excludedTax: 10150,
        procurement: 49300,
        firstLeg: 15975,
        commission: 4350,
        lastMile: 23200,
        ads: 26300,
        afterSales: 4350,
        ar: 13000,
      },
    },
    prevTotals: {
      ALL: {
        netSales: 1520000,
        grossProfit: 688000,
        netProfit: 196500,
        ar: 492000,
      },
      '3P': {
        netSales: 720000,
        grossProfit: 388800,
        netProfit: 71200,
        ar: 132000,
      },
      DSV: {
        netSales: 365000,
        grossProfit: 146000,
        netProfit: 42800,
        ar: 135000,
      },
      DI: {
        netSales: 275000,
        grossProfit: 68750,
        netProfit: 60500,
        ar: 210000,
      },
      DTC: {
        netSales: 160000,
        grossProfit: 84450,
        netProfit: 22000,
        ar: 15000,
      },
    },
  },
}

export interface AggregatedMetrics {
  gmv: number
  netSales: number
  excludedTax: number
  procurement: number
  firstLeg: number
  grossProfit: number
  grossMargin: number
  commission: number
  lastMile: number
  ads: number
  afterSales: number
  netProfit: number
  netMargin: number
  ar: number
}

export function computeModeMetrics(m: ModeMetrics): AggregatedMetrics {
  const grossProfit = m.netSales - m.procurement - m.firstLeg
  const netProfit =
    grossProfit - m.commission - m.lastMile - m.ads - m.afterSales
  return {
    gmv: m.gmv,
    netSales: m.netSales,
    excludedTax: m.excludedTax,
    procurement: m.procurement,
    firstLeg: m.firstLeg,
    grossProfit,
    grossMargin: m.netSales > 0 ? (grossProfit / m.netSales) * 100 : 0,
    commission: m.commission,
    lastMile: m.lastMile,
    ads: m.ads,
    afterSales: m.afterSales,
    netProfit,
    netMargin: m.netSales > 0 ? (netProfit / m.netSales) * 100 : 0,
    ar: m.ar,
  }
}

export function computeChannelMetrics(
  dataset: PeriodDataset,
  channelId: ChannelId
): AggregatedMetrics {
  const def = CHANNEL_DEFINITIONS.find((c) => c.id === channelId)
  if (!def) {
    return aggregateMetrics(dataset, 'ALL')
  }
  const parent = dataset.modes[def.mode]
  const r = def.shareOfMode
  const scaled: ModeMetrics = {
    ...parent,
    gmv: Math.round(parent.gmv * r),
    netSales: Math.round(parent.netSales * r),
    excludedTax: Math.round(parent.excludedTax * r),
    procurement: Math.round(parent.procurement * r),
    firstLeg: Math.round(parent.firstLeg * r),
    commission: Math.round(parent.commission * r),
    lastMile: Math.round(parent.lastMile * r),
    ads: Math.round(parent.ads * r),
    afterSales: Math.round(parent.afterSales * r),
    ar: Math.round(parent.ar * r),
  }
  return computeModeMetrics(scaled)
}

export function getPrevTotalsForFilter(
  dataset: PeriodDataset,
  mode: ChannelMode,
  channelId: ChannelFilterId = 'ALL'
): { netSales: number; grossProfit: number; netProfit: number; ar: number } {
  if (channelId !== 'ALL') {
    const def = getChannelDefinition(channelId)
    if (def) {
      const parentPrev = dataset.prevTotals[def.mode]
      const r = def.shareOfMode
      return {
        netSales: Math.round(parentPrev.netSales * r),
        grossProfit: Math.round(parentPrev.grossProfit * r),
        netProfit: Math.round(parentPrev.netProfit * r),
        ar: Math.round(parentPrev.ar * r),
      }
    }
  }
  return dataset.prevTotals[mode]
}

export function aggregateMetrics(
  dataset: PeriodDataset,
  mode: ChannelMode,
  channelId: ChannelFilterId = 'ALL'
): AggregatedMetrics {
  if (channelId !== 'ALL') {
    return computeChannelMetrics(dataset, channelId)
  }
  if (mode !== 'ALL') {
    return computeModeMetrics(dataset.modes[mode])
  }

  const list = MODE_ORDER.map((k) => dataset.modes[k])
  const sum = list.reduce(
    (acc, m) => ({
      gmv: acc.gmv + m.gmv,
      netSales: acc.netSales + m.netSales,
      excludedTax: acc.excludedTax + m.excludedTax,
      procurement: acc.procurement + m.procurement,
      firstLeg: acc.firstLeg + m.firstLeg,
      commission: acc.commission + m.commission,
      lastMile: acc.lastMile + m.lastMile,
      ads: acc.ads + m.ads,
      afterSales: acc.afterSales + m.afterSales,
      ar: acc.ar + m.ar,
    }),
    {
      gmv: 0,
      netSales: 0,
      excludedTax: 0,
      procurement: 0,
      firstLeg: 0,
      commission: 0,
      lastMile: 0,
      ads: 0,
      afterSales: 0,
      ar: 0,
    }
  )

  const grossProfit = sum.netSales - sum.procurement - sum.firstLeg
  const netProfit =
    grossProfit - sum.commission - sum.lastMile - sum.ads - sum.afterSales

  return {
    ...sum,
    grossProfit,
    grossMargin: sum.netSales > 0 ? (grossProfit / sum.netSales) * 100 : 0,
    netProfit,
    netMargin: sum.netSales > 0 ? (netProfit / sum.netSales) * 100 : 0,
  }
}

export interface WaterfallStep {
  name: string
  shortName: string
  base: number
  delta: number
  rawAmount: number
  ratioOfSales: number
  type: 'start' | 'cost' | 'end'
  note: string
}

export function buildWaterfallSteps(
  metrics: AggregatedMetrics,
  fxRate: number
): WaterfallStep[] {
  const s = (v: number) => Math.round(v * fxRate)
  const netSales = s(metrics.netSales)
  const procurement = s(metrics.procurement)
  const firstLeg = s(metrics.firstLeg)
  const commission = s(metrics.commission)
  const lastMile = s(metrics.lastMile)
  const ads = s(metrics.ads)
  const afterSales = s(metrics.afterSales)
  const netProfit =
    netSales -
    procurement -
    firstLeg -
    commission -
    lastMile -
    ads -
    afterSales

  const pct = (v: number) =>
    netSales > 0 ? Number(((v / netSales) * 100).toFixed(1)) : 0

  let running = netSales

  const steps: WaterfallStep[] = [
    {
      name: '总净销售额',
      shortName: '净销售额',
      base: 0,
      delta: netSales,
      rawAmount: netSales,
      ratioOfSales: 100,
      type: 'start',
      note: '已剔除 Sales Tax / VAT 价外税与销售折让',
    },
  ]

  const costDefs: Array<{
    name: string
    shortName: string
    amount: number
    note: string
  }> = [
    {
      name: '采购成本',
      shortName: '采购成本',
      amount: procurement,
      note: '工厂采购成本（含拆箱 BOM 组合成本）',
    },
    {
      name: '头程海运',
      shortName: '头程海运',
      amount: firstLeg,
      note: '按单件体积 CBM 分摊的海运与清关费用',
    },
    {
      name: '平台佣金/折让',
      shortName: '佣金/折让',
      amount: commission,
      note: '3P 平台佣金、DSV/DI 商超折让与 DTC 网关费',
    },
    {
      name: '海外仓尾程',
      shortName: '海外仓尾程',
      amount: lastMile,
      note: '多包裹大件尾程派送与海外仓操作费（DI 为 0）',
    },
    {
      name: '广告费',
      shortName: '广告费',
      amount: ads,
      note: 'Amazon PPC / Google Ads 投放费（DI 为 0）',
    },
    {
      name: '售后补发/退款',
      shortName: '售后/退款',
      amount: afterSales,
      note: '含破损免费补发配件箱、跨月部分退款与 DSV 索赔',
    },
  ]

  for (const item of costDefs) {
    const next = running - item.amount
    steps.push({
      name: item.name,
      shortName: item.shortName,
      base: Math.max(next, 0),
      delta: item.amount,
      rawAmount: -item.amount,
      ratioOfSales: pct(item.amount),
      type: 'cost',
      note: item.note,
    })
    running = next
  }

  steps.push({
    name: '最终净利润',
    shortName: '净利润',
    base: 0,
    delta: Math.max(netProfit, 0),
    rawAmount: netProfit,
    ratioOfSales: pct(netProfit),
    type: 'end',
    note: '扣减全链路成本与售后费用后的净经营利润',
  })

  return steps
}

export interface AlertItem {
  id: string
  code: string
  title: string
  channel: string
  amountUsd?: number
  description: string
  severity: 'rose' | 'amber'
  badge: string
  to: '/reconciliation' | '/pipeline-monitor' | '/data-governance'
  actionLabel: string
  period: PeriodKey | 'BOTH'
}

export const OVERVIEW_ALERTS: AlertItem[] = [
  {
    id: 'amz-8801',
    code: 'AMZ-202601-8801',
    title: '跨月部分退款 + 破损补发',
    channel: 'Amazon US · 3P',
    amountUsd: -55,
    description:
      '2026-02-03 免费补发配件箱 PKG-8801-D（$25）及部分退款 REF-202602-104（-$30），结算单 SET-AMZ-202602-01 跨月扣减。',
    severity: 'amber',
    badge: '跨月对账',
    to: '/reconciliation',
    actionLabel: '查看对账单',
    period: 'BOTH',
  },
  {
    id: 'wfr-3319',
    code: 'WFR-202602-3319',
    title: 'Wayfair DSV 破损索赔扣款',
    channel: 'Wayfair US · DSV',
    amountUsd: -45,
    description:
      '商超结算单新增破损索赔扣款 -$45，尚未与海外仓理赔单匹配，待财务确认入账口径。',
    severity: 'rose',
    badge: '差异待确认',
    to: '/reconciliation',
    actionLabel: '去核销',
    period: '2026-02',
  },
  {
    id: 'job-wayfair',
    code: 'job_wayfair_dsv_settlement_sync',
    title: '调度任务解析失败（待 AI Check）',
    channel: 'ODS → DWD 同步链路',
    description:
      'Wayfair 结算 CSV 新增 damage_allowance_usd 字段触发 Schema 校验中断，影响 DSV 日清。',
    severity: 'rose',
    badge: 'Job 失败',
    to: '/pipeline-monitor',
    actionLabel: '进入运维台',
    period: '2026-02',
  },
  {
    id: 'amz-9102',
    code: 'AMZ-202602-9102',
    title: '孤儿新品 SKU 映射缺失',
    channel: 'Amazon US · 3P',
    description:
      '外部 ASIN B0D9NEW88X 未关联内部标准 SKU 与 CBM 体积，已被数据质量规则拦截。',
    severity: 'amber',
    badge: '映射缺失',
    to: '/data-governance',
    actionLabel: '补录映射',
    period: '2026-02',
  },
]

export function formatMoney(
  usdAmount: number,
  currency: Currency,
  options?: { compact?: boolean; signed?: boolean }
): string {
  const rate = currency === 'RMB' ? FX_RATE_USD_TO_RMB : 1
  const val = usdAmount * rate
  const symbol = currency === 'RMB' ? '¥' : '$'
  const abs = Math.abs(val)
  const sign =
    val < 0 ? '-' : options?.signed && val > 0 ? '+' : ''

  if (options?.compact) {
    if (currency === 'RMB') {
      if (abs >= 10000) {
        return `${sign}${symbol}${(abs / 10000).toFixed(1)}万`
      }
      return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`
    }
    if (abs >= 1000000) {
      return `${sign}${symbol}${(abs / 1000000).toFixed(2)}M`
    }
    if (abs >= 1000) {
      return `${sign}${symbol}${(abs / 1000).toFixed(0)}k`
    }
    return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`
  }

  return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`
}

export function formatConvertedMoney(
  convertedAmount: number,
  currency: Currency,
  options?: { compact?: boolean; signed?: boolean }
): string {
  const symbol = currency === 'RMB' ? '¥' : '$'
  const abs = Math.abs(convertedAmount)
  const sign =
    convertedAmount < 0 ? '-' : options?.signed && convertedAmount > 0 ? '+' : ''

  if (options?.compact) {
    if (currency === 'RMB') {
      if (abs >= 10000) {
        return `${sign}${symbol}${(abs / 10000).toFixed(1)}万`
      }
      return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`
    }
    if (abs >= 1000000) {
      return `${sign}${symbol}${(abs / 1000000).toFixed(2)}M`
    }
    if (abs >= 1000) {
      return `${sign}${symbol}${(abs / 1000).toFixed(0)}k`
    }
    return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`
  }

  return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`
}

export function calcMoMPercent(current: number, previous: number): number {
  if (previous === 0) return 0
  return ((current - previous) / Math.abs(previous)) * 100
}
