export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DTC'
export type Currency = 'USD' | 'RMB'

export const EXCHANGE_RATE_USD_TO_RMB = 7.2
export const DEFAULT_PERIOD = '2026-02'
export const DEFAULT_ENTITY = 'Bestier 集团经营口径（USD）'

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

export type AccountingStatusCode =
  | 'pending_rent'
  | 'published_v2'
  | 'not_applicable'
  | 'dispute_pending'
  | 'loss_warning'
  | 'published_v1'

export interface SkuBaseRecord {
  id: string
  sku: string
  productName: string
  cbm: number
  boxCount: number
  bomDetail: string
  channelMode: ChannelMode
  channelSite: string
  unitsSold: number
  /** 当期净销售额（已扣折扣与当期/跨月退款调整，剔除价外税） */
  netSales: number
  /** 各项已归集成本（统一存正数，展示扣减） */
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
  /** 是否属于 2 月美仓 A Amazon US 专属区仓租受益范围 */
  inRentBatchScope: boolean
  /** 默认核算说明（仓租不适用/争议/预警等） */
  baseStatusCode: Exclude<AccountingStatusCode, 'pending_rent' | 'published_v2'>
  baseStatusLabel: string
  statusReason?: string
  drilldownCaseId?: string
  highlightNote?: string
}

export interface ComputedSkuProfitRow extends SkuBaseRecord {
  /** 已发布计入的海外仓租（正数） */
  warehouseRent: number
  /** 已发布计入的未映射修复回补费用（正数，如演示未映射广告修复） */
  unmappedFixAllocation: number
  /** 贡献利润 = netSales - 各项已纳入成本 */
  contributionProfit: number
  /** 单件贡献 = contributionProfit / unitsSold（销量<=0 时为 null） */
  unitContribution: number | null
  /** 贡献率 (%) = contributionProfit / netSales * 100（净销售<=0 时为 null） */
  contributionMargin: number | null
  /** 当前展示核算状态 */
  statusCode: AccountingStatusCode
  statusLabel: string
  /** 当前口径版本 */
  versionTag: string
  /** 仓租归属批次 ID（用于点击状态标签跳转） */
  relatedBatchId?: string
}

