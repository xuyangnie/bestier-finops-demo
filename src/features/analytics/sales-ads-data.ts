export type SalesChannelMode = 'ALL' | '3P' | 'DSV' | 'DI' | 'DTC'
export type ConcreteSalesMode = Exclude<SalesChannelMode, 'ALL'>

export interface ChannelSalesAdsRow {
  id: string
  channelName: string
  shortName: string
  mode: ConcreteSalesMode
  modeLabel: string
  isProvisional?: boolean
  provisionalNote?: string
  hasPlatformAds: boolean
  /** 运营前台 GMV（含价外税、取消单、促销折扣与未扣退款） */
  gmv: number
  /** 财务净销售额（已剔除价外税、取消单、促销折扣与售后退款） */
  netSales: number
  /** 价外税（Sales Tax / VAT） */
  excludedTax: number
  /** 取消单与促销折扣 */
  canceledAndPromo: number
  /** 售后退款及破损索赔金额 */
  refundAmount: number
  /** 有效成交件数（已剔除 0 元补发与测评单） */
  validUnits: number
  /** 实物退回仓库件数 */
  physicalReturnUnits: number
  /** 剔除的 0 元补发与测评单件数 */
  excludedZeroOrders: number
  /** 广告投入总额 */
  adSpend: number
  /** 广告直接归因销售额（用于算 ACOS；null 表示不适用） */
  adAttributedSales: number | null
  /** 后台含税归因 ROAS（主要用于 DTC 独立站对比） */
  platformRoasGross: number | null
  /** 财务剔税剔退净额 ROAS */
  financeRoasNet: number | null
  /** 备注标签 */
  note: string
}

export const SALES_ADS_PERIOD = '2026-02'
export const SALES_ADS_PROVISIONAL_BADGE =
  '2026-02 暂估快照 · Wayfair DSV 沿用 02-23 快照'

