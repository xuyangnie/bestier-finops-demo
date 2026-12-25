export type WarehouseLayer = 'ods' | 'dwd' | 'dws' | 'ads'

export type SensitivityLevel = 'L1 公开' | 'L2 内部' | 'L3 敏感脱敏'

export interface LineageTableNode {
  id: string
  tableName: string
  layer: WarehouseLayer
  cnName: string
  grain: string
  upstreamIds: string[]
  downstreamIds: string[]
  sqlSummary: string
  antiInflationNote?: string
  relatedJob: string
  sampleCase: string
  alertNote?: string
}

export interface TableColumnSpec {
  name: string
  dataType: string
  isPk?: boolean
  isFk?: boolean
  nullable: boolean
  sensitivity: SensitivityLevel
  isMoneyField?: boolean
  description: string
  example: string
}

export interface CoreTableDictionary {
  id: string
  tableName: string
  cnName: string
  layer: 'DWD' | 'DWS' | 'ADS'
  domain: string
  grain: string
  primaryKey: string
  updateStrategy: string
  updateMode: 'Upsert' | '按月分区先删后插'
  sensitivity: SensitivityLevel
  rowEstimate: string
  owner: string
  antiInflationRule: string
  columns: TableColumnSpec[]
}

export interface SignOffRecord {
  department: '运营' | '供应链' | '财务'
  owner: string
  status: '已签字' | '待复核' | '待确认' | '不适用'
  signedAt?: string
  comment?: string
}

export type MetricApprovalStatus = '草稿' | '待确认' | '已生效'

export type MetricDomain =
  | '收入与销售'
  | '利润与成本'
  | '库存与履约'
  | '售后与退款'
  | '财务对账'
  | '渠道结算'

export interface MetricExamplePerspective {
  id: string
  label: string
  caseRef: string
  expression: string
  result: string
  note: string
}

export interface MetricSourceField {
  table: string
  field: string
  description: string
}

export interface MetricUsedPage {
  label: string
  route: string
}

export interface MetricRevisionDiff {
  previousVersion: string
  previousFormula: string
  previousExampleResult: string
  newVersion: string
  newFormula: string
  newExampleResult: string
  diffSummary: string
}

export interface MetricSpecItem {
  id: string
  metricId: string
  code: string
  name: string
  aliases: string[]
  shortDefinition: string
  summaryFormula: string
  domain: MetricDomain
  owner: string
  approvalStatus: MetricApprovalStatus
  disputeNote?: string
  unit: string
  grain: string
  channels: string[]
  version: string
  effectiveMonth: string
  timeFieldAndTimezone: string
  formula: string
  businessRule: string
  includes: string[]
  excludes: string[]
  nullZeroRoundingRule: string
  currencyRule?: string
  sampleCase: string
  perspectives: MetricExamplePerspective[]
  sourceFields: MetricSourceField[]
  usedPages: MetricUsedPage[]
  relatedCaseId?: string
  changeLog: string
  lastVerifiedDate: string
  signOffs: SignOffRecord[]
  revisionDiff?: MetricRevisionDiff
  isManagementCaliber?: boolean
}

export const LAYER_META: Record<
  WarehouseLayer,
  {
    code: string
    title: string
    subtitle: string
    badgeClass: string
    accentBorder: string
  }
> = {
  ods: {
    code: 'ODS',
    title: '原始贴源层',
    subtitle: '原样落库平台 API / CSV / ERP 报文',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
    accentBorder: 'border-t-slate-500',
  },
  dwd: {
    code: 'DWD',
    title: '清洗明细层',
    subtitle: 'SKU 标准化、剔税折汇与质量拦截',
    badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    accentBorder: 'border-t-blue-500',
  },
  dws: {
    code: 'DWS',
    title: '先聚合再 Join 宽表层',
    subtitle: '按 (order_id, sku) 预聚合防膨胀',
    badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    accentBorder: 'border-t-violet-500',
  },
  ads: {
    code: 'ADS',
    title: '应用只读层',
    subtitle: '利润报表、对账差异与 AI 只读视图',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    accentBorder: 'border-t-emerald-500',
  },
}

