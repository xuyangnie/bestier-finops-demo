export type GraphMode = 'order' | 'model'

export type NodeCategory =
  | 'platform_order'
  | 'oms_erp'
  | 'order_line'
  | 'sku'
  | 'package'
  | 'refund'
  | 'settlement'
  | 'payout_bank'

export type NodeStatus =
  | 'normal'
  | 'replacement'
  | 'refund'
  | 'missing'
  | 'dispute'
  | 'demo_mapping'

export interface NodeFieldItem {
  label: string
  value: string
  mono?: boolean
  highlight?: 'positive' | 'negative' | 'warning' | 'neutral'
}

export interface NodeActionLink {
  label: string
  to: string
  description?: string
}

export interface RelationNode {
  id: string
  category: NodeCategory
  typeLabel: string
  code: string
  title: string
  subtitle?: string
  metricLabel?: string
  metricValue?: string
  metricTone?: 'positive' | 'negative' | 'warning' | 'neutral'
  status?: NodeStatus
  statusText?: string
  isDemoMapping?: boolean
  isMissing?: boolean
  collapsibleGroup?: string
  x: number
  y: number
  /** 详情抽屉字段 */
  sourceTable: string
  primaryKey: string
  namespace: {
    entity: string
    sourceSystem: string
    store: string
  }
  desensitizedFields: NodeFieldItem[]
  explanation: string
  actionLinks?: NodeActionLink[]
}

export interface RelationEdge {
  id: string
  source: string
  target: string
  verb: string
  cardinality: string
  isMissing?: boolean
  missingLabel?: string
  isDemoMapping?: boolean
  joinKeys: string[]
  matchBasis: string
  allocatedSummary: string
  explanation: string
  forbiddenPractice?: string
}

export interface CaseInvariantMetric {
  label: string
  value: string
  subtext: string
  tone?: 'default' | 'positive' | 'negative' | 'warning'
  linkTo?: string
  linkLabel?: string
}

export interface RelationCase {
  id: 'AMZ-202601-8801' | 'SET-01' | 'REF-B'
  shortLabel: string
  title: string
  subtitle: string
  entity: string
  channel: string
  store: string
  periodRange: string
  independentNotice?: string
  summaryMetrics: CaseInvariantMetric[]
  quickFocusHints: {
    label: string
    nodeId: string
    description: string
  }[]
  nodes: RelationNode[]
  edges: RelationEdge[]
  collapsedPackageNode?: {
    groupKey: string
    node: RelationNode
    edges: RelationEdge[]
  }
}

export interface SearchIndexItem {
  query: string
  label: string
  categoryLabel: string
  caseId: RelationCase['id']
  focusNodeId: string
  store: string
  date: string
  sku?: string
  note: string
}

export interface SkuHitCandidate {
  sku: string
  productName: string
  store: string
  channelMode: string
  orderDate: string
  orderId: string
  caseId: RelationCase['id']
  focusNodeId: string
  summary: string
}

export interface ModelNode {
  id: string
  layer: 'upstream' | 'core' | 'fulfillment' | 'finance'
  title: string
  tableName: string
  businessKey: string
  grain: string
  subtitle: string
  x: number
  y: number
}

export interface ModelEdge {
  id: string
  relationNo: number
  source: string
  target: string
  verb: string
  cardinality: string
  title: string
  namespacePrefix: string
  bridgeKeys: string[]
  bridgeBasis: string
  forbiddenPractice: string
  designNote: string
}

export const NODE_CATEGORY_META: Record<
  NodeCategory,
  {
    label: string
    shortLabel: string
    badgeClass: string
    borderClass: string
    dotClass: string
  }
> = {
  platform_order: {
    label: '平台订单',
    shortLabel: '平台订单',
    badgeClass:
      'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    borderClass: 'border-sky-500/45',
    dotClass: 'bg-sky-500',
  },
  oms_erp: {
    label: '中台 / ERP',
    shortLabel: '中台/ERP',
    badgeClass:
      'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    borderClass: 'border-indigo-500/45',
    dotClass: 'bg-indigo-500',
  },
  order_line: {
    label: '订单行',
    shortLabel: '订单行',
    badgeClass:
      'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    borderClass: 'border-blue-500/50',
    dotClass: 'bg-blue-500',
  },
  sku: {
    label: '标准 SKU',
    shortLabel: '标准SKU',
    badgeClass:
      'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    borderClass: 'border-violet-500/45',
    dotClass: 'bg-violet-500',
  },
  package: {
    label: '履约包裹',
    shortLabel: '包裹',
    badgeClass:
      'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    borderClass: 'border-amber-500/45',
    dotClass: 'bg-amber-500',
  },
  refund: {
    label: '退款事件',
    shortLabel: '退款',
    badgeClass:
      'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    borderClass: 'border-rose-500/50',
    dotClass: 'bg-rose-500',
  },
  settlement: {
    label: '平台结算',
    shortLabel: '结算单',
    badgeClass:
      'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    borderClass: 'border-emerald-500/50',
    dotClass: 'bg-emerald-500',
  },
  payout_bank: {
    label: '打款 / 银行',
    shortLabel: '打款/银行',
    badgeClass:
      'border-teal-500/40 bg-teal-500/10 text-teal-700 dark:text-teal-300',
    borderClass: 'border-teal-500/45',
    dotClass: 'bg-teal-500',
  },
}

export const ALL_NODE_CATEGORIES: NodeCategory[] = [
  'platform_order',
  'oms_erp',
  'order_line',
  'sku',
  'package',
  'refund',
  'settlement',
  'payout_bank',
]

// ============================================================================
// 案例 1：AMZ-202601-8801（3P 拆箱 + 破损免费补发 + 跨月部分退款）
// ============================================================================

