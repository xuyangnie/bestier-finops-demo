export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DSV/DI' | 'DTC' | '内部系统' | '资金账户'

export type AccessMethod = 'REST API' | 'SFTP CSV' | 'REST API / SFTP' | 'DB 直连' | 'SFTP / API'

export interface ConnectorItem {
  id: string
  name: string
  description: string
  accessMethod: AccessMethod
  channelMode: ChannelMode
  credentialMask: string
  endpoint: string
  syncFrequency: string
  slidingWindowDays: number
  slidingWindowNote: string
  enabled: boolean
  status: 'healthy' | 'warning'
  statusNote?: string
  relatedJobId?: string
  lastSyncAt: string
  timeoutSeconds: number
  maxRetries: number
}

export interface SkuBomMapping {
  id: string
  platform: 'Amazon US' | 'Amazon EU' | 'Wayfair US' | 'Walmart US' | 'Shopify DTC'
  channelMode: '3P' | 'DSV' | 'DI' | 'DTC'
  externalCode: string
  externalCodeType: 'ASIN / MSKU' | 'Part Number' | 'Item ID' | 'Shopify SKU'
  internalSku: string
  productName: string
  boxCount: number
  wmsBoxCodes: string[]
  volumeCbm: number
  status: 'active' | 'newly_bound'
  updatedAt: string
}

export interface PendingOrphanSku {
  id: string
  externalCode: string
  externalCodeType: string
  platform: 'Amazon US'
  channelMode: '3P'
  relatedOrderNo: string
  detectedAt: string
  reason: string
}

export interface ExchangeRateItem {
  id: string
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD'
  currencyName: string
  rateType: '月度统一记账汇率' | '交易日汇率'
  rateToRmb: number
  rateToUsd: number
  effectivePeriod: string
  source: string
  isBase?: boolean
}

export interface AllocationRuleItem {
  id: string
  name: string
  category: '物流成本' | '仓储费用' | '营销费用' | '账期口径'
  basis: string
  formulaDesc: string
  scope: string
  status: 'active'
}

export interface RuleVersionRecord {
  version: string
  effectiveFrom: string
  effectiveTo: string
  operator: string
  updatedAt: string
  summary: string
  isCurrent?: boolean
}

export type ReconScenarioCategory =
  | '销售与退款'
  | '结算与资金'
  | '商超应收'
  | '仓储与物流'

export interface ReconRuleItem {
  id: string
  name: string
  scenarioTag: string
  category: ReconScenarioCategory
  leftSource: string
  rightSource: string
  matchKeys: string
  toleranceAmount: string
  toleranceNote?: string
  crossDayWindowDays: number
  crossDayWindowLabel: string
  autoPolicy: string
  autoPolicyDetail?: string
  enabled: boolean
  updatedAt: string
}

export interface EcommercePlatformConnector {
  id: string
  name: string
  sites: string
  settlementMode: '3P' | 'DSV' | 'DI / 3P' | 'DTC'
  authMethod: 'SP-API' | 'EDI SFTP' | 'REST API / SFTP' | 'OAuth'
  sellerOrVendorId: string
  settlementCycle: string
  excludeSalesTax: boolean
  enabled: boolean
  status: 'healthy' | 'warning'
  statusNote?: string
  lastSyncAt: string
}

export interface PaymentBankConnector {
  id: string
  institution: string
  accountName: string
  accountSuffix: string
  currency: string
  syncMethod: 'API' | 'SFTP' | '银企直连'
  syncFrequency: string
  glAccount: string
  enabled: boolean
  status: 'healthy' | 'warning'
  lastSyncAt: string
}

export interface ErpMidPlatformConnector {
  id: string
  name: string
  direction: '下游凭证推送' | '上游只读同步'
  connectionMethod: 'OpenAPI' | 'PG Read-only' | 'REST API'
  ledgerOrEntityCode: string
  endpoint: string
  voucherPushEnabled: boolean
  enabled: boolean
  status: 'healthy' | 'warning'
  lastSyncAt: string
}

export interface AdPlatformConnector {
  id: string
  platform: string
  profileId: string
  attributionWindow: '7天' | '14天' | '30天'
  brandAllocationBasis: string
  enabled: boolean
  status: 'healthy' | 'warning'
  lastSyncAt: string
}