export const LINEAGE_TABLES: LineageTableNode[] = [
  // ODS 层
  {
    id: 'ods_amz_order_raw',
    tableName: 'ods_amz_order_raw',
    layer: 'ods',
    cnName: 'Amazon/渠道原始订单表',
    grain: '1 笔平台原始订单 JSON 报文',
    upstreamIds: [],
    downstreamIds: ['dwd_order_item'],
    sqlSummary:
      '通过 SP-API / Shopify / Walmart 接口增量拉取订单原文，完整保留 raw_payload 与平台价外销售税字段，不做口径裁剪，便于全量重跑回溯。',
    relatedJob: 'job_channel_orders_incremental_sync',
    sampleCase:
      'AMZ-202601-8801（原始报文含 BS-DESK-001 $200、BS-CAB-002 $100 及价外税 $24）',
  },
  {
    id: 'ods_wms_shipment_raw',
    tableName: 'ods_wms_shipment_raw',
    layer: 'ods',
    cnName: '海外仓 WMS 发货包裹原表',
    grain: '1 条承运商面单出库回执',
    upstreamIds: [],
    downstreamIds: ['dwd_shipment_package', 'dws_inventory_transit_daily'],
    sqlSummary:
      '同步美西/美东海外仓 WMS 出库单、FedEx/UPS 面单号、计费重、尾程运费与包裹类型标记（正常拆箱 / 售后免费补发）。',
    relatedJob: 'job_wms_shipment_tracking_sync',
    sampleCase:
      'AMZ-202601-8801 对应 3 个正常包裹 PKG-8801-A/B/C 及 2026-02-03 补发件 PKG-8801-D',
  },
  {
    id: 'ods_platform_settlement_raw',
    tableName: 'ods_platform_settlement_raw',
    layer: 'ods',
    cnName: '平台结算与退款原始表',
    grain: '1 条平台 Settlement / Refund 原始流水',
    upstreamIds: [],
    downstreamIds: ['dwd_refund', 'dwd_settlement_line'],
    sqlSummary:
      '归集 Amazon Settlement Report、Walmart 结算单与 DI 应收回款报文，保留原币种金额、费用类型码与打款批次号。',
    relatedJob: 'job_amz_settlement_report_sync',
    sampleCase:
      'SET-AMZ-202602-01（2026-02-10 打款，跨月扣减 AMZ-202601-8801 部分退款 -$30）',
  },
  {
    id: 'ods_wayfair_dsv_csv',
    tableName: 'ods_wayfair_dsv_csv',
    layer: 'ods',
    cnName: 'Wayfair DSV 账单原表',
    grain: '1 行 Wayfair Remittance CSV 明细',
    upstreamIds: [],
    downstreamIds: ['dwd_refund', 'dwd_settlement_line'],
    sqlSummary:
      '解析 Wayfair DSV 每日对账 CSV，包含 PO 批发价、破损索赔扣款与运费补贴。Schema 校验失败时自动阻断下游并触发 AI Check。',
    relatedJob: 'job_wayfair_dsv_settlement_sync',
    sampleCase: 'WFR-202602-3319（Wayfair US · DSV 破损索赔扣款 -$45 待确认）',
    alertNote:
      '调度异常告警：Wayfair CSV 新增字段 damage_allowance_usd，导致 job_wayfair_dsv_settlement_sync 解析失败，影响下游 5 张表。',
  },
  {
    id: 'ods_erp_sku_bom_raw',
    tableName: 'ods_erp_sku_bom_raw',
    layer: 'ods',
    cnName: 'ERP 商品主数据与拆箱 BOM',
    grain: '1 个内部 SKU × 1 个子箱/渠道映射',
    upstreamIds: [],
    downstreamIds: ['dwd_order_item', 'dws_channel_freight_cbm', 'dws_inventory_transit_daily'],
    sqlSummary:
      '维护内部标准 SKU、单件体积（CBM）、拆箱 BOM 结构、月度采购底价及外部 ASIN/平台编码映射关系。',
    relatedJob: 'job_erp_master_sku_bom_sync',
    sampleCase:
      'BS-DESK-001（0.18 CBM，拆 2 箱）；孤儿 ASIN B0D9NEW88X（AMZ-202602-9102）映射缺失已被质量门禁拦截',
  },

  // DWD 层
  {
    id: 'dwd_order_item',
    tableName: 'dwd_order_item',
    layer: 'dwd',
    cnName: '订单商品明细表',
    grain: '1 笔订单 × 1 个内部标准 SKU',
    upstreamIds: ['ods_amz_order_raw', 'ods_erp_sku_bom_raw'],
    downstreamIds: ['dws_order_sku_finance', 'dws_channel_freight_cbm'],
    sqlSummary:
      '将各渠道外部商品码统一映射为内部标准 SKU；强制剔除价外销售税（Sales Tax），按 2026-02 统一汇率 1 USD = 7.20 RMB 生成折算字段；未匹配内部 SKU 的记录进入隔离区。',
    relatedJob: 'job_dwd_order_item_upsert',
    sampleCase:
      'AMZ-202601-8801 产出 2 行明细：BS-DESK-001 ($200) 与 BS-CAB-002 ($100)，$24 销售税已剔除',
  },
  {
    id: 'dwd_shipment_package',
    tableName: 'dwd_shipment_package',
    layer: 'dwd',
    cnName: '发货包裹明细表',
    grain: '1 个实际发运包裹（含拆箱多箱与售后补发箱）',
    upstreamIds: ['ods_wms_shipment_raw'],
    downstreamIds: ['dws_order_sku_finance'],
    sqlSummary:
      '记录每个包裹的 tracking_no、归属 (order_id, sku)、拆箱序号、尾程运费与 is_reship_aftersale 补发标记。严禁直接与订单表做 1:N 宽表拼接。',
    antiInflationNote:
      '大件家具 1 个 SKU 常拆为 2~3 个包裹，且售后可能新增免费补发箱；下游必须先按 (order_id, sku) 聚合后再关联订单表。',
    relatedJob: 'job_dwd_shipment_package_upsert',
    sampleCase:
      'AMZ-202601-8801 含 4 行包裹：PKG-8801-A ($25)、B ($20)、C ($18) + 售后补发 PKG-8801-D（运费 $15 + 配件 $10）',
  },
  {
    id: 'dwd_refund',
    tableName: 'dwd_refund',
    layer: 'dwd',
    cnName: '退款与索赔明细表',
    grain: '1 笔退款/索赔事件 × 1 个 SKU',
    upstreamIds: ['ods_platform_settlement_raw', 'ods_wayfair_dsv_csv'],
    downstreamIds: ['dws_order_sku_finance', 'ads_recon_diff_ledger'],
    sqlSummary:
      '统一抽象 3P 部分退款（退货数量为 0 的折让退款）、全额退货与 DSV 破损索赔扣款，同时保留事件发生月与原订单归属月。',
    relatedJob: 'job_dwd_refund_upsert',
    sampleCase:
      'REF-202602-104（AMZ-202601-8801 跨月部分退款 -$30，退货数 0）与 WFR-202602-3319（-$45 破损索赔）',
  },
  {
    id: 'dwd_settlement_line',
    tableName: 'dwd_settlement_line',
    layer: 'dwd',
    cnName: '平台结算费用行表',
    grain: '1 张平台结算单 × 1 条费用明细行',
    upstreamIds: ['ods_platform_settlement_raw', 'ods_wayfair_dsv_csv'],
    downstreamIds: ['dws_order_sku_finance', 'ads_recon_diff_ledger', 'ads_cashflow_forecast'],
    sqlSummary:
      '将平台佣金、FBA/尾程代扣、站内广告扣费、DSV 折让与 DI Net 60 回款统一映射为标准财务科目码，按月分区先删后插确保重跑幂等。',
    relatedJob: 'job_dwd_settlement_partition_load',
    sampleCase:
      'SET-AMZ-202602-01（2026-02-10 打款，含跨月退款冲减）与 WMT-DI-202602-007（FOB 整柜应收）',
  },

  // DWS 层
  {
    id: 'dws_order_sku_finance',
    tableName: 'dws_order_sku_finance',
    layer: 'dws',
    cnName: '订单 SKU 财务聚合宽表',
    grain: '1 笔订单 × 1 个内部标准 SKU（全生命周期财务汇总）',
    upstreamIds: [
      'dwd_order_item',
      'dwd_shipment_package',
      'dwd_refund',
      'dwd_settlement_line',
    ],
    downstreamIds: [
      'ads_sku_profit_monthly',
      'ads_recon_diff_ledger',
      'ads_ai_copilot_readonly',
    ],
    sqlSummary:
      '核心加工逻辑：先分别对 dwd_shipment_package（汇总正常尾程与补发成本）、dwd_refund（汇总退款与索赔）、dwd_settlement_line（汇总佣金/广告/实收）按 (order_id, sku) 执行 GROUP BY 预聚合，再以 dwd_order_item 为主表执行 1:1 LEFT JOIN。',
    antiInflationNote:
      '防膨胀铁律：通过「先按 (order_id, sku) 聚合再 Join」，确保即使 AMZ-202601-8801 发了 4 个包裹（含 1 个补发箱），BS-DESK-001 的净销售额仍严格计为 1 次（$200 - $30 = $170），绝不因拆箱产生 3 倍或 4 倍重复计数。',
    relatedJob: 'job_dws_order_sku_finance_monthly',
    sampleCase:
      'AMZ-202601-8801 × BS-DESK-001：净额 $170、正常尾程 $45（A+B 两箱）、售后补发 $25（PKG-8801-D）精准对齐同一行',
  },
  {
    id: 'dws_channel_freight_cbm',
    tableName: 'dws_channel_freight_cbm',
    layer: 'dws',
    cnName: '头程海运 CBM 分摊宽表',
    grain: '1 个统计月 × 1 个渠道 × 1 个 SKU 的头程分摊成本',
    upstreamIds: ['ods_erp_sku_bom_raw', 'dwd_order_item'],
    downstreamIds: ['ads_sku_profit_monthly', 'ads_ai_copilot_readonly'],
    sqlSummary:
      '按整柜海运费与关税总额，依据各 SKU 单件体积（CBM）× 发货件数占比分摊至每个 SKU，自动排除 DI FOB 整柜离港自提单据。',
    relatedJob: 'job_dws_freight_cbm_allocate',
    sampleCase:
      'BS-DESK-001 (0.18 CBM) 与 BS-TV-003 (0.24 CBM) 按体积权重分摊美西海运头程；WMT-DI-202602-007 头程为 $0',
  },
  {
    id: 'dws_inventory_transit_daily',
    tableName: 'dws_inventory_transit_daily',
    layer: 'dws',
    cnName: '在途与海外仓库存日快照',
    grain: '1 天 × 1 个仓库 × 1 个内部标准 SKU',
    upstreamIds: ['ods_wms_shipment_raw', 'ods_erp_sku_bom_raw'],
    downstreamIds: ['ads_cashflow_forecast', 'ads_ai_copilot_readonly'],
    sqlSummary:
      '合并国内待发、海上在途与海外仓可售库存，输出库龄、资金占用金额及补货安全水位，支撑经营现金流预测。',
    relatedJob: 'job_dws_inventory_snapshot_daily',
    sampleCase: '统计 2026-02 账期 BS-DESK-001 等 5 大主力家具在美西/美东仓及在途货值',
  },

  // ADS 层
  {
    id: 'ads_sku_profit_monthly',
    tableName: 'ads_sku_profit_monthly',
    layer: 'ads',
    cnName: '月度 SKU 利润明细表',
    grain: '1 个统计月 × 1 个渠道 × 1 个内部标准 SKU',
    upstreamIds: ['dws_order_sku_finance', 'dws_channel_freight_cbm'],
    downstreamIds: [],
    sqlSummary:
      '聚合订单级财务宽表与头程 CBM 分摊表，输出全渠道（3P / DSV / DI / DTC）SKU 净销售额、毛利、广告占比、售后成本与净利润，供经营总览与 SKU 利润分析看板直接查询。',
    relatedJob: 'job_ads_sku_profit_monthly_build',
    sampleCase: '2026-02 账期 5 大核心家具 SKU 利润核算（关账后分区锁定，支持按美元/人民币双币查看）',
  },
  {
    id: 'ads_recon_diff_ledger',
    tableName: 'ads_recon_diff_ledger',
    layer: 'ads',
    cnName: '财务业财对账差异台账',
    grain: '1 笔待核销/存在差异的业务单据',
    upstreamIds: ['dwd_refund', 'dwd_settlement_line', 'dws_order_sku_finance'],
    downstreamIds: [],
    sqlSummary:
      '逐单比对订单应收净额与平台实结打款金额，自动归类差异原因（跨月时间差、DSV 破损索赔、未回款账期、孤儿 SKU 映射缺失）。',
    relatedJob: 'job_ads_recon_diff_check',
    sampleCase:
      '自动检出 AMZ-202601-8801 跨月退款时间差、WFR-202602-3319 破损索赔 -$45 及 WMT-DI-202602-007 Net 60 应收',
  },
  {
    id: 'ads_cashflow_forecast',
    tableName: 'ads_cashflow_forecast',
    layer: 'ads',
    cnName: '渠道回款与现金流预测表',
    grain: '1 个预测周 × 1 个渠道模式',
    upstreamIds: ['dwd_settlement_line', 'dws_inventory_transit_daily'],
    downstreamIds: [],
    sqlSummary:
      '结合 3P 14 天回款周期、DSV 30 天账期与 DI FOB Net 60 账期，联动在途补货采购计划，生成未来 8 周滚动现金流预测。',
    relatedJob: 'job_ads_cashflow_forecast_weekly',
    sampleCase: '计入 WMT-DI-202602-007 离港后 60 天整柜回款节点与 SET-AMZ-202602-01 实收节点',
  },
  {
    id: 'ads_ai_copilot_readonly',
    tableName: 'ads_ai_copilot_readonly',
    layer: 'ads',
    cnName: 'AI Copilot 只读语义视图',
    grain: '只读物化视图（仅授权 SELECT，禁止写操作）',
    upstreamIds: [
      'dws_order_sku_finance',
      'dws_channel_freight_cbm',
      'dws_inventory_transit_daily',
    ],
    downstreamIds: [],
    sqlSummary:
      '为 AI Copilot 提供脱敏后的标准只读查询视图，所有金额已统一为 NUMERIC(14,2) 与标准口径 v2.4，防止大模型误读原始表粒度。',
    relatedJob: 'job_ads_ai_readonly_refresh',
    sampleCase: '支撑财务人员用自然语言追问「AMZ-202601-8801 为什么 2 月多扣了 $30」并精准溯源',
  },
]

