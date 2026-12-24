export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DTC'
export type Currency = 'USD' | 'RMB'

export const EXCHANGE_RATE_USD_TO_RMB = 7.2
export const DEFAULT_PERIOD = '2026-02'

export function formatMoney(
  amountUsd: number,
  currency: Currency,
  options?: { signed?: boolean; decimals?: number }
): string {
  const decimals = options?.decimals ?? 0
  const converted =
    currency === 'RMB' ? amountUsd * EXCHANGE_RATE_USD_TO_RMB : amountUsd
  const absFormatted = Math.abs(converted).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  const symbol = currency === 'RMB' ? '¥' : '$'
  if (converted < 0) return `-${symbol}${absFormatted}`
  if (options?.signed && converted > 0) return `+${symbol}${absFormatted}`
  return `${symbol}${absFormatted}`
}

export interface SkuProfitRow {
  id: string
  sku: string
  productName: string
  cbm: number
  boxCount: number
  bomDetail: string
  channelMode: ChannelMode
  channelSite: string
  unitsSold: number
  netSales: number
  procurementCost: number
  firstMileFreight: number
  firstMileNote: string
  commissionOrAllowance: number
  commissionLabel: string
  lastMileFreight: number
  lastMileNote?: string
  adAllocation: number
  adNote?: string
  afterSalesCost: number
  afterSalesNote: string
  netProfit: number
  netMargin: number
  drilldownCaseId?: string
  highlightNote?: string
}