const CASE_AMZ_8801: RelationCase = {
  id: 'AMZ-202601-8801',
  shortLabel: 'AMZ-202601-8801',
  title: '3P 拆箱发运 + 跨月破损补发 + 跨月部分退款',
  subtitle: '1 单 2 件 → 3 正常箱 + 1 补发箱 + 1 次跨月退款（净销售恒为 $270）',
  entity: 'Bestier US LLC',
  channel: 'Amazon US (3P)',
  store: 'AMZ-US-MAIN',
  periodRange: '2026-01 下单发货 → 2026-02 补发/退款/结算（跨月不截断）',
  independentNotice:
    '本案例结算单为 SET-AMZ-202602-01（单笔净打款 $225），与对账样例 SET-01 为独立案例；没有来源的 ERP 出库单与银行回单均标注「未提供」，绝不伪造。',
  summaryMetrics: [
    {
      label: '全单销量 / 包裹结构',
      value: '2 件 · 3 正常箱 + 1 补发箱',
      subtext: '箱数 ≠ 销量，补发箱 0 销量 0 收入',
      tone: 'default',
      linkTo: '/data-governance/metrics',
      linkLabel: '查看口径字典',
    },
    {
      label: '原商品销售（1 月）',
      value: '$300',
      subtext: '桌子 $200 + 边柜 $100（剔除价外税 $24）',
      tone: 'positive',
      linkTo: '/data-governance/metrics',
      linkLabel: '防拆箱膨胀口径',
    },
    {
      label: '订单累计净销售（恒定）',
      value: '$270',
      subtext: '$300 − 2 月退款 $30（折叠/展开 4 箱恒为 $270）',
      tone: 'positive',
      linkTo: '/data-governance/metrics',
      linkLabel: '查看净销售口径',
    },
    {
      label: '平台净打款（2 月 10 日）',
      value: '$225',
      subtext: '$300 − 佣金 $45 − 退款 $30（海外仓 $88 另结）',
      tone: 'default',
      linkTo: '/sku-profit',
      linkLabel: '定位利润穿透',
    },
  ],
  quickFocusHints: [
    {
      label: '反查补发箱 PKG-8801-D',
      nodeId: 'pkg-8801-d',
      description: '高亮追溯至桌子行 OI-8801-01、原订单与售后成本 $25（0 收入）',
    },
    {
      label: '查跨月退款 REF-202602-104',
      nodeId: 'ref-202602-104',
      description: '验证仅冲减桌子行 -$30（退货数 0），绝不波及边柜行',
    },
    {
      label: '查结算单 SET-AMZ-202602-01',
      nodeId: 'set-amz-202602-01',
      description: '核对货款 300 − 佣金 45 − 退款 30 = 净打款 225（银行回单未提供）',
    },
  ],
  nodes: [
    // 左列：平台订单 / 中台 / ERP
    {
      id: 'ord-amz-8801',
      category: 'platform_order',
      typeLabel: '平台订单',
      code: 'AMZ-202601-8801',
      title: 'Amazon US 3P 订单',
      subtitle: '2026-01-28 · 2 件商品',
      metricLabel: '原商品销售',
      metricValue: '$300',
      metricTone: 'positive',
      status: 'normal',
      x: 40,
      y: 120,
      sourceTable: 'ods_amazon_order_header',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::AMZ-202601-8801',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon SP-API',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '平台订单号', value: 'AMZ-202601-8801', mono: true },
        { label: '下单日期', value: '2026-01-28', mono: true },
        { label: '买家（脱敏）', value: 'J***n D. (US-CA 90***)' },
        { label: '商品销售总额', value: 'USD 300.00', highlight: 'positive' },
        { label: '代收代缴价外税（已剔除）', value: 'USD 24.00', highlight: 'neutral' },
        { label: '订单行数量', value: '2 行（OI-8801-01 / OI-8801-02）' },
      ],
      explanation:
        '1 月 28 日下单，含桌子 $200 与边柜 $100，剔除价外税 $24。日期仅限制起始查询，2 月发生的补发、退款与结算跨月关联完整保留，不得截断。',
      actionLinks: [
        { label: '在 SKU 利润表定位原单', to: '/sku-profit' },
        { label: '查看销售额口径字典', to: '/data-governance/metrics' },
      ],
    },
    {
      id: 'oms-8801',
      category: 'oms_erp',
      typeLabel: '中台订单',
      code: 'OMS-202601-8801',
      title: 'OMS 履约主单',
      subtitle: '演示映射 · 拆 3 正常箱 + 1 补发',
      status: 'demo_mapping',
      statusText: '演示映射',
      isDemoMapping: true,
      x: 40,
      y: 300,
      sourceTable: 'dwd_oms_order_bridge',
      primaryKey: 'US_LLC::OMS::AMZ-US-MAIN::OMS-202601-8801',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'OMS 中台',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '中台单号', value: 'OMS-202601-8801（演示映射）', mono: true },
        { label: '来源平台单号', value: 'AMZ-202601-8801', mono: true },
        { label: '拆合单关系类型', value: '1:1 承接 → 下游多包裹履约' },
        { label: '履约仓库', value: '美西海外仓 A (US-W1)' },
      ],
      explanation:
        '中台订单作为桥接层保留平台原单号，不假设平台/中台/ERP 三系统单号一致。标注「演示映射」的内部键正式接入前需拿原始单据校验。',
      actionLinks: [
        { label: '查看系统映射配置', to: '/config-center/connectors' },
      ],
    },
    {
      id: 'erp-unprovided-8801',
      category: 'oms_erp',
      typeLabel: 'ERP 出库单',
      code: '未提供',
      title: 'ERP 销售出库单',
      subtitle: '源系统暂无回传 · 不伪造单号',
      status: 'missing',
      statusText: '缺关联 · 未提供',
      isMissing: true,
      x: 40,
      y: 470,
      sourceTable: 'ods_erp_outbound_order',
      primaryKey: 'UNPROVIDED (待 ERP 对接回传)',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'ERP 出库系统',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: 'ERP 出库单号', value: '未提供（禁止按订单号拼接伪造）', highlight: 'warning' },
        { label: '桥接状态', value: '缺关联 · 待原始出库回执接入', highlight: 'warning' },
        { label: '影响范围', value: '不影响订单行与海外仓实发包裹核对' },
      ],
      explanation:
        '设计约束：没有原始单据来源的 ERP 出库号必须如实显示「未提供」，严禁凭平台订单号拼接生成假出库单号。',
      actionLinks: [
        { label: '检查连接器同步状态', to: '/config-center/connectors' },
      ],
    },

    // 中列：订单行 + 标准 SKU
    {
      id: 'oi-8801-01',
      category: 'order_line',
      typeLabel: '订单行',
      code: 'OI-8801-01',
      title: '63" L 型电竞桌 × 1',
      subtitle: '原销售 $200 → 净销售 $170',
      metricLabel: '累计净销售',
      metricValue: '$170',
      metricTone: 'positive',
      status: 'normal',
      x: 350,
      y: 100,
      sourceTable: 'dwd_order_line',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::OI-8801-01',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon SP-API',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '订单行号 (order_line_id)', value: 'OI-8801-01', mono: true },
        { label: '映射标准 SKU', value: 'BS-DESK-001 (mapping v2.4)', mono: true },
        { label: '销售数量', value: '1 件（拆 2 正常箱 + 1 补发箱仍计 1 件）' },
        { label: '1 月原商品销售', value: 'USD 200.00', highlight: 'positive' },
        { label: '2 月退款冲减', value: '-USD 30.00（REF-202602-104）', highlight: 'negative' },
        { label: '累计净销售额', value: 'USD 170.00', highlight: 'positive' },
        { label: '2 月售后补发成本', value: 'USD 25.00（PKG-8801-D）', highlight: 'warning' },
      ],
      explanation:
        '订单行是防膨胀的核心粒度。本行对应 2 个正常箱（A/B）与 1 个补发箱（D），销售数量恒为 1、原销售恒为 $200；2 月退款 -$30 仅冲减本行。',
      actionLinks: [
        { label: '查看 BS-DESK-001 利润明细', to: '/sku-profit' },
        { label: '查看拆箱防膨胀口径', to: '/data-governance/metrics' },
      ],
    },
    {
      id: 'oi-8801-02',
      category: 'order_line',
      typeLabel: '订单行',
      code: 'OI-8801-02',
      title: '工业风储物边柜 × 1',
      subtitle: '原销售 $100 · 不分摊桌子退款',
      metricLabel: '累计净销售',
      metricValue: '$100',
      metricTone: 'positive',
      status: 'normal',
      x: 350,
      y: 355,
      sourceTable: 'dwd_order_line',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::OI-8801-02',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon SP-API',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '订单行号 (order_line_id)', value: 'OI-8801-02', mono: true },
        { label: '映射标准 SKU', value: 'BS-CAB-002 (mapping v2.4)', mono: true },
        { label: '销售数量', value: '1 件（单箱 PKG-8801-C）' },
        { label: '1 月原商品销售', value: 'USD 100.00', highlight: 'positive' },
        { label: '2 月退款冲减', value: 'USD 0.00（不承担桌子专属退款）' },
        { label: '累计净销售额', value: 'USD 100.00', highlight: 'positive' },
      ],
      explanation:
        '与桌子同单合购的边柜行。REF-202602-104 通过退款分配表明确指向 OI-8801-01，绝不按订单金额比例分摊到本行。',
      actionLinks: [
        { label: '查看 BS-CAB-002 利润明细', to: '/sku-profit' },
      ],
    },
    {
      id: 'sku-desk-001',
      category: 'sku',
      typeLabel: '标准 SKU',
      code: 'BS-DESK-001',
      title: 'Bestier 63" L 型电竞桌',
      subtitle: 'BOM 拆 2 箱 · 0.18 CBM',
      x: 350,
      y: 230,
      sourceTable: 'dim_standard_sku_bom',
      primaryKey: 'SKU::BS-DESK-001::v2.4',
      namespace: {
        entity: 'Bestier 集团主数据',
        sourceSystem: 'MDM / SKU 主数据',
        store: '全渠道标准码',
      },
      desensitizedFields: [
        { label: '标准 SKU', value: 'BS-DESK-001', mono: true },
        { label: '设计拆箱 BOM', value: 'DESK-001-BOX1 + DESK-001-BOX2（2 箱）' },
        { label: '单件体积', value: '0.18 CBM' },
        { label: '映射版本', value: 'v2.4（生效中）', mono: true },
      ],
      explanation:
        'BOM 仅表达设计拆箱结构，实发必须以包裹内容表为准（如 2 月 3 日补发了单块配件板 PKG-8801-D，不能按 BOM 虚造整套 2 箱发货）。',
      actionLinks: [
        { label: '配置 SKU / BOM 映射', to: '/config-center/sku-bom' },
      ],
    },
    {
      id: 'sku-cab-002',
      category: 'sku',
      typeLabel: '标准 SKU',
      code: 'BS-CAB-002',
      title: 'Bestier 工业风储物边柜',
      subtitle: 'BOM 单箱 · 0.11 CBM',
      x: 350,
      y: 485,
      sourceTable: 'dim_standard_sku_bom',
      primaryKey: 'SKU::BS-CAB-002::v2.4',
      namespace: {
        entity: 'Bestier 集团主数据',
        sourceSystem: 'MDM / SKU 主数据',
        store: '全渠道标准码',
      },
      desensitizedFields: [
        { label: '标准 SKU', value: 'BS-CAB-002', mono: true },
        { label: '设计拆箱 BOM', value: 'CAB-002-BOX1（单箱）' },
        { label: '单件体积', value: '0.11 CBM' },
        { label: '映射版本', value: 'v2.4（生效中）', mono: true },
      ],
      explanation: '单箱发货商品，用于对照验证同单不同 SKU 的独立履约与退款隔离。',
      actionLinks: [
        { label: '配置 SKU / BOM 映射', to: '/config-center/sku-bom' },
      ],
    },

    // 右列上方：履约包裹（4 个，支持折叠/展开）
    {
      id: 'pkg-8801-a',
      category: 'package',
      typeLabel: '正常包裹',
      code: 'PKG-8801-A',
      title: 'DESK-001-BOX1（桌架五金）',
      subtitle: '2026-01-29 · FedEx Ground',
      metricLabel: '尾程运费',
      metricValue: '$25',
      metricTone: 'neutral',
      collapsibleGroup: 'packages-8801',
      x: 690,
      y: 30,
      sourceTable: 'dwd_shipment_package',
      primaryKey: 'US_LLC::WMS::PKG-8801-A',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: '海外仓 WMS (US-W1)',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '包裹号', value: 'PKG-8801-A', mono: true },
        { label: '箱码组件', value: 'DESK-001-BOX1（桌架与五金）', mono: true },
        { label: '发运日期', value: '2026-01-29', mono: true },
        { label: '包裹类型', value: '正常履约箱（is_replacement = false）' },
        { label: '尾程运费（海外仓另结）', value: 'USD 25.00' },
        { label: '对销售收入影响', value: '不重复计收入（隶属 OI-8801-01）' },
      ],
      explanation:
        '桌子正常履约第 1 箱。与 BOX2 共同履约 OI-8801-01，不能按包裹数放大销量或销售额。',
    },
    {
      id: 'pkg-8801-b',
      category: 'package',
      typeLabel: '正常包裹',
      code: 'PKG-8801-B',
      title: 'DESK-001-BOX2（L 型主桌板）',
      subtitle: '2026-01-29 · FedEx Ground',
      metricLabel: '尾程运费',
      metricValue: '$20',
      metricTone: 'neutral',
      collapsibleGroup: 'packages-8801',
      x: 690,
      y: 145,
      sourceTable: 'dwd_shipment_package',
      primaryKey: 'US_LLC::WMS::PKG-8801-B',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: '海外仓 WMS (US-W1)',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '包裹号', value: 'PKG-8801-B', mono: true },
        { label: '箱码组件', value: 'DESK-001-BOX2（L 型主桌板）', mono: true },
        { label: '发运日期', value: '2026-01-29', mono: true },
        { label: '包裹类型', value: '正常履约箱（后续因边角磕碰触发 PKG-8801-D 补发）' },
        { label: '尾程运费（海外仓另结）', value: 'USD 20.00' },
      ],
      explanation:
        '桌子正常履约第 2 箱。因运输中主桌板边角轻微破损，2 月 3 日触发免费补发箱 PKG-8801-D。',
    },
    {
      id: 'pkg-8801-d',
      category: 'package',
      typeLabel: '补发包裹',
      code: 'PKG-8801-D',
      title: 'DESK-001-PART-BOARD（补发）',
      subtitle: '2026-02-03 · 0 收入 · 0 销量',
      metricLabel: '售后成本',
      metricValue: '$25',
      metricTone: 'warning',
      status: 'replacement',
      statusText: '免费补发',
      collapsibleGroup: 'packages-8801',
      x: 690,
      y: 260,
      sourceTable: 'dwd_shipment_package',
      primaryKey: 'US_LLC::WMS::PKG-8801-D',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: '海外仓 WMS (US-W1)',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '补发包裹号', value: 'PKG-8801-D', mono: true },
        { label: '关联原订单行', value: 'OI-8801-01（AMZ-202601-8801）', mono: true },
        { label: '关联原破损包裹', value: 'PKG-8801-B', mono: true },
        { label: '补发日期（跨月）', value: '2026-02-03', mono: true },
        { label: '售后补发成本', value: 'USD 25.00（配件 $10 + 运费 $15）', highlight: 'warning' },
        { label: '销量 / 销售收入影响', value: '0 件 / USD 0.00（绝不增销量）', highlight: 'neutral' },
      ],
      explanation:
        '2 月 3 日跨月破损免费补发配件箱：配件 $10 + 运费 $15 = 售后成本 $25，归属 2 月 BS-DESK-001 售后成本；销量与收入均为 0。',
      actionLinks: [
        { label: '查看补发售后口径', to: '/data-governance/metrics' },
        { label: '定位 2 月桌子利润表', to: '/sku-profit' },
      ],
    },
    {
      id: 'pkg-8801-c',
      category: 'package',
      typeLabel: '正常包裹',
      code: 'PKG-8801-C',
      title: 'CAB-002-BOX1（边柜单箱）',
      subtitle: '2026-01-29 · UPS Ground',
      metricLabel: '尾程运费',
      metricValue: '$18',
      metricTone: 'neutral',
      collapsibleGroup: 'packages-8801',
      x: 690,
      y: 375,
      sourceTable: 'dwd_shipment_package',
      primaryKey: 'US_LLC::WMS::PKG-8801-C',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: '海外仓 WMS (US-W1)',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '包裹号', value: 'PKG-8801-C', mono: true },
        { label: '箱码组件', value: 'CAB-002-BOX1', mono: true },
        { label: '发运日期', value: '2026-01-29', mono: true },
        { label: '关联原订单行', value: 'OI-8801-02（BS-CAB-002）', mono: true },
        { label: '尾程运费（海外仓另结）', value: 'USD 18.00' },
      ],
      explanation: '边柜独立单箱包裹，仅关联边柜行 OI-8801-02。',
    },

    // 右列下方：退款 + 结算 + 银行回单（未提供）
    {
      id: 'ref-202602-104',
      category: 'refund',
      typeLabel: '跨月退款',
      code: 'REF-202602-104',
      title: '部分退款（客户留货）',
      subtitle: '2026-02-04 · 退货数量 0',
      metricLabel: '冲减桌子行',
      metricValue: '-$30',
      metricTone: 'negative',
      status: 'refund',
      statusText: '不退货折让',
      x: 690,
      y: 500,
      sourceTable: 'dwd_refund_allocation',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::REF-202602-104::L1',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement / Refund',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '退款事件号', value: 'REF-202602-104', mono: true },
        { label: '退款日期（跨月）', value: '2026-02-04', mono: true },
        { label: '分配指向订单行', value: 'OI-8801-01（仅冲减桌子行，不波及 OI-8801-02）', mono: true },
        { label: '冲减净销售额', value: '-USD 30.00（进 2 月销售调整）', highlight: 'negative' },
        { label: '退货入库数量', value: '0 件（不冲减销量，不重复计售后费）' },
      ],
      explanation:
        '2 月 4 日针对桌子边角磕碰的部分折让退款 -$30，退货数 0。通过退款分配表精准锁定 OI-8801-01，桌子累计净销售变为 $170，边柜维持 $100。',
      actionLinks: [
        { label: '查看跨月退款口径', to: '/data-governance/metrics' },
      ],
    },
    {
      id: 'set-amz-202602-01',
      category: 'settlement',
      typeLabel: '平台结算单',
      code: 'SET-AMZ-202602-01',
      title: 'Amazon 2 月首期结算',
      subtitle: '2026-02-10 · 货款300−佣金45−退款30',
      metricLabel: '平台净打款',
      metricValue: '$225',
      metricTone: 'positive',
      x: 990,
      y: 350,
      sourceTable: 'dwd_platform_settlement_line',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::SET-AMZ-202602-01',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement Report',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '结算单号', value: 'SET-AMZ-202602-01（与 SET-01 为独立案例）', mono: true },
        { label: '结算打款日', value: '2026-02-10', mono: true },
        { label: '商品货款（剔除价外税）', value: '+USD 300.00', highlight: 'positive' },
        { label: '平台佣金 (15%)', value: '-USD 45.00（桌子 -$30 / 边柜 -$15）', highlight: 'negative' },
        { label: '退款抵扣 (REF-202602-104)', value: '-USD 30.00', highlight: 'negative' },
        { label: '平台净打款', value: 'USD 225.00（海外仓 $88 另结，不从此扣）', highlight: 'positive' },
      ],
      explanation:
        '货款 $300 − 佣金 $45 − 退款 $30 = 平台净打款 $225。海外仓正常尾程 $63 与补发成本 $25 由海外仓账单单独结算，不再从 $225 扣除。',
      actionLinks: [
        { label: '前往业财对账中心', to: '/reconciliation/bills' },
      ],
    },
    {
      id: 'bank-unprovided-8801',
      category: 'payout_bank',
      typeLabel: '银行回单',
      code: '未提供',
      title: '银行到账流水验证',
      subtitle: '缺关联 · 需另取银行流水核销',
      status: 'missing',
      statusText: '缺关联 · 未提供',
      isMissing: true,
      x: 990,
      y: 510,
      sourceTable: 'ods_bank_statement_txn',
      primaryKey: 'UNPROVIDED (待银行流水回单核销)',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: '银行网银流水',
        store: 'HSBC US (待匹配)',
      },
      desensitizedFields: [
        { label: '银行回单号', value: '未提供（绝不伪造银行流水号）', highlight: 'warning' },
        { label: '平台净打款应到账', value: 'USD 225.00' },
        { label: '校验结论', value: '平台结算 ≠ 银行实际到账，需另取银行流水验证', highlight: 'warning' },
      ],
      explanation:
        '平台结算单显示净打款 $225，但本样例未提供对应的银行回单流水，系统如实标为「未提供 / 缺关联」，绝不凭结算单号编造回单。',
      actionLinks: [
        { label: '查看三层对账规则', to: '/config-center/recon-rules' },
      ],
    },
  ],
  edges: [
    {
      id: 'e-8801-oms',
      source: 'ord-amz-8801',
      target: 'oms-8801',
      verb: '同步承接',
      cardinality: '1:1',
      isDemoMapping: true,
      joinKeys: ['entity_id', 'source_system', 'store_id', 'source_order_id'],
      matchBasis: '平台订单号桥接中台订单（演示映射）',
      allocatedSummary: '原单 2 件 · $300',
      explanation: '按命名空间限定后的 source_order_id 桥接中台订单，不假设两系统单号相同。',
    },
    {
      id: 'e-oms-erp',
      source: 'oms-8801',
      target: 'erp-unprovided-8801',
      verb: '下推 ERP',
      cardinality: 'M:N',
      isMissing: true,
      missingLabel: '缺关联 · 未提供',
      joinKeys: ['source_order_id', 'source_line_id', 'relation_type'],
      matchBasis: '源系统未回传 ERP 出库单，保留缺关联虚线提示',
      allocatedSummary: '未提供',
      explanation: '无真实 ERP 出库来源时不得伪造单号，用虚线与「缺关联」显式标记。',
    },
    {
      id: 'e-ord-oi1',
      source: 'ord-amz-8801',
      target: 'oi-8801-01',
      verb: '包含行',
      cardinality: '1:N',
      joinKeys: ['order_id', 'order_line_id'],
      matchBasis: '平台订单明细主键拆分',
      allocatedSummary: '1 件 · 原销售 $200',
      explanation: '订单行 OI-8801-01 承载桌子销售数量 1、原销售 $200。',
    },
    {
      id: 'e-ord-oi2',
      source: 'ord-amz-8801',
      target: 'oi-8801-02',
      verb: '包含行',
      cardinality: '1:N',
      joinKeys: ['order_id', 'order_line_id'],
      matchBasis: '平台订单明细主键拆分',
      allocatedSummary: '1 件 · 原销售 $100',
      explanation: '订单行 OI-8801-02 承载边柜销售数量 1、原销售 $100。',
    },
    {
      id: 'e-oi1-sku1',
      source: 'oi-8801-01',
      target: 'sku-desk-001',
      verb: '映射 SKU',
      cardinality: 'N:1',
      joinKeys: ['raw_sku', 'mapping_version=v2.4'],
      matchBasis: '店铺原 SKU 映射标准主数据 SKU',
      allocatedSummary: 'BS-DESK-001（拆 2 箱）',
      explanation: '保留原 SKU 与映射版本 v2.4，支撑跨渠道同款汇总。',
    },
    {
      id: 'e-oi2-sku2',
      source: 'oi-8801-02',
      target: 'sku-cab-002',
      verb: '映射 SKU',
      cardinality: 'N:1',
      joinKeys: ['raw_sku', 'mapping_version=v2.4'],
      matchBasis: '店铺原 SKU 映射标准主数据 SKU',
      allocatedSummary: 'BS-CAB-002（单箱）',
      explanation: '边柜行映射到标准 SKU BS-CAB-002。',
    },
    {
      id: 'e-oi1-pkga',
      source: 'oi-8801-01',
      target: 'pkg-8801-a',
      verb: '发出正常箱',
      cardinality: '1:N',
      joinKeys: ['order_line_id', 'package_id', 'box_no'],
      matchBasis: '实发包裹内容表（BOX1）',
      allocatedSummary: '尾程 $25 · 不增收入',
      explanation: '桌子拆箱第 1 箱（桌架与五金），不增加销量与销售额。',
    },
    {
      id: 'e-oi1-pkgb',
      source: 'oi-8801-01',
      target: 'pkg-8801-b',
      verb: '发出正常箱',
      cardinality: '1:N',
      joinKeys: ['order_line_id', 'package_id', 'box_no'],
      matchBasis: '实发包裹内容表（BOX2）',
      allocatedSummary: '尾程 $20 · 不增收入',
      explanation: '桌子拆箱第 2 箱（主桌板），不增加销量与销售额。',
    },
    {
      id: 'e-oi1-pkgd',
      source: 'oi-8801-01',
      target: 'pkg-8801-d',
      verb: '跨月补发',
      cardinality: '1:N',
      joinKeys: ['order_line_id', 'is_replacement=true', 'orig_package_id=PKG-8801-B'],
      matchBasis: '售后补发单绑定原订单行 OI-8801-01 与原箱 PKG-8801-B',
      allocatedSummary: '售后成本 $25 · 0 收入 · 0 销量',
      explanation: '2026-02-03 补发配件箱，配件 $10 + 运费 $15 进 2 月桌子售后成本。',
    },
    {
      id: 'e-oi2-pkgc',
      source: 'oi-8801-02',
      target: 'pkg-8801-c',
      verb: '发出正常箱',
      cardinality: '1:1',
      joinKeys: ['order_line_id', 'package_id', 'box_no'],
      matchBasis: '实发包裹内容表（CAB-002-BOX1）',
      allocatedSummary: '尾程 $18 · 不增收入',
      explanation: '边柜单箱发运。',
    },
    {
      id: 'e-oi1-ref',
      source: 'oi-8801-01',
      target: 'ref-202602-104',
      verb: '跨月冲减',
      cardinality: '1:N',
      joinKeys: ['refund_line_id', 'orig_order_line_id=OI-8801-01'],
      matchBasis: '退款分配表精准指向桌子行，不波及边柜行 OI-8801-02',
      allocatedSummary: '冲减 -$30 · 退货数 0',
      explanation: '2 月 4 日部分退款不退货，仅冲减桌子行净销售（$200 → $170）。',
    },
    {
      id: 'e-oi1-set',
      source: 'oi-8801-01',
      target: 'set-amz-202602-01',
      verb: '货款/佣金入账',
      cardinality: 'N:1',
      joinKeys: ['source_tx_id', 'settlement_line_id', 'settlement_id'],
      matchBasis: '结算明细归集：桌子货款 +$200、佣金 -$30',
      allocatedSummary: '货款 +$200 / 佣金 -$30',
      explanation: '桌子行商品货款与 15% 佣金进入 2 月首期结算单。',
    },
    {
      id: 'e-oi2-set',
      source: 'oi-8801-02',
      target: 'set-amz-202602-01',
      verb: '货款/佣金入账',
      cardinality: 'N:1',
      joinKeys: ['source_tx_id', 'settlement_line_id', 'settlement_id'],
      matchBasis: '结算明细归集：边柜货款 +$100、佣金 -$15',
      allocatedSummary: '货款 +$100 / 佣金 -$15',
      explanation: '边柜行商品货款与 15% 佣金进入 2 月首期结算单。',
    },
    {
      id: 'e-ref-set',
      source: 'ref-202602-104',
      target: 'set-amz-202602-01',
      verb: '扣减回款',
      cardinality: 'N:1',
      joinKeys: ['refund_id', 'settlement_line_id', 'settlement_id'],
      matchBasis: '退款扣款随 2 月首期结算单抵扣',
      allocatedSummary: '退款抵扣 -$30',
      explanation: '退款 -$30 在结算单中扣减，形成净打款 $225（300 − 45 − 30）。',
    },
    {
      id: 'e-set-bank',
      source: 'set-amz-202602-01',
      target: 'bank-unprovided-8801',
      verb: '银行核销',
      cardinality: '1:N',
      isMissing: true,
      missingLabel: '缺关联 · 银行回单未提供',
      joinKeys: ['settlement_id', 'payout_id', 'bank_txn_id'],
      matchBasis: '尚未导入银行到账流水，保留虚线与文字提醒',
      allocatedSummary: '应到账 $225 · 回单未提供',
      explanation: '平台净打款 $225 需另取银行流水验证，绝不伪造银行回单。',
    },
  ],
  collapsedPackageNode: {
    groupKey: 'packages-8801',
    node: {
      id: 'pkg-group-8801',
      category: 'package',
      typeLabel: '包裹汇总（已折叠）',
      code: '4 个包裹',
      title: '3 正常箱 + 1 跨月补发箱',
      subtitle: '双击或点击上方按钮展开全部包裹',
      metricLabel: '售后补发 / 尾程',
      metricValue: '$25 / $63',
      metricTone: 'warning',
      status: 'replacement',
      statusText: '已折叠 · 4 箱',
      x: 690,
      y: 185,
      sourceTable: 'dwd_shipment_package (按订单聚合)',
      primaryKey: 'US_LLC::WMS::AMZ-202601-8801::PKG_GROUP(4)',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: '海外仓 WMS (US-W1)',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '正常履约包裹', value: '3 箱（PKG-8801-A / B / C，尾程 $63）' },
        { label: '售后补发包裹', value: '1 箱（PKG-8801-D，2 月 3 日，售后成本 $25）', highlight: 'warning' },
        { label: '原商品销售（恒定）', value: 'USD 300.00（不受折叠或展开影响）', highlight: 'positive' },
        { label: '订单累计净销售（恒定）', value: 'USD 270.00（绝不按画布节点求和）', highlight: 'positive' },
      ],
      explanation:
        '折叠重复同类节点后，画布更聚焦核心单据链路；无论折叠还是展开 4 个包裹，原销售恒为 $300、累计净销售恒为 $270。',
    },
    edges: [
      {
        id: 'e-oi1-pkggroup',
        source: 'oi-8801-01',
        target: 'pkg-group-8801',
        verb: '发运 + 补发',
        cardinality: '1:3',
        joinKeys: ['order_line_id=OI-8801-01', 'package_id IN (A,B,D)'],
        matchBasis: '桌子行关联 2 正常箱 + 1 补发箱（折叠展示）',
        allocatedSummary: '2 正常箱 $45 + 1 补发箱 $25',
        explanation: '展开后可查看 PKG-8801-A/B/D 明细；聚合展示不改变订单行金额。',
      },
      {
        id: 'e-oi2-pkggroup',
        source: 'oi-8801-02',
        target: 'pkg-group-8801',
        verb: '发运正常箱',
        cardinality: '1:1',
        joinKeys: ['order_line_id=OI-8801-02', 'package_id=PKG-8801-C'],
        matchBasis: '边柜行关联 1 正常箱（折叠展示）',
        allocatedSummary: '1 正常箱 $18',
        explanation: '展开后可查看 PKG-8801-C 明细。',
      },
    ],
  },
}