export const CORE_DICTIONARY_TABLES: CoreTableDictionary[] = [
  {
    id: 'dwd_order_item',
    tableName: 'dwd_order_item',
    cnName: '订单商品明细表',
    layer: 'DWD',
    domain: '订单收入域',
    grain: '1 笔订单 × 1 个内部标准 SKU',
    primaryKey: '(order_id, sku)',
    updateStrategy: '按主键增量 Upsert（ON CONFLICT DO UPDATE）',
    updateMode: 'Upsert',
    sensitivity: 'L2 内部',
    rowEstimate: '186,420 行 / 月',
    owner: '数据工程 · 陈工',
    antiInflationRule:
      '同一订单中同一 SKU 合并为唯一主键行，拆箱数量记录在 bom_box_cnt 字段，禁止按箱拆行。',
    columns: [
      {
        name: 'order_id',
        dataType: 'VARCHAR(64)',
        isPk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: '平台统一订单号（跨模块追溯主键）',
        example: 'AMZ-202601-8801',
      },
      {
        name: 'sku',
        dataType: 'VARCHAR(32)',
        isPk: true,
        isFk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '映射后的 Bestier 内部标准 SKU',
        example: 'BS-DESK-001',
      },
      {
        name: 'channel_mode',
        dataType: 'VARCHAR(16)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '渠道模式枚举（3P / DSV / DI / DTC）',
        example: '3P',
      },
      {
        name: 'order_date',
        dataType: 'DATE',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '平台下单自然日（UTC-8 统一口径）',
        example: '2026-01-28',
      },
      {
        name: 'order_qty',
        dataType: 'INTEGER',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '销售件数（套数，非包裹箱数）',
        example: '1',
      },
      {
        name: 'gross_sales_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '剔除价外销售税后的商品成交额（USD）',
        example: '200.00',
      },
      {
        name: 'sales_tax_excluded_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '已剔除的平台代收代缴销售税（仅备查不入收入）',
        example: '24.00',
      },
      {
        name: 'unit_cbm',
        dataType: 'NUMERIC(10,4)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '单件标准体积（立方米，用于头程分摊）',
        example: '0.1800',
      },
    ],
  },
  {
    id: 'dwd_shipment_package',
    tableName: 'dwd_shipment_package',
    cnName: '发货包裹明细表',
    layer: 'DWD',
    domain: '履约物流域',
    grain: '1 个实际发运包裹（含拆箱多箱与售后免费补发箱）',
    primaryKey: 'package_id',
    updateStrategy: '按 package_id 增量 Upsert（面单签收状态滚动更新）',
    updateMode: 'Upsert',
    sensitivity: 'L2 内部',
    rowEstimate: '312,850 行 / 月',
    owner: '供应链数据 · 林工',
    antiInflationRule:
      '本表粒度细于订单表（1 SKU 可对应 2~3 个拆箱包裹 + 补发箱），下游关联前必须按 (order_id, sku) 聚合。',
    columns: [
      {
        name: 'package_id',
        dataType: 'VARCHAR(64)',
        isPk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: 'WMS 唯一包裹编号',
        example: 'PKG-8801-D',
      },
      {
        name: 'order_id',
        dataType: 'VARCHAR(64)',
        isFk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: '归属原订单号（补发件强制回溯原单）',
        example: 'AMZ-202601-8801',
      },
      {
        name: 'sku',
        dataType: 'VARCHAR(32)',
        isFk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '归属内部标准 SKU',
        example: 'BS-DESK-001',
      },
      {
        name: 'box_code',
        dataType: 'VARCHAR(32)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '拆箱子件编码或配件箱标识',
        example: 'DESK-001-BOX1',
      },
      {
        name: 'is_reship_aftersale',
        dataType: 'BOOLEAN',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '是否售后免费补发包裹（TRUE 计入售后成本，不计发货件数）',
        example: 'true',
      },
      {
        name: 'last_mile_fee_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '单包裹尾程派送运费（USD）',
        example: '15.00',
      },
      {
        name: 'spare_part_cost_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L3 敏感脱敏',
        isMoneyField: true,
        description: '补发配件领料成本（正常箱为 0.00）',
        example: '10.00',
      },
    ],
  },
  {
    id: 'dwd_refund',
    tableName: 'dwd_refund',
    cnName: '退款与索赔明细表',
    layer: 'DWD',
    domain: '售后风控域',
    grain: '1 笔退款或商超索赔事件 × 1 个内部标准 SKU',
    primaryKey: '(refund_id, sku)',
    updateStrategy: '按主键增量 Upsert（支持跨月退款回溯原单）',
    updateMode: 'Upsert',
    sensitivity: 'L2 内部',
    rowEstimate: '14,920 行 / 月',
    owner: '财务数据 · 周敏',
    antiInflationRule:
      '支持同一订单发生多次部分退款或 DSV 破损扣款，按 (order_id, sku) 汇总后再接入财务宽表。',
    columns: [
      {
        name: 'refund_id',
        dataType: 'VARCHAR(64)',
        isPk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: '平台退款单号或商超索赔单号',
        example: 'REF-202602-104',
      },
      {
        name: 'sku',
        dataType: 'VARCHAR(32)',
        isPk: true,
        isFk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '退款对应内部标准 SKU',
        example: 'BS-DESK-001',
      },
      {
        name: 'order_id',
        dataType: 'VARCHAR(64)',
        isFk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: '关联原订单号（支持跨月定位原订单）',
        example: 'AMZ-202601-8801',
      },
      {
        name: 'refund_type',
        dataType: 'VARCHAR(32)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '退款类型（PARTIAL_NO_RETURN / FULL_RETURN / DSV_DAMAGE_CLAIM）',
        example: 'PARTIAL_NO_RETURN',
      },
      {
        name: 'return_qty',
        dataType: 'INTEGER',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '实际退回入库件数（部分退款不退货记 0）',
        example: '0',
      },
      {
        name: 'refund_amount_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '退款/索赔扣减金额（负数表示冲减收入）',
        example: '-30.00',
      },
      {
        name: 'event_date',
        dataType: 'DATE',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '退款或索赔实际发生日期',
        example: '2026-02-04',
      },
    ],
  },
  {
    id: 'dwd_settlement_line',
    tableName: 'dwd_settlement_line',
    cnName: '平台结算费用行表',
    layer: 'DWD',
    domain: '资金结算域',
    grain: '1 张平台结算单 × 1 条标准费用明细行',
    primaryKey: '(settlement_id, line_seq)',
    updateStrategy: '按账期月分区先删后插（DELETE + INSERT，幂等重跑）',
    updateMode: '按月分区先删后插',
    sensitivity: 'L3 敏感脱敏',
    rowEstimate: '428,600 行 / 月',
    owner: '财务数据 · 周敏',
    antiInflationRule:
      '一张订单在结算单中会拆分为货款、佣金、运费代扣、跨月退款等多条费用行，必须按标准科目分类汇总后 Join。',
    columns: [
      {
        name: 'settlement_id',
        dataType: 'VARCHAR(64)',
        isPk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: '平台结算批次号',
        example: 'SET-AMZ-202602-01',
      },
      {
        name: 'line_seq',
        dataType: 'INTEGER',
        isPk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '结算单内递增行序号',
        example: '1042',
      },
      {
        name: 'order_id',
        dataType: 'VARCHAR(64)',
        isFk: true,
        nullable: true,
        sensitivity: 'L2 内部',
        description: '关联业务订单号（店铺级广告/月租费用可为空）',
        example: 'AMZ-202601-8801',
      },
      {
        name: 'fee_category',
        dataType: 'VARCHAR(32)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '标准财务费用科目（COMMISSION / ADS / REFUND / DSV_CLAIM）',
        example: 'REFUND',
      },
      {
        name: 'settled_amount_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L3 敏感脱敏',
        isMoneyField: true,
        description: '结算行净金额（USD，严格使用定点数）',
        example: '-30.00',
      },
      {
        name: 'payout_account_mask',
        dataType: 'VARCHAR(32)',
        nullable: false,
        sensitivity: 'L3 敏感脱敏',
        description: '脱敏后的收款银行账号（仅保留尾号 4 位）',
        example: 'PINGPONG-****-8821',
      },
      {
        name: 'payout_date',
        dataType: 'DATE',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '平台实际打款日期',
        example: '2026-02-10',
      },
    ],
  },
  {
    id: 'dws_order_sku_finance',
    tableName: 'dws_order_sku_finance',
    cnName: '订单 SKU 财务聚合宽表',
    layer: 'DWS',
    domain: '业财核算域',
    grain: '1 笔订单 × 1 个内部标准 SKU 的完整财税汇总',
    primaryKey: '(order_id, sku)',
    updateStrategy: '按账期月分区先删后插（先聚合再 Join 重跑幂等）',
    updateMode: '按月分区先删后插',
    sensitivity: 'L3 敏感脱敏',
    rowEstimate: '186,420 行 / 月',
    owner: '数据架构 · 陈工',
    antiInflationRule:
      '强制执行「先按 (order_id, sku) 预聚合包裹/退款/结算，再 1:1 Left Join 订单主表」，行数与 dwd_order_item 严格 1:1 相等。',
    columns: [
      {
        name: 'order_id',
        dataType: 'VARCHAR(64)',
        isPk: true,
        nullable: false,
        sensitivity: 'L2 内部',
        description: '业务订单号',
        example: 'AMZ-202601-8801',
      },
      {
        name: 'sku',
        dataType: 'VARCHAR(32)',
        isPk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '内部标准 SKU',
        example: 'BS-DESK-001',
      },
      {
        name: 'net_sales_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '剔税且扣减退款后的净销售额（USD）',
        example: '170.00',
      },
      {
        name: 'cogs_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L3 敏感脱敏',
        isMoneyField: true,
        description: '按月度加权采购底价折算的货品成本（USD）',
        example: '58.40',
      },
      {
        name: 'normal_last_mile_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '预聚合后的正常拆箱尾程运费总额（如 A+B 两箱合计）',
        example: '45.00',
      },
      {
        name: 'aftersale_reship_cost_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '预聚合后的售后免费补发运费与配件成本（如 PKG-8801-D）',
        example: '25.00',
      },
      {
        name: 'platform_commission_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L2 内部',
        isMoneyField: true,
        description: '预聚合后的平台佣金与交易费（USD）',
        example: '30.00',
      },
      {
        name: 'package_cnt',
        dataType: 'INTEGER',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '关联包裹总数（供校验拆箱与补发情况，不参与金额相乘）',
        example: '3',
      },
    ],
  },
  {
    id: 'ads_sku_profit_monthly',
    tableName: 'ads_sku_profit_monthly',
    cnName: '月度 SKU 利润明细表',
    layer: 'ADS',
    domain: '经营分析域',
    grain: '1 个统计月 × 1 个渠道 × 1 个内部标准 SKU',
    primaryKey: '(stat_month, channel_code, sku)',
    updateStrategy: '按月分区先删后插（财务关账审批后只读锁定）',
    updateMode: '按月分区先删后插',
    sensitivity: 'L1 公开',
    rowEstimate: '1,240 行 / 月',
    owner: '财务 BP · 林主管',
    antiInflationRule:
      '汇总自 dws_order_sku_finance 与 dws_channel_freight_cbm，输出双币种（USD / RMB，固定汇率 7.20），并强制通过月度利润勾稽校验。',
    columns: [
      {
        name: 'stat_month',
        dataType: 'CHAR(7)',
        isPk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '统计账期月份（YYYY-MM）',
        example: '2026-02',
      },
      {
        name: 'channel_code',
        dataType: 'VARCHAR(32)',
        isPk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '细分渠道编码（AMAZON_US / WAYFAIR_DSV / WALMART_DI）',
        example: 'AMAZON_US',
      },
      {
        name: 'sku',
        dataType: 'VARCHAR(32)',
        isPk: true,
        nullable: false,
        sensitivity: 'L1 公开',
        description: '内部标准 SKU',
        example: 'BS-DESK-001',
      },
      {
        name: 'net_sales_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L1 公开',
        isMoneyField: true,
        description: '月度净销售额（剔税口径，USD）',
        example: '142800.00',
      },
      {
        name: 'first_mile_cbm_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L1 公开',
        isMoneyField: true,
        description: '按 CBM 体积分摊的月度头程海运与关税成本（USD）',
        example: '11850.00',
      },
      {
        name: 'net_profit_usd',
        dataType: 'NUMERIC(14,2)',
        nullable: false,
        sensitivity: 'L1 公开',
        isMoneyField: true,
        description: 'SKU 最终净利润（USD，遵循口径 v2.4）',
        example: '23410.50',
      },
      {
        name: 'net_margin_rate',
        dataType: 'NUMERIC(10,4)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: 'SKU 净利率（net_profit_usd / net_sales_usd）',
        example: '0.1639',
      },
      {
        name: 'spec_version',
        dataType: 'VARCHAR(16)',
        nullable: false,
        sensitivity: 'L1 公开',
        description: '核算所依据的指标口径版本号',
        example: 'v2.4',
      },
    ],
  },
]