export const SKU_BASE_RECORDS: SkuBaseRecord[] = [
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
    firstMileNote: '75.6 CBM 按出库体积分摊',
    commissionOrAllowance: 12600,
    commissionLabel: '平台佣金 15%',
    lastMileFreight: 15960,
    lastMileNote: '海外仓双箱派送与操作费',
    adAllocation: 8400,
    adNote: 'SP 直归 $6,200 + SB 品牌分摊 $2,200',
    afterSalesCost: 2940,
    afterSalesNote: '含补发箱 PKG-8801-D ($25) 与其余售后汇总',
    inRentBatchScope: true,
    baseStatusCode: 'published_v1',
    baseStatusLabel: '已发布 v1',
    statusReason: '尚有 2 月美国仓 A 专属区月租 WH-US-202602-01 待分摊',
    drilldownCaseId: 'AMZ-202601-8801',
    highlightNote: '含经典拆箱+补发+跨月退款案例',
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
    commissionLabel: '商超返利/Co-op 6%',
    lastMileFreight: 0,
    lastMileNote: 'B2B 直采（FOB 买方承担）',
    adAllocation: 0,
    adNote: 'B2B 直采（无站内广告）',
    afterSalesCost: 630,
    afterSalesNote: '1% 质量备品折让',
    inRentBatchScope: false,
    baseStatusCode: 'not_applicable',
    baseStatusLabel: '本批仓租不适用',
    statusReason: 'DI 整柜 FOB 直发，未使用美国仓 A Amazon US 专属区',
    drilldownCaseId: 'WMT-DI-202602-007',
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
    firstMileNote: '39.6 CBM 按出库体积分摊',
    commissionOrAllowance: 5400,
    commissionLabel: '平台佣金 15%',
    lastMileFreight: 6480,
    lastMileNote: '海外仓单箱派送费',
    adAllocation: 3240,
    adNote: 'SP 直归 $2,400 + SB 品牌分摊 $840',
    afterSalesCost: 720,
    afterSalesNote: '轻度退货折损（样例仅有汇总）',
    inRentBatchScope: true,
    baseStatusCode: 'published_v1',
    baseStatusLabel: '已发布 v1',
    statusReason: '尚有 2 月美国仓 A 专属区月租 WH-US-202602-01 待分摊',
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
    firstMileNote: '67.2 CBM 按出库体积分摊',
    commissionOrAllowance: 4928,
    commissionLabel: '商超协议折让 8%',
    lastMileFreight: 11760,
    lastMileNote: 'DSV 商超账号打单回传',
    adAllocation: 2464,
    adNote: 'Wayfair 站内推广按净销售额分摊',
    afterSalesCost: 3360,
    afterSalesNote: '含待申诉破损索赔预扣 -$45.00',
    inRentBatchScope: false,
    baseStatusCode: 'dispute_pending',
    baseStatusLabel: '争议索赔待确认',
    statusReason: 'WFR-202602-3319 存在 $45 破损索赔争议，财务尚未确认最终承担方',
    drilldownCaseId: 'WFR-202602-3319',
    highlightNote: '存在待确认 DSV 破损索赔',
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
    commissionLabel: '商超返利/Co-op 6%',
    lastMileFreight: 0,
    lastMileNote: 'B2B 直采（FOB 买方承担）',
    adAllocation: 0,
    adNote: 'B2B 直采（无站内广告）',
    afterSalesCost: 440,
    afterSalesNote: '1% 质量备品折让',
    inRentBatchScope: false,
    baseStatusCode: 'not_applicable',
    baseStatusLabel: '本批仓租不适用',
    statusReason: 'DI 整柜 FOB 直发，未使用美国仓 A 专属区',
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
    firstMileNote: '30.4 CBM 按出库体积分摊',
    commissionOrAllowance: 1322,
    commissionLabel: '支付网关费 2.9%',
    lastMileFreight: 7600,
    lastMileNote: '美西通用仓一件代发',
    adAllocation: 10488,
    adNote: 'Google Ads 按净销售额占比分摊',
    afterSalesCost: 1824,
    afterSalesNote: '配件补发与退货（样例仅有汇总）',
    inRentBatchScope: false,
    baseStatusCode: 'not_applicable',
    baseStatusLabel: '本批仓租不适用',
    statusReason: '存放于美西通用仓，不在 Amazon US 专属区仓租账单范围内',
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
    firstMileNote: '50.4 CBM 按出库体积分摊',
    commissionOrAllowance: 8190,
    commissionLabel: '平台佣金 15%',
    lastMileFreight: 11340,
    lastMileNote: '超大件双箱附加费',
    adAllocation: 9828,
    adNote: '高竞价大词投放（TACOS 18.0%）',
    afterSalesCost: 6006,
    afterSalesNote: '高破损率 11% 预警（样例仅有汇总）',
    inRentBatchScope: false,
    baseStatusCode: 'loss_warning',
    baseStatusLabel: '亏损预警 · 仓租另计',
    statusReason: '超大件存放美东大件仓（非美仓 A），尾程与破损侵蚀毛利导致负贡献',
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
    firstMileNote: '26.4 CBM 按出库体积分摊',
    commissionOrAllowance: 2592,
    commissionLabel: '商超协议折让 9%',
    lastMileFreight: 4320,
    lastMileNote: 'Home Depot 账号回传尾程',
    adAllocation: 1152,
    adNote: '站内展示广告分摊',
    afterSalesCost: 1440,
    afterSalesNote: '商超退货折让（样例仅有汇总）',
    inRentBatchScope: false,
    baseStatusCode: 'not_applicable',
    baseStatusLabel: '本批仓租不适用',
    statusReason: 'Home Depot DSV 走美东共享仓，不在本批仓租范围内',
    drilldownCaseId: undefined,
  },
]

// ==================== 费用分摊核心数据与引擎 ====================

export interface WmsDailyBasisSegment {
  dateRange: string
  days: number
  dailyQty: number
  unitCbm: number
  cbmDays: number
  note: string
}

export interface RentAllocationLine {
  rowId: string
  sku: string
  productName: string
  channelSite: string
  channelMode: ChannelMode
  unitCbm: number
  cbmDays: number
  shareRatio: number // 0 ~ 1
  allocatedUsd: number
  beforeProfitUsd: number
  afterProfitUsd: number
  beforeUnitContribution: number
  afterUnitContribution: number
  beforeMarginPct: number
  afterMarginPct: number
  dailySegments: WmsDailyBasisSegment[]
}

export interface RentBillBatch {
  batchId: string
  billNo: string
  feeType: string
  period: string
  warehouse: string
  benefitScope: string
  excludedNote: string
  currency: 'USD'
  billAmountUsd: number
  ruleCode: string
  ruleName: string
  basisSource: string
  accountingTreatment: string
  alreadyInErpCost: boolean
  totalCbmDays: number
  lines: RentAllocationLine[]
}