/**
 * 验收测试辅助：给 AMZ-202601-8801 叠加「同单同 SKU 第二行 OI-8801-03」，
 * 证明系统不会把同单相同 SKU 两行直接合并，且 REF-202602-104 只冲减 OI-8801-01。
 */
export function buildCase8801WithSecondSameSkuLine(): RelationCase {
  const extraLineNode: RelationNode = {
    id: 'oi-8801-03-test',
    category: 'order_line',
    typeLabel: '订单行（同SKU测试行）',
    code: 'OI-8801-03',
    title: '63" L 型电竞桌 × 1（独立行）',
    subtitle: '同单同 SKU 不合并 · 不分摊退款',
    metricLabel: '本行净销售',
    metricValue: '$200',
    metricTone: 'positive',
    status: 'demo_mapping',
    statusText: '防合并验证行',
    isDemoMapping: true,
    x: 350,
    y: 595,
    sourceTable: 'dwd_order_line (验收演示行)',
    primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::OI-8801-03',
    namespace: {
      entity: 'Bestier US LLC',
      sourceSystem: 'Amazon SP-API',
      store: 'AMZ-US-MAIN',
    },
    desensitizedFields: [
      { label: '订单行号 (order_line_id)', value: 'OI-8801-03', mono: true },
      { label: '映射标准 SKU', value: 'BS-DESK-001（与 OI-8801-01 同款）', mono: true },
      { label: '原商品销售', value: 'USD 200.00', highlight: 'positive' },
      { label: '退款冲减', value: 'USD 0.00（REF-202602-104 仅关联 OI-8801-01）' },
    ],
    explanation:
      '同单相同 SKU 两行必须各自保留 order_line_id，绝不能合并成一行；选中 REF-202602-104 时，仅高亮并冲减 OI-8801-01，绝不误伤 OI-8801-03。',
  }

  const extraEdges: RelationEdge[] = [
    {
      id: 'e-ord-oi3-test',
      source: 'ord-amz-8801',
      target: 'oi-8801-03-test',
      verb: '包含独立行',
      cardinality: '1:N',
      isDemoMapping: true,
      joinKeys: ['order_id', 'order_line_id=OI-8801-03'],
      matchBasis: '同单同 SKU 独立行验证（禁止按 order_id + sku 强行合并）',
      allocatedSummary: '1 件 · $200（独立行）',
      explanation: '保留独立 order_line_id，防止退货/赠品/阶梯价混为一谈。',
    },
    {
      id: 'e-oi3-sku1-test',
      source: 'oi-8801-03-test',
      target: 'sku-desk-001',
      verb: '映射同款 SKU',
      cardinality: 'N:1',
      isDemoMapping: true,
      joinKeys: ['raw_sku', 'mapping_version=v2.4'],
      matchBasis: '多订单行指向同一标准 SKU BS-DESK-001',
      allocatedSummary: 'BS-DESK-001',
      explanation: '同单两行均映射至 BS-DESK-001，但退款分配严格绑定到 OI-8801-01。',
    },
  ]

  return {
    ...CASE_AMZ_8801,
    nodes: [...CASE_AMZ_8801.nodes, extraLineNode],
    edges: [...CASE_AMZ_8801.edges, ...extraEdges],
  }
}