export const INITIAL_CONNECTORS: ConnectorItem[] = [
  {
    id: 'conn-amz-sp',
    name: 'Amazon SP-API',
    description: '覆盖 Amazon US / EU 站点的订单、结算报表、退款及 FBA 库存流水',
    accessMethod: 'REST API',
    channelMode: '3P',
    credentialMask: 'ak_live_****9f2a',
    endpoint: 'https://sellingpartnerapi-na.amazon.com/finances/v0',
    syncFrequency: '每 2 小时',
    slidingWindowDays: 7,
    slidingWindowNote: '防漏退单与延迟结算',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
    timeoutSeconds: 45,
    maxRetries: 3,
  },
  {
    id: 'conn-wfr-sftp',
    name: 'Wayfair EDI / SFTP',
    description: '拉取 Wayfair US DSV 采购订单、发货确认与破损索赔结算 CSV 账单',
    accessMethod: 'SFTP CSV',
    channelMode: 'DSV',
    credentialMask: 'sftp_wfr_****3c18',
    endpoint: 'sftp://edi.wayfair.com:22/outbound/settlements/',
    syncFrequency: '每日 02:00',
    slidingWindowDays: 14,
    slidingWindowNote: '防漏破损索赔扣款回刷',
    enabled: true,
    status: 'warning',
    statusNote: 'CSV 新增字段 damage_allowance_usd 触发解析告警',
    relatedJobId: 'job_wayfair_dsv_settlement_sync',
    lastSyncAt: '2026-02-28 02:04',
    timeoutSeconds: 60,
    maxRetries: 3,
  },
  {
    id: 'conn-wmt-portal',
    name: 'Walmart DSV & DI Portal',
    description: '同时接入 Walmart DSV 一件代发账单与 DI 整柜直采（Net 60）PO 回执',
    accessMethod: 'REST API / SFTP',
    channelMode: 'DSV/DI',
    credentialMask: 'wmt_api_****7b41',
    endpoint: 'https://marketplace.walmartapis.com/v3/reports',
    syncFrequency: '每 4 小时',
    slidingWindowDays: 7,
    slidingWindowNote: '兼顾 DSV 退单与 DI 对账单更新',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 12:00',
    timeoutSeconds: 45,
    maxRetries: 3,
  },
  {
    id: 'conn-shopify-ads',
    name: 'Shopify + Google Ads',
    description: '品牌独立站订单、Stripe 收款手续费及 Google Ads 投放归因明细',
    accessMethod: 'REST API',
    channelMode: 'DTC',
    credentialMask: 'shpat_****e50d',
    endpoint: 'https://bestier-us.myshopify.com/admin/api/2026-01',
    syncFrequency: '每 2 小时',
    slidingWindowDays: 7,
    slidingWindowNote: '广告归因窗口与独立站退款回刷',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
    timeoutSeconds: 30,
    maxRetries: 3,
  },
  {
    id: 'conn-erp-db',
    name: '国内 ERP（采购与进销存）',
    description: '只读同步国内工厂采购入库、加权移动平均单价与头程海运发运单',
    accessMethod: 'DB 直连',
    channelMode: '内部系统',
    credentialMask: 'erp_ro_****4a90',
    endpoint: 'jdbc:mysql://10.24.8.15:3306/bestier_erp_ro',
    syncFrequency: '每 1 小时',
    slidingWindowDays: 3,
    slidingWindowNote: '采购单价调整与出入库成本重算',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
    timeoutSeconds: 30,
    maxRetries: 2,
  },
  {
    id: 'conn-us-wms',
    name: '美国海外仓 WMS',
    description: '同步美西/美东海外仓子箱出库轨迹、拆箱包裹号、配件补发与库龄快照',
    accessMethod: 'REST API',
    channelMode: '内部系统',
    credentialMask: 'wms_us_****8d12',
    endpoint: 'https://api.us-warehouse.bestier.io/v2/fulfillment',
    syncFrequency: '每 2 小时',
    slidingWindowDays: 7,
    slidingWindowNote: '大件拆箱轨迹与配件补发成本回写',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
    timeoutSeconds: 45,
    maxRetries: 3,
  },
  {
    id: 'conn-bank-fx',
    name: '跨境收款与银行流水',
    description: '同步 Airwallex / Payoneer 多币种打款到账流水与结汇汇率凭据',
    accessMethod: 'SFTP / API',
    channelMode: '资金账户',
    credentialMask: 'awx_key_****6c03',
    endpoint: 'https://api.airwallex.com/api/v1/financial_transactions',
    syncFrequency: '每日 06:00',
    slidingWindowDays: 14,
    slidingWindowNote: '跨月结算打款核销与汇兑损益对齐',
    enabled: false,
    status: 'healthy',
    lastSyncAt: '2026-02-27 06:00',
    timeoutSeconds: 60,
    maxRetries: 3,
  },
]