export const CHANNEL_SALES_ADS_DATA: ChannelSalesAdsRow[] = [
  {
    id: 'amazon-us-3p',
    channelName: 'Amazon US (3P)',
    shortName: 'Amazon US',
    mode: '3P',
    modeLabel: '3P 平台零售',
    hasPlatformAds: true,
    gmv: 560000,
    netSales: 460000,
    excludedTax: 36800,
    canceledAndPromo: 34400,
    refundAmount: 28800,
    validUnits: 2266,
    physicalReturnUnits: 50,
    excludedZeroOrders: 34,
    adSpend: 46000,
    adAttributedSales: 247312,
    platformRoasGross: null,
    financeRoasNet: null,
    note: '含跨月部分退款 AMZ-202601-8801（-$30，退货 0 件）',
  },
  {
    id: 'amazon-eu-3p',
    channelName: 'Amazon EU (3P)',
    shortName: 'Amazon EU',
    mode: '3P',
    modeLabel: '3P 平台零售',
    hasPlatformAds: true,
    gmv: 165000,
    netSales: 136000,
    excludedTax: 10880,
    canceledAndPromo: 9820,
    refundAmount: 8300,
    validUnits: 670,
    physicalReturnUnits: 15,
    excludedZeroOrders: 9,
    adSpend: 13600,
    adAttributedSales: 73118,
    platformRoasGross: null,
    financeRoasNet: null,
    note: '欧区 DE/UK/FR 多站点汇总，已剔除 VAT 价外税',
  },
  {
    id: 'walmart-us-3p',
    channelName: 'Walmart US (3P)',
    shortName: 'Walmart 3P',
    mode: '3P',
    modeLabel: '3P 平台零售',
    hasPlatformAds: true,
    gmv: 99000,
    netSales: 84000,
    excludedTax: 6720,
    canceledAndPromo: 3940,
    refundAmount: 4340,
    validUnits: 414,
    physicalReturnUnits: 9,
    excludedZeroOrders: 5,
    adSpend: 8400,
    adAttributedSales: 45161,
    platformRoasGross: null,
    financeRoasNet: null,
    note: '沃尔玛线上 3P 零售，WFS 尾程履约为主',
  },
  {
    id: 'wayfair-us-dsv',
    channelName: 'Wayfair US (DSV)',
    shortName: 'Wayfair US',
    mode: 'DSV',
    modeLabel: 'DSV 商超代发',
    isProvisional: true,
    provisionalNote: '同步任务异常，暂沿用 02-23 快照',
    hasPlatformAds: true,
    gmv: 273000,
    netSales: 252000,
    excludedTax: 0,
    canceledAndPromo: 7840,
    refundAmount: 13160,
    validUnits: 1295,
    physicalReturnUnits: 27,
    excludedZeroOrders: 14,
    adSpend: 5040,
    adAttributedSales: 33600,
    platformRoasGross: null,
    financeRoasNet: null,
    note: '含破损索赔 WFR-202602-3319（-$45），仅少量赞助位投放',
  },
  {
    id: 'homedepot-dsv',
    channelName: 'Home Depot (DSV)',
    shortName: 'Home Depot',
    mode: 'DSV',
    modeLabel: 'DSV 商超代发',
    hasPlatformAds: true,
    gmv: 117000,
    netSales: 108000,
    excludedTax: 0,
    canceledAndPromo: 3360,
    refundAmount: 5640,
    validUnits: 555,
    physicalReturnUnits: 12,
    excludedZeroOrders: 5,
    adSpend: 2160,
    adAttributedSales: 14400,
    platformRoasGross: null,
    financeRoasNet: null,
    note: '商超代发渠道，按 PO 批发价结算、退货率平稳',
  },
  {
    id: 'walmart-di',
    channelName: 'Walmart DI (DI)',
    shortName: 'Walmart DI',
    mode: 'DI',
    modeLabel: 'DI 商超直采',
    hasPlatformAds: false,
    gmv: 215250,
    netSales: 210000,
    excludedTax: 0,
    canceledAndPromo: 3150,
    refundAmount: 2100,
    validUnits: 1500,
    physicalReturnUnits: 9,
    excludedZeroOrders: 0,
    adSpend: 0,
    adAttributedSales: null,
    platformRoasGross: null,
    financeRoasNet: null,
    note: 'FOB 整柜 B2B 供货（如 WMT-DI-202602-007），无站内广告',
  },
  {
    id: 'officedepot-di',
    channelName: 'Office Depot (DI)',
    shortName: 'Office Depot',
    mode: 'DI',
    modeLabel: 'DI 商超直采',
    hasPlatformAds: false,
    gmv: 71750,
    netSales: 70000,
    excludedTax: 0,
    canceledAndPromo: 1050,
    refundAmount: 700,
    validUnits: 500,
    physicalReturnUnits: 3,
    excludedZeroOrders: 0,
    adSpend: 0,
    adAttributedSales: null,
    platformRoasGross: null,
    financeRoasNet: null,
    note: '办公家居直采大客户，Net 60 账期结算',
  },
  {
    id: 'shopify-dtc',
    channelName: 'Shopify (DTC)',
    shortName: 'Shopify DTC',
    mode: 'DTC',
    modeLabel: 'DTC 品牌独立站',
    hasPlatformAds: true,
    gmv: 191000,
    netSales: 160000,
    excludedTax: 11200,
    canceledAndPromo: 11800,
    refundAmount: 8000,
    validUnits: 757,
    physicalReturnUnits: 26,
    excludedZeroOrders: 14,
    adSpend: 32000,
    adAttributedSales: 92800,
    platformRoasGross: 3.4,
    financeRoasNet: 2.9,
    note: 'Google Ads 站外引流为主，后台含税 ROAS 3.4x vs 财务净额 2.9x',
  },
]