// ============================================================================
// 案例 2：SET-01（独立案例 · 两笔打款 PAY-01 $200 + PAY-02 $130 反查不重复）
// ============================================================================

const CASE_SET_01: RelationCase = {
  id: 'SET-01',
  shortLabel: 'SET-01（双打款不重复）',
  title: '结算批次 SET-01 拆两笔打款与银行核销（独立案例）',
  subtitle: 'AMZ-001 + AMZ-002 → 结算批次 SET-01 ($330) → PAY-01 ($200) + PAY-02 ($130)',
  entity: 'Bestier US LLC',
  channel: 'Amazon US (3P)',
  store: 'AMZ-US-MAIN',
  periodRange: '2026-02-01 ~ 2026-02-14 结算批次 · 2/17 & 2/18 分两笔到账',
  independentNotice:
    '重要区分：SET-01（订单 AMZ-001 / AMZ-002，拆两笔打款 $200 + $130）与 AMZ-202601-8801 对应的 SET-AMZ-202602-01 是完全独立的两个案例，互不混算。',
  summaryMetrics: [
    {
      label: '关联订单净额（2 单）',
      value: '$400',
      subtext: 'AMZ-001 ($200) + AMZ-002 ($200)，反查双打款绝不翻倍',
      tone: 'default',
      linkTo: '/reconciliation/bills',
      linkLabel: '查看三层对账',
    },
    {
      label: '批次应结 / 实结',
      value: '$340 / $330',
      subtext: 'AMZ-001 平台多扣佣金 -$10（申诉中）',
      tone: 'warning',
      linkTo: '/reconciliation/exceptions',
      linkLabel: '查看差异申诉',
    },
    {
      label: '拆笔打款合计（恒定）',
      value: '$330',
      subtext: 'PAY-01 ($200) + PAY-02 ($130) 精确核销，不重复',
      tone: 'positive',
      linkTo: '/data-governance/metrics',
      linkLabel: '查看资金口径',
    },
  ],
  quickFocusHints: [
    {
      label: '反查打款 PAY-01 ($200)',
      nodeId: 'pay-01',
      description: '追溯银行流水 BANK-HSBC-0217-01 与上游批次 SET-01（不重复叠加订单额）',
    },
    {
      label: '反查打款 PAY-02 ($130)',
      nodeId: 'pay-02',
      description: '追溯银行流水 BANK-HSBC-0218-02，与 PAY-01 合计足额平账 $330',
    },
    {
      label: '定位佣金差异 AMZ-001',
      nodeId: 'ord-amz-001',
      description: '合同约定佣金 -$30，平台实扣 -$40，批次差异 -$10 保留申诉',
    },
  ],
  nodes: [
    {
      id: 'ord-amz-001',
      category: 'platform_order',
      typeLabel: '平台订单',
      code: 'AMZ-001',
      title: 'Amazon US 订单 #001',
      subtitle: '2026-02-01 · 佣金多扣 -$10',
      metricLabel: '订单净额',
      metricValue: '$200',
      metricTone: 'warning',
      status: 'dispute',
      statusText: '佣金差异 -$10',
      x: 40,
      y: 95,
      sourceTable: 'dwd_biz_recon_order',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::AMZ-001',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon SP-API',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '订单号', value: 'AMZ-001', mono: true },
        { label: '交易流水号', value: 'TXN-AMZ-20260201-001', mono: true },
        { label: '订单净额', value: 'USD 200.00', highlight: 'positive' },
        { label: '约定佣金 (15%)', value: '-USD 30.00' },
        { label: '平台实扣佣金 (误按 20%)', value: '-USD 40.00（多扣 -$10 申诉中）', highlight: 'negative' },
      ],
      explanation:
        '中台与平台交易额一致 $200，但在结算层 SET-01 平台误按 20% 扣佣金 $40（多扣 $10），差额保留申诉不强行平账。',
      actionLinks: [{ label: '前往业财三层对账', to: '/reconciliation/bills' }],
    },
    {
      id: 'ord-amz-002',
      category: 'platform_order',
      typeLabel: '平台订单',
      code: 'AMZ-002',
      title: 'Amazon US 订单 #002',
      subtitle: '2026-02-01 · 佣金正常 -$30',
      metricLabel: '订单净额',
      metricValue: '$200',
      metricTone: 'positive',
      x: 40,
      y: 310,
      sourceTable: 'dwd_biz_recon_order',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::AMZ-002',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon SP-API',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '订单号', value: 'AMZ-002', mono: true },
        { label: '交易流水号', value: 'TXN-AMZ-20260201-002', mono: true },
        { label: '订单净额', value: 'USD 200.00', highlight: 'positive' },
        { label: '平台佣金 (15%)', value: '-USD 30.00（无差异）' },
      ],
      explanation: '与 AMZ-001 同属结算批次 SET-01，交易与佣金均正常对平。',
    },
    {
      id: 'txn-001',
      category: 'order_line',
      typeLabel: '平台交易',
      code: 'TXN-0201-001',
      title: '交易与结算明细 #001',
      subtitle: '货款 +$200 · 实扣佣金 -$40',
      metricLabel: '明细净额',
      metricValue: '$160',
      metricTone: 'warning',
      x: 340,
      y: 95,
      sourceTable: 'dwd_platform_settlement_line',
      primaryKey: 'US_LLC::AMZ::TXN-AMZ-20260201-001',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '来源交易号', value: 'TXN-AMZ-20260201-001', mono: true },
        { label: '费用行', value: 'FEE-01 (+$200) / FEE-02 (-$40)' },
        { label: '结算差异', value: '-USD 10.00', highlight: 'negative' },
      ],
      explanation: '交易明细先归集到订单粒度，再汇入结算批次 SET-01。',
    },
    {
      id: 'txn-002',
      category: 'order_line',
      typeLabel: '平台交易',
      code: 'TXN-0201-002',
      title: '交易与结算明细 #002',
      subtitle: '货款 +$200 · 实扣佣金 -$30',
      metricLabel: '明细净额',
      metricValue: '$170',
      metricTone: 'positive',
      x: 340,
      y: 310,
      sourceTable: 'dwd_platform_settlement_line',
      primaryKey: 'US_LLC::AMZ::TXN-AMZ-20260201-002',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '来源交易号', value: 'TXN-AMZ-20260201-002', mono: true },
        { label: '费用行', value: 'FEE-03 (+$200) / FEE-04 (-$30)' },
        { label: '结算差异', value: 'USD 0.00' },
      ],
      explanation: '正常结算明细行，净额 $170 汇入 SET-01。',
    },
    {
      id: 'set-01',
      category: 'settlement',
      typeLabel: '结算批次',
      code: 'SET-01',
      title: 'Amazon 结算批次 SET-01',
      subtitle: '应结 $340 · 实结 $330 · 差 -$10',
      metricLabel: '批次实结',
      metricValue: '$330',
      metricTone: 'warning',
      status: 'dispute',
      statusText: '独立案例 · 差 -$10',
      x: 640,
      y: 200,
      sourceTable: 'dwd_settlement_batch',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::SET-01',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '结算批次号', value: 'SET-01（独立于 SET-AMZ-202602-01）', mono: true },
        { label: '账期范围', value: '2026-02-01 ~ 2026-02-14', mono: true },
        { label: '批次应结 / 实结', value: 'USD 340.00 / USD 330.00', highlight: 'warning' },
        { label: '拆笔打款分配', value: 'PAY-01 ($200) + PAY-02 ($130) = $330' },
        { label: '防重复原则', value: '批次级打款绝不可直接显示为每笔订单回款' },
      ],
      explanation:
        'SET-01 汇总 2 笔订单形成 $330 实结，并拆为 PAY-01 ($200) 和 PAY-02 ($130) 两笔打款。通过批次→打款分配表关联，反查任一打款都不会把上游订单额重复计算两遍。',
      actionLinks: [{ label: '在三层对账查看 SET-01', to: '/reconciliation/bills' }],
    },
    {
      id: 'pay-01',
      category: 'payout_bank',
      typeLabel: '平台打款',
      code: 'PAY-01',
      title: '拆分打款 #1（2/17 到账）',
      subtitle: 'HSBC US USD-8821',
      metricLabel: '打款金额',
      metricValue: '$200',
      metricTone: 'positive',
      x: 930,
      y: 95,
      sourceTable: 'dwd_payout_allocation',
      primaryKey: 'US_LLC::AMZ::PAY-01',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Payout / HSBC',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '打款单号', value: 'PAY-01', mono: true },
        { label: '归属结算批次', value: 'SET-01（占批次 200 / 330）', mono: true },
        { label: '对应银行流水', value: 'BANK-HSBC-0217-01（2026-02-17 到账 $200）', mono: true },
        { label: '收款账户', value: 'HSBC US USD-8821' },
      ],
      explanation:
        'SET-01 拆分的第一笔打款 $200，已与银行流水 BANK-HSBC-0217-01 足额核销。',
    },
    {
      id: 'pay-02',
      category: 'payout_bank',
      typeLabel: '平台打款',
      code: 'PAY-02',
      title: '拆分打款 #2（2/18 到账）',
      subtitle: 'HSBC US USD-8821',
      metricLabel: '打款金额',
      metricValue: '$130',
      metricTone: 'positive',
      x: 930,
      y: 310,
      sourceTable: 'dwd_payout_allocation',
      primaryKey: 'US_LLC::AMZ::PAY-02',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Payout / HSBC',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '打款单号', value: 'PAY-02', mono: true },
        { label: '归属结算批次', value: 'SET-01（占批次 130 / 330）', mono: true },
        { label: '对应银行流水', value: 'BANK-HSBC-0218-02（2026-02-18 到账 $130）', mono: true },
        { label: '收款账户', value: 'HSBC US USD-8821' },
      ],
      explanation:
        'SET-01 拆分的第二笔打款 $130，2 月 18 日到账后与 PAY-01 合计 $330 足额核销（SET-01 结算 -$10 申诉差异仍独立保留）。',
    },
  ],
  edges: [
    {
      id: 'e-amz1-txn1',
      source: 'ord-amz-001',
      target: 'txn-001',
      verb: '生成交易',
      cardinality: '1:1',
      joinKeys: ['order_id=AMZ-001', 'source_tx_id=TXN-AMZ-20260201-001'],
      matchBasis: '平台交易流水按原订单号精准匹配',
      allocatedSummary: '货款 $200 / 佣金 -$40',
      explanation: '订单交易先在明细层核算差异（-$10），再汇总进入批次。',
    },
    {
      id: 'e-amz2-txn2',
      source: 'ord-amz-002',
      target: 'txn-002',
      verb: '生成交易',
      cardinality: '1:1',
      joinKeys: ['order_id=AMZ-002', 'source_tx_id=TXN-AMZ-20260201-002'],
      matchBasis: '平台交易流水按原订单号精准匹配',
      allocatedSummary: '货款 $200 / 佣金 -$30',
      explanation: '订单交易正常汇入批次。',
    },
    {
      id: 'e-txn1-set01',
      source: 'txn-001',
      target: 'set-01',
      verb: '汇入批次',
      cardinality: 'N:1',
      joinKeys: ['settlement_line_id', 'settlement_batch_id=SET-01'],
      matchBasis: '多笔交易明细归集为单张结算批次',
      allocatedSummary: '净计入 +$160',
      explanation: 'AMZ-001 净额 $160 汇入 SET-01。',
    },
    {
      id: 'e-txn2-set01',
      source: 'txn-002',
      target: 'set-01',
      verb: '汇入批次',
      cardinality: 'N:1',
      joinKeys: ['settlement_line_id', 'settlement_batch_id=SET-01'],
      matchBasis: '多笔交易明细归集为单张结算批次',
      allocatedSummary: '净计入 +$170',
      explanation: 'AMZ-002 净额 $170 汇入 SET-01，合计 $330。',
    },
    {
      id: 'e-set01-pay01',
      source: 'set-01',
      target: 'pay-01',
      verb: '拆笔打款 #1',
      cardinality: '1:N',
      joinKeys: ['settlement_batch_id=SET-01', 'payout_id=PAY-01', 'bank_txn_id=BANK-HSBC-0217-01'],
      matchBasis: '批次与打款分配表（按分配额记录，不重复复制批次总额）',
      allocatedSummary: '分配打款 $200（已到账）',
      explanation: 'PAY-01 核销批次 $330 中的 $200，绝不把 $200 直接等同于 AMZ-001 单笔回款。',
      forbiddenPractice: '禁止将批次打款额直接复制到每笔订单行，导致反查两笔打款时订单额翻倍。',
    },
    {
      id: 'e-set01-pay02',
      source: 'set-01',
      target: 'pay-02',
      verb: '拆笔打款 #2',
      cardinality: '1:N',
      joinKeys: ['settlement_batch_id=SET-01', 'payout_id=PAY-02', 'bank_txn_id=BANK-HSBC-0218-02'],
      matchBasis: '批次与打款分配表（按分配额记录，不重复复制批次总额）',
      allocatedSummary: '分配打款 $130（已到账）',
      explanation: 'PAY-02 核销批次剩余 $130，两笔打款合计 $330 精确平账。',
      forbiddenPractice: '禁止跳过批次层直接将订单与打款做笛卡尔关联。',
    },
  ],
}