export const STANDARD_SKU_CATALOG = [
  {
    sku: 'BS-DESK-001',
    name: 'Bestier 63" L 型电竞桌',
    volumeCbm: 0.18,
    wmsBoxCodes: ['DESK-001-BOX1', 'DESK-001-BOX2'],
  },
  {
    sku: 'BS-CAB-002',
    name: 'Bestier 工业风储物边柜',
    volumeCbm: 0.11,
    wmsBoxCodes: ['CAB-002-BOX1'],
  },
  {
    sku: 'BS-TV-003',
    name: 'Bestier 70" LED 电视柜',
    volumeCbm: 0.24,
    wmsBoxCodes: ['TV-003-BOX1', 'TV-003-BOX2'],
  },
  {
    sku: 'BS-SHELF-004',
    name: 'Bestier 5 层客厅书架',
    volumeCbm: 0.09,
    wmsBoxCodes: ['SHELF-004-BOX1'],
  },
  {
    sku: 'BS-BAR-005',
    name: 'Bestier 家庭吧台酒柜',
    volumeCbm: 0.16,
    wmsBoxCodes: ['BAR-005-BOX1', 'BAR-005-BOX2'],
  },
] as const

export const INITIAL_PENDING_ORPHAN_SKU: PendingOrphanSku = {
  id: 'orphan-1',
  externalCode: 'B0D9NEW88X',
  externalCodeType: 'Amazon ASIN',
  platform: 'Amazon US',
  channelMode: '3P',
  relatedOrderNo: 'AMZ-202602-9102',
  detectedAt: '2026-02-26 11:24',
  reason: '缺失内部标准 SKU 映射与海外仓拆箱 BOM，质量校验已拦截该单据进入 DWD 核算层',
}

export const INITIAL_SKU_BOM_MAPPINGS: SkuBomMapping[] = [
  {
    id: 'map-1',
    platform: 'Amazon US',
    channelMode: '3P',
    externalCode: 'B09X1DESK1 / AMZ-DESK-63L',
    externalCodeType: 'ASIN / MSKU',
    internalSku: 'BS-DESK-001',
    productName: 'Bestier 63" L 型电竞桌',
    boxCount: 2,
    wmsBoxCodes: ['DESK-001-BOX1', 'DESK-001-BOX2'],
    volumeCbm: 0.18,
    status: 'active',
    updatedAt: '2026-01-15',
  },
  {
    id: 'map-2',
    platform: 'Amazon US',
    channelMode: '3P',
    externalCode: 'B09X2CAB02 / AMZ-CAB-IND',
    externalCodeType: 'ASIN / MSKU',
    internalSku: 'BS-CAB-002',
    productName: 'Bestier 工业风储物边柜',
    boxCount: 1,
    wmsBoxCodes: ['CAB-002-BOX1'],
    volumeCbm: 0.11,
    status: 'active',
    updatedAt: '2026-01-15',
  },
  {
    id: 'map-3',
    platform: 'Wayfair US',
    channelMode: 'DSV',
    externalCode: 'WFR-BS-TV70-LED',
    externalCodeType: 'Part Number',
    internalSku: 'BS-TV-003',
    productName: 'Bestier 70" LED 电视柜',
    boxCount: 2,
    wmsBoxCodes: ['TV-003-BOX1', 'TV-003-BOX2'],
    volumeCbm: 0.24,
    status: 'active',
    updatedAt: '2026-01-20',
  },
  {
    id: 'map-4',
    platform: 'Walmart US',
    channelMode: 'DI',
    externalCode: 'WMT-554120984',
    externalCodeType: 'Item ID',
    internalSku: 'BS-SHELF-004',
    productName: 'Bestier 5 层客厅书架',
    boxCount: 1,
    wmsBoxCodes: ['SHELF-004-BOX1'],
    volumeCbm: 0.09,
    status: 'active',
    updatedAt: '2026-02-01',
  },
  {
    id: 'map-5',
    platform: 'Shopify DTC',
    channelMode: 'DTC',
    externalCode: 'DTC-BAR-CAB-05',
    externalCodeType: 'Shopify SKU',
    internalSku: 'BS-BAR-005',
    productName: 'Bestier 家庭吧台酒柜',
    boxCount: 2,
    wmsBoxCodes: ['BAR-005-BOX1', 'BAR-005-BOX2'],
    volumeCbm: 0.16,
    status: 'active',
    updatedAt: '2026-02-05',
  },
  {
    id: 'map-6',
    platform: 'Wayfair US',
    channelMode: 'DSV',
    externalCode: 'WFR-BS-DESK63-L',
    externalCodeType: 'Part Number',
    internalSku: 'BS-DESK-001',
    productName: 'Bestier 63" L 型电竞桌',
    boxCount: 2,
    wmsBoxCodes: ['DESK-001-BOX1', 'DESK-001-BOX2'],
    volumeCbm: 0.18,
    status: 'active',
    updatedAt: '2026-01-18',
  },
]

