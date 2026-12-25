export type DatasetPresetId =
  | 'amz-us-refund'
  | 'erp-order-line'
  | 'wms-parcel-bill'

export type ValidationHealth = 'passed' | 'warning' | 'blocked'

export interface ConnectorDatasetMeta {
  connectorId: string
  datasetCount: number
  datasetNames: string[]
  validationHealth: ValidationHealth
  validationSummary: string
  defaultPresetId: DatasetPresetId
}

export interface TechnicalParamItem {
  label: string
  value: string
  mono?: boolean
}

export interface FieldMappingRule {
  id: string
  sourceField: string
  expectedSourceField: string
  sourceSample: string
  transformFn: string
  transformDesc: string
  targetField: string
  targetType: string
  outputPreview: string
  required: boolean
  lookupSource: string
  nullPolicy: string
  errorRouting: string
  isAmountColumn?: boolean
}

export interface CleaningRuleGroup {
  id: string
  title: string
  badge: string
  items: Array<{
    label: string
    detail: string
    severity?: 'info' | 'quarantine' | 'block'
  }>
}

export interface DryRunInputRow {
  lineNo: number
  refundNo: string
  orderNo: string
  sellerSku: string
  reasonCode: string
  unitsReceived: string
  amountRaw: string
  currency: string
  eventTime: string
  version: string
  rawSummary: string
  isDuplicateOfFirst?: boolean
  missingOrderConfirmedDebit?: boolean
}

export interface DatasetPresetConfig {
  id: DatasetPresetId
  label: string
  connectorName: string
  datasetName: string
  accessType: 'REST API' | 'DB 只读' | 'SFTP / CSV'
  targetTable: string
  rowGrain: string
  lastSuccessAt: string
  currentVersion: string
  draftVersion: string
  referencedRules: string[]
  technicalParams: TechnicalParamItem[]
  fieldMappings: FieldMappingRule[]
}

export const CONNECTOR_DATASET_META: Record<string, ConnectorDatasetMeta> = {
  'ecom-amz': {
    connectorId: 'ecom-amz',
    datasetCount: 3,
    datasetNames: ['订单', '结算单', '退款明细'],
    validationHealth: 'passed',
    validationSummary: '3/3 数据集校验通过',
    defaultPresetId: 'amz-us-refund',
  },
  'ecom-wfr': {
    connectorId: 'ecom-wfr',
    datasetCount: 2,
    datasetNames: ['采购订单', '结算与索赔 CSV'],
    validationHealth: 'warning',
    validationSummary: '新增列 damage_allowance_usd 待确认',
    defaultPresetId: 'wms-parcel-bill',
  },
  'ecom-wmt': {
    connectorId: 'ecom-wmt',
    datasetCount: 3,
    datasetNames: ['DSV 订单', 'DI PO 回执', '结算对账单'],
    validationHealth: 'passed',
    validationSummary: '3/3 数据集校验通过',
    defaultPresetId: 'amz-us-refund',
  },
  'ecom-shopify': {
    connectorId: 'ecom-shopify',
    datasetCount: 2,
    datasetNames: ['独立站订单', '退款与手续费'],
    validationHealth: 'passed',
    validationSummary: '2/2 数据集校验通过',
    defaultPresetId: 'amz-us-refund',
  },
  'pay-stripe': {
    connectorId: 'pay-stripe',
    datasetCount: 2,
    datasetNames: ['收款流水', '打款批次'],
    validationHealth: 'passed',
    validationSummary: '2/2 数据集校验通过',
    defaultPresetId: 'amz-us-refund',
  },
  'pay-pingpong': {
    connectorId: 'pay-pingpong',
    datasetCount: 2,
    datasetNames: ['多币种收款', '结汇凭据'],
    validationHealth: 'passed',
    validationSummary: '2/2 数据集校验通过',
    defaultPresetId: 'wms-parcel-bill',
  },
  'pay-hsbc': {
    connectorId: 'pay-hsbc',
    datasetCount: 1,
    datasetNames: ['银行回单流水'],
    validationHealth: 'passed',
    validationSummary: '1/1 数据集校验通过',
    defaultPresetId: 'wms-parcel-bill',
  },
  'erp-kingdee': {
    connectorId: 'erp-kingdee',
    datasetCount: 2,
    datasetNames: ['科目余额表', '总账凭证回执'],
    validationHealth: 'passed',
    validationSummary: '2/2 数据集校验通过',
    defaultPresetId: 'erp-order-line',
  },
  'erp-netsuite': {
    connectorId: 'erp-netsuite',
    datasetCount: 2,
    datasetNames: ['海外主体总账', 'AP/AR 核销单'],
    validationHealth: 'passed',
    validationSummary: '2/2 数据集校验通过',
    defaultPresetId: 'erp-order-line',
  },
  'erp-oms-wms': {
    connectorId: 'erp-oms-wms',
    datasetCount: 3,
    datasetNames: ['订单行', '海外仓包裹账单', '库龄快照'],
    validationHealth: 'passed',
    validationSummary: '3/3 数据集校验通过',
    defaultPresetId: 'erp-order-line',
  },
  'ad-amz': {
    connectorId: 'ad-amz',
    datasetCount: 2,
    datasetNames: ['SP 广告花费', 'SB/SD 品牌广告'],
    validationHealth: 'passed',
    validationSummary: '2/2 数据集校验通过',
    defaultPresetId: 'amz-us-refund',
  },
  'ad-google': {
    connectorId: 'ad-google',
    datasetCount: 1,
    datasetNames: ['Campaign 投放花费'],
    validationHealth: 'passed',
    validationSummary: '1/1 数据集校验通过',
    defaultPresetId: 'amz-us-refund',
  },
}