// ============================================================================
// 案例 3：REF-B（孤立缺原单异常 · 虚线标“缺关联” · 跳转 DMN 决策依据）
// ============================================================================

const CASE_REF_B: RelationCase = {
  id: 'REF-B',
  shortLabel: 'REF-B（孤立缺原单异常）',
  title: '孤立退款 REF-B 缺原单关联与暂挂处理',
  subtitle: '原单未找到 → 保留孤立节点与「缺关联」虚线，仅展示已证实扣款 -$40',
  entity: 'Bestier US LLC',
  channel: 'Amazon US (3P)',
  store: 'AMZ-US-MAIN',
  periodRange: '2026-02 账期 · 差异暂挂待找原单',
  independentNotice:
    '异常治理原则：关系不存在时必须保留孤立节点并用虚线+「缺关联」文字标明，严禁按金额猜测原单；已核实扣款按 DMN 业务决策表暂挂处理。',
  summaryMetrics: [
    {
      label: '原订单关联状态',
      value: '缺关联（孤立）',
      subtext: '未找到原单前禁止猜单、禁止自动关闭差异',
      tone: 'warning',
      linkTo: '/config-center/decisions',
      linkLabel: '查看 DMN 决策依据',
    },
    {
      label: '已证实平台扣款',
      value: '-$40',
      subtext: '仅记录已核实的实际扣款，不将未核实申请计入',
      tone: 'negative',
      linkTo: '/reconciliation/vouchers',
      linkLabel: '查看差异制证工作台',
    },
    {
      label: '治理动作',
      value: '获批暂挂 · 保留差异号',
      subtext: '后续找到原单后转正常退款或修订重分类',
      tone: 'default',
      linkTo: '/config-center/decisions',
      linkLabel: '跳转决策表',
    },
  ],
  quickFocusHints: [
    {
      label: '检查孤立退款 REF-B',
      nodeId: 'ref-b-node',
      description: '查看缺原单状态下已核实扣款 -$40 与暂挂规则',
    },
    {
      label: '查看缺关联边原因',
      nodeId: 'ord-missing-refb',
      description: '虚线 + 文字「缺关联」明确标识原单未找到，不靠颜色区分',
    },
  ],
  nodes: [
    {
      id: 'ord-missing-refb',
      category: 'platform_order',
      typeLabel: '原平台订单',
      code: '缺关联 · 未找到',
      title: '原订单未匹配',
      subtitle: '禁止按金额 $40 猜测原单',
      status: 'missing',
      statusText: '缺关联',
      isMissing: true,
      x: 110,
      y: 190,
      sourceTable: 'ods_amazon_order_header',
      primaryKey: 'MISSING (原单待查证)',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon SP-API',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '匹配状态', value: '缺关联（源表无匹配订单号）', highlight: 'warning' },
        { label: '禁止行为', value: '严禁按退款金额 $40 模糊猜测同金额历史订单' },
        { label: '后续闭环', value: '查明原单号（如 AMZ-099）后再补录分配表' },
      ],
      explanation:
        '关系不存在时保留占位孤立提示与虚线边，明确告知财务人员「缺关联」，等待责任人查实原单后再转正常退款。',
      actionLinks: [
        { label: '查看 DMN 缺原单决策表', to: '/config-center/decisions' },
      ],
    },
    {
      id: 'ref-b-node',
      category: 'refund',
      typeLabel: '孤立退款事件',
      code: 'REF-B',
      title: '无原单退款事件 REF-B',
      subtitle: '2026-02-12 · 已核实扣款 · 暂挂',
      metricLabel: '已核实扣款',
      metricValue: '-$40',
      metricTone: 'negative',
      status: 'refund',
      statusText: '孤立节点 · 暂挂',
      x: 470,
      y: 190,
      sourceTable: 'dwd_refund_event',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::REF-B',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement / Refund',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '退款单号', value: 'REF-B', mono: true },
        { label: '原订单关联', value: '缺关联（保留孤立节点）', highlight: 'warning' },
        { label: '已证实扣款金额', value: '-USD 40.00', highlight: 'negative' },
        { label: '决策处理结论', value: '已核实扣款且有获批方案 → 差异暂挂制证' },
        { label: '关联差异单', value: 'DIFF-REF-B-202602（推送 ERP 后不自动关闭）', mono: true },
      ],
      explanation:
        'REF-B 缺少原订单号，但已证实平台实际扣款 -$40 且获得批准暂挂方案，因此仅展示退款与已证实扣款，并提供查看 DMN 决策依据入口。',
      actionLinks: [
        { label: '查看 DMN 业务决策依据', to: '/config-center/decisions' },
        { label: '前往差异制证工作台', to: '/reconciliation/vouchers' },
      ],
    },
    {
      id: 'set-refb-deduct',
      category: 'settlement',
      typeLabel: '已证实扣款',
      code: 'SET-DEDUCT-REF-B',
      title: '平台已核实扣款明细',
      subtitle: '2026-02 结算单扣减 -$40',
      metricLabel: '实扣金额',
      metricValue: '-$40',
      metricTone: 'negative',
      x: 830,
      y: 190,
      sourceTable: 'dwd_platform_settlement_line',
      primaryKey: 'US_LLC::AMZ::AMZ-US-MAIN::SET-DEDUCT-REF-B',
      namespace: {
        entity: 'Bestier US LLC',
        sourceSystem: 'Amazon Settlement',
        store: 'AMZ-US-MAIN',
      },
      desensitizedFields: [
        { label: '扣款明细键', value: 'SET-DEDUCT-REF-B', mono: true },
        { label: '核实状态', value: '已证实扣款（非仅申请）', highlight: 'warning' },
        { label: '账务暂挂科目', value: '其他应收/待查明退款差异（保留辅助核算 REF-B）' },
      ],
      explanation:
        '仅展示已被平台结算单证实发生的扣款 -$40；若仅有退款申请而无扣款实证，则不得进入此节点。',
      actionLinks: [
        { label: '查看 DMN 决策依据', to: '/config-center/decisions' },
      ],
    },
  ],
  edges: [
    {
      id: 'e-refb-missing-order',
      source: 'ord-missing-refb',
      target: 'ref-b-node',
      verb: '缺关联',
      cardinality: '0:1',
      isMissing: true,
      missingLabel: '缺关联 · 原单未找到',
      joinKeys: ['orig_order_line_id = NULL'],
      matchBasis: '原单缺失，虚线 + 文字「缺关联」显式标记，不依赖颜色区分',
      allocatedSummary: '未分配至原单行',
      explanation: '按 DMN 规则禁止按金额猜原单；找到原单后再建立正式分配记录。',
      forbiddenPractice: '禁止按金额 $40 猜测原订单，或强行挂靠到同日其他订单。',
    },
    {
      id: 'e-refb-set',
      source: 'ref-b-node',
      target: 'set-refb-deduct',
      verb: '已证实扣款',
      cardinality: '1:1',
      joinKeys: ['refund_id=REF-B', 'settlement_line_id=SET-DEDUCT-REF-B'],
      matchBasis: '结算明细扣款流水核实',
      allocatedSummary: '实扣 -$40（获批暂挂）',
      explanation: '退款事件与平台已证实扣款存在确凿对应关系，可单独做差异暂挂。',
    },
  ],
}