export const SKU_PROFIT_ROWS: SkuProfitRow[] = [
  {
    id: 'row-desk-3p',
    sku: 'BS-DESK-001',
    productName: 'Bestier 63" L 型电竞桌',
    cbm: 0.18,
    boxCount: 2,
    bomDetail: '拆 2 箱（DESK-001-BOX1 + BOX2）',
    channelMode: '3P',
    channelSite: 'Amazon US',
    unitsSold: 420,
    netSales: 84000,
    procurementCost: 27720,
    firstMileFreight: 5292,
    firstMileNote: '75.6 CBM 按体积分摊',
    commissionOrAllowance: 12600,
    commissionLabel: '平台佣金 15%',
    lastMileFreight: 15960,
    adAllocation: 8400,
    afterSalesCost: 2940,
    afterSalesNote: '含破损补发成本（退款已抵减净销）',
    netProfit: 11088,
    netMargin: 13.2,
    drilldownCaseId: 'AMZ-202601-8801',
    highlightNote: '含经典拆箱+补发+跨月退款案例',
  },
  {
    id: 'row-cab-3p',
    sku: 'BS-CAB-002',
    productName: 'Bestier 工业风储物边柜',
    cbm: 0.11,
    boxCount: 1,
    bomDetail: '单箱（CAB-002-BOX1）',
    channelMode: '3P',
    channelSite: 'Amazon US',
    unitsSold: 360,
    netSales: 36000,
    procurementCost: 11880,
    firstMileFreight: 2772,
    firstMileNote: '39.6 CBM 按体积分摊',
    commissionOrAllowance: 5400,
    commissionLabel: '平台佣金 15%',
    lastMileFreight: 6480,
    adAllocation: 3240,
    afterSalesCost: 720,
    afterSalesNote: '轻度退货折损',
    netProfit: 5508,
    netMargin: 15.3,
    drilldownCaseId: undefined,
  },
  {
    id: 'row-tv-dsv',
    sku: 'BS-TV-003',
    productName: 'Bestier 70" LED 电视柜',
    cbm: 0.24,
    boxCount: 2,
    bomDetail: '拆 2 箱（TV-003-BOX1 + BOX2）',
    channelMode: 'DSV',
    channelSite: 'Wayfair US',
    unitsSold: 280,
    netSales: 61600,
    procurementCost: 22400,
    firstMileFreight: 4704,
    firstMileNote: '67.2 CBM 按体积分摊',
    commissionOrAllowance: 4928,
    commissionLabel: '商超折让/索赔',
    lastMileFreight: 11760,
    lastMileNote: 'DSV 商超账号打单',
    adAllocation: 2464,
    afterSalesCost: 3360,
    afterSalesNote: '含破损索赔争议 -$45.00',
    netProfit: 11984,
    netMargin: 19.5,
    drilldownCaseId: 'WFR-202602-3319',
    highlightNote: '存在待确认 DSV 破损索赔',
  },
  {
    id: 'row-desk-di',
    sku: 'BS-DESK-001',
    productName: 'Bestier 63" L 型电竞桌',
    cbm: 0.18,
    boxCount: 2,
    bomDetail: '拆 2 箱（FOB 整柜出货）',
    channelMode: 'DI',
    channelSite: 'Walmart DI Vendor',
    unitsSold: 600,
    netSales: 63000,
    procurementCost: 39600,
    firstMileFreight: 1800,
    firstMileNote: 'FOB 港前集港/报关',
    commissionOrAllowance: 3780,
    commissionLabel: '商超返利/Co-op',
    lastMileFreight: 0,
    lastMileNote: 'B2B直采',
    adAllocation: 0,
    adNote: 'B2B直采',
    afterSalesCost: 630,
    afterSalesNote: '1% 质量备品折让',
    netProfit: 17190,
    netMargin: 27.3,
    drilldownCaseId: undefined,
  },
  {
    id: 'row-shelf-di',
    sku: 'BS-SHELF-004',
    productName: 'Bestier 5 层客厅书架',
    cbm: 0.09,
    boxCount: 1,
    bomDetail: '单箱（SHELF-004-BOX1）',
    channelMode: 'DI',
    channelSite: 'Walmart DI Vendor',
    unitsSold: 800,
    netSales: 44000,
    procurementCost: 27200,
    firstMileFreight: 1440,
    firstMileNote: 'FOB 港前集港/报关',
    commissionOrAllowance: 2640,
    commissionLabel: '商超返利/Co-op',
    lastMileFreight: 0,
    lastMileNote: 'B2B直采',
    adAllocation: 0,
    adNote: 'B2B直采',
    afterSalesCost: 440,
    afterSalesNote: '1% 质量备品折让',
    netProfit: 12280,
    netMargin: 27.9,
    drilldownCaseId: 'WMT-DI-202602-007',
  },
  {
    id: 'row-bar-dtc',
    sku: 'BS-BAR-005',
    productName: 'Bestier 家庭吧台酒柜',
    cbm: 0.16,
    boxCount: 2,
    bomDetail: '拆 2 箱（BAR-005-BOX1 + BOX2）',
    channelMode: 'DTC',
    channelSite: 'Shopify + Google Ads',
    unitsSold: 190,
    netSales: 45600,
    procurementCost: 14820,
    firstMileFreight: 2128,
    firstMileNote: '30.4 CBM 按体积分摊',
    commissionOrAllowance: 1322,
    commissionLabel: '支付网关费 2.9%',
    lastMileFreight: 7600,
    adAllocation: 10488,
    afterSalesCost: 1824,
    afterSalesNote: '配件补发与退货',
    netProfit: 7418,
    netMargin: 16.3,
    drilldownCaseId: undefined,
  },
  {
    id: 'row-tv-3p',
    sku: 'BS-TV-003',
    productName: 'Bestier 70" LED 电视柜',
    cbm: 0.24,
    boxCount: 2,
    bomDetail: '拆 2 箱（TV-003-BOX1 + BOX2）',
    channelMode: '3P',
    channelSite: 'Amazon US',
    unitsSold: 210,
    netSales: 54600,
    procurementCost: 16800,
    firstMileFreight: 3528,
    firstMileNote: '50.4 CBM 按体积分摊',
    commissionOrAllowance: 8190,
    commissionLabel: '平台佣金 15%',
    lastMileFreight: 11340,
    lastMileNote: '超大件双箱附加费',
    adAllocation: 9828,
    afterSalesCost: 6006,
    afterSalesNote: '高破损率 11% 预警',
    netProfit: -1092,
    netMargin: -2.0,
    drilldownCaseId: undefined,
    highlightNote: '尾程+破损侵蚀毛利，亏损预警',
  },
  {
    id: 'row-cab-dsv',
    sku: 'BS-CAB-002',
    productName: 'Bestier 工业风储物边柜',
    cbm: 0.11,
    boxCount: 1,
    bomDetail: '单箱（CAB-002-BOX1）',
    channelMode: 'DSV',
    channelSite: 'Home Depot DSV',
    unitsSold: 240,
    netSales: 28800,
    procurementCost: 7920,
    firstMileFreight: 1848,
    firstMileNote: '26.4 CBM 按体积分摊',
    commissionOrAllowance: 2592,
    commissionLabel: '商超折让/索赔',
    lastMileFreight: 4320,
    adAllocation: 1152,
    afterSalesCost: 1440,
    afterSalesNote: '商超退货折让',
    netProfit: 9528,
    netMargin: 33.1,
    drilldownCaseId: undefined,
  },
]