export const WAREHOUSE_RENT_BATCH: RentBillBatch = {
  batchId: 'WH-US-202602-01',
  billNo: 'WH-US-202602-01',
  feeType: '2 月海外仓月租',
  period: '2026-02',
  warehouse: '美国仓 A（美西仓）',
  benefitScope: '美国仓 A · Amazon US 专属区（仅存 BS-DESK-001、BS-CAB-002）',
  excludedNote:
    'Walmart DI 整柜 FOB 直发未使用该仓；美东大件仓（BS-TV-003）与通用仓（Shopify DTC）归属其他仓租账单。',
  currency: 'USD',
  billAmountUsd: 2304,
  ruleCode: 'RENT-CBM-DAY-v1',
  ruleName: '按 WMS 每日库存占用体积天数（m³·天）分摊',
  basisSource: 'WMS 每日库位快照（dwd_wms_daily_inventory_cbm）',
  accountingTreatment: '当期管理分析费用（不自动生成 ERP 凭证，由财务总账独立入账）',
  alreadyInErpCost: false,
  totalCbmDays: 1152,
  lines: [
    {
      rowId: 'row-desk-3p',
      sku: 'BS-DESK-001',
      productName: 'Bestier 63" L 型电竞桌',
      channelSite: 'Amazon US',
      channelMode: '3P',
      unitCbm: 0.18,
      cbmDays: 756,
      shareRatio: 756 / 1152, // 65.625%
      allocatedUsd: 1512,
      beforeProfitUsd: 11088,
      afterProfitUsd: 9576,
      beforeUnitContribution: 26.4,
      afterUnitContribution: 22.8,
      beforeMarginPct: 13.2,
      afterMarginPct: 11.4,
      dailySegments: [
        {
          dateRange: '2026-02-01 ~ 2026-02-28',
          days: 28,
          dailyQty: 150,
          unitCbm: 0.18,
          cbmDays: 756,
          note: '28 天 × 150 件/天 × 0.18 m³ = 756.00 m³·天（全月稳定安全库存）',
        },
      ],
    },
    {
      rowId: 'row-cab-3p',
      sku: 'BS-CAB-002',
      productName: 'Bestier 工业风储物边柜',
      channelSite: 'Amazon US',
      channelMode: '3P',
      unitCbm: 0.11,
      cbmDays: 396,
      shareRatio: 396 / 1152, // 34.375%
      allocatedUsd: 792,
      beforeProfitUsd: 5508,
      afterProfitUsd: 4716,
      beforeUnitContribution: 15.3,
      afterUnitContribution: 13.1,
      beforeMarginPct: 15.3,
      afterMarginPct: 13.1,
      dailySegments: [
        {
          dateRange: '2026-02-01 ~ 2026-02-16',
          days: 16,
          dailyQty: 129,
          unitCbm: 0.11,
          cbmDays: 227.04,
          note: '前 16 天 × 129 件/天 × 0.11 m³ = 227.04 m³·天',
        },
        {
          dateRange: '2026-02-17 ~ 2026-02-28',
          days: 12,
          dailyQty: 128,
          unitCbm: 0.11,
          cbmDays: 168.96,
          note: '后 12 天 × 128 件/天 × 0.11 m³ = 168.96 m³·天（累计 396.00 m³·天）',
        },
      ],
    },
  ],
}

export type RentBlockerScenario =
  | 'none'
  | 'zero_denominator'
  | 'duplicate_bill'
  | 'already_in_cost'

export const RENT_BLOCKER_META: Record<
  RentBlockerScenario,
  {
    label: string
    reason: string
    owner: string
    detail: string
  }
> = {
  none: {
    label: '正常校验通过',
    reason: '',
    owner: '',
    detail: '分母 > 0、无重复账单、未计入 ERP 存货成本，允许复核发布。',
  },
  zero_denominator: {
    label: '模拟阻断：分母为零',
    reason: '受益范围内 WMS 每日库存占用体积天数合计为 0 m³·天',
    owner: '供应链 WMS 数据负责人（林工）',
    detail:
      '系统检测到 2026-02 美国仓 A 库位快照缺失导致分母为 0，已拦截发布，防止费用静默归零或除零错误。请补齐 WMS 快照后重算。',
  },
  duplicate_bill: {
    label: '模拟阻断：账单重复导入',
    reason: '账单号 WH-US-202602-01 哈希指纹与已归档账单冲突',
    owner: '财务数据运维（陈敏）',
    detail:
      '检测到相同供应商、服务期与金额的仓租账单重复导入，已阻断发布以防止重复扣减 SKU 利润。',
  },
  already_in_cost: {
    label: '模拟阻断：费用已含在存货成本',
    reason: '科目校验发现该仓租已在 ERP 存货加权成本中资本化',
    owner: '成本会计（周芳）',
    detail:
      '若该笔费用已计入 ERP 采购/入库成本，在 SKU 利润表再次按当期费用分摊将导致双重扣除。请成本会计确认口径后再放行。',
  },
}

export interface PublishedAllocationBatchSummary {
  batchId: string
  billNo: string
  feeType: string
  period: string
  benefitScope: string
  billAmountUsd: number
  ruleCode: string
  ruleDesc: string
  status: 'published'
  publishedAt: string
  publisher: string
  antiDupNote: string
}