export function getConnectorDatasetMeta(
  connectorId: string
): ConnectorDatasetMeta {
  return (
    CONNECTOR_DATASET_META[connectorId] ?? {
      connectorId,
      datasetCount: 1,
      datasetNames: ['标准单据明细'],
      validationHealth: 'passed',
      validationSummary: '1/1 数据集校验通过',
      defaultPresetId: 'amz-us-refund',
    }
  )
}

export const DATASET_PRESETS: Record<DatasetPresetId, DatasetPresetConfig> = {
  'amz-us-refund': {
    id: 'amz-us-refund',
    label: 'Amazon US → 退款明细 (dwd_refund)',
    connectorName: 'Amazon US/EU 3P · US 站点',
    datasetName: '退款明细',
    accessType: 'REST API',
    targetTable: 'dwd_refund',
    rowGrain: '来源命名空间 + 退款单号 + 退款行号',
    lastSuccessAt: '2026-02-28 14:00',
    currentVersion: 'v2.4',
    draftVersion: 'v2.5-draft',
    referencedRules: [
      'SKU / BOM 映射表 (v3.2)',
      '月度记账汇率表 (2026-02)',
      'DMN 售后暂挂决策表 (DMN-01)',
    ],
    technicalParams: [
      { label: 'API 区域与版本', value: 'NA / SP-API Finances v0', mono: true },
      {
        label: '脱敏凭据引用',
        value: 'vault://secret/amz-spapi/us-prod#ak_live_****9f2a',
        mono: true,
      },
      {
        label: '分页 / 限频 / 超时',
        value: 'NextToken 分页 · 0.5 req/s · 超时 45s · 重试 3 次',
      },
      {
        label: 'JSON 记录路径',
        value: '$.payload.FinancialEvents.RefundEventList[*]',
        mono: true,
      },
      {
        label: '数据范围与源时区',
        value: 'Bestier US Inc. · US 3P · 源 UTC → America/Los_Angeles 切日',
      },
    ],
    fieldMappings: [
      {
        id: 'map-refund-id',
        sourceField: 'refundNo',
        expectedSourceField: 'refundNo',
        sourceSample: 'REF-202602-104',
        transformFn: 'trim_with_namespace()',
        transformDesc: '去首尾空格，限定主体与账号命名空间，保留前导零',
        targetField: 'refund_id',
        targetType: 'VARCHAR(64)',
        outputPreview: 'REF-202602-104',
        required: true,
        lookupSource: '直取源字段（无外部字典）',
        nullPolicy: '不允许为空，缺失时隔离该行',
        errorRouting: '隔离明细并通知财务数据运维',
      },
      {
        id: 'map-order-id',
        sourceField: 'orderNo',
        expectedSourceField: 'orderNo',
        sourceSample: 'AMZ-202601-8801',
        transformFn: 'lookup_mid_order()',
        transformDesc: '查中台订单映射表，回填订单行 OI-8801-01',
        targetField: 'order_id',
        targetType: 'VARCHAR(64)',
        outputPreview: 'AMZ-202601-8801 (OI-8801-01)',
        required: true,
        lookupSource: '引用中台订单映射表 (mid_order_line)',
        nullPolicy: '禁止填假 order_id；已证实扣款转入待关联区',
        errorRouting: '资金事件保留并移交 DMN 决策表审批',
      },
      {
        id: 'map-sku',
        sourceField: 'sellerSku',
        expectedSourceField: 'sellerSku',
        sourceSample: 'US-DESK-A',
        transformFn: 'lookup_sku_bom(shop, event_date)',
        transformDesc: '按店铺与业务生效日查 SKU/BOM 映射表',
        targetField: 'sku',
        targetType: 'VARCHAR(32)',
        outputPreview: 'BS-DESK-001',
        required: true,
        lookupSource: '引用配置中心 SKU/BOM 映射表 v3.2',
        nullPolicy: '未知 SKU 进待映射清单，不能自动当成成功',
        errorRouting: '写入待映射孤儿 SKU 清单并阻断该行入账',
      },
      {
        id: 'map-refund-type',
        sourceField: 'reasonCode',
        expectedSourceField: 'reasonCode',
        sourceSample: 'PARTIAL_KEEP',
        transformFn: 'dict_map(refund_reason_dict)',
        transformDesc: '查售后类型标准字典（PARTIAL_KEEP → PARTIAL_NO_RETURN）',
        targetField: 'refund_type',
        targetType: 'ENUM',
        outputPreview: 'PARTIAL_NO_RETURN',
        required: true,
        lookupSource: '售后原因码标准字典 (dict_refund_reason)',
        nullPolicy: '未命中枚举值转待映射清单，禁止默认回退',
        errorRouting: '隔离明细并提示补充字典枚举',
      },
      {
        id: 'map-return-qty',
        sourceField: 'unitsReceived',
        expectedSourceField: 'unitsReceived',
        sourceSample: '0',
        transformFn: 'to_int_preserve_zero()',
        transformDesc: '确认客户留货，保留真实 0（严格区分缺失值 NULL 与 0）',
        targetField: 'return_qty',
        targetType: 'INT',
        outputPreview: '0',
        required: true,
        lookupSource: '受控数值转换函数',
        nullPolicy: 'NULL 与 0 区分处理；NULL 告警，0 正常保留',
        errorRouting: '非整数值触发类型解析失败并隔离',
      },
      {
        id: 'map-refund-amount',
        sourceField: 'amount',
        expectedSourceField: 'amount',
        sourceSample: '30.00 / USD',
        transformFn: 'decimal_negate_once(currency)',
        transformDesc:
          '本来源正数表示已退款金额，转为负数一次；未识别币种不默认 USD',
        targetField: 'refund_amount_usd',
        targetType: 'DECIMAL(18,2)',
        outputPreview: '-30.00',
        required: true,
        lookupSource: '引用汇率表 2026-02（原币与折算币并存）',
        nullPolicy: '必填关键金额列，缺失或类型错误阻断发布',
        errorRouting: '关键列消失暂停批次；单行文本无法解析则隔离并标未知',
        isAmountColumn: true,
      },
      {
        id: 'map-event-date',
        sourceField: 'eventTime',
        expectedSourceField: 'eventTime',
        sourceSample: '2026-02-04T18:30:00Z',
        transformFn: 'tz_to_biz_date(UTC → America/Los_Angeles)',
        transformDesc: '保留原 UTC 时间戳，按美西时区切业务日期',
        targetField: 'event_date',
        targetType: 'DATE',
        outputPreview: '2026-02-04',
        required: true,
        lookupSource: '标准时区转换函数 (IANA TZ)',
        nullPolicy: '不允许为空，格式非法隔离明细',
        errorRouting: '隔离明细并保留原始时间戳供人工复核',
      },
    ],
  },

  'erp-order-line': {
    id: 'erp-order-line',
    label: 'ERP 数据库 → 订单行 (dwd_order_line)',
    connectorName: '自研 OMS/WMS 中台 · PG Read-only',
    datasetName: '订单行',
    accessType: 'DB 只读',
    targetTable: 'dwd_order_line',
    rowGrain: '订单号 + 订单行号 (order_id + order_line_id)',
    lastSuccessAt: '2026-02-28 14:00',
    currentVersion: 'v1.8',
    draftVersion: 'v1.9-draft',
    referencedRules: ['SKU / BOM 映射表 (v3.2)', '月度记账汇率表 (2026-02)'],
    technicalParams: [
      {
        label: '只读连接凭据引用',
        value: 'vault://secret/erp-pg/prod-ro#erp_ro_****4a90',
        mono: true,
      },
      {
        label: '批准视图 / 库表',
        value: 'bestier_mid.v_fin_order_line_approved',
        mono: true,
      },
      {
        label: '增量水位与批大小',
        value: 'updated_at 回看 3 天 · FetchSize 2,000 行 · 只读事务',
      },
      {
        label: '连接池与超时',
        value: 'READ COMMITTED · 查询超时 30s · 最大并发 2',
      },
      {
        label: '数据范围与过滤',
        value: '全渠道正式店铺 · 排除测试单（被过滤记录留痕可查）',
      },
    ],
    fieldMappings: [
      {
        id: 'erp-map-order',
        sourceField: 'order_no',
        expectedSourceField: 'order_no',
        sourceSample: 'AMZ-202601-8801',
        transformFn: 'trim_keep_leading_zero()',
        transformDesc: '保留前导零并限定渠道命名空间',
        targetField: 'order_id',
        targetType: 'VARCHAR(64)',
        outputPreview: 'AMZ-202601-8801',
        required: true,
        lookupSource: '批准视图主业务键',
        nullPolicy: '主键非空，缺失暂停批次',
        errorRouting: '阻断入库并告警中台数据负责人',
      },
      {
        id: 'erp-map-line',
        sourceField: 'line_seq',
        expectedSourceField: 'line_seq',
        sourceSample: 'OI-8801-01',
        transformFn: 'trim()',
        transformDesc: '订单行唯一编码，用于关联发货、退款与补发',
        targetField: 'order_line_id',
        targetType: 'VARCHAR(64)',
        outputPreview: 'OI-8801-01',
        required: true,
        lookupSource: '中台订单行序列',
        nullPolicy: '非空，唯一键组成字段',
        errorRouting: '重复键且内容冲突转待核实',
      },
      {
        id: 'erp-map-sku',
        sourceField: 'erp_item_code',
        expectedSourceField: 'erp_item_code',
        sourceSample: 'BS-DESK-001',
        transformFn: 'verify_standard_sku()',
        transformDesc: '校验企业标准 SKU 主数据有效性',
        targetField: 'sku',
        targetType: 'VARCHAR(32)',
        outputPreview: 'BS-DESK-001',
        required: true,
        lookupSource: '引用配置中心 SKU/BOM 主数据',
        nullPolicy: '未注册 SKU 进待映射清单',
        errorRouting: '隔离明细并通知主数据维护员',
      },
      {
        id: 'erp-map-qty',
        sourceField: 'ordered_qty',
        expectedSourceField: 'ordered_qty',
        sourceSample: '1',
        transformFn: 'to_int()',
        transformDesc: '销售件数，须大于 0',
        targetField: 'quantity',
        targetType: 'INT',
        outputPreview: '1',
        required: true,
        lookupSource: '受控数值转换函数',
        nullPolicy: '不允许为空或负数',
        errorRouting: '超出范围规则隔离明细',
      },
      {
        id: 'erp-map-amt',
        sourceField: 'net_item_amount',
        expectedSourceField: 'net_item_amount',
        sourceSample: '219.00 / USD',
        transformFn: 'to_decimal_with_fx(currency)',
        transformDesc: '十进制定点金额，原币与折算本位币并存，剔除价外税',
        targetField: 'net_sales_usd',
        targetType: 'DECIMAL(18,2)',
        outputPreview: '219.00',
        required: true,
        lookupSource: '引用汇率表 2026-02',
        nullPolicy: '关键金额列缺失阻断发布',
        errorRouting: '类型异常隔离明细',
        isAmountColumn: true,
      },
    ],
  },

  'wms-parcel-bill': {
    id: 'wms-parcel-bill',
    label: '海外仓 SFTP/CSV → 包裹账单 (dwd_logistics_bill)',
    connectorName: '美国海外仓 WMS / 尾程账单 SFTP',
    datasetName: '包裹账单',
    accessType: 'SFTP / CSV',
    targetTable: 'dwd_logistics_bill',
    rowGrain: '运单号 + 费用项编码 (tracking_no + fee_item_code)',
    lastSuccessAt: '2026-02-28 06:15',
    currentVersion: 'v1.5',
    draftVersion: 'v1.6-draft',
    referencedRules: [
      '海外仓作业与仓储费对账规则',
      '尾程物流分摊口径 (按出库件数/体积)',
    ],
    technicalParams: [
      {
        label: 'SFTP 凭据引用',
        value: 'vault://secret/us-wms-sftp/billing#wms_sftp_****8d12',
        mono: true,
      },
      {
        label: '文件路径与命名模式',
        value: '/outbound/billing/us_parcel_YYYYMMDD_*.csv',
        mono: true,
      },
      {
        label: 'CSV 解析参数',
        value: 'UTF-8 BOM · 逗号分隔 · 双引号包裹 · 表头第 1 行',
      },
      {
        label: '日期与小数格式',
        value: 'MM/dd/yyyy · 小数点 . · 保留原始文件与 SHA-256 校验值',
      },
      {
        label: '预览与范围控制',
        value: '预览前 10 行 · 仅入账 BILLED 状态 · 过滤记录保留原因',
      },
    ],
    fieldMappings: [
      {
        id: 'wms-map-track',
        sourceField: 'TrackingNumber',
        expectedSourceField: 'TrackingNumber',
        sourceSample: '1Z999AA10123456784',
        transformFn: 'trim_keep_leading_zero()',
        transformDesc: '保留运单号前导零，去除不可见换行符',
        targetField: 'tracking_no',
        targetType: 'VARCHAR(64)',
        outputPreview: '1Z999AA10123456784',
        required: true,
        lookupSource: '运单主键',
        nullPolicy: '非空，缺失隔离',
        errorRouting: '隔离明细并标记缺运单号',
      },
      {
        id: 'wms-map-box',
        sourceField: 'BoxSku',
        expectedSourceField: 'BoxSku',
        sourceSample: 'DESK-001-BOX1',
        transformFn: 'lookup_wms_box_to_sku()',
        transformDesc: '大件拆箱子箱码关联企业标准 SKU',
        targetField: 'sku',
        targetType: 'VARCHAR(32)',
        outputPreview: 'BS-DESK-001',
        required: true,
        lookupSource: '引用 SKU/BOM 子箱映射表',
        nullPolicy: '未知子箱码进待映射清单',
        errorRouting: '隔离明细并通知仓配核算',
      },
      {
        id: 'wms-map-fee',
        sourceField: 'ChargeCode',
        expectedSourceField: 'ChargeCode',
        sourceSample: 'OVERSIZE_HANDLING',
        transformFn: 'dict_map(logistics_fee_dict)',
        transformDesc: '渠道费用码映射为标准财务费用项',
        targetField: 'fee_item_code',
        targetType: 'VARCHAR(32)',
        outputPreview: 'LOG_OVERSIZE_FEE',
        required: true,
        lookupSource: '尾程费用项字典',
        nullPolicy: '未知费用码进待映射清单',
        errorRouting: '隔离明细，禁止自动归入杂费',
      },
      {
        id: 'wms-map-amt',
        sourceField: 'BilledAmount',
        expectedSourceField: 'BilledAmount',
        sourceSample: '28.50 / USD',
        transformFn: 'to_decimal_fixed(2)',
        transformDesc: '十进制定点金额，按币种汇总核对账单总额',
        targetField: 'bill_amount_usd',
        targetType: 'DECIMAL(18,2)',
        outputPreview: '28.50',
        required: true,
        lookupSource: '引用汇率表 2026-02',
        nullPolicy: '必填，不可解析则隔离并阻断发布',
        errorRouting: '账单总额核对不平暂停批次',
        isAmountColumn: true,
      },
      {
        id: 'wms-map-date',
        sourceField: 'ShipDate',
        expectedSourceField: 'ShipDate',
        sourceSample: '02/03/2026',
        transformFn: 'parse_date(MM/dd/yyyy)',
        transformDesc: '按源格式解析发货日期，统一输出 ISO 日期',
        targetField: 'ship_date',
        targetType: 'DATE',
        outputPreview: '2026-02-03',
        required: true,
        lookupSource: '标准日期解析函数',
        nullPolicy: '非空，格式错误隔离',
        errorRouting: '隔离明细并保留原文本',
      },
    ],
  },
}