export const METRIC_SPECS: MetricSpecItem[] = [
  {
    id: 'metric_net_sales',
    metricId: 'metric_net_sales',
    code: 'FIN-M01',
    name: '期间净销售额',
    aliases: ['净销售额', '剔税净销售额', '当期净销售额', 'Net Sales'],
    shortDefinition:
      '本期已确认的剔税商品成交额减未包含的优惠，加带符号的当期退款调整（跨月退款计入退款发生当期，不与平台净打款混淆）。',
    summaryFormula: '本期剔税成交额 − 未扣优惠 + 当期带符号退款调整',
    domain: '收入与销售',
    owner: '林主管（财务 BP）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 个统计期 × 1 个店铺/渠道 × 1 个内部标准 SKU',
    channels: ['3P', 'DTC', 'DSV', 'DI'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone:
      '成交按 order_date，退款调整按 refund_success_date（统一 UTC-8 店铺日切）',
    formula:
      '期间净销售额 = 本期已确认剔税商品成交额 − 未包含的促销优惠 + 本期带符号退款调整（负值冲减）',
    businessRule:
      '财务经营报表按事件发生当期归集净销售额：美国各州销售税（Sales Tax）与欧洲 VAT 属于平台代收代缴价外税，严禁计入；已从成交额扣减的站内优惠不可重复扣减。跨月部分退款在退款成功月对当期净销售额产生负向调整，如需回查原单全周期表现请切换至「订单累计净销售额 (metric_order_cum_net_sales)」。严禁将平台结算净打款（已扣佣金/广告/尾程）混作净销售额。',
    includes: [
      '本期已确认成交的不含税商品金额（3P/DTC 零售价、DSV PO 供货价、DI FOB 合同额）',
      '本期退款成功的部分退款/全额退货调整额（带负号冲减，含不退货折让）',
      '未在成交额中预先扣减的立减券/满减促销折扣',
    ],
    excludes: [
      '价外销售税（Sales Tax / VAT，如 AMZ-202601-8801 的 USD 24）',
      '已在成交额中预先扣减的优惠（防止重复扣减）',
      '平台佣金、尾程代扣、广告扣费及平台结算净打款（如 USD 225 属资金结算口径）',
      '仅处于退款申请中、尚未成功的在途退款',
    ],
    nullZeroRoundingRule:
      '无成交且无退款期间返回 0.00；无退款期退款调整项记 0.00；数据库严格使用 NUMERIC(14,2) 保留两位小数，半数进一（HALF_UP）。',
    currencyRule:
      '按原币种分列核算；折算 RMB 时展示原币金额、统一记账汇率（2026-02：1 USD = 7.20 RMB）及来源（财务月度固定汇率表）。',
    sampleCase:
      'AMZ-202601-8801：1 月当期确认 USD 300（价外税 24 已剔除）；2 月 4 日发生部分退款 REF-202602-104，2 月当期净销售额影响为 -30 USD（本订单对当期的影响）；切到订单累计视角为 USD 270，绝不显示平台净打款 USD 225。',
    perspectives: [
      {
        id: 'period_feb',
        label: '2 月当期视角（本订单对当期的影响）',
        caseRef: 'AMZ-202601-8801 / REF-202602-104',
        expression: '2 月当期成交 USD 0.00 + 2 月退款调整 (-USD 30.00) = -USD 30.00',
        result: '-USD 30.00（本订单对 2 月当期净销售额的影响）',
        note: '原订单成交已归属 2026-01（USD 300），2026-02-04 退款仅冲减 2 月当期；价外税 USD 24 不参与；绝不显示平台净打款 USD 225。',
      },
      {
        id: 'order_cum',
        label: '订单累计视角（全周期）',
        caseRef: 'AMZ-202601-8801',
        expression: '1 月成交 USD 300.00 + 2 月退款 (-USD 30.00) = USD 270.00',
        result: 'USD 270.00（全生命周期订单累计净销售额）',
        note: '用于运营回查原单真实净额（对应独立指标 metric_order_cum_net_sales），与平台净打款 USD 225 严格区分。',
      },
      {
        id: 'no_refund',
        label: '无退款正常单（边界样例）',
        caseRef: 'AMZ-202602-9015',
        expression: '2 月剔税成交 USD 220.00 − 未扣优惠 USD 20.00 + 退款调整 USD 0.00 = USD 200.00',
        result: 'USD 200.00',
        note: '无退款时退款调整项显式为 0.00，已扣优惠不再重复扣减。',
      },
    ],
    sourceFields: [
      {
        table: 'dwd_order_item',
        field: 'gross_sales_usd',
        description: '剔除价外销售税后的商品成交额（NUMERIC(14,2)）',
      },
      {
        table: 'dwd_refund',
        field: 'refund_amount_usd',
        description: '按退款成功日归集的带符号退款金额（负数）',
      },
      {
        table: 'dws_order_sku_finance',
        field: 'net_sales_usd',
        description: '按 (order_id, sku) 预聚合后的净销售额，防拆箱膨胀',
      },
    ],
    usedPages: [
      { label: '经营总览 Overview', route: '/' },
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 正式拆分「期间净销售额」与「订单累计净销售额」，明确跨月部分退款（return_qty = 0）在当期以负值冲减净销售额，不再计入营业外支出。',
    lastVerifiedDate: '2026-02-18',
    signOffs: [
      {
        department: '运营',
        owner: '张涛（Amazon 运营）',
        status: '已签字',
        signedAt: '2026-02-17',
        comment: '同意财务报表按期间归集，运营回查原单通过独立指标 metric_order_cum_net_sales 查看 270。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '已签字',
        signedAt: '2026-02-17',
        comment: '确认拆箱多包裹经预聚合不放大净销售额。',
      },
      {
        department: '财务',
        owner: '林主管（财务 BP）',
        status: '已签字',
        signedAt: '2026-02-18',
        comment: '确认剔除价外税、跨月退款当期冲减，并与平台净打款口径隔离。',
      },
    ],
    revisionDiff: {
      previousVersion: 'v2.3',
      previousFormula:
        '净销售额 = 商品成交额(不含价外税) − 促销折扣（部分退款不退货单独计入营业外支出）',
      previousExampleResult:
        'AMZ-202601-8801：2 月净销售额影响 USD 0.00，退款 $30 另列营业外支出',
      newVersion: 'v2.4',
      newFormula:
        '期间净销售额 = 本期已确认剔税商品成交额 − 未包含优惠 + 本期带符号退款调整',
      newExampleResult:
        'AMZ-202601-8801：2 月当期净销售额影响 -USD 30.00（订单累计 USD 270.00）',
      diffSummary:
        '将不退货折让退款（REF-202602-104）统一纳入净销售额冲减项，消除毛利率虚高并与期间经营利润严格钩稽。',
    },
    isManagementCaliber: true,
  },
  {
    id: 'metric_order_cum_net_sales',
    metricId: 'metric_order_cum_net_sales',
    code: 'FIN-M01B',
    name: '订单累计净销售额',
    aliases: ['全周期净销售额', '原单累计净销售额', 'Order Cumulative Net Sales'],
    shortDefinition:
      '按原订单下单归属汇总该订单截至当前的全生命周期剔税净销售额（原单成交额加全部历史退款调整），专用于运营回查原单表现。',
    summaryFormula: '原单剔税成交额 − 未扣优惠 + 该单累计退款调整',
    domain: '收入与销售',
    owner: '张涛（Amazon 运营）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 笔原订单 × 1 个内部标准 SKU（全生命周期累计）',
    channels: ['3P', 'DTC', 'DSV'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone:
      '按原订单 order_date 归属，累计截至查询日的全部已成功退款（UTC-8）',
    formula:
      '订单累计净销售额 = 原订单剔税商品成交额 − 未包含的促销优惠 + Σ(关联该原单的全部已成功退款调整)',
    businessRule:
      '与「期间净销售额 (metric_net_sales)」通过独立 metricId 严格隔离，杜绝同名同版本在不同页面悄悄使用不同归属期。运营分析单品/单笔订单全生命周期真实净额时使用本指标；财务月度损益表必须使用期间净销售额。本指标同样剔除价外税且不等于平台净打款。',
    includes: [
      '原订单剔除价外税后的商品成交额',
      '回溯绑定至该 order_id 的全部已成功部分退款与全额退货（含跨月退款）',
    ],
    excludes: [
      '价外销售税（如 USD 24）',
      '平台佣金、尾程代扣、广告扣费及平台净打款金额（如 USD 225）',
      '未成功的退款申请单',
    ],
    nullZeroRoundingRule:
      '无退款订单累计净销售额等于原单剔税成交额；金额保留两位小数 NUMERIC(14,2)，HALF_UP。',
    currencyRule: '原币种核算，折算 RMB 遵循订单归属月固定记账汇率（2026-02：7.20）。',
    sampleCase:
      'AMZ-202601-8801：1 月下单成交 USD 300，2 月 4 日发生部分退款 REF-202602-104 (-USD 30)，订单累计净销售额 = 300 + (-30) = USD 270.00（与平台净打款 USD 225 无关）。',
    perspectives: [
      {
        id: 'cum_view',
        label: '订单累计视角（默认）',
        caseRef: 'AMZ-202601-8801',
        expression: '1 月成交 USD 300.00 + 2 月跨月退款 (-USD 30.00) = USD 270.00',
        result: 'USD 270.00',
        note: '运营回查原单全生命周期净额，不包含价外税 USD 24，也不混淆平台净打款 USD 225。',
      },
      {
        id: 'compare_period',
        label: '对照：2 月期间净销售额视角',
        caseRef: 'REF-202602-104',
        expression: '2 月当期影响 = -USD 30.00（详见 metric_net_sales）',
        result: '-USD 30.00（仅反映 2 月当期损益影响）',
        note: '跨月退款在财务月报中归属 2 月当期，两个指标独立编码不混用。',
      },
    ],
    sourceFields: [
      {
        table: 'dwd_order_item',
        field: 'gross_sales_usd',
        description: '原单剔税商品成交额',
      },
      {
        table: 'dwd_refund',
        field: 'order_id / refund_amount_usd',
        description: '按原单号 order_id 汇总全周期已成功退款',
      },
      {
        table: 'dws_order_sku_finance',
        field: 'net_sales_usd',
        description: '订单 SKU 财务聚合宽表全生命周期净销售额',
      },
    ],
    usedPages: [
      { label: 'SKU 利润表（订单下钻）', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 新增独立指标 ID，满足运营回查原订单全周期净额诉求，与财务期间净销售额明确分立。',
    lastVerifiedDate: '2026-02-18',
    signOffs: [
      {
        department: '运营',
        owner: '张涛（Amazon 运营）',
        status: '已签字',
        signedAt: '2026-02-17',
        comment: '解决单品复盘时跨月退款难以回溯原单的痛点。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '不适用',
        comment: '纯销售归属视角，供应链无需审批。',
      },
      {
        department: '财务',
        owner: '林主管（财务 BP）',
        status: '已签字',
        signedAt: '2026-02-18',
        comment: '同意独立编码展示，严禁直接替代月度利润表中的期间净销售额。',
      },
    ],
    isManagementCaliber: true,
  },
  {
    id: 'metric_available_inventory',
    metricId: 'metric_available_inventory',
    code: 'SCM-M01',
    name: '可售库存',
    aliases: ['可承诺库存', 'ATS 库存', 'Available Inventory'],
    shortDefinition:
      '指定仓库及快照时点可对外承诺发货的件数（实物库存减互斥的锁定、残次与安全库存），在途不计，跨日快照不可相加。',
    summaryFormula: '实物库存 − 订单锁定 − 残次品 − 安全库存（在途不计）',
    domain: '库存与履约',
    owner: '刘强（履约计划）',
    approvalStatus: '已生效',
    unit: '件',
    grain: '1 个快照时点 × 1 个海外仓 × 1 个内部标准 SKU',
    channels: ['3P', 'DSV', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone:
      'snapshot_date / snapshot_ts（每日 23:59 UTC-8 仓库日切快照）',
    formula:
      '可售库存 = MAX(0, 实物在库件数 − 已锁定待发件数 − 残次不可售件数 − 安全库存阈值件数)',
    businessRule:
      '本指标为时点存量指标（Semi-Additive），示例中各扣减项（锁定、残次、安全库存）彼此互斥、不重复扣减。国内待发与海上在途库存不得计入可售库存；跨天汇总时严禁对同一仓库连续多天的日快照直接 SUM 相加，应取区间期末最新快照或日均快照。',
    includes: [
      '指定海外仓 WMS 已上架的良品实物库存件数',
      '互斥扣减项：已分配订单锁定件数、质检残次/破损隔离件数、渠道预设安全库存件数',
    ],
    excludes: [
      '国内待发、海运在途及清关中库存（单独在「在途库存」展示）',
      '已出库但未签收包裹',
      'DI 整柜直采国内工厂备货（不进入海外仓可售池）',
    ],
    nullZeroRoundingRule:
      '结果为整数件；当扣减后小于 0 时按 0 展示（同时标示“触发安全水位预警”）；缺失快照时显示“暂无快照”而非 0。',
    sampleCase:
      '美西仓 BS-DESK-001（2026-02-20 快照）：实物 100 − 锁定 12 − 残次 3 − 安全库存 5 = 80 件；海上在途 240 件不计入；若选 2 月 19 日（82 件）与 2 月 20 日（80 件）两天区间，展示期末 80 件，严禁相加为 162 件。',
    perspectives: [
      {
        id: 'single_snapshot',
        label: '单日时点快照（标准算例）',
        caseRef: 'US-WEST-WH01 × BS-DESK-001 (2026-02-20)',
        expression: '实物 100 − 锁定 12 − 残次 3 − 安全库存 5 = 80 件',
        result: '80 件（海上在途 240 件不计）',
        note: '各扣减项在 WMS 库位状态中严格互斥，不会把已锁定订单再次计为残次。',
      },
      {
        id: 'multi_day_guard',
        label: '跨日汇总防相加（边界样例）',
        caseRef: 'US-WEST-WH01 × BS-DESK-001 (02-19 ~ 02-20)',
        expression: '期末快照取 LAST_VALUE(02-20) = 80 件（禁止 82 + 80 = 162）',
        result: '80 件（区间期末可售）',
        note: '库存为时点存量指标，同一仓连续两天快照绝对不能相加。',
      },
    ],
    sourceFields: [
      {
        table: 'dws_inventory_transit_daily',
        field: 'on_hand_qty / locked_qty / damaged_qty / safety_stock_qty',
        description: '海外仓日快照实物、锁定、残次及安全库存字段',
      },
      {
        table: 'ods_wms_shipment_raw',
        field: 'warehouse_code / sku',
        description: 'WMS 原始库位状态与出库回执',
      },
    ],
    usedPages: [
      { label: '现金流与库存预测', route: '/analytics/cashflow' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 明确锁定、残次与安全库存互斥口径，并在语义层强制配置跨日聚合规则为期末取值（LAST_VALUE）。',
    lastVerifiedDate: '2026-02-19',
    signOffs: [
      {
        department: '运营',
        owner: '张涛（Amazon 运营）',
        status: '不适用',
        comment: '由仓储与供应链主导确认，运营侧按此口径控断货。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '已签字',
        signedAt: '2026-02-19',
        comment: '确认海外仓 WMS 扣减项互斥且排除海上在途件数。',
      },
      {
        department: '财务',
        owner: '周敏（成本会计）',
        status: '已签字',
        signedAt: '2026-02-19',
        comment: '确认与存货跌价及呆滞库龄核算底表一致。',
      },
    ],
  },
  {
    id: 'metric_refund_amount',
    metricId: 'metric_refund_amount',
    code: 'FIN-M07',
    name: '退款金额',
    aliases: ['已成功退款金额', '售后退款额', 'Refund Amount'],
    shortDefinition:
      '按退款成功日累计的退款绝对金额（对外展示正数），进入净销售额计算时带负号冲减；未退货时退回件数为 0，结算扣款不重复计次。',
    summaryFormula: 'Σ |已成功退款额|（按退款成功日；冲销售取负号）',
    domain: '售后与退款',
    owner: '周敏（成本会计）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 笔已成功退款事件 × 1 个内部标准 SKU',
    channels: ['3P', 'DTC', 'DSV'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone: 'refund_success_date（退款成功自然日，UTC-8）',
    formula:
      '退款金额（展示值）= Σ |已成功退款金额|；对应销售调整额 = −退款金额',
    businessRule:
      '退款看板与售后报表对外统一展示为正数绝对金额，便于直观评估售后规模；在利润表与净销售额公式中自动转为负号冲减收入。对于大件家具常见的「部分退款不退货（折让）」场景，实际退回入库件数 return_qty 记为 0。仅统计退款成功事件：买家申请中未完结的不计，平台结算单回款时的退款抵扣行不再重复计入第二次。',
    includes: [
      '已退款成功的 3P/DTC 部分退款不退货（PARTIAL_NO_RETURN）',
      '已退款成功的全额退货退款（FULL_RETURN）',
      '已确认的商超退货折让金额',
    ],
    excludes: [
      '买家已申请但尚未退款成功的在途工单',
      '平台结算单（Settlement）中对同一笔退款的打款扣减行（防重复计数）',
      '售后免费补发配件的运费与配件成本（归入 metric_reship_aftersale）',
    ],
    nullZeroRoundingRule:
      '无退款期间返回 0.00（不可返回 NULL）；保留两位小数 NUMERIC(14,2)，HALF_UP。',
    currencyRule: '按退款原币种累计，换算 RMB 时使用退款成功月固定汇率（2026-02：7.20）。',
    sampleCase:
      'REF-202602-104（2026-02-04，关联原单 AMZ-202601-8801）：对外展示退款金额 USD 30.00，对 2 月净销售额的调整为 -USD 30.00，未退货故退回件数 = 0；2 月 10 日结算单 SET-AMZ-202602-01 扣款 -$30 仅作资金核销，不重复计一次退款。',
    perspectives: [
      {
        id: 'partial_no_return',
        label: '跨月部分退款不退货（标准算例）',
        caseRef: 'REF-202602-104 (2026-02-04)',
        expression: '对外展示 |−30.00| = USD 30.00；销售调整 = −USD 30.00；退回件数 = 0',
        result: '对外 USD 30.00（销售调整 -30.00）',
        note: '2026-02-10 结算单 SET-AMZ-202602-01 中的 -$30 扣款不再重复计入退款金额。',
      },
      {
        id: 'no_refund_period',
        label: '无退款期间（边界样例）',
        caseRef: 'BS-SHELF-004 (2026-02)',
        expression: '本期成功退款事件数 0 → 退款金额 = USD 0.00',
        result: 'USD 0.00',
        note: '申请中未成功退款不计入，确保金额准确。',
      },
    ],
    sourceFields: [
      {
        table: 'dwd_refund',
        field: 'refund_amount_usd / return_qty / event_date',
        description: '退款明细金额、退回件数与退款成功日期（2026-02-04）',
      },
      {
        table: 'ods_platform_settlement_raw',
        field: 'raw_payload',
        description: '平台原始退款回执报文（与结算扣款行通过 refund_id 去重）',
      },
    ],
    usedPages: [
      { label: '业财对账差异台账', route: '/reconciliation' },
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 统一对外展示绝对值与销售调整符号说明，明确 REF-202602-104 发生日为 2026-02-04（与 02-03 补发事件区分）。',
    lastVerifiedDate: '2026-02-20',
    signOffs: [
      {
        department: '运营',
        owner: '张涛（Amazon 运营）',
        status: '已签字',
        signedAt: '2026-02-19',
        comment: '售后与运营统一按退款成功日看绝对金额，清晰标注退回件数为 0。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '不适用',
        comment: '仅不退货折让不涉及入库，全额退货入库由 WMS 单独回传。',
      },
      {
        department: '财务',
        owner: '周敏（成本会计）',
        status: '已签字',
        signedAt: '2026-02-20',
        comment: '确认结算单扣款行仅做资金核销，不重复计入退款指标。',
      },
    ],
  },
  {
    id: 'metric_sku_net_profit',
    metricId: 'metric_sku_net_profit',
    code: 'FIN-M02',
    name: 'SKU 贡献利润（经营口径净利润）',
    aliases: ['SKU 净利润', '贡献利润', 'SKU Net Profit', 'Contribution Profit'],
    shortDefinition:
      '【经营口径】从净销售额依次扣减采购、头程 CBM、尾程、佣金、广告和售后等已归属费用；退款已冲销售不再重复扣，未分摊费用单独说明。',
    summaryFormula:
      '净销售额 − 采购 − 头程 − 尾程 − 佣金 − 广告 − 售后（经营口径）',
    domain: '利润与成本',
    owner: '林主管（财务 BP）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 个统计月 × 1 个渠道站点 × 1 个内部标准 SKU',
    channels: ['3P', 'DSV', 'DI', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone: 'stat_month（自然月账期，UTC-8）',
    formula:
      'SKU 贡献利润（经营口径）= 净销售额 − 采购成本 − 头程 CBM 分摊 − 尾程运费 − 平台佣金/折让 − 站内广告 − 售后补发与索赔（− 已发布海外仓租分摊）',
    businessRule:
      '明确标注为「经营口径」，用于渠道/单品盈利评估，不替代法定会计准则净利润。依据渠道模式自动置零不适用项（如 DI FOB 无海外仓尾程与站内广告）。退款已在净销售额中冲减，严禁在售后成本中重复扣减。未分摊的公共费用（如待发布的海外仓租批次、总部管理/研发/融资费用及所得税）须在页面明确标注。',
    includes: [
      '剔税并已冲减退款的净销售额',
      '月度加权采购底价（COGS）与按 CBM 分摊的头程海运关税',
      '已归属的平台佣金/商超折让、海外仓尾程运费、站内/站外广告分摊',
      '售后免费补发运费及配件领料成本、DSV 破损索赔',
    ],
    excludes: [
      '退款金额（已在净销售额中冲减，不再重复扣减）',
      '尚未发布生效的待分摊公共费用（如未发布仓租草稿）',
      '总部行政管理费、财务融资费用及企业所得税（经营口径不摊至 SKU）',
    ],
    nullZeroRoundingRule:
      '销量或净销售额为 0 时，单件贡献与贡献率显示“—”，不输出 Infinity 或 NaN；金额保留两位小数 NUMERIC(14,2)，贡献率保留两位小数。',
    currencyRule:
      '原币种 USD 核算；切换 RMB 展示时统一按 2026-02 记账汇率 1 USD = 7.20 RMB 折算。',
    sampleCase:
      '独立试算样例（经营口径）：净销售额 USD 170 − 采购 80 − 头程 10 − 尾程 15 − 佣金 30 − 广告 5 − 售后补发 25 = USD 5.00（退款已冲减销售，不再重复扣减；未分摊仓租与总部费用另行说明）。',
    perspectives: [
      {
        id: 'standalone_calc',
        label: '独立试算样例（经营口径）',
        caseRef: 'BS-DESK-001 单单试算',
        expression: 'USD 170 − 80(采购) − 10(头程) − 15(尾程) − 30(佣金) − 5(广告) − 25(售后) = USD 5.00',
        result: 'USD 5.00（贡献率 2.94%）',
        note: '退款 USD 30 已在净销售额（200 − 30 = 170）中冲减，不再重复扣；未分摊费用（总部管理/未发布仓租）已排除并说明。',
      },
      {
        id: 'di_channel',
        label: 'DI 渠道不适用项置零样例',
        caseRef: 'WMT-DI-202602-007',
        expression: 'FOB 净额 − 采购 − 商超返利（尾程 = 0，站内广告 = 0，海外仓租 = 不适用）',
        result: '单件贡献 USD 28.65',
        note: 'DI 整柜离港自提，不发生海外仓尾程、广告及仓租。',
      },
    ],
    sourceFields: [
      {
        table: 'ads_sku_profit_monthly',
        field: 'net_profit_usd / net_margin_rate',
        description: '月度 SKU 利润明细表输出净利润与净利率',
      },
      {
        table: 'dws_order_sku_finance',
        field: 'net_sales_usd / cogs_usd / normal_last_mile_usd / aftersale_reship_cost_usd',
        description: '按 (order_id, sku) 预聚合的财务宽表底座',
      },
      {
        table: 'dws_channel_freight_cbm',
        field: 'first_mile_cbm_usd',
        description: '按体积 CBM 分摊的头程费用',
      },
    ],
    usedPages: [
      { label: '经营总览 Overview', route: '/' },
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 正式标注「经营口径」，将售后补发配件成本与 DSV 破损索赔纳入扣减项，并明确未发布仓租不影响已生效利润。',
    lastVerifiedDate: '2026-02-20',
    signOffs: [
      {
        department: '运营',
        owner: '张涛（Amazon 运营）',
        status: '已签字',
        signedAt: '2026-02-19',
        comment: '认同经营口径剔除总部费用，便于客观对比各渠道单品贡献。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '已签字',
        signedAt: '2026-02-19',
        comment: '确认头程按 CBM 分摊且售后补发单列。',
      },
      {
        department: '财务',
        owner: '林主管（财务 BP）',
        status: '已签字',
        signedAt: '2026-02-20',
        comment: '确认退款不重复扣减，且在页面显式声明未分摊公共费用范围。',
      },
    ],
    revisionDiff: {
      previousVersion: 'v2.3',
      previousFormula:
        'SKU 净利润 = 净销售额 − 采购 − 头程 − 尾程 − 佣金 − 广告（补发配件与 DSV 索赔未归集至 SKU）',
      previousExampleResult: '同单试算：USD 170 − 80 − 10 − 15 − 30 − 5 = USD 30.00',
      newVersion: 'v2.4',
      newFormula:
        'SKU 贡献利润（经营口径）= 净销售额 − 采购 − 头程 − 尾程 − 佣金 − 广告 − 售后补发与索赔',
      newExampleResult: '同单试算：USD 170 − 80 − 10 − 15 − 30 − 5 − 25 = USD 5.00',
      diffSummary:
        '纳入售后免费补发与 DSV 破损索赔（-USD 25），真实反映大件家具破损补发对单品盈利的侵蚀。',
    },
    isManagementCaliber: true,
  },
  {
    id: 'metric_biz_match_rate',
    metricId: 'metric_biz_match_rate',
    code: 'REC-M01',
    name: '业务对平率',
    aliases: ['业财对平率', '对账匹配率', 'Business Match Rate'],
    shortDefinition:
      '已完成核对且金额对平的业务事件数 ÷ 已完成核对的业务事件数；待取数事件不计入分母，分母为 0 显示“暂无可核对数据”。',
    summaryFormula: '已核对且对平事件数 ÷ 已完成核对事件数 × 100%',
    domain: '财务对账',
    owner: '周敏（成本会计）',
    approvalStatus: '已生效',
    unit: '%',
    grain: '1 个对账账期 × 1 个渠道/全渠道汇总',
    channels: ['3P', 'DSV', 'DI', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone: 'reconcile_date（对账批次执行日，UTC-8）',
    formula:
      '业务对平率 = 已完成核对且对平的事件数 ÷ 已完成核对的事件数 × 100%（其中：已完成核对 = 总事件数 − 待取数事件数）',
    businessRule:
      '衡量业财流水自动化勾稽质量。尚在等待平台账单或接口重跑的「待取数」事件（如 Wayfair CSV 解析阻断挂起件）必须从分母剔除，避免把采集延迟误判为账务差异。当已完成核对事件数（分母）为 0 时，页面必须展示“暂无可核对数据”，不得显示 0%、100% 或 NaN。',
    includes: [
      '分子：已完成自动/人工核对且差异在容差内（≤ $0.01）的业务事件数',
      '分母：已完成核对的全部业务事件数（对平 + 存在差异/挂账待处理）',
    ],
    excludes: [
      '尚未完成数据拉取或因上游 Job 失败处于「待取数」状态的事件',
      '已作废的测试单据',
    ],
    nullZeroRoundingRule:
      '分母 = 0 时固定显示“暂无可核对数据”；正常计算结果保留两位小数（如 97.96%），HALF_UP。',
    sampleCase:
      '2026-02 批次共 100 条对账事件：其中 2 条因渠道账单延迟处于「待取数」不入分母，98 条已完成核对，96 条对平 → 96 ÷ 98 = 97.96%。',
    perspectives: [
      {
        id: 'normal_recon',
        label: '常规核对批次（标准算例）',
        caseRef: 'RECON-202602-BATCH01',
        expression: '总计 100 条 − 待取数 2 条 = 98 条已核对；96 ÷ 98 × 100% = 97.96%',
        result: '97.96%',
        note: '2 条待取数剔除分母；2 条差异单（跨月退款时间差、DSV 破损索赔）保留在分母中拉低对平率以便财务跟进。',
      },
      {
        id: 'zero_denominator',
        label: '分母为零（边界样例）',
        caseRef: 'RECON-202603-INIT',
        expression: '总计 12 条，全部 12 条待取数 → 已核对分母 = 0',
        result: '暂无可核对数据',
        note: '严禁输出 0.00% 或 NaN，避免误报严重对账失败。',
      },
    ],
    sourceFields: [
      {
        table: 'ads_recon_diff_ledger',
        field: 'recon_status / diff_amount_usd',
        description: '对账差异台账状态枚举（MATCHED / DIFF / PENDING_FETCH）',
      },
      {
        table: 'dwd_settlement_line',
        field: 'settled_amount_usd',
        description: '平台实结费用明细行',
      },
    ],
    usedPages: [
      { label: '业财对账差异台账', route: '/reconciliation' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 将「待取数」事件明确移出分母，并统一分母为零时的空态展示文案“暂无可核对数据”。',
    lastVerifiedDate: '2026-02-20',
    signOffs: [
      {
        department: '运营',
        owner: '王蕾（多渠道运营）',
        status: '不适用',
        comment: '财务内部对账质量指标，运营侧只读参考。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '不适用',
        comment: '财务对账指标，供应链无需签字。',
      },
      {
        department: '财务',
        owner: '周敏（成本会计）',
        status: '已签字',
        signedAt: '2026-02-20',
        comment: '确认待取数不拉低对平率，分母为 0 显示“暂无可核对数据”。',
      },
    ],
  },
  {
    id: 'metric_cbm_freight',
    metricId: 'metric_cbm_freight',
    code: 'FIN-M03',
    name: '头程 CBM 分摊',
    aliases: ['海运头程分摊', '体积分摊头程', 'First-Mile CBM Freight'],
    shortDefinition:
      '整柜海运及清关关税总额按 ERP 标准单件体积（CBM）× 发货件数占比分摊至各 SKU，DI FOB 离港自提单据自动排除。',
    summaryFormula: '整柜海运关税总额 × (单件 CBM × 件数 ÷ 同柜总 CBM)',
    domain: '利润与成本',
    owner: '刘强（履约计划）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 个统计月 × 1 个渠道 × 1 个内部标准 SKU',
    channels: ['3P', 'DSV', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone: 'etd_month / stat_month（开船/入仓分摊月，UTC-8）',
    formula:
      'SKU 头程分摊 = 整柜海运及清关关税总额 × (单件 CBM × 发货件数 ÷ 同柜总 CBM)',
    businessRule:
      '家具类目属于典型抛货，统一以 ERP 维护的标准单件 CBM 体积权重分摊，不再按重量或件数平均分摊，消除大件电视柜（0.24 CBM）与书架（0.09 CBM）间的成本扭曲。DI 模式采用 FOB 离港交货，头程固定为 0（不适用）。',
    includes: [
      '整柜海运费、起运港杂费、目的港清关与关税总额',
      'ERP BOM 维护的内部标准 SKU 单件体积（NUMERIC(10,4)）',
    ],
    excludes: [
      'DI FOB 整柜离港自提订单（买方承担海运）',
      '海外仓至终端买家的尾程派送运费',
    ],
    nullZeroRoundingRule:
      '同柜总 CBM 为 0 时拦截报错不发布；分摊单件 CBM 保留 4 位小数，分摊金额保留 2 位小数 NUMERIC(14,2)，尾差归入同柜最大体积 SKU。',
    currencyRule: '原币 USD 核算，折算 RMB 遵循当月固定汇率 7.20。',
    sampleCase:
      'BS-TV-003 (0.24 CBM) 单位头程分摊权重为 BS-SHELF-004 (0.09 CBM) 的 2.67 倍；BS-DESK-001 按 0.18 CBM 精确分摊；WMT-DI-202602-007 头程为 USD 0.00。',
    perspectives: [
      {
        id: 'cbm_ratio',
        label: '体积权重分摊（标准算例）',
        caseRef: 'BS-TV-003 vs BS-SHELF-004',
        expression: '0.24 CBM ÷ 0.09 CBM = 2.67 倍分摊权重',
        result: 'BS-DESK-001 (0.18 CBM) 精准按体积分摊',
        note: '消除按件均摊导致的轻抛大件成本低估。',
      },
      {
        id: 'di_excluded',
        label: 'DI 模式排除（边界样例）',
        caseRef: 'WMT-DI-202602-007',
        expression: 'FOB 离港交货 → 头程分摊 = USD 0.00（不适用）',
        result: 'USD 0.00（不适用）',
        note: '防止将海运公共费用错摊到 B2B FOB 整柜订单。',
      },
    ],
    sourceFields: [
      {
        table: 'dws_channel_freight_cbm',
        field: 'first_mile_cbm_usd',
        description: '头程海运 CBM 分摊宽表输出',
      },
      {
        table: 'dwd_order_item',
        field: 'unit_cbm',
        description: 'ERP 同步的单件标准体积（立方米）',
      },
    ],
    usedPages: [
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'WMT-DI-202602-007',
    changeLog:
      'v2.4 固化 ERP BOM 单件 CBM 作为唯一分摊基数，并保留 4 位小数精度 NUMERIC(10,4)。',
    lastVerifiedDate: '2026-02-15',
    signOffs: [
      {
        department: '运营',
        owner: '王蕾（多渠道运营）',
        status: '已签字',
        signedAt: '2026-02-14',
        comment: '认同按 CBM 分摊，大件电视柜定价更贴近真实成本。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '已签字',
        signedAt: '2026-02-15',
        comment: '已核验 ERP 主数据全部主力 SKU 体积精度。',
      },
      {
        department: '财务',
        owner: '周敏（成本会计）',
        status: '已签字',
        signedAt: '2026-02-15',
        comment: '确认尾差归集规则与月度成本结转一致。',
      },
    ],
  },
  {
    id: 'metric_dsv_wholesale',
    metricId: 'metric_dsv_wholesale',
    code: 'FIN-M04',
    name: 'DSV 供货收入口径',
    aliases: ['DSV 批发价收入', 'Wayfair DSV 净收入', 'DSV Wholesale Revenue'],
    shortDefinition:
      'DSV 模式以商超 PO 约定批发供货价确认收入，严禁以终端消费者零售额替代；破损索赔单列冲减。',
    summaryFormula: '商超 PO 供货价 × 发货件数 − 破损索赔及退货折让',
    domain: '渠道结算',
    owner: '林主管（财务 BP）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 张商超 PO 订单 × 1 个内部标准 SKU',
    channels: ['DSV'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone: 'wms_ship_date（海外仓出库交接日，UTC-8）',
    formula:
      'DSV 净收入 = 商超 PO 约定供货价（Wholesale Cost）× 发货件数 − 破损索赔及退货折让',
    businessRule:
      'Wayfair / Home Depot / Walmart DSV 业务必须严格区分「供货金额（Wholesale Cost）」与「终端零售额（Retail Price）」：终端零售价由商超自主定价且差价归商超，严禁作为我司收入入账。统一于海外仓出库交接日按 PO 供货价确认收入，平台 Remittance 账单扣减的破损索赔（damage_allowance_usd）单列冲减或挂账定责。',
    includes: [
      '商超采购 PO 合同约定的批发供货单价 × 实际出库件数',
      '已确认的商超破损索赔扣款与退货折让',
    ],
    excludes: [
      '商超前台展示的终端消费者零售额（仅作市场价参考，不入财务收入）',
      '商超账号直付的尾程运费（非我司代垫部分）',
    ],
    nullZeroRoundingRule:
      '缺 PO 供货价时阻断入账并触发异常告警；金额保留两位小数 NUMERIC(14,2)。',
    currencyRule: '以 USD 结算，折算 RMB 使用 2026-02 固定汇率 7.20。',
    sampleCase:
      'WFR-202602-3319（Wayfair US · DSV）：按 PO 供货价确认收入（而非 Wayfair 前台零售价），同步挂账 -USD 45.00 破损索赔差异等待供应链定责。',
    perspectives: [
      {
        id: 'wholesale_vs_retail',
        label: '供货金额 vs 终端零售额对比',
        caseRef: 'WFR-202602-3319',
        expression: 'PO 供货价入账（零售价仅备查不入收入），同步挂账破损索赔 -USD 45.00',
        result: '按 PO 供货净额确认收入',
        note: '前台零售价高出供货价部分为商超毛利，绝不计入我司净销售额。',
      },
    ],
    sourceFields: [
      {
        table: 'ods_wayfair_dsv_csv',
        field: 'wholesale_cost_usd / damage_allowance_usd',
        description: 'Wayfair Remittance CSV 供货价与破损津贴扣款',
      },
      {
        table: 'dwd_refund',
        field: 'refund_amount_usd',
        description: 'DSV 破损索赔扣款明细',
      },
    ],
    usedPages: [
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '业财对账差异台账', route: '/reconciliation' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'WFR-202602-3319',
    changeLog:
      'v2.4 兼容 Wayfair Remittance CSV 新增的 damage_allowance_usd 破损津贴扣款项，强化供货额与零售额隔离。',
    lastVerifiedDate: '2026-02-19',
    signOffs: [
      {
        department: '运营',
        owner: '王蕾（多渠道运营）',
        status: '已签字',
        signedAt: '2026-02-18',
        comment: '认同报表只以 PO 供货价核算，零售价另列参考字段。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '已签字',
        signedAt: '2026-02-18',
        comment: '确认以 WMS 出库交接扫描日作为履约时点。',
      },
      {
        department: '财务',
        owner: '林主管（财务 BP）',
        status: '已签字',
        signedAt: '2026-02-19',
        comment: '符合 B2B 代发收入确认原则。',
      },
    ],
  },
  {
    id: 'metric_di_fob',
    metricId: 'metric_di_fob',
    code: 'FIN-M05',
    name: 'DI FOB 收入与账期条款',
    aliases: ['DI 收入确认', 'DI Net 60 应收', 'Direct Import FOB'],
    shortDefinition:
      'DI 业务将「收入确认条件（海运提单 B/L 离港日 FOB 移交）」与「合同账期（Net 60 回款）」分列管理，无海外仓尾程与广告费。',
    summaryFormula: '整柜 FOB 合同单价 × 提单装柜件数（确认日：B/L 离港；账期：Net 60）',
    domain: '渠道结算',
    owner: '周敏（成本会计）',
    approvalStatus: '已生效',
    unit: 'USD / RMB',
    grain: '1 票海运提单（B/L）× 1 个内部标准 SKU',
    channels: ['DI'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone:
      '收入确认按 bl_onboard_date（提单离港日）；回款预测按 bl_onboard_date + 60 天（UTC-8）',
    formula:
      'DI 营业收入 = 整柜 FOB 合同单价 × 提单装柜件数（扣除协议年度返利/Co-op）',
    businessRule:
      '严格分列两项要素：① 收入确认条件：以海运提单（B/L）离港装船日作为 FOB 控制权转移时点确认收入与应收账款；② 合同账期：按合同约定 Net 60 天排入现金流回款预测，不因未回款推迟收入确认，也不因已确认收入误判为现金已到账。不发生海外仓尾程与站内广告费。',
    includes: [
      '收入确认条件：B/L 离港日确认 FOB 整柜收入与应收 AR',
      '合同账期管理：离港日 + 60 天自动生成回款计划节点',
      '商超年度返利 / Co-op 协议扣减（如 6%）',
    ],
    excludes: [
      '未离港装船的在产/待检整柜 PO',
      '海外仓尾程运费、站内广告费与海外仓租（FOB 买方承担）',
    ],
    nullZeroRoundingRule:
      '缺少提单号 B/L 时不得确认收入；金额保留两位小数 NUMERIC(14,2)。',
    currencyRule: '以 USD 签约与回款，折算 RMB 使用提单月固定汇率 7.20。',
    sampleCase:
      'WMT-DI-202602-007（Walmart DI Vendor）：① 收入确认条件为 2026-02 提单离港日确认 FOB 收入与 AR；② 合同账期 Net 60，自动排入 60 天后现金流预测。',
    perspectives: [
      {
        id: 'revenue_vs_term',
        label: '收入确认条件 vs 合同账期分列',
        caseRef: 'WMT-DI-202602-007',
        expression: '① 收入确认：B/L 离港日确认 FOB 收入；② 合同账期：Net 60 排入应收与现金流预测',
        result: '收入当期确认 · 现金流 T+60 回款',
        note: '避免将权责发生制收入与收付实现制现金回款混淆。',
      },
    ],
    sourceFields: [
      {
        table: 'dwd_settlement_line',
        field: 'settled_amount_usd / payout_date',
        description: 'DI 应收与回款计划流水',
      },
      {
        table: 'ads_cashflow_forecast',
        field: 'expected_inflow_usd',
        description: '联动 Net 60 账期的 8 周滚动现金流预测表',
      },
    ],
    usedPages: [
      { label: '经营总览 Overview', route: '/' },
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'WMT-DI-202602-007',
    changeLog:
      'v2.4 将合同账期与收入确认条件显式分列，并与 ads_cashflow_forecast 自动联动。',
    lastVerifiedDate: '2026-02-16',
    signOffs: [
      {
        department: '运营',
        owner: '陈浩（大客户 B2B）',
        status: '已签字',
        signedAt: '2026-02-15',
        comment: '确认与 Walmart DI 合同 FOB 及 Net 60 条款一致。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '已签字',
        signedAt: '2026-02-16',
        comment: '确认船司提单离港日由关务系统回传。',
      },
      {
        department: '财务',
        owner: '周敏（成本会计）',
        status: '已签字',
        signedAt: '2026-02-16',
        comment: '确认收入确认与应收账期分列管理，与现金流预测严格对齐。',
      },
    ],
  },
  {
    id: 'metric_reship_aftersale',
    metricId: 'metric_reship_aftersale',
    code: 'FIN-M06',
    name: '拆箱补发售后成本归集',
    aliases: ['售后补发成本', '配件补发成本', 'After-sale Reship Cost'],
    shortDefinition:
      '大件家具免费补发配件箱的尾程运费与配件领料成本之和，强制回溯原订单与 SKU，发货件数增量严格为 0。',
    summaryFormula: 'Σ(补发包裹尾程运费 + 补发配件领料成本)，销量增量 = 0',
    domain: '售后与退款',
    owner: '刘强（履约计划）',
    approvalStatus: '待确认',
    unit: 'USD / RMB',
    grain: '1 个售后免费补发包裹（回溯至 order_id × sku）',
    channels: ['3P', 'DSV', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    timeFieldAndTimezone: 'reship_date（WMS 补发出库日，UTC-8）',
    formula:
      '拆箱补发售后成本 = Σ(补发包裹尾程运费 + 补发配件领料成本)，且 order_qty 增量 = 0',
    businessRule:
      '大件家具因运输破损免费补发桌板/五金配件箱时，WMS 必须标记 is_reship_aftersale = TRUE 并绑定原 order_id 与内部标准 SKU；宽表按 (order_id, sku) 预聚合后归入售后成本，严禁重复计入销售件数或冲高销售额。当前待供应链最终确认海外仓配件标准价月度更新频率。',
    includes: [
      'WMS 标记 is_reship_aftersale = TRUE 的补发包裹尾程运费',
      '补发桌板/五金配件的 ERP 标准领料成本',
    ],
    excludes: [
      '正常订单拆箱包裹（如 PKG-8801-A/B/C，计入正常尾程运费）',
      '买家已退款金额（计入 metric_refund_amount，不重复计入补发成本）',
    ],
    nullZeroRoundingRule:
      '无补发订单记 0.00；配件领料成本缺省时按 BOM 子件标准成本回填并标示待核对；金额保留两位小数 NUMERIC(14,2)。',
    currencyRule: '原币 USD 核算，折算 RMB 使用 2026-02 固定汇率 7.20。',
    sampleCase:
      'AMZ-202601-8801 于 2026-02-03 免费补发配件箱 PKG-8801-D（尾程运费 USD 15 + 配件领料 USD 10 = USD 25），精准归集至 BS-DESK-001 售后成本，销售件数增量 = 0（与 2026-02-04 退款 REF-202602-104 独立核算）。',
    perspectives: [
      {
        id: 'reship_case',
        label: '免费补发配件箱（标准算例）',
        caseRef: 'AMZ-202601-8801 / PKG-8801-D (2026-02-03)',
        expression: '补发尾程 USD 15.00 + 配件领料 USD 10.00 = USD 25.00（销量增量 = 0）',
        result: 'USD 25.00（归入 BS-DESK-001 售后成本）',
        note: '先按 (order_id, sku) 预聚合再 Join 订单表，确保 4 个包裹不会导致销售额膨胀。',
      },
    ],
    sourceFields: [
      {
        table: 'dwd_shipment_package',
        field: 'is_reship_aftersale / last_mile_fee_usd / spare_part_cost_usd',
        description: 'WMS 补发标记、补发尾程运费与配件领料成本',
      },
      {
        table: 'dws_order_sku_finance',
        field: 'aftersale_reship_cost_usd',
        description: '预聚合后的订单 SKU 售后补发成本',
      },
    ],
    usedPages: [
      { label: 'SKU 利润表', route: '/sku-profit' },
      { label: '指标口径字典', route: '/data-governance/metrics' },
    ],
    relatedCaseId: 'AMZ-202601-8801',
    changeLog:
      'v2.4 细化海外仓配件领料成本回传规则，待供应链最终确认配件标准价更新频率后生效。',
    lastVerifiedDate: '2026-02-21',
    signOffs: [
      {
        department: '运营',
        owner: '张涛（Amazon 运营）',
        status: '已签字',
        signedAt: '2026-02-20',
        comment: '同意补发件回溯原订单与 SKU，便于定位破损率高的款式。',
      },
      {
        department: '供应链',
        owner: '刘强（履约计划）',
        status: '待复核',
        comment: '待确认海外仓配件标准领料价是按月度还是按季度更新。',
      },
      {
        department: '财务',
        owner: '林主管（财务 BP）',
        status: '已签字',
        signedAt: '2026-02-21',
        comment: '确认补发归入售后成本且销量增量为 0。',
      },
    ],
    revisionDiff: {
      previousVersion: 'v2.3',
      previousFormula: '售后补发成本 = Σ(补发包裹尾程运费)（配件领料成本计入制造费用池）',
      previousExampleResult: 'PKG-8801-D：仅计尾程运费 USD 15.00',
      newVersion: 'v2.4',
      newFormula: '拆箱补发售后成本 = Σ(补发包裹尾程运费 + 补发配件领料成本)，销量增量 = 0',
      newExampleResult: 'PKG-8801-D：尾程 USD 15.00 + 配件 USD 10.00 = USD 25.00',
      diffSummary: '将免费补发配件的 ERP 领料成本精准归集至对应 SKU，单次补发成本增加 USD 10.00。',
    },
  },
]

export const METRIC_SPEC_MAP: Record<string, MetricSpecItem> = Object.fromEntries(
  METRIC_SPECS.map((m) => [m.metricId, m])
)

export function getMetricSpecById(metricId: string): MetricSpecItem | undefined {
  return METRIC_SPEC_MAP[metricId]
}