export const INITIAL_EXCHANGE_RATES: ExchangeRateItem[] = [
  {
    id: 'fx-usd-m',
    currency: 'USD',
    currencyName: '美元',
    rateType: '月度统一记账汇率',
    rateToRmb: 7.2,
    rateToUsd: 1.0,
    effectivePeriod: '2026-02（全月生效）',
    source: '财务月度基准汇率表',
    isBase: true,
  },
  {
    id: 'fx-eur-m',
    currency: 'EUR',
    currencyName: '欧元',
    rateType: '月度统一记账汇率',
    rateToRmb: 7.78,
    rateToUsd: 1.0806,
    effectivePeriod: '2026-02（全月生效）',
    source: '财务月度基准汇率表',
  },
  {
    id: 'fx-gbp-m',
    currency: 'GBP',
    currencyName: '英镑',
    rateType: '月度统一记账汇率',
    rateToRmb: 9.08,
    rateToUsd: 1.2611,
    effectivePeriod: '2026-02（全月生效）',
    source: '财务月度基准汇率表',
  },
  {
    id: 'fx-jpy-m',
    currency: 'JPY',
    currencyName: '日元',
    rateType: '月度统一记账汇率',
    rateToRmb: 0.0482,
    rateToUsd: 0.0067,
    effectivePeriod: '2026-02（全月生效）',
    source: '财务月度基准汇率表',
  },
  {
    id: 'fx-cad-m',
    currency: 'CAD',
    currencyName: '加元',
    rateType: '月度统一记账汇率',
    rateToRmb: 5.14,
    rateToUsd: 0.7139,
    effectivePeriod: '2026-02（全月生效）',
    source: '财务月度基准汇率表',
  },
  {
    id: 'fx-usd-d',
    currency: 'USD',
    currencyName: '美元',
    rateType: '交易日汇率',
    rateToRmb: 7.2345,
    rateToUsd: 1.0,
    effectivePeriod: '2026-02-28（中行折算价）',
    source: '银行收款结汇牌价',
  },
  {
    id: 'fx-eur-d',
    currency: 'EUR',
    currencyName: '欧元',
    rateType: '交易日汇率',
    rateToRmb: 7.812,
    rateToUsd: 1.0798,
    effectivePeriod: '2026-02-28（中行折算价）',
    source: '银行收款结汇牌价',
  },
  {
    id: 'fx-gbp-d',
    currency: 'GBP',
    currencyName: '英镑',
    rateType: '交易日汇率',
    rateToRmb: 9.115,
    rateToUsd: 1.2599,
    effectivePeriod: '2026-02-28（中行折算价）',
    source: '银行收款结汇牌价',
  },
  {
    id: 'fx-jpy-d',
    currency: 'JPY',
    currencyName: '日元',
    rateType: '交易日汇率',
    rateToRmb: 0.0486,
    rateToUsd: 0.0067,
    effectivePeriod: '2026-02-28（中行折算价）',
    source: '银行收款结汇牌价',
  },
  {
    id: 'fx-cad-d',
    currency: 'CAD',
    currencyName: '加元',
    rateType: '交易日汇率',
    rateToRmb: 5.168,
    rateToUsd: 0.7144,
    effectivePeriod: '2026-02-28（中行折算价）',
    source: '银行收款结汇牌价',
  },
]