export const RELATION_CASES: Record<RelationCase['id'], RelationCase> = {
  'AMZ-202601-8801': CASE_AMZ_8801,
  'SET-01': CASE_SET_01,
  'REF-B': CASE_REF_B,
}

export const CASE_PRESET_LIST: RelationCase[] = [
  CASE_AMZ_8801,
  CASE_SET_01,
  CASE_REF_B,
]

// ============================================================================
// 全局反查索引 & SKU 多命中消歧数据
// ============================================================================

export const SEARCH_INDEX: SearchIndexItem[] = [
  {
    query: 'AMZ-202601-8801',
    label: 'AMZ-202601-8801 · Amazon US 3P 订单',
    categoryLabel: '平台订单',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'ord-amz-8801',
    store: 'AMZ-US-MAIN',
    date: '2026-01-28',
    note: '1 单 2 件 → 3 正常箱 + 1 补发箱 + 跨月退款',
  },
  {
    query: 'OI-8801-01',
    label: 'OI-8801-01 · 桌子订单行 (BS-DESK-001)',
    categoryLabel: '订单行',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'oi-8801-01',
    store: 'AMZ-US-MAIN',
    date: '2026-01-28',
    sku: 'BS-DESK-001',
    note: '原销售 $200 → 2 月退款 -$30 → 净销售 $170',
  },
  {
    query: 'OI-8801-02',
    label: 'OI-8801-02 · 边柜订单行 (BS-CAB-002)',
    categoryLabel: '订单行',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'oi-8801-02',
    store: 'AMZ-US-MAIN',
    date: '2026-01-28',
    sku: 'BS-CAB-002',
    note: '原销售 $100，不分摊桌子退款',
  },
  {
    query: 'PKG-8801-D',
    label: 'PKG-8801-D · 2 月 3 日免费补发配件箱',
    categoryLabel: '补发包裹',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'pkg-8801-d',
    store: 'AMZ-US-MAIN',
    date: '2026-02-03',
    sku: 'BS-DESK-001',
    note: '反查至桌子行 OI-8801-01、原单与补发费用 $25（0 收入）',
  },
  {
    query: 'PKG-8801-A',
    label: 'PKG-8801-A · 桌子正常箱 BOX1',
    categoryLabel: '正常包裹',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'pkg-8801-a',
    store: 'AMZ-US-MAIN',
    date: '2026-01-29',
    sku: 'BS-DESK-001',
    note: '尾程 $25，不增销量与收入',
  },
  {
    query: 'PKG-8801-B',
    label: 'PKG-8801-B · 桌子正常箱 BOX2',
    categoryLabel: '正常包裹',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'pkg-8801-b',
    store: 'AMZ-US-MAIN',
    date: '2026-01-29',
    sku: 'BS-DESK-001',
    note: '尾程 $20，后续触发 PKG-8801-D 补发',
  },
  {
    query: 'PKG-8801-C',
    label: 'PKG-8801-C · 边柜正常箱 BOX1',
    categoryLabel: '正常包裹',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'pkg-8801-c',
    store: 'AMZ-US-MAIN',
    date: '2026-01-29',
    sku: 'BS-CAB-002',
    note: '尾程 $18，归属边柜行 OI-8801-02',
  },
  {
    query: 'REF-202602-104',
    label: 'REF-202602-104 · 2 月 4 日跨月部分退款 -$30',
    categoryLabel: '退款事件',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'ref-202602-104',
    store: 'AMZ-US-MAIN',
    date: '2026-02-04',
    sku: 'BS-DESK-001',
    note: '仅冲减桌子行 OI-8801-01，退货数 0，不波及边柜行',
  },
  {
    query: 'SET-AMZ-202602-01',
    label: 'SET-AMZ-202602-01 · 2 月 10 日平台结算单 ($225)',
    categoryLabel: '结算单',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'set-amz-202602-01',
    store: 'AMZ-US-MAIN',
    date: '2026-02-10',
    note: '独立案例（非 SET-01）：300 − 佣金 45 − 退款 30 = 净打款 225',
  },
  {
    query: 'SET-01',
    label: 'SET-01 · 双打款独立结算批次 ($330)',
    categoryLabel: '结算批次',
    caseId: 'SET-01',
    focusNodeId: 'set-01',
    store: 'AMZ-US-MAIN',
    date: '2026-02-15',
    note: '独立案例：PAY-01 ($200) + PAY-02 ($130) 反查不重复',
  },
  {
    query: 'PAY-01',
    label: 'PAY-01 · SET-01 拆分打款 #1 ($200)',
    categoryLabel: '打款号',
    caseId: 'SET-01',
    focusNodeId: 'pay-01',
    store: 'AMZ-US-MAIN',
    date: '2026-02-17',
    note: '银行流水 BANK-HSBC-0217-01，反查 SET-01 不重复',
  },
  {
    query: 'PAY-02',
    label: 'PAY-02 · SET-01 拆分打款 #2 ($130)',
    categoryLabel: '打款号',
    caseId: 'SET-01',
    focusNodeId: 'pay-02',
    store: 'AMZ-US-MAIN',
    date: '2026-02-18',
    note: '银行流水 BANK-HSBC-0218-02，与 PAY-01 合计 $330',
  },
  {
    query: 'AMZ-001',
    label: 'AMZ-001 · SET-01 佣金差异订单 ($200)',
    categoryLabel: '平台订单',
    caseId: 'SET-01',
    focusNodeId: 'ord-amz-001',
    store: 'AMZ-US-MAIN',
    date: '2026-02-01',
    note: '平台多扣佣金 -$10 申诉中',
  },
  {
    query: 'AMZ-002',
    label: 'AMZ-002 · SET-01 正常订单 ($200)',
    categoryLabel: '平台订单',
    caseId: 'SET-01',
    focusNodeId: 'ord-amz-002',
    store: 'AMZ-US-MAIN',
    date: '2026-02-01',
    note: '交易与佣金均正常',
  },
  {
    query: 'REF-B',
    label: 'REF-B · 孤立缺原单退款异常 (-$40)',
    categoryLabel: '退款异常',
    caseId: 'REF-B',
    focusNodeId: 'ref-b-node',
    store: 'AMZ-US-MAIN',
    date: '2026-02-12',
    note: '缺原单关联，已核实扣款暂挂，可查 DMN 决策依据',
  },
  {
    query: 'BS-DESK-001',
    label: 'BS-DESK-001 · 63" L 型电竞桌（多店铺命中，需选店铺/日期）',
    categoryLabel: '标准 SKU',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'sku-desk-001',
    store: 'AMZ-US-MAIN',
    date: '2026-01-28',
    sku: 'BS-DESK-001',
    note: '命中多渠道订单，先选店铺与日期再选订单',
  },
  {
    query: 'BS-CAB-002',
    label: 'BS-CAB-002 · 工业风储物边柜',
    categoryLabel: '标准 SKU',
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'sku-cab-002',
    store: 'AMZ-US-MAIN',
    date: '2026-01-28',
    sku: 'BS-CAB-002',
    note: '关联订单 AMZ-202601-8801 / OI-8801-02',
  },
]