export interface SalesAdsSummary {
  gmv: number
  netSales: number
  gapAmount: number
  excludedTax: number
  canceledAndPromo: number
  refundAmount: number
  validUnits: number
  physicalReturnUnits: number
  excludedZeroOrders: number
  refundRatePct: number
  physicalReturnRatePct: number
  adSpend: number
  asp: number
  acosPct: number | null
  tacosPct: number | null
}

export function calcRowMetrics(row: ChannelSalesAdsRow) {
  const gapAmount = row.gmv - row.netSales
  const refundRatePct =
    row.netSales > 0 ? (row.refundAmount / row.netSales) * 100 : 0
  const physicalReturnRatePct =
    row.validUnits > 0 ? (row.physicalReturnUnits / row.validUnits) * 100 : 0
  const asp = row.validUnits > 0 ? Math.round(row.netSales / row.validUnits) : 0
  const acosPct =
    row.hasPlatformAds && row.adAttributedSales && row.adAttributedSales > 0
      ? (row.adSpend / row.adAttributedSales) * 100
      : null
  const tacosPct =
    row.hasPlatformAds && row.netSales > 0
      ? (row.adSpend / row.netSales) * 100
      : null

  return {
    gapAmount,
    refundRatePct,
    physicalReturnRatePct,
    asp,
    acosPct,
    tacosPct,
  }
}

export function aggregateSalesAds(
  rows: ChannelSalesAdsRow[]
): SalesAdsSummary {
  const totals = rows.reduce(
    (acc, row) => ({
      gmv: acc.gmv + row.gmv,
      netSales: acc.netSales + row.netSales,
      excludedTax: acc.excludedTax + row.excludedTax,
      canceledAndPromo: acc.canceledAndPromo + row.canceledAndPromo,
      refundAmount: acc.refundAmount + row.refundAmount,
      validUnits: acc.validUnits + row.validUnits,
      physicalReturnUnits: acc.physicalReturnUnits + row.physicalReturnUnits,
      excludedZeroOrders: acc.excludedZeroOrders + row.excludedZeroOrders,
      adSpend: acc.adSpend + row.adSpend,
      adAttributedSales:
        acc.adAttributedSales + (row.adAttributedSales ?? 0),
    }),
    {
      gmv: 0,
      netSales: 0,
      excludedTax: 0,
      canceledAndPromo: 0,
      refundAmount: 0,
      validUnits: 0,
      physicalReturnUnits: 0,
      excludedZeroOrders: 0,
      adSpend: 0,
      adAttributedSales: 0,
    }
  )

  const gapAmount = totals.gmv - totals.netSales
  const refundRatePct =
    totals.netSales > 0 ? (totals.refundAmount / totals.netSales) * 100 : 0
  const physicalReturnRatePct =
    totals.validUnits > 0
      ? (totals.physicalReturnUnits / totals.validUnits) * 100
      : 0
  const asp =
    totals.validUnits > 0 ? Math.round(totals.netSales / totals.validUnits) : 0
  const acosPct =
    totals.adSpend > 0 && totals.adAttributedSales > 0
      ? (totals.adSpend / totals.adAttributedSales) * 100
      : null
  const tacosPct =
    totals.adSpend > 0 && totals.netSales > 0
      ? (totals.adSpend / totals.netSales) * 100
      : null

  return {
    gmv: totals.gmv,
    netSales: totals.netSales,
    gapAmount,
    excludedTax: totals.excludedTax,
    canceledAndPromo: totals.canceledAndPromo,
    refundAmount: totals.refundAmount,
    validUnits: totals.validUnits,
    physicalReturnUnits: totals.physicalReturnUnits,
    excludedZeroOrders: totals.excludedZeroOrders,
    refundRatePct,
    physicalReturnRatePct,
    adSpend: totals.adSpend,
    asp,
    acosPct,
    tacosPct,
  }
}

export function formatUsd(amount: number, options?: { compact?: boolean }) {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (options?.compact) {
    if (abs >= 1000000) return `${sign}$${(abs / 1000000).toFixed(2)}M`
    if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(0)}k`
  }
  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`
}