export const INITIAL_ALLOCATION_RULES: AllocationRuleItem[] = [
  {
    id: 'rule-freight',
    name: '头程海运与关税分摊',
    category: '物流成本',
    basis: 'CBM 体积',
    formulaDesc: '按各 SKU 单件 CBM × 装柜数量占整柜总 CBM 比例分摊海运费、港杂费及目的港关税',
    scope: '适用 3P / DSV / DTC（DI 整柜 FOB 采购单除外）',
    status: 'active',
  },
  {
    id: 'rule-storage',
    name: '海外仓月租与滞销仓租',
    category: '仓储费用',
    basis: '库龄 × 体积',
    formulaDesc: '按海外仓日均在库体积（CBM）× 库龄加权系数分摊月度基础仓租与超 90 天滞销附加费',
    scope: '适用美西/美东海外仓与 FBA 仓在库 SKU',
    status: 'active',
  },
  {
    id: 'rule-ads',
    name: '店铺级公共广告费分摊',
    category: '营销费用',
    basis: '净销售额占比',
    formulaDesc: '无法直归单品的品牌词/店铺级广告（SB / Google PMax），按同店铺当期净销售额（剔除价外税）占比分摊',
    scope: '适用 Amazon 3P 与 Shopify DTC 渠道',
    status: 'active',
  },
  {
    id: 'rule-timezone',
    name: '跨平台时区与账期归属',
    category: '账期口径',
    basis: 'UTC+8 财务账期',
    formulaDesc: '将 Amazon (PST)、Wayfair (EST)、Amazon EU (GMT)、Amazon JP (JST) 原始时间戳统一转换为 UTC+8 财务账期',
    scope: '全渠道订单、退款与结算单据统一生效',
    status: 'active',
  },
]

export const INITIAL_RULE_VERSIONS: RuleVersionRecord[] = [
  {
    version: 'v2.4',
    effectiveFrom: '2026-01',
    effectiveTo: '至今',
    operator: '财务系统管理员',
    updatedAt: '2025-12-28 16:40',
    summary: '海外仓月租分摊由纯体积升级为「库龄 × 体积」，新增大件拆箱配件补发单独立归属逻辑',
    isCurrent: true,
  },
  {
    version: 'v2.3',
    effectiveFrom: '2025-07',
    effectiveTo: '2025-12',
    operator: '财务系统管理员',
    updatedAt: '2025-06-25 11:15',
    summary: '店铺级公共广告费分摊基数剔除美国各州价外销售税（Sales Tax），避免税费扭曲分摊权重',
  },
  {
    version: 'v2.2',
    effectiveFrom: '2025-01',
    effectiveTo: '2025-06',
    operator: '数据架构师',
    updatedAt: '2024-12-20 19:05',
    summary: '统一全渠道原始时间戳至 UTC+8 财务账期，明确 DI 整柜 FOB 订单不参与海外仓与尾程分摊',
  },
]