export const OTHER_PUBLISHED_BATCHES: PublishedAllocationBatchSummary[] = [
  {
    batchId: 'FM-SEA-202602-01',
    billNo: 'FM-SEA-202602-01',
    feeType: '2 月头程海运与关税结转',
    period: '2026-02',
    benefitScope: '3P / DSV / DTC 已售出库批次（DI 仅计 FOB 港前集港报关）',
    billAmountUsd: 23512,
    ruleCode: 'FM-CBM-SOLD-v2',
    ruleDesc: '整柜费用先分至库存批次，仅随当期已售出库体积（CBM）结转',
    status: 'published',
    publishedAt: '2026-02-26 14:20',
    publisher: '成本会计 · 周芳',
    antiDupNote: '已核对 ERP 采购单价不含海运关税，整柜未售部分留在存货不进本期利润。',
  },
  {
    batchId: 'AD-SB-202602-01',
    billNo: 'AD-SB-202602-01',
    feeType: '2 月 Amazon US 品牌推广（SB）',
    period: '2026-02',
    benefitScope: 'Amazon US 3P 受益商品（按当期正净销售额占比）',
    billAmountUsd: 3040,
    ruleCode: 'AD-NETSALES-v1',
    ruleDesc: 'SP 单品广告直归 ASIN；SB 品牌推广在受益商品内按正净销售额占比分摊',
    status: 'published',
    publishedAt: '2026-02-27 10:05',
    publisher: '业务财务 · 李静',
    antiDupNote: '已按广告账单行 ID 与结算单代扣标识去重，避免广告消耗与平台代扣双计。',
  },
]

export interface UnmappedExpenseItem {
  id: string
  billNo: string
  feeType: string
  channelSite: string
  rawChannelSku: string
  amountUsd: number
  owner: string
  reason: string
  suggestedSku: string
  suggestedRowId: string
  suggestedProductName: string
}

export const UNMAPPED_EXPENSE_DEMO: UnmappedExpenseItem = {
  id: 'UNMAP-202602-01',
  billNo: 'AD-SP-202602-99',
  feeType: 'Amazon US 单品推广（未映射新 Listing）',
  channelSite: 'Amazon US',
  rawChannelSku: 'AMZ-DESK-63-NEW',
  amountUsd: 480,
  owner: '运营主数据（黄阳阳）',
  reason:
    '新品变体 AMZ-DESK-63-NEW 尚未维护到标准 SKU 映射表；费用保留在未归属异常清单，不静默丢弃，也不转嫁给其他已映射 SKU。',
  suggestedSku: 'BS-DESK-001',
  suggestedRowId: 'row-desk-3p',
  suggestedProductName: 'Bestier 63" L 型电竞桌',
}

export interface AllocationVersionRecord {
  version: string
  publishedAt: string
  publisher: string
  ruleCode: string
  summary: string
  deskProfitUsd: number
  deskUnitContribution: number
  cabProfitUsd: number
  cabUnitContribution: number
  diProfitUsd: number
}

/**
 * 纯函数：根据分摊发布状态与未映射回补状态，衍生全部 8 行 SKU 贡献利润指标。
 * 保证利润、单件贡献、贡献率、核算状态与分摊结果 100% 由同一组源数据算出。
 */
export function computeSkuProfitRows(options: {
  rentPublished: boolean
  unmappedResolved: boolean
  unmappedDemoEnabled: boolean
}): ComputedSkuProfitRow[] {
  const { rentPublished, unmappedResolved, unmappedDemoEnabled } = options
  const rentByRowId = new Map<string, number>()
  if (rentPublished) {
    for (const line of WAREHOUSE_RENT_BATCH.lines) {
      rentByRowId.set(line.rowId, line.allocatedUsd)
    }
  }

  return SKU_BASE_RECORDS.map((base) => {
    const warehouseRent = rentByRowId.get(base.id) ?? 0
    const unmappedFixAllocation =
      unmappedDemoEnabled &&
      unmappedResolved &&
      base.id === UNMAPPED_EXPENSE_DEMO.suggestedRowId
        ? UNMAPPED_EXPENSE_DEMO.amountUsd
        : 0

    const totalCost =
      base.procurementCost +
      base.firstMileFreight +
      base.commissionOrAllowance +
      base.lastMileFreight +
      base.adAllocation +
      base.afterSalesCost +
      warehouseRent +
      unmappedFixAllocation

    const contributionProfit = base.netSales - totalCost
    const unitContribution =
      base.unitsSold > 0 ? contributionProfit / base.unitsSold : null
    const contributionMargin =
      base.netSales > 0 ? (contributionProfit / base.netSales) * 100 : null

    let statusCode: AccountingStatusCode = base.baseStatusCode
    let statusLabel = base.baseStatusLabel
    let versionTag = 'v1'
    let relatedBatchId: string | undefined

    if (base.inRentBatchScope) {
      relatedBatchId = WAREHOUSE_RENT_BATCH.batchId
      if (rentPublished) {
        statusCode = 'published_v2'
        statusLabel =
          unmappedFixAllocation > 0 ? '已发布 v2（含回补）' : '已发布 v2'
        versionTag = unmappedFixAllocation > 0 ? 'v2.1' : 'v2'
      } else {
        statusCode = 'pending_rent'
        statusLabel = '待分摊仓租'
        versionTag = 'v1'
      }
    }

    return {
      ...base,
      warehouseRent,
      unmappedFixAllocation,
      contributionProfit,
      unitContribution,
      contributionMargin,
      statusCode,
      statusLabel,
      versionTag,
      relatedBatchId,
    }
  })
}

