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
  status: '已签字' | '待复核'
  signedAt?: string
}

export interface MetricSpecItem {
  id: string
  code: string
  name: string
  channels: string[]
  version: string
  effectiveMonth: string
  formula: string
  businessRule: string
  sampleCase: string
  changeLog: string
  lastVerifiedDate: string
  signOffs: SignOffRecord[]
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
        example: '2026-02-03',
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
    code: 'FIN-M01',
    name: '净销售额（剔税口径）',
    channels: ['3P', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    formula: '净销售额 = 商品成交额(不含价外销售税) - 促销折扣 - 退款与折让金额',
    businessRule:
      '美国各州销售税（Sales Tax）与欧洲 VAT 属于平台代收代缴的价外税，严禁计入 GMV 或净销售额；跨月部分退款按退款发生事件归集或回溯原单勾稽。',
    sampleCase:
      'AMZ-202601-8801：商品成交 $300（BS-DESK-001 $200 + BS-CAB-002 $100），价外税 $24 已剔除；扣减部分退款 REF-202602-104 (-$30) 后全周期净销售额为 $270.00。',
    changeLog: 'v2.4 明确部分退款不退货（return_qty = 0）直接冲减净销售额，不再计入营业外支出。',
    lastVerifiedDate: '2026-02-18',
    signOffs: [
      { department: '运营', owner: '张涛（Amazon 运营）', status: '已签字', signedAt: '2026-02-17' },
      { department: '供应链', owner: '刘强（履约计划）', status: '已签字', signedAt: '2026-02-17' },
      { department: '财务', owner: '林主管（财务 BP）', status: '已签字', signedAt: '2026-02-18' },
    ],
  },
  {
    id: 'metric_sku_net_profit',
    code: 'FIN-M02',
    name: 'SKU 净利润',
    channels: ['3P', 'DSV', 'DI', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    formula:
      'SKU 净利润 = 净销售额 - 采购成本 - 头程 CBM 分摊 - 尾程运费 - 平台佣金 - 站内广告 - 售后补发与索赔',
    businessRule:
      '全渠道统一底线利润公式，依据渠道模式自动置零不适用项（如 DI 模式无海外仓尾程与站内广告）；所有中间项均为 NUMERIC(14,2)，折人民币统一乘以 2026-02 记账汇率 7.20。',
    sampleCase:
      '以 BS-DESK-001 为例，综合 3P 佣金、0.18 CBM 头程分摊、拆箱 2 包裹尾程及售后补发后核算月度真实净利率。',
    changeLog: 'v2.4 将售后补发配件成本与 DSV 破损索赔正式纳入单 SKU 净利润扣减项。',
    lastVerifiedDate: '2026-02-20',
    signOffs: [
      { department: '运营', owner: '张涛（Amazon 运营）', status: '已签字', signedAt: '2026-02-19' },
      { department: '供应链', owner: '刘强（履约计划）', status: '已签字', signedAt: '2026-02-19' },
      { department: '财务', owner: '林主管（财务 BP）', status: '已签字', signedAt: '2026-02-20' },
    ],
  },
  {
    id: 'metric_cbm_freight',
    code: 'FIN-M03',
    name: '头程 CBM 分摊',
    channels: ['3P', 'DSV', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    formula: 'SKU 头程分摊 = 整柜海运及清关关税总额 × (单件 CBM × 发货件数 / 同柜总 CBM)',
    businessRule:
      '家具类目属于典型抛货，统一以 ERP 维护的标准单件 CBM 体积权重分摊，不再按重量或件数平均分摊，消除大件电视柜（0.24 CBM）与书架（0.09 CBM）间的成本扭曲。',
    sampleCase:
      'BS-TV-003 (0.24 CBM) 单位头程分摊权重为 BS-SHELF-004 (0.09 CBM) 的 2.67 倍；BS-DESK-001 按 0.18 CBM 精确分摊。',
    changeLog: 'v2.4 固化 ERP BOM 单件 CBM 作为唯一分摊基数，并保留 4 位小数精度 NUMERIC(10,4)。',
    lastVerifiedDate: '2026-02-15',
    signOffs: [
      { department: '运营', owner: '王蕾（多渠道运营）', status: '已签字', signedAt: '2026-02-14' },
      { department: '供应链', owner: '刘强（履约计划）', status: '已签字', signedAt: '2026-02-15' },
      { department: '财务', owner: '周敏（成本会计）', status: '已签字', signedAt: '2026-02-15' },
    ],
  },
  {
    id: 'metric_dsv_wholesale',
    code: 'FIN-M04',
    name: 'DSV 批发价收入确认',
    channels: ['DSV'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    formula: 'DSV 净收入 = 商超 PO 约定批发价(Wholesale Cost) × 发货件数 - 破损索赔及退货折让',
    businessRule:
      'Wayfair / Home Depot / Walmart DSV 业务不以终端消费者零售价入账，统一以商超采购 PO 批发价于海外仓出库交接日确认收入；平台后续扣减的破损索赔单列冲减。',
    sampleCase:
      'WFR-202602-3319（Wayfair US · DSV）：按 PO 批发价确认收入，同步挂账 -$45.00 破损索赔差异等待供应链定责。',
    changeLog: 'v2.4 兼容 Wayfair Remittance CSV 新增的 damage_allowance_usd 破损津贴扣款项。',
    lastVerifiedDate: '2026-02-19',
    signOffs: [
      { department: '运营', owner: '王蕾（多渠道运营）', status: '已签字', signedAt: '2026-02-18' },
      { department: '供应链', owner: '刘强（履约计划）', status: '已签字', signedAt: '2026-02-18' },
      { department: '财务', owner: '林主管（财务 BP）', status: '已签字', signedAt: '2026-02-19' },
    ],
  },
  {
    id: 'metric_di_fob',
    code: 'FIN-M05',
    name: 'DI FOB 账期确认',
    channels: ['DI'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    formula: 'DI 营业收入 = 整柜 FOB 合同单价 × 提单装柜件数（应收账期 Net 60）',
    businessRule:
      'Walmart DI Vendor / Office Depot 等商超直采 B2B 业务按海运提单（B/L）离港日确认 FOB 收入与应收账款，账期 Net 60 天，不发生海外仓尾程运费与站内广告费。',
    sampleCase:
      'WMT-DI-202602-007（Walmart DI Vendor）：按 2026-02 离港提单确认整柜收入，60 天后自动排入现金流回款预测。',
    changeLog: 'v2.4 明确提单离港日为唯一权责发生时点，与现金流预测表 ads_cashflow_forecast 自动联动。',
    lastVerifiedDate: '2026-02-16',
    signOffs: [
      { department: '运营', owner: '陈浩（大客户 B2B）', status: '已签字', signedAt: '2026-02-15' },
      { department: '供应链', owner: '刘强（履约计划）', status: '已签字', signedAt: '2026-02-16' },
      { department: '财务', owner: '周敏（成本会计）', status: '已签字', signedAt: '2026-02-16' },
    ],
  },
  {
    id: 'metric_reship_aftersale',
    code: 'FIN-M06',
    name: '拆箱补发售后成本归集',
    channels: ['3P', 'DSV', 'DTC'],
    version: 'v2.4',
    effectiveMonth: '2026-02',
    formula: '拆箱补发售后成本 = Σ(补发包裹尾程运费 + 补发配件领料成本)，且发货件数增量 = 0',
    businessRule:
      '大件家具因运输破损免费补发桌板/五金配件箱时，WMS 必须标记 is_reship_aftersale = TRUE 并绑定原 order_id 与 sku；宽表汇总时归入售后成本，严禁重复计入销售件数或冲高销售额。',
    sampleCase:
      'AMZ-202601-8801 于 2026-02-03 免费补发配件箱 PKG-8801-D（尾程运费 $15 + 配件成本 $10 = $25），精准归集至 BS-DESK-001 售后成本。',
    changeLog: 'v2.4 细化海外仓配件领料成本回传规则，待供应链最终确认配件标准价更新频率。',
    lastVerifiedDate: '2026-02-21',
    signOffs: [
      { department: '运营', owner: '张涛（Amazon 运营）', status: '已签字', signedAt: '2026-02-20' },
      { department: '供应链', owner: '刘强（履约计划）', status: '待复核' },
      { department: '财务', owner: '林主管（财务 BP）', status: '已签字', signedAt: '2026-02-21' },
    ],
  },
]