export const INITIAL_RECON_RULES: ReconRuleItem[] = [
  {
    id: 'recon-3p-order',
    name: '交易与退款对账 (3P)',
    scenarioTag: '3P',
    category: '销售与退款',
    leftSource: '中台订单/退款表',
    rightSource: 'Amazon/Walmart 交易账单',
    matchKeys: 'order_id + sku + event_type',
    toleranceAmount: '±$0.50',
    toleranceNote: '平台税费与尾数舍入',
    crossDayWindowDays: 7,
    crossDayWindowLabel: '7 天',
    autoPolicy: '容差内自动核销',
    autoPolicyDetail: '超容差自动标记为金额差异单并推送运营复核',
    enabled: true,
    updatedAt: '2026-02-25 10:20',
  },
  {
    id: 'recon-settlement-cash',
    name: '平台结算与资金对账 (3P/DTC)',
    scenarioTag: '3P / DTC',
    category: '结算与资金',
    leftSource: '平台结算净额',
    rightSource: '银行/Stripe/PingPong 流水',
    matchKeys: 'settlement_id + payout_date',
    toleranceAmount: '±$2.00',
    toleranceNote: '汇率尾差',
    crossDayWindowDays: 5,
    crossDayWindowLabel: '5 天',
    autoPolicy: '汇率尾差自动入汇兑损益',
    autoPolicyDetail: '示例：SHP-202602-4410 -$1.28 自动结转汇兑损益科目',
    enabled: true,
    updatedAt: '2026-02-26 16:45',
  },
  {
    id: 'recon-dsv-ar',
    name: '商超应收对账 (DSV)',
    scenarioTag: 'DSV',
    category: '商超应收',
    leftSource: 'PO/发货应收',
    rightSource: 'Wayfair/Home Depot 付款与索赔单',
    matchKeys: 'po_number + asin/part_no',
    toleranceAmount: '$0.00',
    toleranceNote: '严格核对',
    crossDayWindowDays: 15,
    crossDayWindowLabel: '15 天',
    autoPolicy: '破损索赔自动转异常单',
    autoPolicyDetail: '示例：WFR-202602-3319 破损扣款自动生成待处理异常单',
    enabled: true,
    updatedAt: '2026-02-27 09:15',
  },
  {
    id: 'recon-di-ar',
    name: '商超直采应收对账 (DI)',
    scenarioTag: 'DI',
    category: '商超应收',
    leftSource: 'FOB 提单 Invoice',
    rightSource: 'Walmart DI/Office Depot 汇款单',
    matchKeys: 'invoice_no + container_no',
    toleranceAmount: '$0.00',
    toleranceNote: '整柜发票严格核对',
    crossDayWindowDays: 60,
    crossDayWindowLabel: '60 天 (Net 60)',
    autoPolicy: '超期自动预警',
    autoPolicyDetail: '超过 Net 60 账期未回款自动触发应收账龄预警通知',
    enabled: true,
    updatedAt: '2026-02-20 14:30',
  },
  {
    id: 'recon-wms-storage',
    name: '海外仓作业与仓储费对账',
    scenarioTag: 'WMS',
    category: '仓储与物流',
    leftSource: 'WMS 出入库与库龄快照',
    rightSource: '美西/美东海外仓账单',
    matchKeys: 'warehouse_code + sku + billing_month',
    toleranceAmount: '±1% 或 $5.00',
    toleranceNote: '按较高值取阈值',
    crossDayWindowDays: 3,
    crossDayWindowLabel: '3 天',
    autoPolicy: '超阈值拦截入账',
    autoPolicyDetail: '账单与库龄快照偏差超阈值时自动拦截入账并通知物流对账',
    enabled: true,
    updatedAt: '2026-02-24 18:05',
  },
  {
    id: 'recon-logistics-ads',
    name: '尾程物流与广告费对账',
    scenarioTag: '物流 / 广告',
    category: '仓储与物流',
    leftSource: '预估尾程/广告消耗明细',
    rightSource: 'FedEx/UPS/Amazon Ads 结算单',
    matchKeys: 'tracking_no / campaign_id',
    toleranceAmount: '±$1.00',
    toleranceNote: '燃油附加费与归因回刷',
    crossDayWindowDays: 7,
    crossDayWindowLabel: '7 天',
    autoPolicy: '差额分摊至 SKU',
    autoPolicyDetail: '实际账单与预估差额按出库件数或广告归因占比自动分摊至 SKU',
    enabled: true,
    updatedAt: '2026-02-28 11:10',
  },
]