export const CLEANING_RULE_GROUPS: CleaningRuleGroup[] = [
  {
    id: 'incremental',
    title: '增量策略与位点推进',
    badge: '回看 7 天',
    items: [
      {
        label: '拉取模式',
        detail:
          '按更新时间增量回看 7 天（示例策略，非平台强制规定），防止漏掉迟到退款与延迟结算。',
      },
      {
        label: '位点推进时机',
        detail:
          '仅在目标表成功提交后推进高水位位点；失败重试沿用原批次依据，不跳批、不丢数。',
      },
      {
        label: '迟到与历史回补',
        detail:
          '已锁期间的迟到数据不覆盖既有凭证，仅生成差异影响清单并支持指定区间安全回补。',
      },
    ],
  },
  {
    id: 'dedup',
    title: '主键与防重策略',
    badge: '禁止按金额去重',
    items: [
      {
        label: '复合业务主键',
        detail:
          '来源命名空间 + 复合业务键（source_ns + refund_id + line_no）+ 版本字段 + 原始文件校验值。',
      },
      {
        label: '重复与冲突处理',
        detail:
          '同键同内容直接跳过并保留原始行；新版本留痕可追溯；同版本内容冲突转待核实队列。',
      },
      {
        label: '反模式红线',
        detail:
          '严格禁止按金额或日期模糊去重，避免两笔等额真实退款被误删。',
      },
    ],
  },
  {
    id: 'master-data',
    title: '主数据与状态转换',
    badge: '引用配置中心',
    items: [
      {
        label: '主数据关联',
        detail:
          '外部 SKU → 企业 SKU、店铺 → 法人主体、渠道状态 → 标准状态、费用码 → 费用项均关联生效日与版本。',
      },
      {
        label: '未知值兜底策略',
        detail:
          '未知 SKU、未映射原因码或未识别币种一律进入待映射清单，绝不自动当成成功、金额 0 或默认 USD。',
      },
    ],
  },
  {
    id: 'quality',
    title: '质量规则分级',
    badge: '三级拦截',
    items: [
      {
        label: '提示（Info）',
        detail: '上游可选新增字段、单量轻度波动提醒，不阻断正常入账。',
        severity: 'info',
      },
      {
        label: '隔离明细（Quarantine）',
        detail:
          '单行金额类型解析失败、原单缺失待关联（禁止填假 order_id）；严格区分缺失值与真实 0。',
        severity: 'quarantine',
      },
      {
        label: '暂停批次（Block）',
        detail:
          '关键金额列消失或改名、必填字段未映射、同币种汇总金额校验失败时直接阻断发布。',
        severity: 'block',
      },
    ],
  },
]