export interface ProfitBreakdownComponent {
  key: string
  label: string
  /** 正数为收入，负数为成本扣减 */
  signedAmountUsd: number
  unitValueUsd: number | null
  sourceSummary: string
  detailLevel: 'sample_plus_summary' | 'allocation_batch' | 'summary_only' | 'not_applicable'
  relatedCaseId?: string
  relatedBatchId?: string
  breakdownRows: {
    label: string
    refId?: string
    tag: '真实样例行' | '模拟汇总行' | '分摊结果' | '不适用'
    amountUsd: number
    note: string
  }[]
}

/**
 * 纯函数：为任意 SKU 行生成与主表 100% 严丝合缝勾稽的利润构成拆解
 */
export function buildProfitBreakdown(
  row: ComputedSkuProfitRow,
  rentPublished: boolean
): ProfitBreakdownComponent[] {
  const unit = (val: number) => (row.unitsSold > 0 ? val / row.unitsSold : null)
  const isDesk3p = row.id === 'row-desk-3p'
  const isTvDsv = row.id === 'row-tv-dsv'
  const isDi = row.channelMode === 'DI'

  const components: ProfitBreakdownComponent[] = [
    {
      key: 'netSales',
      label: '净销售额',
      signedAmountUsd: row.netSales,
      unitValueUsd: unit(row.netSales),
      sourceSummary: isDesk3p
        ? '当期销售 $84,030 − 跨月退款调整 $30（REF-202602-104）'
        : isDi
          ? '按 B2B 提单与商业发票确认供货收入（剔除终端零售价）'
          : '当期确认商品销售扣除适用折扣及退款（剔除价外税）',
      detailLevel: isDesk3p || isTvDsv || row.drilldownCaseId ? 'sample_plus_summary' : 'summary_only',
      relatedCaseId: row.drilldownCaseId,
      breakdownRows: isDesk3p
        ? [
            {
              label: '跨月部分退款销售调整（客户留货不冲销量）',
              refId: 'AMZ-202601-8801',
              tag: '真实样例行',
              amountUsd: -30,
              note: 'REF-202602-104（2026-02-04），冲减 2 月净销售，不重复计售后费；原单 1 月销量不计入 2 月 420 件',
            },
            {
              label: '2026-02 其余 420 件正常销售汇总（模拟汇总行）',
              tag: '模拟汇总行',
              amountUsd: 84030,
              note: '样例仅有月度聚合汇总，已剔除价外代收销售税',
            },
          ]
        : isTvDsv
          ? [
              {
                label: 'Wayfair DSV 典型单件供货价（WFR-202602-3319）',
                refId: 'WFR-202602-3319',
                tag: '真实样例行',
                amountUsd: 220,
                note: '按 PO 合同批发供货价 $220.00 确认',
              },
              {
                label: '其余 279 件 DSV 供货汇总（模拟汇总行）',
                tag: '模拟汇总行',
                amountUsd: row.netSales - 220,
                note: '样例仅有月度聚合汇总',
              },
            ]
          : [
              {
                label: `${row.channelSite} 2026-02 净销售额汇总（${row.unitsSold} 件）`,
                tag: '模拟汇总行',
                amountUsd: row.netSales,
                note: '样例仅有汇总，未展开逐笔订单原件',
              },
            ],
    },
    {
      key: 'procurementCost',
      label: '采购成本',
      signedAmountUsd: -row.procurementCost,
      unitValueUsd: unit(-row.procurementCost),
      sourceSummary: 'ERP 已售出库加权成本批次（不含头程海运）',
      detailLevel: 'summary_only',
      breakdownRows: [
        {
          label: `已售 ${row.unitsSold} 件出库成本汇总`,
          tag: '模拟汇总行',
          amountUsd: -row.procurementCost,
          note: `单件采购成本 ${formatMoney(row.procurementCost / row.unitsSold, 'USD', { decimals: 2 })}，取自 ERP 出库凭证批次`,
        },
      ],
    },
    {
      key: 'firstMileFreight',
      label: '头程',
      signedAmountUsd: -row.firstMileFreight,
      unitValueUsd: unit(-row.firstMileFreight),
      sourceSummary: `${row.firstMileNote}（FM-SEA-202602-01）`,
      detailLevel: 'allocation_batch',
      relatedBatchId: 'FM-SEA-202602-01',
      breakdownRows: [
        {
          label: isDi ? 'FOB 港前集港与报关费' : '头程海运与目的港关税（按出库 CBM 结转）',
          refId: 'FM-SEA-202602-01',
          tag: '分摊结果',
          amountUsd: -row.firstMileFreight,
          note: `${row.firstMileNote}；整柜未售部分留在存货成本，不进本期利润`,
        },
      ],
    },
    {
      key: 'commissionOrAllowance',
      label: row.channelMode === '3P' ? '平台佣金' : '佣金 / 折让',
      signedAmountUsd: -row.commissionOrAllowance,
      unitValueUsd: unit(-row.commissionOrAllowance),
      sourceSummary: `${row.commissionLabel}（取当期费用结算明细）`,
      detailLevel: 'summary_only',
      breakdownRows: [
        {
          label: `${row.commissionLabel}（2026-02 当期明细汇总）`,
          tag: '模拟汇总行',
          amountUsd: -row.commissionOrAllowance,
          note: isDesk3p
            ? '取当期平台费用结算明细 $12,600，不按含跨月退款的净额机械重算'
            : '按当期平台/商超结算单或协议返利计提汇总',
        },
      ],
    },
    {
      key: 'lastMileFreight',
      label: '尾程',
      signedAmountUsd: -row.lastMileFreight,
      unitValueUsd: unit(-row.lastMileFreight),
      sourceSummary: isDi
        ? 'B2B FOB 直采不适用（买方承担目的港尾程）'
        : row.lastMileNote ?? '正常发货包裹与物流账单',
      detailLevel: isDi ? 'not_applicable' : 'summary_only',
      breakdownRows: isDi
        ? [
            {
              label: 'DI 模式 FOB 贸易条款，无海外仓尾程运费',
              tag: '不适用',
              amountUsd: 0,
              note: '明确不适用（与“尚未归集”严格区分）',
            },
          ]
        : [
            {
              label: '2026-02 正常履约包裹尾程汇总',
              tag: '模拟汇总行',
              amountUsd: -row.lastMileFreight,
              note: '已排除免费补发包裹（补发运费已归入售后成本，防重复扣减）',
            },
          ],
    },
    {
      key: 'adAllocation',
      label: '广告',
      signedAmountUsd: -(row.adAllocation + row.unmappedFixAllocation),
      unitValueUsd: unit(-(row.adAllocation + row.unmappedFixAllocation)),
      sourceSummary: isDi
        ? 'B2B 直采不适用（无零售站内广告）'
        : row.unmappedFixAllocation > 0
          ? `${row.adNote ?? '直归 + 公共分摊'} + 含未映射修复回补 $${row.unmappedFixAllocation}`
          : row.adNote ?? '直接归属推广费 + 品牌公共推广分摊',
      detailLevel: isDi ? 'not_applicable' : 'allocation_batch',
      relatedBatchId: isDi ? undefined : 'AD-SB-202602-01',
      breakdownRows: isDi
        ? [
            {
              label: 'DI 模式无零售广告投放',
              tag: '不适用',
              amountUsd: 0,
              note: '明确不适用',
            },
          ]
        : [
            {
              label: row.adNote ?? '当期广告直接归属与公共分摊汇总',
              refId: 'AD-SB-202602-01',
              tag: '分摊结果',
              amountUsd: -row.adAllocation,
              note: '已按账单行标识去重，避免广告消耗与平台代扣双计',
            },
            ...(row.unmappedFixAllocation > 0
              ? [
                  {
                    label: `未映射新品 Listing（${UNMAPPED_EXPENSE_DEMO.rawChannelSku}）映射修复回补`,
                    refId: UNMAPPED_EXPENSE_DEMO.billNo,
                    tag: '真实样例行' as const,
                    amountUsd: -row.unmappedFixAllocation,
                    note: '修复映射后由未归属异常清单回补至 BS-DESK-001，总额守恒',
                  },
                ]
              : []),
          ],
    },
    {
      key: 'afterSalesCost',
      label: '售后',
      signedAmountUsd: -row.afterSalesCost,
      unitValueUsd: unit(-row.afterSalesCost),
      sourceSummary: row.afterSalesNote,
      detailLevel: isDesk3p || isTvDsv ? 'sample_plus_summary' : 'summary_only',
      relatedCaseId: isDesk3p ? 'AMZ-202601-8801' : isTvDsv ? 'WFR-202602-3319' : undefined,
      breakdownRows: isDesk3p
        ? [
            {
              label: '破损免费补发配件箱（运费 $15 + 配件 $10）',
              refId: 'AMZ-202601-8801',
              tag: '真实样例行',
              amountUsd: -25,
              note: '包裹 PKG-8801-D（2026-02-03），收入恒为 $0；退款 $30 已抵减净销售额不重复计入此处',
            },
            {
              label: '2026-02 其余售后补发与损耗汇总（模拟汇总行）',
              tag: '模拟汇总行',
              amountUsd: -2915,
              note: '样例仅有汇总（$2,915 + $25 = $2,940）',
            },
          ]
        : isTvDsv
          ? [
              {
                label: 'Wayfair 玻璃划痕索赔预扣（待申诉争议）',
                refId: 'WFR-202602-3319',
                tag: '真实样例行',
                amountUsd: -45,
                note: 'CLM-WFR-202602-88，当前按谨慎口径暂列售后并标记争议',
              },
              {
                label: '其余 DSV 售后与破损汇总（模拟汇总行）',
                tag: '模拟汇总行',
                amountUsd: -(row.afterSalesCost - 45),
                note: '样例仅有汇总',
              },
            ]
          : [
              {
                label: '2026-02 售后成本汇总',
                tag: '模拟汇总行',
                amountUsd: -row.afterSalesCost,
                note: row.afterSalesNote,
              },
            ],
    },
    {
      key: 'warehouseRent',
      label: '海外仓租',
      signedAmountUsd: -row.warehouseRent,
      unitValueUsd: unit(-row.warehouseRent),
      sourceSummary: row.inRentBatchScope
        ? rentPublished
          ? `WH-US-202602-01，占比 ${(
              (WAREHOUSE_RENT_BATCH.lines.find((l) => l.rowId === row.id)
                ?.shareRatio ?? 0) * 100
            ).toFixed(3)}%，点击复算`
          : 'WH-US-202602-01 尚未发布分摊（点击前往试算）'
        : row.statusReason ?? '本批仓租不适用',
      detailLevel: row.inRentBatchScope ? 'allocation_batch' : 'not_applicable',
      relatedBatchId: row.inRentBatchScope ? WAREHOUSE_RENT_BATCH.batchId : undefined,
      breakdownRows: row.inRentBatchScope
        ? rentPublished
          ? [
              {
                label: `2 月海外仓月租分摊（规则 ${WAREHOUSE_RENT_BATCH.ruleCode}）`,
                refId: WAREHOUSE_RENT_BATCH.billNo,
                tag: '分摊结果',
                amountUsd: -row.warehouseRent,
                note: `${
                  WAREHOUSE_RENT_BATCH.lines.find((l) => l.rowId === row.id)
                    ?.cbmDays ?? 0
                } / ${WAREHOUSE_RENT_BATCH.totalCbmDays} m³·天 × $${
                  WAREHOUSE_RENT_BATCH.billAmountUsd
                } = $${row.warehouseRent}`,
              },
            ]
          : [
              {
                label: '待分摊账单 WH-US-202602-01（尚未发布，暂计 $0）',
                refId: WAREHOUSE_RENT_BATCH.billNo,
                tag: '分摊结果',
                amountUsd: 0,
                note: '请前往「费用分摊」页签完成试算与复核发布',
              },
            ]
        : [
            {
              label: '本批美国仓 A Amazon US 专属区月租不适用',
              tag: '不适用',
              amountUsd: 0,
              note: row.statusReason ?? '不适用',
            },
          ],
    },
  ]

  return components
}