export const INITIAL_ECOMMERCE_CONNECTORS: EcommercePlatformConnector[] = [
  {
    id: 'ecom-amz',
    name: 'Amazon US/EU 3P',
    sites: 'US / DE / UK / FR',
    settlementMode: '3P',
    authMethod: 'SP-API',
    sellerOrVendorId: 'A2BESTIER9X01',
    settlementCycle: '每 14 天结算',
    excludeSalesTax: true,
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
  },
  {
    id: 'ecom-wfr',
    name: 'Wayfair US DSV',
    sites: 'US',
    settlementMode: 'DSV',
    authMethod: 'EDI SFTP',
    sellerOrVendorId: 'VND-WFR-88412',
    settlementCycle: 'Net 30',
    excludeSalesTax: true,
    enabled: true,
    status: 'warning',
    statusNote: 'CSV 新增字段 damage_allowance_usd 触发解析告警',
    lastSyncAt: '2026-02-28 02:04',
  },
  {
    id: 'ecom-wmt',
    name: 'Walmart DI/3P',
    sites: 'US',
    settlementMode: 'DI / 3P',
    authMethod: 'REST API / SFTP',
    sellerOrVendorId: 'WMT-SUP-40921',
    settlementCycle: 'DI Net 60 / 3P 14天',
    excludeSalesTax: true,
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 12:00',
  },
  {
    id: 'ecom-shopify',
    name: 'Shopify DTC',
    sites: 'US / CA',
    settlementMode: 'DTC',
    authMethod: 'OAuth',
    sellerOrVendorId: 'bestier-us.myshopify.com',
    settlementCycle: 'T+2 自动打款',
    excludeSalesTax: true,
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
  },
]

export const INITIAL_PAYMENT_BANK_CONNECTORS: PaymentBankConnector[] = [
  {
    id: 'pay-stripe',
    institution: 'Stripe',
    accountName: 'Stripe USD',
    accountSuffix: '4410',
    currency: 'USD',
    syncMethod: 'API',
    syncFrequency: '每 2 小时',
    glAccount: '1012-02 其他货币资金-Stripe美元户',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
  },
  {
    id: 'pay-pingpong',
    institution: 'PingPong',
    accountName: 'PingPong 欧元/美元户',
    accountSuffix: '8821',
    currency: 'EUR / USD',
    syncMethod: 'SFTP',
    syncFrequency: '每日 06:00',
    glAccount: '1012-01 其他货币资金-PingPong归集户',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 06:02',
  },
  {
    id: 'pay-hsbc',
    institution: 'HSBC',
    accountName: 'HSBC 美国对公户',
    accountSuffix: '3094',
    currency: 'USD',
    syncMethod: '银企直连',
    syncFrequency: '每日 08:00',
    glAccount: '1002-01 银行存款-美元户',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 08:01',
  },
]

export const INITIAL_ERP_MID_CONNECTORS: ErpMidPlatformConnector[] = [
  {
    id: 'erp-kingdee',
    name: '金蝶云星空财务总账',
    direction: '下游凭证推送',
    connectionMethod: 'OpenAPI',
    ledgerOrEntityCode: 'ACCT-CN-001 (深圳创昕主账套)',
    endpoint: 'https://api.kingdee.com/k3cloud/v2/gl_voucher',
    voucherPushEnabled: true,
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 13:45',
  },
  {
    id: 'erp-netsuite',
    name: 'NetSuite 海外主体',
    direction: '下游凭证推送',
    connectionMethod: 'OpenAPI',
    ledgerOrEntityCode: 'SUB-US-02 (Bestier US Inc.)',
    endpoint: 'https://6421901.suitetalk.api.netsuite.com/services/rest',
    voucherPushEnabled: true,
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 13:30',
  },
  {
    id: 'erp-oms-wms',
    name: '自研 OMS/WMS 中台',
    direction: '上游只读同步',
    connectionMethod: 'PG Read-only',
    ledgerOrEntityCode: 'MID-PROD-RO (全渠道单据与库龄)',
    endpoint: 'postgresql://ro_fin@10.24.8.15:5432/bestier_mid',
    voucherPushEnabled: false,
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 14:00',
  },
]

export const INITIAL_AD_PLATFORM_CONNECTORS: AdPlatformConnector[] = [
  {
    id: 'ad-amz',
    platform: 'Amazon Ads NA/EU',
    profileId: 'PROF-AMZ-39201844',
    attributionWindow: '14天',
    brandAllocationBasis: '按同店铺净销售额占比（剔除价外税）',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 12:00',
  },
  {
    id: 'ad-google',
    platform: 'Google Ads DTC',
    profileId: 'GA-819-402-7731',
    attributionWindow: '7天',
    brandAllocationBasis: '按独立站着陆页 SKU 成交额占比',
    enabled: true,
    status: 'healthy',
    lastSyncAt: '2026-02-28 12:00',
  },
]