export const SKU_MULTI_HITS: Record<string, SkuHitCandidate[]> = {
  'BS-DESK-001': [
    {
      sku: 'BS-DESK-001',
      productName: 'Bestier 63" L 型电竞桌',
      store: 'AMZ-US-MAIN (Amazon US 3P)',
      channelMode: '3P',
      orderDate: '2026-01-28',
      orderId: 'AMZ-202601-8801',
      caseId: 'AMZ-202601-8801',
      focusNodeId: 'oi-8801-01',
      summary: '1 月下单 · 拆 2 正常箱 + 2 月补发箱 PKG-8801-D + 2 月部分退款 -$30',
    },
    {
      sku: 'BS-DESK-001',
      productName: 'Bestier 63" L 型电竞桌',
      store: 'AMZ-US-MAIN (Amazon US 3P)',
      channelMode: '3P',
      orderDate: '2026-02-01',
      orderId: 'AMZ-001',
      caseId: 'SET-01',
      focusNodeId: 'ord-amz-001',
      summary: '2 月对账批次 SET-01 订单 · 平台多扣佣金 -$10（拆笔打款 PAY-01 / PAY-02）',
    },
  ],
  'BS-CAB-002': [
    {
      sku: 'BS-CAB-002',
      productName: 'Bestier 工业风储物边柜',
      store: 'AMZ-US-MAIN (Amazon US 3P)',
      channelMode: '3P',
      orderDate: '2026-01-28',
      orderId: 'AMZ-202601-8801',
      caseId: 'AMZ-202601-8801',
      focusNodeId: 'oi-8801-02',
      summary: '同单合购单箱履约（PKG-8801-C），不分摊桌子退款',
    },
  ],
}

// ============================================================================
// 「看关联模型」：5 条跨系统核心数据关系（逻辑模型）
// ============================================================================

export const MODEL_NODES: ModelNode[] = [
  {
    id: 'm-platform-order',
    layer: 'upstream',
    title: '平台订单',
    tableName: 'ods_platform_order',
    businessKey: 'platform_order_id',
    grain: '1 行 = 1 平台订单',
    subtitle: '保留各平台原单号',
    x: 40,
    y: 70,
  },
  {
    id: 'm-oms-order',
    layer: 'upstream',
    title: '中台订单',
    tableName: 'dwd_oms_order',
    businessKey: 'oms_order_id',
    grain: '1 行 = 1 中台履约单',
    subtitle: '支持拆单 / 合单桥接',
    x: 40,
    y: 235,
  },
  {
    id: 'm-erp-outbound',
    layer: 'upstream',
    title: 'ERP 销售/出库单',
    tableName: 'ods_erp_outbound',
    businessKey: 'erp_doc_id',
    grain: '1 行 = 1 ERP 出库单',
    subtitle: '缺失时标「未提供」',
    x: 40,
    y: 400,
  },
  {
    id: 'm-order-line',
    layer: 'core',
    title: '订单行（核心粒度）',
    tableName: 'dwd_order_line',
    businessKey: 'order_line_id',
    grain: '1 行 = 1 订单商品行',
    subtitle: '保留原 SKU 与映射版本',
    x: 345,
    y: 155,
  },
  {
    id: 'm-std-sku',
    layer: 'core',
    title: '标准 SKU',
    tableName: 'dim_standard_sku',
    businessKey: 'standard_sku',
    grain: '1 行 = 1 标准商品',
    subtitle: '跨渠道统一主数据',
    x: 345,
    y: 350,
  },
  {
    id: 'm-bom',
    layer: 'fulfillment',
    title: '拆箱 BOM（设计结构）',
    tableName: 'dim_sku_box_bom',
    businessKey: 'standard_sku + box_code',
    grain: '1 行 = 1 设计箱件',
    subtitle: '仅表达设计箱数，非实发',
    x: 660,
    y: 385,
  },
  {
    id: 'm-package',
    layer: 'fulfillment',
    title: '实发包裹 & 内容表',
    tableName: 'dwd_shipment_package_content',
    businessKey: 'package_id + component_code',
    grain: '1 行 = 1 实发箱内组件',
    subtitle: '含是否补发及原包裹号',
    x: 660,
    y: 55,
  },
  {
    id: 'm-refund',
    layer: 'finance',
    title: '退款事件 & 分配表',
    tableName: 'dwd_refund_allocation',
    businessKey: 'refund_line_id + orig_order_line_id',
    grain: '1 行 = 1 退款分配明细',
    subtitle: '缺原单时保留孤立节点',
    x: 660,
    y: 220,
  },
  {
    id: 'm-settlement',
    layer: 'finance',
    title: '交易 / 结算明细 → 批次',
    tableName: 'dwd_settlement_batch_line',
    businessKey: 'source_tx_id → settlement_batch_id',
    grain: '明细粒度先归集再入批次',
    subtitle: '未分配批次费留在批次层',
    x: 970,
    y: 120,
  },
  {
    id: 'm-payout-bank',
    layer: 'finance',
    title: '打款 ↔ 银行流水',
    tableName: 'dwd_payout_bank_alloc',
    businessKey: 'payout_id ↔ bank_txn_id',
    grain: '1 行 = 1 笔打款/入账核销',
    subtitle: '拆笔打款反查不重复',
    x: 970,
    y: 310,
  },
]