// ==================== 单据穿透案例数据 ====================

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
  sku?: string
}

export interface TimelineEvent {
  date: string
  fact: string
  profitImpact: string
  sku?: string
}

export interface DrilldownCase {
  caseId: string
  title: string
  channelMode: ChannelMode
  channelSite: string
  orderDate: string
  summaryTag: string
  focusSku: string
  focusSkuName: string
  /** 顶部财务复算核心结论（针对 2 月利润影响） */
  periodImpactHeadline?: {
    period: string
    sku: string
    skuImpactUsd: number
    skuImpactFormula: string
    orderCumulativeNetSalesUsd: number
    platformNetPayoutUsd: number
    reconcileNote: string
  }
  timeline?: TimelineEvent[]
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
    focusSku: 'BS-DESK-001',
    focusSkuName: 'Bestier 63" L 型电竞桌',
    periodImpactHeadline: {
      period: '2026-02',
      sku: 'BS-DESK-001',
      skuImpactUsd: -55,
      skuImpactFormula: '跨月部分退款 -$30（冲减 2 月净销售） + 破损补发箱 -$25（运费 $15 + 配件 $10，进售后成本）',
      orderCumulativeNetSalesUsd: 270,
      platformNetPayoutUsd: 225,
      reconcileNote:
        '三者含义不同：-$55 是本单对 2 月桌子利润的净影响；$270 是整单跨月累计净销售（$300 − $30）；$225 是平台净打款（$300 − 佣金 $45 − 退款 $30）。以上两项已包含在 2 月表内（$84,030 − $30 = $84,000；$2,915 + $25 = $2,940），打开案例不重复扣除。',
    },
    timeline: [
      {
        date: '2026-01-28',
        fact: '下单：桌子 USD 200、边柜 USD 100（剔除价外税 USD 24）',
        profitImpact: '1 月商品销售 300，桌子占 200（1 月原单不加入 2 月 420 件销量）',
        sku: 'ALL',
      },
      {
        date: '2026-01-29',
        fact: '拆箱发运：桌子拆两箱（PKG-8801-A/B）、边柜一箱（PKG-8801-C）',
        profitImpact: '实发三箱，销售仍为 300；桌子销量仍为 1（防拆箱放大）',
        sku: 'ALL',
      },
      {
        date: '2026-02-03',
        fact: '补发配件箱 PKG-8801-D（桌板边角破损免费补发）',
        profitImpact: '运费 15 + 配件 10 → 2 月桌子售后成本增加 25；补发销量与收入均为 0',
        sku: 'BS-DESK-001',
      },
      {
        date: '2026-02-04',
        fact: 'REF-202602-104 部分退款 30，客户留货',
        profitImpact: '2 月桌子净销售调整 −30，不冲销量，无退货入库，不再计售后费',
        sku: 'BS-DESK-001',
      },
      {
        date: '2026-02-10',
        fact: '平台结算打款 225（SET-AMZ-202602-01）',
        profitImpact: '累计销售 300 − 佣金 45 − 退款 30 = 225；资金到账不新增销售',
        sku: 'ALL',
      },
    ],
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
        sku: 'ALL',
      },
      {
        settlementId: 'SET-AMZ-202602-01',
        payoutDate: '2026-02-10',
        accountingPeriod: '2026-01 确认 / 2026-02 扣款',
        entryType: 'Amazon 平台佣金（15%）',
        amount: -45,
        timingNote: '按原单净销售额 $300 × 15% 扣除（桌子 $30 + 边柜 $15）',
        sku: 'ALL',
      },
      {
        settlementId: 'SET-AMZ-202602-01',
        payoutDate: '2026-02-10',
        accountingPeriod: '2026-02 销售调整',
        entryType: '部分退款扣款（REF-202602-104）',
        amount: -30,
        timingNote: '2026-02-04 发生，进 2 月销售调整并直接抵扣回款，不重复计入售后费用栏',
        sku: 'BS-DESK-001',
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
    focusSku: 'BS-TV-003',
    focusSkuName: 'Bestier 70" LED 电视柜',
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
        sku: 'BS-TV-003',
      },
      {
        settlementId: 'SET-WFR-202602-12',
        payoutDate: '2026-02-25',
        accountingPeriod: '2026-02',
        entryType: '协议固定折让（8%）',
        amount: -17.6,
        timingNote: '协议固定折让 $17.60（8%），折后预期应收 $202.40',
        sku: 'BS-TV-003',
      },
      {
        settlementId: 'SET-WFR-202602-12',
        payoutDate: '2026-02-25',
        accountingPeriod: '2026-02 争议挂账',
        entryType: '索赔预扣（CLM-WFR-202602-88）',
        amount: -45,
        timingNote:
          '待申诉争议款，尚未确认承担；账单净额 $157.40，已同步至“差异处理中心”复核',
        sku: 'BS-TV-003',
      },
    ],
    reconciliationSummary: {
      orderNetSales: 220,
      expectedReceivable: 202.4,
      totalShippingAndParts: 42,
      totalRefunds: -45,
      netCashSettled: 157.4,
      note: '单件电视柜基数：供货价 $220.00 - 协议固定折让 $17.60（8%）= 预期应收 $202.40；扣除索赔预扣 $45.00（待申诉争议款，尚未确认承担）后账单净额 $157.40，争议单已联动至差异处理中心复核。',
    },
  },

  'WMT-DI-202602-007': {
    caseId: 'WMT-DI-202602-007',
    title: 'DI 商超直采 B2B 整柜采购单（FOB · Net 60）',
    channelMode: 'DI',
    channelSite: 'Walmart DI Vendor',
    orderDate: '2026-02-02',
    summaryTag: 'FOB 整柜直采 · 尾程与广告均为 $0 · Net 60 账期',
    focusSku: 'BS-DESK-001',
    focusSkuName: 'Bestier 63" L 型电竞桌',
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
        sku: 'ALL',
      },
      {
        settlementId: 'INV-WMT-DI-202602-007',
        payoutDate: '2026-04-09（Net 60 到期）',
        accountingPeriod: '2026-02 计提',
        entryType: '商超返利 / Co-op 折让（6%）',
        amount: -1284,
        timingNote: '按年度框架协议计提并随发票抵扣',
        sku: 'ALL',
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
    method: '按出库体积 (CBM) 随已售结转',
    detail:
      '整柜海运费与关税先分摊至库存批次，仅随当期已售出库体积结转至利润表，未售部分留存货；DI 模式 FOB 条款仅计港前集港报关费。',
  },
  {
    title: '海外仓月租仓储费（RENT-CBM-DAY-v1）',
    method: '按 WMS 每日占用体积天数（m³·天）分摊',
    detail:
      '使用 WMS 每日库存占用体积累计作为分摊依据（不拿当月销量倒推）；仅在受益专属仓区内的 SKU 间分摊，DI 整柜直发不适用。',
  },
  {
    title: '店铺/品牌级公共广告费',
    method: 'SP 直归 + SB 按正净销售额占比分摊',
    detail:
      'SP 单品广告直归对应 SKU；无法直归的 SB 品牌推广在受益商品内按当期正净销售额占比分摊；按账单行去重防平台代扣双计。',
  },
  {
    title: '破损补发与跨月部分退款',
    method: '补发进售后成本 · 退款冲减净销售',
    detail:
      '免费补发包裹收入与销量恒为 0，运费与配件成本归售后且不得再进正常尾程；仅退款未退货冲减当期净销售，不冲销量、不二扣售后。',
  },
]