export interface OrderItemLine {
  lineId: string
  sku: string
  productName: string
  qty: number
  unitPrice: number
  netSales: number
  salesTaxExcluded: number
  bomNote: string
}

export interface ShipmentPackageLine {
  packageId: string
  sku: string
  boxCode: string
  shipDate: string
  carrier: string
  packageType: 'normal' | 'replacement' | 'fob_container'
  shippingCost: number
  partsCost: number
  revenueImpact: string
  note: string
}

export interface RefundLine {
  refundId: string
  sku: string
  refundDate: string
  refundAmount: number
  returnQty: number
  refundType: string
  status: 'confirmed' | 'pending_dispute'
  reason: string
}

export interface SettlementLine {
  settlementId: string
  payoutDate: string
  accountingPeriod: string
  entryType: string
  amount: number
  timingNote: string
}

export interface DrilldownCase {
  caseId: string
  title: string
  channelMode: ChannelMode
  channelSite: string
  orderDate: string
  summaryTag: string
  dedupCheck: {
    status: 'PASS'
    grain: '(order_id, sku)'
    naiveJoinSales: number
    skuJoinNaiveSales?: number
    accurateSales: number
    packageMultiplier: number
    explanation: string
  }
  orderItems: OrderItemLine[]
  packages: ShipmentPackageLine[]
  refunds: RefundLine[]
  settlements: SettlementLine[]
  reconciliationSummary: {
    orderNetSales: number
    cumulativeNetSales?: number
    cumulativeNetSalesNote?: string
    expectedReceivable?: number
    totalShippingAndParts: number
    totalRefunds: number
    netCashSettled: number
    note: string
  }
}