export const INITIAL_DRY_RUN_ROWS: DryRunInputRow[] = [
  {
    lineNo: 1,
    refundNo: 'REF-202602-104',
    orderNo: 'AMZ-202601-8801',
    sellerSku: 'US-DESK-A',
    reasonCode: 'PARTIAL_KEEP',
    unitsReceived: '0',
    amountRaw: '30.00',
    currency: 'USD',
    eventTime: '2026-02-04T18:30:00Z',
    version: 'v1',
    rawSummary: 'REF-202602-104，USD 30（标准部分退款不退货）',
  },
  {
    lineNo: 2,
    refundNo: 'REF-202602-104',
    orderNo: 'AMZ-202601-8801',
    sellerSku: 'US-DESK-A',
    reasonCode: 'PARTIAL_KEEP',
    unitsReceived: '0',
    amountRaw: '30.00',
    currency: 'USD',
    eventTime: '2026-02-04T18:30:00Z',
    version: 'v1',
    rawSummary: '与第 1 行相同的来源、退款行号及版本',
    isDuplicateOfFirst: true,
  },
  {
    lineNo: 3,
    refundNo: 'REF-B',
    orderNo: '',
    sellerSku: 'US-DESK-A',
    reasonCode: 'FEE_ADJUSTMENT',
    unitsReceived: '0',
    amountRaw: '40.00',
    currency: 'USD',
    eventTime: '2026-02-04T20:10:00Z',
    version: 'v1',
    rawSummary: 'REF-B，USD 40，扣款已证实但未找到原单',
    missingOrderConfirmedDebit: true,
  },
  {
    lineNo: 4,
    refundNo: 'TEST-04',
    orderNo: 'AMZ-202602-9012',
    sellerSku: 'US-DESK-A',
    reasonCode: 'PARTIAL_KEEP',
    unitsReceived: '0',
    amountRaw: 'abc',
    currency: 'USD',
    eventTime: '2026-02-04T21:00:00Z',
    version: 'v1',
    rawSummary: 'TEST-04，金额为文本 abc',
  },
]