export const MODEL_EDGES: ModelEdge[] = [
  {
    id: 'me-1-plat-oms',
    relationNo: 1,
    source: 'm-platform-order',
    target: 'm-oms-order',
    verb: '拆合单桥接',
    cardinality: 'M:N',
    title: '关系 1：平台订单 ↔ 中台订单 ↔ ERP 销售/出库单',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['source_order_id', 'source_line_id', 'relation_type'],
    bridgeBasis:
      '先限定法人 + 来源系统 + 渠道账号/店铺命名空间，再用来源单号、来源行号与拆合单关系类型桥接，完整保留各系统原编号。',
    forbiddenPractice: '不允许：假设平台、中台、ERP 三个系统的订单号相同，或跨店同号串单。',
    designNote: '支持一拆多、多合一以及 ERP 缺单保留「未提供」。',
  },
  {
    id: 'me-1-oms-erp',
    relationNo: 1,
    source: 'm-oms-order',
    target: 'm-erp-outbound',
    verb: '出库单桥接',
    cardinality: 'M:N',
    title: '关系 1：中台订单 ↔ ERP 销售/出库单',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['oms_order_id', 'erp_doc_id', 'source_line_id', 'relation_type'],
    bridgeBasis:
      '通过来源单号与来源行号建立多对多桥接表；无原始出库回执时保留缺关联，绝不凭订单号拼接伪造 ERP 单号。',
    forbiddenPractice: '不允许：假设三个系统订单号相同，或无来源时拼接伪造出库号。',
    designNote: '同属第 1 条跨系统单据关系链。',
  },
  {
    id: 'me-2-ord-line',
    relationNo: 2,
    source: 'm-platform-order',
    target: 'm-order-line',
    verb: '拆分订单行',
    cardinality: '1:N',
    title: '关系 2：订单 → 订单行 → 标准 SKU',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['order_id', 'order_line_id', 'raw_sku', 'mapping_version'],
    bridgeBasis:
      '一对多拆分订单行，每行独立保留 order_line_id、平台原 SKU 与映射版本，再关联标准 SKU。',
    forbiddenPractice: '不允许：同单相同 SKU 的两行直接合并（会导致赠品、阶梯价与单行退款错乱）。',
    designNote: '通用数据模型优先按订单行粒度建表与关联。',
  },
  {
    id: 'me-2-line-sku',
    relationNo: 2,
    source: 'm-order-line',
    target: 'm-std-sku',
    verb: '版本化映射',
    cardinality: 'N:1',
    title: '关系 2：订单行 → 标准 SKU',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['order_line_id', 'raw_sku', 'standard_sku', 'mapping_version'],
    bridgeBasis: '通过版本化映射表将店铺原 SKU 映射至集团标准 SKU。',
    forbiddenPractice: '不允许：同单相同 SKU 两行直接合并，或覆盖历史映射版本。',
    designNote: '支撑跨平台（Amazon / Wayfair / Walmart）同款对比。',
  },
  {
    id: 'me-3-sku-bom',
    relationNo: 3,
    source: 'm-std-sku',
    target: 'm-bom',
    verb: '设计拆箱结构',
    cardinality: '1:N',
    title: '关系 3：标准 SKU → 拆箱 BOM（设计结构）',
    namespacePrefix: '(mdm_group, standard_sku)',
    bridgeKeys: ['standard_sku', 'box_code', 'bom_version'],
    bridgeBasis: 'BOM 仅描述标准商品的设计拆箱结构（如电竞桌拆 2 箱），用于头程体积与标准箱数参考。',
    forbiddenPractice: '不允许：按 BOM 虚造实发记录，或用包裹箱数反推销售数量。',
    designNote: '设计结构与实发履约必须物理分表。',
  },
  {
    id: 'me-3-line-pkg',
    relationNo: 3,
    source: 'm-order-line',
    target: 'm-package',
    verb: '实发包裹内容表',
    cardinality: 'M:N',
    title: '关系 3：订单行 ↔ 包裹（实发包裹内容表）',
    namespacePrefix: '(entity_id, wms_system, store_id)',
    bridgeKeys: [
      'order_line_id',
      'package_id',
      'box_no',
      'component_code',
      'qty',
      'is_replacement',
      'orig_package_id',
    ],
    bridgeBasis:
      '实发记录落地于包裹内容表，明确区分正常箱与售后补发箱（is_replacement + orig_package_id）。',
    forbiddenPractice: '不允许：用箱数推销量、按 BOM 虚造发货，或直接 Join 包裹表导致销售额翻倍。',
    designNote: '各子表先归集到目标粒度再关联，金额不能从画布展开后的节点求和。',
  },
  {
    id: 'me-4-line-ref',
    relationNo: 4,
    source: 'm-order-line',
    target: 'm-refund',
    verb: '退款分配表',
    cardinality: 'M:N',
    title: '关系 4：退款事件 ↔ 订单行（退款分配表）',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['refund_line_id', 'orig_order_line_id', 'alloc_amount', 'return_qty'],
    bridgeBasis:
      '一笔退款可跨多行，同一行可多次退款；通过退款分配表明确记录退款行号、原单行、分配金额与退货数量。无原单时保留孤立节点（如 REF-B）。',
    forbiddenPractice: '不允许：按金额猜测原单，或在多行订单中每行都重复计入整笔退款。',
    designNote: '日期筛选不得截断跨月退款与原单的关联边。',
  },
  {
    id: 'me-5-ref-set',
    relationNo: 5,
    source: 'm-refund',
    target: 'm-settlement',
    verb: '扣款入结算明细',
    cardinality: 'N:1',
    title: '关系 5：交易/退款 ↔ 结算明细 → 结算批次',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['source_tx_id', 'settlement_line_id', 'settlement_batch_id'],
    bridgeBasis:
      '订单交易与退款事件均按来源交易号逐段关联至结算明细与结算批次；批次级未分配费用留在批次层。',
    forbiddenPractice: '不允许：把批次到账额直接显示成每行订单回款。',
    designNote: '订单销售/退款与批次资金流分段核对。',
  },
  {
    id: 'me-5-line-set',
    relationNo: 5,
    source: 'm-order-line',
    target: 'm-settlement',
    verb: '交易逐段关联',
    cardinality: 'M:N',
    title: '关系 5：交易 ↔ 结算明细 → 结算批次',
    namespacePrefix: '(entity_id, source_system, store_id)',
    bridgeKeys: ['source_tx_id', 'settlement_line_id', 'settlement_batch_id'],
    bridgeBasis: '按来源交易号、结算明细 ID 与结算批次 ID 逐段关联。',
    forbiddenPractice: '不允许：把批次到账额显示成每行订单回款，或强行分摊批次未分配费用。',
    designNote: '保持批次级与订单行级职责清晰。',
  },
  {
    id: 'me-5-set-pay',
    relationNo: 5,
    source: 'm-settlement',
    target: 'm-payout-bank',
    verb: '拆笔打款与银行核销',
    cardinality: 'M:N',
    title: '关系 5：结算批次 ↔ 打款 ↔ 银行流水',
    namespacePrefix: '(entity_id, bank_account, store_id)',
    bridgeKeys: ['settlement_batch_id', 'payout_id', 'bank_txn_id', 'alloc_amount'],
    bridgeBasis:
      '通过批次-打款-银行分配记录逐段核销（如 SET-01 → PAY-01 $200 + PAY-02 $130），反查任一打款均不重复累加。',
    forbiddenPractice: '不允许：把批次到账额显示成每行订单回款，或在无银行回单时伪造银行流水号。',
    designNote: '平台结算单与银行实际到账流水必须分开验证。',
  },
]

// ============================================================================
// 图路径遍历工具：给定选中节点，计算高亮的相关路径集合
// ============================================================================

export function computeHighlightedSubgraph(
  focusNodeId: string | null,
  edges: RelationEdge[]
): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const nodeIds = new Set<string>()
  const edgeIds = new Set<string>()
  if (!focusNodeId) return { nodeIds, edgeIds }

  nodeIds.add(focusNodeId)

  // 向上追溯（所有上游来源）
  const upQueue = [focusNodeId]
  const upVisited = new Set<string>([focusNodeId])
  while (upQueue.length > 0) {
    const curr = upQueue.shift()!
    for (const edge of edges) {
      if (edge.target === curr) {
        edgeIds.add(edge.id)
        nodeIds.add(edge.source)
        if (!upVisited.has(edge.source)) {
          upVisited.add(edge.source)
          upQueue.push(edge.source)
        }
      }
    }
  }

  // 向下追溯（所有下游去向）
  const downQueue = [focusNodeId]
  const downVisited = new Set<string>([focusNodeId])
  while (downQueue.length > 0) {
    const curr = downQueue.shift()!
    for (const edge of edges) {
      if (edge.source === curr) {
        edgeIds.add(edge.id)
        nodeIds.add(edge.target)
        if (!downVisited.has(edge.target)) {
          downVisited.add(edge.target)
          downQueue.push(edge.target)
        }
      }
    }
  }

  return { nodeIds, edgeIds }
}