export const DRILLDOWN_CASES: Record<string, DrilldownCase> = {
  'AMZ-202601-8801': {
    caseId: 'AMZ-202601-8801',
    title: '经典 3P 拆箱 + 破损免费补发 + 跨月部分退款',
    channelMode: '3P',
    channelSite: 'Amazon US (3P)',
    orderDate: '2026-01-28',
    summaryTag: '1 单 2 件 → 3 正常箱 + 1 补发箱 + 跨月部分退款',
    dedupCheck: {
      status: 'PASS',
      grain: '(order_id, sku)',
      naiveJoinSales: 900,
      skuJoinNaiveSales: 500,
      accurateSales: 300,
      packageMultiplier: 3,
      explanation:
        '本单 1 月商品销售 $300（桌子 $200 + 边柜 $100，剔除价外税 $24）：若仅按 order_id 直接关联 3 个正常箱会错误放大为 $900；若按 (order_id, sku) 直接关联正常箱仍会因桌子拆 2 箱错误放大为 $500（$200×2 + $100）；先按 (order_id, sku) 预聚合再多表 Join 后精准锁定 $300，2026-02-03 补发箱 PKG-8801-D 加入后收入保持不变。',
    },
    orderItems: [
      {
        lineId: 'OI-8801-01',
        sku: 'BS-DESK-001',
        productName: 'Bestier 63" L 型电竞桌',
        qty: 1,
        unitPrice: 200,
        netSales: 200,
        salesTaxExcluded: 16,
        bomNote: '大件拆 2 箱发运（BOX1 + BOX2）',
      },
      {
        lineId: 'OI-8801-02',
        sku: 'BS-CAB-002',
        productName: 'Bestier 工业风储物边柜',
        qty: 1,
        unitPrice: 100,
        netSales: 100,
        salesTaxExcluded: 8,
        bomNote: '单箱发运（BOX1）',
      },
    ],
    packages: [
      {
        packageId: 'PKG-8801-A',
        sku: 'BS-DESK-001',
        boxCode: 'DESK-001-BOX1',
        shipDate: '2026-01-29',
        carrier: 'FedEx Ground (美西仓)',
        packageType: 'normal',
        shippingCost: 25,
        partsCost: 0,
        revenueImpact: '关联原订单收入',
        note: '正常履约第 1 箱（桌架与五金）',
      },
      {
        packageId: 'PKG-8801-B',
        sku: 'BS-DESK-001',
        boxCode: 'DESK-001-BOX2',
        shipDate: '2026-01-29',
        carrier: 'FedEx Ground (美西仓)',
        packageType: 'normal',
        shippingCost: 20,
        partsCost: 0,
        revenueImpact: '关联原订单收入',
        note: '正常履约第 2 箱（L 型主桌板）',
      },
      {
        packageId: 'PKG-8801-C',
        sku: 'BS-CAB-002',
        boxCode: 'CAB-002-BOX1',
        shipDate: '2026-01-29',
        carrier: 'UPS Ground (美西仓)',
        packageType: 'normal',
        shippingCost: 18,
        partsCost: 0,
        revenueImpact: '关联原订单收入',
        note: '同单合购边柜独立发运箱',
      },
      {
        packageId: 'PKG-8801-D',
        sku: 'BS-DESK-001',
        boxCode: 'DESK-001-PART-BOARD',
        shipDate: '2026-02-03',
        carrier: 'UPS Ground (售后补发)',
        packageType: 'replacement',
        shippingCost: 15,
        partsCost: 10,
        revenueImpact: '0 收入 · 仅进售后成本',
        note: '2026-02-03 破损补发配件箱：运费 $15 + 配件 $10 = $25，仅进 BS-DESK-001 售后成本，不影响销售收入',
      },
    ],
    refunds: [
      {
        refundId: 'REF-202602-104',
        sku: 'BS-DESK-001',
        refundDate: '2026-02-04',
        refundAmount: -30,
        returnQty: 0,
        refundType: '部分退款（2 月销售调整）',
        status: 'confirmed',
        reason:
          '2026-02-04 客户反馈桌板边角轻微磕碰，协商保留商品并折让退款 -$30（退货入库数量 0）；计入 2 月销售调整冲减净销售额，不重复计入售后费用栏',
      },
    ],
    settlements: [
      {
        settlementId: 'SET-AMZ-202602-01',
        payoutDate: '2026-02-10',
        accountingPeriod: '2026-01 发货 / 2026-02 打款',
        entryType: '商品销售收款（剔除价外税 $24）',
        amount: 300,
        timingNote: '1 月 29 日出库确认收入（桌子 $200 + 边柜 $100），随 2 月首期结算单回款',
      },
      {
        settlementId: 'SET-AMZ-202602-01',
        payoutDate: '2026-02-10',
        accountingPeriod: '2026-01 确认 / 2026-02 扣款',
        entryType: 'Amazon 平台佣金（15%）',
        amount: -45,
        timingNote: '按原单净销售额 $300 × 15% 扣除',
      },
      {
        settlementId: 'SET-AMZ-202602-01',
        payoutDate: '2026-02-10',
        accountingPeriod: '2026-02 销售调整',
        entryType: '部分退款扣款（REF-202602-104）',
        amount: -30,
        timingNote: '2026-02-04 发生，进 2 月销售调整并直接抵扣回款，不重复计入售后费用栏',
      },
    ],
    reconciliationSummary: {
      orderNetSales: 300,
      cumulativeNetSales: 270,
      cumulativeNetSalesNote:
        '1 月商品销售 $300（桌子 $200 + 边柜 $100）+ 2 月销售调整 -$30 = 累计净销售 $270（桌子 $170 + 边柜 $100）',
      totalShippingAndParts: 88,
      totalRefunds: -30,
      netCashSettled: 225,
      note: '原单 1 月商品销售 $300（桌子 $200 + 边柜 $100），2026-02-04 部分退款 -$30 进 2 月销售调整（不重复计入售后费用栏），累计净销售 $270（桌子 $170 + 边柜 $100）；平台净打款 $225（$300 - $45 佣金 - $30 退款）；海外仓正常尾程 $63 + 2026-02-03 补发箱 PKG-8801-D $25（运费 $15 + 配件 $10，仅进售后成本）由海外仓账单单独结算。',
    },
  },

  'WFR-202602-3319': {
    caseId: 'WFR-202602-3319',
    title: 'DSV 商超一件代发 + 破损索赔争议单（单件电视柜基数）',
    channelMode: 'DSV',
    channelSite: 'Wayfair US (DSV)',
    orderDate: '2026-02-05',
    summaryTag: '单件供货价 $220.00 · 预期应收 $202.40 · 索赔预扣 -$45.00 · 账单净额 $157.40',
    dedupCheck: {
      status: 'PASS',
      grain: '(order_id, sku)',
      naiveJoinSales: 440,
      accurateSales: 220,
      packageMultiplier: 2,
      explanation:
        '单件 70" LED 电视柜拆分为 2 个大件包裹发运；按 (order_id, sku) 聚合后锁定供货价 $220.00，防止拆箱双单号导致 DSV 收入重复记账为 $440.00。',
    },
    orderItems: [
      {
        lineId: 'OI-3319-01',
        sku: 'BS-TV-003',
        productName: 'Bestier 70" LED 电视柜',
        qty: 1,
        unitPrice: 220,
        netSales: 220,
        salesTaxExcluded: 0,
        bomNote: '单件电视柜 DSV 供货价 $220.00，平台负责终端销售税',
      },
    ],
    packages: [
      {
        packageId: 'PKG-3319-A',
        sku: 'BS-TV-003',
        boxCode: 'TV-003-BOX1',
        shipDate: '2026-02-06',
        carrier: 'FedEx Home Delivery (Wayfair 账号)',
        packageType: 'normal',
        shippingCost: 22,
        partsCost: 0,
        revenueImpact: '平台账号打单回传',
        note: '电视柜主体板材箱（0.13 CBM）',
      },
      {
        packageId: 'PKG-3319-B',
        sku: 'BS-TV-003',
        boxCode: 'TV-003-BOX2',
        shipDate: '2026-02-06',
        carrier: 'FedEx Home Delivery (Wayfair 账号)',
        packageType: 'normal',
        shippingCost: 20,
        partsCost: 0,
        revenueImpact: '平台账号打单回传',
        note: '钢化玻璃层板与 LED 灯带箱（0.11 CBM）',
      },
    ],
    refunds: [
      {
        refundId: 'CLM-WFR-202602-88',
        sku: 'BS-TV-003',
        refundDate: '2026-02-14',
        refundAmount: -45,
        returnQty: 0,
        refundType: '索赔预扣（待申诉争议款，尚未确认承担）',
        status: 'pending_dispute',
        reason:
          'Wayfair 终端客户上报玻璃层板划痕，平台账单预扣 $45.00（待申诉争议款，尚未确认承担），运营已发起物流免责申诉并挂账复核',
      },
    ],
    settlements: [
      {
        settlementId: 'SET-WFR-202602-12',
        payoutDate: '2026-02-25',
        accountingPeriod: '2026-02',
        entryType: 'DSV 单件电视柜供货价',
        amount: 220,
        timingNote: '按 Wayfair PO 合同批发供货价 $220.00 确认',
      },
      {
        settlementId: 'SET-WFR-202602-12',
        payoutDate: '2026-02-25',
        accountingPeriod: '2026-02',
        entryType: '协议固定折让（8%）',
        amount: -17.6,
        timingNote: '协议固定折让 $17.60（8%），折后预期应收 $202.40',
      },
      {
        settlementId: 'SET-WFR-202602-12',
        payoutDate: '2026-02-25',
        accountingPeriod: '2026-02 争议挂账',
        entryType: '索赔预扣（CLM-WFR-202602-88）',
        amount: -45,
        timingNote:
          '待申诉争议款，尚未确认承担；账单净额 $157.40，已同步至“对账差异工作台”复核',
      },
    ],
    reconciliationSummary: {
      orderNetSales: 220,
      expectedReceivable: 202.4,
      totalShippingAndParts: 42,
      totalRefunds: -45,
      netCashSettled: 157.4,
      note: '单件电视柜基数：供货价 $220.00 - 协议固定折让 $17.60（8%）= 预期应收 $202.40；扣除索赔预扣 $45.00（待申诉争议款，尚未确认承担）后账单净额 $157.40，争议单已联动至对账差异工作台复核。',
    },
  },

  'WMT-DI-202602-007': {
    caseId: 'WMT-DI-202602-007',
    title: 'DI 商超直采 B2B 整柜采购单（FOB · Net 60）',
    channelMode: 'DI',
    channelSite: 'Walmart DI Vendor',
    orderDate: '2026-02-02',
    summaryTag: 'FOB 整柜直采 · 尾程与广告均为 $0 · Net 60 账期',
    dedupCheck: {
      status: 'PASS',
      grain: '(order_id, sku)',
      naiveJoinSales: 21400,
      accurateSales: 21400,
      packageMultiplier: 1,
      explanation:
        'B2B 整柜采购以集装箱提单（B/L）作为履约粒度，按 (order_id, sku) 核对 PO 明细行与装柜清单完全一致，不存在零散多包裹拆箱重复计数风险。',
    },
    orderItems: [
      {
        lineId: 'DI-007-01',
        sku: 'BS-DESK-001',
        productName: 'Bestier 63" L 型电竞桌',
        qty: 120,
        unitPrice: 105,
        netSales: 12600,
        salesTaxExcluded: 0,
        bomNote: 'FOB 盐田港整柜交付（21.6 CBM）',
      },
      {
        lineId: 'DI-007-02',
        sku: 'BS-SHELF-004',
        productName: 'Bestier 5 层客厅书架',
        qty: 160,
        unitPrice: 55,
        netSales: 8800,
        salesTaxExcluded: 0,
        bomNote: 'FOB 盐田港整柜交付（14.4 CBM）',
      },
    ],
    packages: [
      {
        packageId: 'BL-YNT-20260208-40HQ',
        sku: 'BS-DESK-001 / BS-SHELF-004',
        boxCode: '40HQ 整柜混装（共 400 外箱）',
        shipDate: '2026-02-08',
        carrier: 'MAERSK（买方指定货代 FOB）',
        packageType: 'fob_container',
        shippingCost: 0,
        partsCost: 0,
        revenueImpact: '海外仓尾程 $0 / B2B直采',
        note: 'FOB 贸易条款：海运费与目的港尾程均由 Walmart 承担，我司仅承担港前拖车与报关费',
      },
    ],
    refunds: [],
    settlements: [
      {
        settlementId: 'INV-WMT-DI-202602-007',
        payoutDate: '2026-04-09（Net 60 到期）',
        accountingPeriod: '2026-02 确认应收',
        entryType: 'Walmart DI 商业发票应收款',
        amount: 21400,
        timingNote: '提单签发日确认 B2B 收入，计入应收账款（AR）',
      },
      {
        settlementId: 'INV-WMT-DI-202602-007',
        payoutDate: '2026-04-09（Net 60 到期）',
        accountingPeriod: '2026-02 计提',
        entryType: '商超返利 / Co-op 折让（6%）',
        amount: -1284,
        timingNote: '按年度框架协议计提并随发票抵扣',
      },
    ],
    reconciliationSummary: {
      orderNetSales: 21400,
      totalShippingAndParts: 0,
      totalRefunds: 0,
      netCashSettled: 20116,
      note: 'DI 模式无海外仓尾程与站内广告（均为 $0 / B2B直采），核心财务关注点为 Net 60 应收账款回款监控。',
    },
  },
}

export const ALLOCATION_RULES = [
  {
    title: '头程海运与关税',
    method: '按单件体积 (CBM) 分摊',
    detail:
      '整柜海运费、目的港清关与关税按 SKU 出库体积占比（销量 × 单件 CBM）自动分摊结转；DI 模式 FOB 条款仅计入港前集港报关费。',
  },
  {
    title: '海外仓月租仓储费',
    method: '按库龄 × 占用立方分摊',
    detail:
      '美西/美东第三方海外仓月度仓储费按日均库龄与托盘占用 CBM 归集至具体 SKU，避免滞销大件成本被爆款稀释。',
  },
  {
    title: '店铺/品牌级公共广告费',
    method: '按净销售额占比分摊',
    detail:
      'SP 单品广告直归对应 SKU；无法直归的 SB 品牌词与展示广告按同店铺当期 SKU 净销售额占比自动分摊；DI 模式为 $0。',
  },
  {
    title: '破损补发与跨月部分退款',
    method: '补发进售后成本 · 退款冲减净销售',
    detail:
      '售后补发配件包裹收入恒为 0，其运费与配件成本仅归集至售后成本；跨月部分退款进当期销售调整冲减净销售额，不重复计入售后费用栏。',
  },
]
