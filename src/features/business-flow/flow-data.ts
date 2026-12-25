export type BusinessFlowId =
  | 'overview'
  | 'sales-ads'
  | 'inventory'
  | 'cashflow'
  | 'sku-profit'
  | 'recon-overview'
  | 'exceptions'
  | 'vouchers'
  | 'bills'
  | 'ai-copilot'
  | 'connectors'
  | 'sku-bom'
  | 'fx-rules'
  | 'recon-rules'
  | 'voucher-rules'
  | 'decisions'
  | 'upstream'
  | 'recon-jobs'
  | 'downstream'
  | 'lineage'
  | 'dictionary'
  | 'metrics'
  | 'relations'

export type BusinessFlowRoute =
  | '/'
  | '/analytics/sales-ads'
  | '/analytics/inventory'
  | '/analytics/cashflow'
  | '/sku-profit'
  | '/sku-profit/compare'
  | '/sku-profit/allocation'
  | '/reconciliation/reports'
  | '/reconciliation/exceptions'
  | '/reconciliation/vouchers'
  | '/reconciliation/bills'
  | '/ai-copilot'
  | '/config-center/connectors'
  | '/config-center/sku-bom'
  | '/config-center/rules'
  | '/config-center/recon-rules'
  | '/config-center/voucher-rules'
  | '/config-center/decisions'
  | '/pipeline-monitor/upstream'
  | '/pipeline-monitor/recon-jobs'
  | '/pipeline-monitor/downstream'
  | '/data-governance/lineage'
  | '/data-governance/dictionary'
  | '/data-governance/metrics'
  | '/data-governance/relations'

export type BusinessMode = '3P' | 'DSV' | 'DI' | 'DTC'

export interface BusinessModeMeta {
  id: BusinessMode
  label: string
  mainline: string
  focusPoints: string
  sampleDocId: string
  caveat: string
}

export const BUSINESS_MODE_LIST: BusinessModeMeta[] = [
  {
    id: '3P',
    label: '3P 平台自营店',
    mainline: '店铺订单 → 履约 → 平台交易 → 结算 → 回款',
    focusPoints: '平台扣费、暂扣释放、跨月部分退款',
    sampleDocId: 'AMZ-202601-8801',
    caveat: '默认示例基于 Amazon 3P，不作为全渠道通用收入确认时点',
  },
  {
    id: 'DSV',
    label: 'DSV 商超代发',
    mainline: '商超 PO → 供应商发给消费者 → 请款 → 付款通知 → 收款',
    focusPoints: '供货价核对、破损索赔扣款、账期回收',
    sampleDocId: 'WFR-202602-3319',
    caveat: '商超 PO 与请款单金额按供货价核算，破损索赔单独挂差异跟踪',
  },
  {
    id: 'DI',
    label: 'DI 整柜直采',
    mainline: '进口商采购单 → 装柜交付 → 贸易单据 → 到期收汇',
    focusPoints: '合同交付节点 (FOB/CIF)、结算币种与汇兑',
    sampleDocId: 'WMT-DI-202602-018',
    caveat: '按合同贸易条款确认交付节点，无站内广告与零散尾程扣费',
  },
  {
    id: 'DTC',
    label: 'DTC 独立站',
    mainline: '独立站订单 → 支付服务商收款 → 履约 → 支付服务商结算 → 到账',
    focusPoints: '支付手续费、拒付争议 (Chargeback)、原路退款',
    sampleDocId: 'SHP-202602-5520',
    caveat: '收款与结算经由支付服务商（如 Stripe/PayPal），需核对在途与拒付',
  },
]

export const BUSINESS_MODE_MAP: Record<BusinessMode, BusinessModeMeta> =
  BUSINESS_MODE_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item
      return acc
    },
    {} as Record<BusinessMode, BusinessModeMeta>
  )

export type FlowNodeShape = 'start-end' | 'action' | 'decision'

export interface FlowLane {
  id: string
  label: string
  sublabel?: string
  accent: 'blue' | 'violet' | 'amber' | 'emerald' | 'rose' | 'slate'
}

export interface FlowNodeException {
  condition: string
  target: string
  note: string
}

export interface FlowNodeModeOverride {
  title?: string
  shortDesc?: string
  owner?: string
  inputs?: string[]
  actions?: string[]
  outputs?: string[]
  exceptions?: FlowNodeException[]
  sampleDocId?: string
}

export interface FlowNode {
  id: string
  stepNumber?: string
  laneId: string
  shape: FlowNodeShape
  title: string
  shortDesc: string
  col: number
  /** Optional lane-local sub-row (0 or 1) when two nodes share a lane & column */
  subRow?: number
  owner: string
  inputs: string[]
  actions: string[]
  outputs: string[]
  exceptions: FlowNodeException[]
  targetRoute?: BusinessFlowRoute
  targetLabel?: string
  sampleDocId?: string
  modeOverrides?: Partial<Record<BusinessMode, FlowNodeModeOverride>>
}

export interface FlowEdge {
  from: string
  to: string
  kind: 'main' | 'exception'
  label?: string
  modeLabels?: Partial<Record<BusinessMode, string>>
}

export interface BusinessFlowDefinition {
  id: BusinessFlowId
  title: string
  subtitle: string
  version: string
  statusLabel: string
  supportedModes: BusinessMode[]
  defaultMode: BusinessMode
  defaultCurrentNodeId: string
  sampleDocId?: string
  note?: string
  lanes: FlowLane[]
  nodes: FlowNode[]
  edges: FlowEdge[]
}

/**
 * 旗舰主流程：3P 一件商品跨月退款 6 步泳道主流程（基于 AMZ-202601-8801）
 * 严格遵循设计文档 03：
 * 1 -> 2 为起点；2 后售后 (3) 与平台交易采集 (3b) 并行，二者事件进入 4；
 * 4 -> 5 与 4 -> 6 分支展开，5 的已确认费用也供 6 使用；
 * 4 缺原单走 DMN 决策表（独立反例 REF-B，不篡改本单）。
 */
const CORE_E2E_LANES: FlowLane[] = [
  { id: 'lane-platform', label: '1 平台与中台', sublabel: '电商平台 / OMS', accent: 'blue' },
  { id: 'lane-wms', label: '2 海外仓', sublabel: 'WMS / 拆箱 BOM', accent: 'violet' },
  { id: 'lane-aftersales', label: '3 售后', sublabel: '客服 / 售后工单', accent: 'amber' },
  { id: 'lane-finance', label: '4 财务核对', sublabel: '对账引擎 / DMN', accent: 'rose' },
  { id: 'lane-settlement', label: '5 渠道结算', sublabel: '结算单 / 银行', accent: 'emerald' },
  { id: 'lane-analytics', label: '6 经营分析', sublabel: 'SKU 利润 / 看板', accent: 'slate' },
]

const CORE_E2E_NODES: FlowNode[] = [
  {
    id: 'step-1-order',
    stepNumber: '1',
    laneId: 'lane-platform',
    shape: 'start-end',
    title: '下单入中台',
    shortDesc: '消费者下单 · 两行商品共 USD 300',
    col: 0,
    owner: '运营中台 / 订单同步服务',
    inputs: ['Amazon 店铺订单（AMZ-202601-8801）', '商品 SKU 与价外税明细'],
    actions: [
      '接收消费者下单事件并按主订单号落入 OMS 中台',
      '拆分两行商品明细（合计商品金额 USD 300，价外税独立隔离）',
    ],
    outputs: ['中台标准销售单 AMZ-202601-8801', 'ODS 订单快照分区'],
    exceptions: [
      {
        condition: '平台重复推送或补拉重叠',
        target: '去重检查（幂等主键）',
        note: '按 platform_order_id + line_id 幂等去重，严禁重复计入 GMV 与收入',
      },
    ],
    targetRoute: '/analytics/sales-ads',
    targetLabel: '前往销售与广告',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: '商超 PO 接单',
        shortDesc: 'Wayfair PO 入中台 · 按供货价确认',
        owner: '商超 EDI / 订单中台',
        inputs: ['商超采购单 PO（WFR-202602-3319）', '供货价协议表'],
        actions: ['接收商超 EDI PO 并校验供货价与交期', '生成中台代发履行单'],
        outputs: ['DSV 履行订单 WFR-202602-3319'],
        sampleDocId: 'WFR-202602-3319',
      },
      DI: {
        title: '进口商采购单确认',
        shortDesc: 'Walmart DI 整柜采购单 · 合同条款',
        owner: 'B2B 销售 / 外贸单证',
        inputs: ['进口商采购单（WMT-DI-202602-018）', 'FOB/CIF 贸易合同'],
        actions: ['核对整柜数量、单价、币种与合同交付节点', '生成生产与装柜排期'],
        outputs: ['DI 销售合同执行单 WMT-DI-202602-018'],
        sampleDocId: 'WMT-DI-202602-018',
      },
      DTC: {
        title: '独立站下单与收款',
        shortDesc: 'Shopify 下单 · 支付服务商授权收款',
        owner: '独立站运营 / 支付网关',
        inputs: ['Shopify 订单（SHP-202602-5520）', 'Stripe/PayPal 支付授权'],
        actions: ['接收独立站订单并记录支付服务商交易流水号', '区分含税总额与净销售额'],
        outputs: ['独立站订单与支付流水 SHP-202602-5520'],
        sampleDocId: 'SHP-202602-5520',
      },
    },
  },
  {
    id: 'step-2-wms',
    stepNumber: '2',
    laneId: 'lane-wms',
    shape: 'action',
    title: '海外仓拆箱出库',
    shortDesc: '按拆箱 BOM 出库 · 桌子两箱 / 边柜一箱',
    col: 1,
    owner: '海外仓 WMS / 供应链履约',
    inputs: ['中台发货指令', 'SKU 与拆箱 BOM 映射表'],
    actions: [
      '按拆箱 BOM 拣货出库：桌子拆 2 箱（PKG-A/B）+ 边柜 1 箱（PKG-C）',
      '回传子箱追踪号与出库快照，扣减齐套可售库存',
    ],
    outputs: ['WMS 出库单（3 个子箱）', '每日库存 CBM 快照'],
    exceptions: [
      {
        condition: '缺少子箱号或新 ASIN 未绑定 BOM',
        target: 'SKU 与拆箱 BOM 映射待办',
        note: '阻断成本结转并生成孤儿映射待办，补齐后再重跑出库成本',
      },
    ],
    targetRoute: '/analytics/inventory',
    targetLabel: '前往库存与履约',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: '供应商直发消费者',
        shortDesc: '按商超面单出库 · 回传 ASN',
        inputs: ['DSV 履行单', '商超指定承运商面单'],
        actions: ['海外仓直发终端消费者并回传 ASN 发货通知', '留存签收凭证以防破损索赔'],
        outputs: ['DSV ASN 发货单与签收记录'],
      },
      DI: {
        title: '工厂装柜与提单交付',
        shortDesc: '整柜装船 · 按合同交付节点确认',
        owner: '国际物流 / 单证团队',
        inputs: ['DI 装柜计划', '装箱单与提单 (B/L)'],
        actions: ['完成起运港装柜报关并取得海运提单', '按合同交付节点（如 FOB 装船）确认货权转移'],
        outputs: ['海运提单、商业发票、装箱单'],
      },
      DTC: {
        title: '海外仓履约发货',
        shortDesc: '按拆箱 BOM 发货 · 扣减独立站库存',
        inputs: ['已收款独立站订单', '拆箱 BOM 规则'],
        actions: ['海外仓扫码出库并回传物流轨迹给独立站买家'],
        outputs: ['DTC 履约出库单与尾程运单'],
      },
    },
  },
  {
    id: 'step-3b-platform-tx',
    stepNumber: '3A',
    laneId: 'lane-platform',
    shape: 'action',
    title: '平台交易采集',
    shortDesc: '与售后并行 · 采集交易与扣费流水',
    col: 2,
    owner: '数据同步引擎 / 平台连接器',
    inputs: ['Amazon Transaction Report', '费用明细与佣金账单'],
    actions: [
      '定时拉取平台常规销售、佣金及尾程扣费交易事件',
      '通过 4 项完整性门禁校验后写入 ODS/DWD 层',
    ],
    outputs: ['标准化平台交易事件流（货款 300 / 佣金 -45）'],
    exceptions: [
      {
        condition: '接口缺数或 Schema 字段新增',
        target: '上游同步门禁拦截',
        note: '暂停下游对账跑批，避免产生伪单边差异，待 AI Check 修复后重跑',
      },
    ],
    targetRoute: '/reconciliation/bills',
    targetLabel: '前往原始账单管理',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: '向商超提交请款',
        shortDesc: '发送 EDI 810 Invoice 请款单',
        owner: '应收会计 / EDI 系统',
        inputs: ['DSV ASN 发货回执', '商超供货价单'],
        actions: ['按发货数量与供货价生成请款单推送商超系统'],
        outputs: ['EDI 请款发票（Invoice）'],
      },
      DI: {
        title: '贸易单据交单议付',
        shortDesc: '提交商业发票 / 提单 / 产地证',
        owner: '外贸单证 / 财务应收',
        inputs: ['海运提单', '装箱单', '质检证明'],
        actions: ['汇总整套贸易单据并提交进口商/银行确认到期收汇日'],
        outputs: ['已确认贸易应收单据'],
      },
      DTC: {
        title: '支付服务商交易对账',
        shortDesc: '采集 Stripe/PayPal 收款与手续费',
        owner: '数据同步引擎 / 支付网关',
        inputs: ['Stripe Balance Transactions', '独立站订单支付流水'],
        actions: ['拉取支付通道实收、网关手续费及拒付通知事件'],
        outputs: ['支付通道交易明细流'],
      },
    },
  },
  {
    id: 'step-3-aftersales',
    stepNumber: '3B',
    laneId: 'lane-aftersales',
    shape: 'action',
    title: '跨月补发与部分退款',
    shortDesc: '2/3 免费补发(成本 25) · 2/4 退 30 留货',
    col: 2,
    owner: '售后客服 / 客诉处理团队',
    inputs: ['买家桌板微损客诉单', '原单 AMZ-202601-8801'],
    actions: [
      '2 月 3 日安排免费补发配件箱（PKG-8801-D），仅增加售后成本 USD 25',
      '2 月 4 日协商部分退款 USD 30（REF-202602-104），客户留货不退回实物',
    ],
    outputs: ['0 元补发单（不计入有效订单/ASP）', '部分退款单 REF-202602-104（退货件数=0）'],
    exceptions: [
      {
        condition: '补发被误算为正常销售或退款误增退货件数',
        target: '口径校验规则拦截',
        note: '补发只增售后成本 25；仅退款不退货时实物退货件数保持 0，不回冲库存',
      },
    ],
    targetRoute: '/data-governance/relations',
    targetLabel: '查看单据关系图',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: '商超破损索赔处理',
        shortDesc: '核验破损折让 / 补发配件箱',
        inputs: ['商超 Allowance / Claim 扣款通知', '签收照片证据'],
        actions: ['核验商超破损扣款合理性，确认是否申诉或补发单箱配件'],
        outputs: ['商超索赔核定单 / 争议申诉单'],
      },
      DI: {
        title: '到港验货与质量折让',
        shortDesc: '按合同处理短装或残损索赔',
        inputs: ['目的港验货报告', '贸易合同索赔条款'],
        actions: ['如发生破损或短装，开具 Credit Note 冲减当期应收'],
        outputs: ['B2B 折让通知单 (Credit Note)'],
      },
      DTC: {
        title: '原路退款与拒付抗辩',
        shortDesc: '支付通道原路退回或提交抗辩证据',
        inputs: ['独立站退款工单', 'Stripe Dispute 拒付通知'],
        actions: ['发起原路部分退款；遇拒付则在时限内提交物流签收证据抗辩'],
        outputs: ['支付网关退款流水 / 拒付处理单'],
      },
    },
  },
  {
    id: 'step-4-recon',
    stepNumber: '4',
    laneId: 'lane-finance',
    shape: 'decision',
    title: '财务核对：匹配原单？',
    shortDesc: '中台交易与平台明细核对 · 判定归属',
    col: 3,
    owner: '应收财务 / 业财对账引擎',
    inputs: ['中台订单与售后事件', '平台交易与退款明细'],
    actions: [
      '按订单号与事件类型核对中台与平台明细，确认 AMZ-202601-8801 及 REF-202602-104 勾稽闭环',
      '通过核对的事件并行流向「渠道结算」与「经营分析」，不等到账也可核算利润',
    ],
    outputs: ['业务对账平账结果', '差异待办清单（未匹配项）'],
    exceptions: [
      {
        condition: '缺原单（独立反例 REF-B，严禁篡改 AMZ-202601-8801）',
        target: '走 DMN 业务决策表',
        note: '命中 DMN 规则暂挂待查科目（1221.08）并生成差异单，找回原单后再修订或重分类',
      },
    ],
    targetRoute: '/reconciliation/exceptions',
    targetLabel: '前往差异处理中心',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: '财务核对：请款与索赔匹配？',
        shortDesc: '核对 PO / ASN / 商超付款通知差异',
        inputs: ['EDI 请款单', '商超 Remittance 付款通知', '破损索赔明细'],
        actions: ['核对供货价差额与破损扣款，无争议部分放行制证，争议扣款挂申诉'],
        outputs: ['DSV 核对结果与争议差异单'],
      },
      DI: {
        title: '财务核对：单证与收汇匹配？',
        shortDesc: '核对合同金额、币种与到期应收',
        inputs: ['DI 贸易单据', '外币记账汇率表'],
        actions: ['核验合同金额与交付节点，确认外币应收折算与 Credit Note 冲减'],
        outputs: ['DI 贸易应收核对结果'],
      },
      DTC: {
        title: '财务核对：订单与支付匹配？',
        shortDesc: '核对独立站订单、支付网关与退款',
        inputs: ['Shopify 订单流水', 'Stripe/PayPal 交易与退款明细'],
        actions: ['逐笔核对支付金额、网关手续费、拒付冻结与原路退款'],
        outputs: ['DTC 支付对账结果与差异单'],
      },
    },
  },
  {
    id: 'step-4-dmn',
    laneId: 'lane-finance',
    shape: 'action',
    title: 'DMN 决策表判责',
    shortDesc: '缺原单走决策表 · 独立反例 REF-B',
    col: 3,
    subRow: 1,
    owner: '财务规则管理员 / 差异处理',
    inputs: ['缺原单退款流水（独立反例 REF-B）', 'DMN 业务决策表规则'],
    actions: [
      '按 DMN 决策表自动判定：凭证处理=差异制证暂挂，同时创建差异单跟踪',
      '保持 AMZ-202601-8801 事实完整，绝不篡改原单记录',
    ],
    outputs: ['暂挂凭证草稿（1221.08）', '差异单 EXC-20260218-REFB'],
    exceptions: [
      {
        condition: '后续找回原单（如 AMZ-099）',
        target: '未记账改草稿 / 已记账走重分类',
        note: '严禁重复扣减渠道应收款',
      },
    ],
    targetRoute: '/config-center/decisions',
    targetLabel: '前往业务决策表',
    sampleDocId: 'REF-B',
  },
  {
    id: 'step-5-settlement',
    stepNumber: '5',
    laneId: 'lane-settlement',
    shape: 'action',
    title: '渠道结算与净打款',
    shortDesc: '货款 300 / 佣金 -45 / 退款 -30 → 净打款 225',
    col: 4,
    owner: '资金财务 / 结算对账',
    inputs: ['平台双周结算单', '银行到账流水 / 水单'],
    actions: [
      '汇总本单货款 300、平台佣金 -45、部分退款 -30，核对平台净打款 USD 225',
      '将已确认的平台佣金与费用同步供经营分析模块计算净利',
    ],
    outputs: ['结算对账平账单', '资金到账核销凭证', '已确认平台费用池'],
    exceptions: [
      {
        condition: '银行尚未确认到账或处于清算在途',
        target: '显示「待核实到账」',
        note: '如实标记待核实到账，严禁提前补造银行回单或强制平账',
      },
    ],
    targetRoute: '/analytics/cashflow',
    targetLabel: '前往资金与回款',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: '商超付款通知与收款',
        shortDesc: '核对净额付款通知 · 扣除合规索赔',
        inputs: ['商超 Remittance Advice', '银行收款水单'],
        actions: ['核对账期到期回款与破损索赔扣款，短款留应收继续追偿'],
        outputs: ['DSV 回款核销单与待追偿余额'],
      },
      DI: {
        title: '到期收汇与汇兑核算',
        shortDesc: '核对银行收汇水单与汇兑损益',
        inputs: ['银行外币收汇水单', '结汇牌价与记账汇率'],
        actions: ['核对到期外币实收金额，拆分银行手续费与汇兑损益'],
        outputs: ['收汇核销单与汇兑损益凭证'],
      },
      DTC: {
        title: '支付服务商结算到账',
        shortDesc: '核对 Payout 净额与银行实收',
        inputs: ['Stripe/PayPal Payout 清单', '银行到账流水'],
        actions: ['扣除网关手续费、退款与拒付预留金后核对银行实收到账'],
        outputs: ['DTC 资金到账核销单'],
      },
    },
  },
  {
    id: 'step-6-analytics',
    stepNumber: '6',
    laneId: 'lane-analytics',
    shape: 'start-end',
    title: '经营分析与 SKU 利润',
    shortDesc: '净销售 270 · 分摊成本与费用算 SKU 利润',
    col: 5,
    owner: '经营分析 / 财务 BP',
    inputs: ['已核对订单净销售（300 - 30 = USD 270）', '已确认平台费用（佣金 45）', '售后补发成本（25）与仓租/头程分摊池'],
    actions: [
      '按统一指标口径汇总订单累计净销售 USD 270，分摊头程、仓租与售后成本',
      '生成 SKU 利润表与管理层 Overview，支持按口径字典回溯算例',
    ],
    outputs: ['ADS 层 SKU 利润报表', '管理层经营总览指标'],
    exceptions: [
      {
        condition: '财务与运营对 GMV/退款率/利润口径存在疑问',
        target: '跳转指标口径字典',
        note: '点击查阅统一公式、算例与已确认版本号，确保全公司口径一致',
      },
    ],
    targetRoute: '/data-governance/metrics',
    targetLabel: '前往指标口径字典',
    sampleDocId: 'AMZ-202601-8801',
    modeOverrides: {
      DSV: {
        title: 'DSV 渠道利润与对比',
        shortDesc: '按供货价收入扣减索赔与尾程算净利',
        actions: ['按 DSV 供货净收入扣除头程、海外仓租与索赔折让，对比同款 3P 毛利'],
      },
      DI: {
        title: 'DI 整柜毛利核算',
        shortDesc: '按合同净收入扣减工厂成本与海运费用',
        actions: ['汇总整柜交付收入、采购成本及汇兑损益，评估 B2B 现金流与毛利贡献'],
      },
      DTC: {
        title: 'DTC 单品净利与 ROAS',
        shortDesc: '净销售额扣除网关费、投流与履约算净利',
        actions: ['以财务净额口径计算独立站真实 ROAS 与单品净利润'],
      },
    },
  },
]

const CORE_E2E_EDGES: FlowEdge[] = [
  { from: 'step-1-order', to: 'step-2-wms', kind: 'main', label: '推单履约' },
  { from: 'step-2-wms', to: 'step-3b-platform-tx', kind: 'main', label: '并行采集' },
  { from: 'step-2-wms', to: 'step-3-aftersales', kind: 'main', label: '并行售后(如有)' },
  { from: 'step-3b-platform-tx', to: 'step-4-recon', kind: 'main', label: '交易事件' },
  { from: 'step-3-aftersales', to: 'step-4-recon', kind: 'main', label: '补发/退款事件' },
  { from: 'step-4-recon', to: 'step-4-dmn', kind: 'exception', label: '缺原单(反例 REF-B)' },
  { from: 'step-4-recon', to: 'step-5-settlement', kind: 'main', label: '匹配通过→结算' },
  { from: 'step-4-recon', to: 'step-6-analytics', kind: 'main', label: '净销售事件(不等到账)' },
  { from: 'step-5-settlement', to: 'step-6-analytics', kind: 'main', label: '已确认费用' },
]

function makeCoreFlow(
  id: BusinessFlowId,
  title: string,
  subtitle: string,
  defaultCurrentNodeId: string
): BusinessFlowDefinition {
  return {
    id,
    title,
    subtitle,
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId,
    sampleDocId: 'AMZ-202601-8801',
    note: '时间以单据事件为准，售后与平台交易采集可并行；不得要求所有订单必须发生退款或等到账才核算利润。',
    lanes: CORE_E2E_LANES,
    nodes: CORE_E2E_NODES,
    edges: CORE_E2E_EDGES,
  }
}

/**
 * 2. 对账与原始账单流程（对账概览、三层对账、原始账单）
 */
const RECON_BILLS_LANES: FlowLane[] = [
  { id: 'lane-source', label: '账单采集层', sublabel: '平台 / 银行 / WMS', accent: 'blue' },
  { id: 'lane-gate', label: '完整性门禁', sublabel: '4 项强制校验', accent: 'amber' },
  { id: 'lane-engine', label: '三层对账引擎', sublabel: '独立节奏核对', accent: 'violet' },
  { id: 'lane-output', label: '差异与制证', sublabel: '财务复核闭环', accent: 'emerald' },
]

const RECON_BILLS_NODES: FlowNode[] = [
  {
    id: 'bills-ingest',
    stepNumber: '1',
    laneId: 'lane-source',
    shape: 'start-end',
    title: '原始账单收齐',
    shortDesc: '自动拉取 / 手工上传 5 类账单',
    col: 0,
    owner: '数据连接器 / 财务运营',
    inputs: ['内部业务单、电商平台账单、商超账单、海外仓账单、银行流水'],
    actions: ['按账期与渠道收齐原始账单文件，记录文件哈希与来源时间戳'],
    outputs: ['ODS 原始账单批次'],
    exceptions: [
      {
        condition: '账单未到齐或延迟到达',
        target: '标记「待取数」跳过重跑',
        note: '避免在单边缺数状态下跑批产生大量伪差异',
      },
    ],
    targetRoute: '/reconciliation/bills',
    targetLabel: '前往原始账单管理',
    sampleDocId: 'AMZ-202601-8801',
  },
  {
    id: 'bills-gate',
    stepNumber: '2',
    laneId: 'lane-gate',
    shape: 'decision',
    title: '4 项完整性校验？',
    shortDesc: '齐全 · 去重 · 明细=汇总 · Schema',
    col: 1,
    owner: '完整性门禁引擎',
    inputs: ['ODS 原始账单批次', '标准 Schema 注册表'],
    actions: [
      '校验文件齐全性、主键去重、明细汇总守恒（差额=$0.00）及 Schema 兼容性',
    ],
    outputs: ['已放行标准账单集'],
    exceptions: [
      {
        condition: 'Schema 新增未注册字段（如 Wayfair damage_allowance_usd）',
        target: '门禁拦截 → 上游排障',
        note: '阻断入仓并通知上游监控执行 AI Check 补丁修复',
      },
    ],
    targetRoute: '/pipeline-monitor/upstream',
    targetLabel: '前往上游数据同步',
    sampleDocId: 'WFR-202602-3319',
  },
  {
    id: 'recon-3layer',
    stepNumber: '3',
    laneId: 'lane-engine',
    shape: 'action',
    title: '三层独立核对',
    shortDesc: '业务(T+1) · 结算(双周) · 资金(到账日)',
    col: 2,
    owner: '对账引擎 / 应收会计',
    inputs: ['已放行标准账单集', '对账规则配置'],
    actions: [
      '① 业务对账：中台订单 vs 平台交易；② 结算对账：交易+费率 vs 结算单；③ 资金对账：平台打款 vs 银行流水',
      '三层按各自节奏独立核对，金额分列不相加',
    ],
    outputs: ['三层对账报表', '分节点可制证批次', '待核查差异清单'],
    exceptions: [
      {
        condition: '出现短款、长款、单边或争议扣款',
        target: '进入差异处理中心',
        note: '长短款严禁净额抵消，争议扣款保留「申诉中」状态',
      },
    ],
    targetRoute: '/reconciliation/reports',
    targetLabel: '前往对账中心',
    sampleDocId: 'AMZ-202601-8801',
  },
  {
    id: 'recon-output-exc',
    stepNumber: '4A',
    laneId: 'lane-output',
    shape: 'action',
    title: '差异认领与闭环',
    shortDesc: '查原单 / 跨日挂账 / 补映射',
    col: 3,
    subRow: 0,
    owner: '应收会计 / 业务协同',
    inputs: ['待核查差异清单', 'DMN 业务决策表'],
    actions: ['比对双方原始单据，执行补录 SKU 映射、确认勾稽闭环或跨日挂账'],
    outputs: ['已闭环差异记录（解锁凭证）'],
    exceptions: [
      {
        condition: '跨日挂账超 7 天仍未平账',
        target: '升级财务主管预警',
        note: '月末结账前必须完成说明或转入调整单',
      },
    ],
    targetRoute: '/reconciliation/exceptions',
    targetLabel: '前往差异处理中心',
    sampleDocId: 'AMZ-202601-8801',
  },
  {
    id: 'recon-output-vch',
    stepNumber: '4B',
    laneId: 'lane-output',
    shape: 'start-end',
    title: '分节点触发制证',
    shortDesc: '销售/费用/收款三类凭证独立入账',
    col: 3,
    subRow: 1,
    owner: '制证工作台 / 总账会计',
    inputs: ['已对平业务/结算/资金批次'],
    actions: ['按分节点制证规则生成草稿，经平台审核后异步推送 ERP 记账'],
    outputs: ['ERP 正式记账凭证号'],
    exceptions: [
      {
        condition: 'ERP 推送超时或回执未知',
        target: '凭证台账查回执防重',
        note: '幂等查询回执后再决定是否重推，严禁重复入账',
      },
    ],
    targetRoute: '/reconciliation/vouchers',
    targetLabel: '前往凭证中心',
  },
]

const RECON_BILLS_EDGES: FlowEdge[] = [
  { from: 'bills-ingest', to: 'bills-gate', kind: 'main', label: '触发门禁' },
  { from: 'bills-gate', to: 'recon-3layer', kind: 'main', label: '4 项全部通过' },
  { from: 'bills-gate', to: 'recon-output-exc', kind: 'exception', label: '门禁拦截/争议' },
  { from: 'recon-3layer', to: 'recon-output-vch', kind: 'main', label: '已对平批次' },
  { from: 'recon-3layer', to: 'recon-output-exc', kind: 'exception', label: '存在差异' },
]

/**
 * 3. 凭证中心流程（制证工作台 / 凭证台账 / 调整与冲销 / 月结检查）
 */
const VOUCHERS_LANES: FlowLane[] = [
  { id: 'lane-vch-prep', label: '制证工作台', sublabel: '批次与依据校验', accent: 'blue' },
  { id: 'lane-vch-ledger', label: '凭证台账', sublabel: '审核与 ERP 推送', accent: 'emerald' },
  { id: 'lane-vch-branch', label: '更正与月结支路', sublabel: '冲销 / 重分类 / 关账', accent: 'amber' },
]

const VOUCHERS_NODES: FlowNode[] = [
  {
    id: 'vch-claim',
    stepNumber: '1',
    laneId: 'lane-vch-prep',
    shape: 'start-end',
    title: '批次与差异认领',
    shortDesc: '接收对账平账批次与暂挂差异单',
    col: 0,
    owner: '应收会计 / 制证工作台',
    inputs: ['已对平销售/结算/回款批次', '经 DMN 判定的退款暂挂项'],
    actions: ['按账套与唯一业务事件键校验防重，确认制证范围'],
    outputs: ['待制证工作台批次'],
    exceptions: [
      {
        condition: '同一业务事件已生成有效草稿',
        target: '幂等防重定位原草稿',
        note: '同一账套不可重复入账',
      },
    ],
    targetRoute: '/reconciliation/vouchers',
    targetLabel: '前往制证工作台',
  },
  {
    id: 'vch-judge',
    stepNumber: '2',
    laneId: 'lane-vch-prep',
    shape: 'decision',
    title: '依据与期间校验？',
    shortDesc: '校验借贷平衡、事实依据与开放期间',
    col: 1,
    owner: '制证规则引擎',
    inputs: ['待制证批次', '制证规则与科目映射表'],
    actions: ['校验单据依据齐备、借贷平衡、记账期间处于开放状态'],
    outputs: ['可生成草稿的校验通过批次'],
    exceptions: [
      {
        condition: '缺失原单或事实依据不足',
        target: '按 DMN 暂挂或阻断',
        note: '如 REF-B 缺原单走暂挂 1221.08；缺扣款依据则阻断制证',
      },
    ],
    targetRoute: '/config-center/voucher-rules',
    targetLabel: '查看制证规则配置',
  },
  {
    id: 'vch-draft',
    stepNumber: '3',
    laneId: 'lane-vch-prep',
    shape: 'action',
    title: '生成凭证草稿',
    shortDesc: '自动套用科目与辅助核算生成草稿',
    col: 2,
    owner: '制证工作台',
    inputs: ['校验通过批次', '记账汇率'],
    actions: ['生成带辅助核算（店铺/原单/差异单）的凭证草稿并留存溯源样本'],
    outputs: ['平台状态「草稿」凭证'],
    exceptions: [
      {
        condition: '未记账前找回原单（如 REF-B 补 AMZ-099）',
        target: '直接修订原草稿分录',
        note: '修改借方科目并重置待审核，不重复扣减渠道应收',
      },
    ],
    targetRoute: '/reconciliation/vouchers',
    targetLabel: '查看凭证草稿',
  },
  {
    id: 'vch-review',
    stepNumber: '4',
    laneId: 'lane-vch-ledger',
    shape: 'action',
    title: '台账复核与推送 ERP',
    shortDesc: '平台审核通过 → 异步推送 → 回写凭证号',
    col: 3,
    owner: '财务主管 / ERP 接口',
    inputs: ['凭证草稿', '审核依据附件'],
    actions: ['完成平台审核与异步推送 ERP，确认回写正式 ERP 凭证号'],
    outputs: ['ERP 已记账正式凭证'],
    exceptions: [
      {
        condition: '已记账后发现差错或找回原单',
        target: '走「调整与冲销」支路',
        note: '严禁覆盖原凭证，必须发起审批生成独立冲销/重分类草稿',
      },
    ],
    targetRoute: '/reconciliation/vouchers',
    targetLabel: '前往凭证台账',
  },
  {
    id: 'vch-adjust',
    stepNumber: '5A',
    laneId: 'lane-vch-branch',
    shape: 'action',
    title: '已记账更正与重分类',
    shortDesc: '保留原凭证 · 审批后新增更正/重分类草稿',
    col: 4,
    subRow: 0,
    owner: '财务经理 / 总账会计',
    inputs: ['已记账原凭证', '更正依据 / 补齐的原单号'],
    actions: ['提交更正或退款重分类申请，审批后在本期新增独立凭证草稿'],
    outputs: ['更正/重分类凭证（关联原凭证号）'],
    exceptions: [
      {
        condition: '原账期已关闭',
        target: '本期补记差额或重分类',
        note: '不反结账，不改写已关账期历史凭证',
      },
    ],
    targetRoute: '/reconciliation/vouchers',
    targetLabel: '前往调整与冲销',
  },
  {
    id: 'vch-monthend',
    stepNumber: '5B',
    laneId: 'lane-vch-branch',
    shape: 'start-end',
    title: '月结检查与关账',
    shortDesc: '核查未制证、待推送及未清调整项',
    col: 4,
    subRow: 1,
    owner: '财务总监 / 总账主管',
    inputs: ['工作台待制证项', '台账异常推送项', '未关闭调整单'],
    actions: ['逐项核查月末未清项并一键定位处理，全部清零后确认月结'],
    outputs: ['月结关账检查报告'],
    exceptions: [
      {
        condition: '存在未核实到账或未闭环暂挂',
        target: '列入月末未清项清单',
        note: '留痕说明并结转下期跟踪，不得强行抹平',
      },
    ],
    targetRoute: '/reconciliation/vouchers',
    targetLabel: '打开月结检查',
  },
]

const VOUCHERS_EDGES: FlowEdge[] = [
  { from: 'vch-claim', to: 'vch-judge', kind: 'main', label: '提交校验' },
  { from: 'vch-judge', to: 'vch-draft', kind: 'main', label: '校验通过' },
  { from: 'vch-draft', to: 'vch-review', kind: 'main', label: '提交复核' },
  { from: 'vch-review', to: 'vch-adjust', kind: 'exception', label: '已记账更正/重分类' },
  { from: 'vch-review', to: 'vch-monthend', kind: 'main', label: '月末关账核查' },
  { from: 'vch-adjust', to: 'vch-monthend', kind: 'exception', label: '未清调整项核验' },
]

/**
 * 4. AI Copilot 流程
 */
const COPILOT_LANES: FlowLane[] = [
  { id: 'lane-user', label: '提问与范围', sublabel: '财务 / 运营视角', accent: 'blue' },
  { id: 'lane-guard', label: '权限与口径护栏', sublabel: '只读 ADS 校验', accent: 'amber' },
  { id: 'lane-query', label: '受控查询与引用', sublabel: '可溯源输出', accent: 'emerald' },
]

const COPILOT_NODES: FlowNode[] = [
  {
    id: 'ai-select',
    stepNumber: '1',
    laneId: 'lane-user',
    shape: 'start-end',
    title: '选择指标与范围',
    shortDesc: '确定账期、渠道、角色视角与问题',
    col: 0,
    owner: '财务总监 / 店铺运营',
    inputs: ['自然语言提问或预设归因 Prompt', '当前角色视角（CFO / 店铺运营）'],
    actions: ['明确查询账期（如 2026-02）、汇率基准及业务归因范围'],
    outputs: ['结构化查询意图'],
    exceptions: [
      {
        condition: '提问指标口径不明确（如未区分 GMV 与净销售额）',
        target: '暂停并提示选择口径',
        note: '先对齐指标字典定义，避免口径混用',
      },
    ],
    targetRoute: '/ai-copilot',
    targetLabel: '前往 AI Copilot',
  },
  {
    id: 'ai-guard',
    stepNumber: '2',
    laneId: 'lane-guard',
    shape: 'decision',
    title: '权限与口径校验？',
    shortDesc: '核验角色脱敏权限与 ADS 视图白名单',
    col: 1,
    owner: 'AI 数据安全护栏',
    inputs: ['结构化查询意图', '角色权限策略与 L3 脱敏规则'],
    actions: ['校验角色是否具备目标指标与敏感底价权限，强制绑定只读 ADS 视图'],
    outputs: ['授权查询令牌'],
    exceptions: [
      {
        condition: '越权访问采购底价/银行账号或口径未确认',
        target: '暂停执行并提示原因',
        note: '拒绝直连 ODS 原始表，缺权限或口径不明一律暂停',
      },
    ],
    targetRoute: '/data-governance/dictionary',
    targetLabel: '查看脱敏与数据字典',
  },
  {
    id: 'ai-query',
    stepNumber: '3',
    laneId: 'lane-query',
    shape: 'action',
    title: '授权数据查询',
    shortDesc: '查询预计算、已脱敏只读 ADS 视图',
    col: 2,
    owner: '受控查询引擎',
    inputs: ['授权查询令牌', 'ADS 预计算财务视图'],
    actions: ['执行确定性只读查询，拉取对应账期与渠道的汇总及归因明细'],
    outputs: ['结构化指标与归因数据集'],
    exceptions: [
      {
        condition: '对应账期数据尚未就绪或存在门禁阻断',
        target: '附带暂估/阻断提示',
        note: '明确标出暂估口径，不将未封账数据伪装为终稿',
      },
    ],
    targetRoute: '/data-governance/metrics',
    targetLabel: '核对指标口径字典',
  },
  {
    id: 'ai-result',
    stepNumber: '4',
    laneId: 'lane-query',
    shape: 'start-end',
    title: '结果及口径引用',
    shortDesc: '输出结论、公式引用与来源视图溯源',
    col: 3,
    owner: 'AI Copilot 回答生成',
    inputs: ['结构化归因数据集', '指标口径字典版本号'],
    actions: ['生成带数据来源、版本号与可跳转证据链的归因回答'],
    outputs: ['可审计财务归因结论'],
    exceptions: [
      {
        condition: '发现单据级异常需进一步排查',
        target: '跳转差异中心或单据关系图',
        note: '由定性分析无缝衔接至业务单据核实',
      },
    ],
    targetRoute: '/ai-copilot',
    targetLabel: '返回 AI Copilot',
  },
]

const COPILOT_EDGES: FlowEdge[] = [
  { from: 'ai-select', to: 'ai-guard', kind: 'main', label: '提交权限校验' },
  { from: 'ai-guard', to: 'ai-query', kind: 'main', label: '校验通过' },
  { from: 'ai-guard', to: 'ai-select', kind: 'exception', label: '缺权限/口径不明→暂停' },
  { from: 'ai-query', to: 'ai-result', kind: 'main', label: '返回引用数据' },
]

/**
 * 5. 配置中心流程（外部接入 / SKU BOM / 汇率分摊 / 对账规则 / 制证规则 / DMN 决策表）
 */
const CONFIG_LANES: FlowLane[] = [
  { id: 'lane-cfg-edit', label: '规则与主数据配置', sublabel: '按配置对象维护', accent: 'blue' },
  { id: 'lane-cfg-test', label: '校验与试算沙箱', sublabel: '历史样例验证', accent: 'violet' },
  { id: 'lane-cfg-approve', label: '审批与版本生效', sublabel: '留痕与回溯', accent: 'emerald' },
]

interface ConfigStageSpec {
  id: BusinessFlowId
  title: string
  subtitle: string
  step1Title: string
  step1Desc: string
  step1Inputs: string[]
  step1Actions: string[]
  step1Outputs: string[]
  step2Title: string
  step2Desc: string
  step2Actions: string[]
  step2Exception: FlowNodeException
  route: BusinessFlowRoute
  routeLabel: string
}

const CONFIG_SPECS: Record<
  'connectors' | 'sku-bom' | 'fx-rules' | 'recon-rules' | 'voucher-rules' | 'decisions',
  ConfigStageSpec
> = {
  connectors: {
    id: 'connectors',
    title: '外部系统接入配置流程',
    subtitle: '外部平台/银行/海外仓连接器授权、字段取样映射到审批启用',
    step1Title: '连接器授权与取样',
    step1Desc: '配置 API/EDI 凭证并拉取样本报文',
    step1Inputs: ['平台/银行/WMS 接入凭证', '接口字段清单'],
    step1Actions: ['建立只读同步连接并抽取最近 24 小时样本报文'],
    step1Outputs: ['样本报文与原始 Schema'],
    step2Title: '取样字段映射校验',
    step2Desc: '核对主键、币种与金额精度映射',
    step2Actions: ['将外部字段映射至标准 ODS 模型，校验 NUMERIC(14,2) 精度与必填项'],
    step2Exception: {
      condition: '发现未映射新增字段或认证失效',
      target: '阻断启用并提示补全映射',
      note: '防止脏字段流入上游同步管道',
    },
    route: '/config-center/connectors',
    routeLabel: '前往外部系统接入',
  },
  'sku-bom': {
    id: 'sku-bom',
    title: 'SKU 与拆箱 BOM 维护流程',
    subtitle: '外部 ASIN/MSKU 绑定标准 SKU、多箱拆箱结构与体积 CBM 校验',
    step1Title: '外部编码与子箱录入',
    step1Desc: '认领孤儿 ASIN · 维护 1 对多子箱 BOM',
    step1Inputs: ['待映射孤儿 ASIN 列表', '产品包装尺寸与子箱编码'],
    step1Actions: ['绑定渠道编码至内部标准 SKU，录入各子箱编号与单件 CBM 体积'],
    step1Outputs: ['SKU 与拆箱 BOM 草稿'],
    step2Title: '拆箱齐套与体积校验',
    step2Desc: '校验子箱完整性与仓租分摊基数',
    step2Actions: ['校验多箱 BOM 系数与仓库子箱库存匹配，确保可售套数与 CBM·天 准确'],
    step2Exception: {
      condition: '子箱编号冲突或体积缺失',
      target: '拦截保存并返回修正',
      note: '避免仓租分摊漏算或齐套套数错误',
    },
    route: '/config-center/sku-bom',
    routeLabel: '前往 SKU 与拆箱 BOM',
  },
  'fx-rules': {
    id: 'fx-rules',
    title: '汇率与分摊规则配置流程',
    subtitle: '多币种记账汇率维护、头程/仓租/公共费用试分摊与版本生效',
    step1Title: '汇率与分摊基数维护',
    step1Desc: '配置月度记账汇率与分摊口径（如 CBM·天）',
    step1Inputs: ['央行/银行牌价', '费用池分类与分摊动因'],
    step1Actions: ['维护 USD/CAD/EUR 等记账汇率，选择头程、仓租与公共广告分摊动因'],
    step1Outputs: ['新版本汇率与分摊规则草稿'],
    step2Title: '历史账期试分摊',
    step2Desc: '校验分摊守恒（未分摊余额 = $0.00）',
    step2Actions: ['使用 2026-02 样例账单执行试分摊，核验各 SKU 分得金额之和等于账单总额'],
    step2Exception: {
      condition: '试分摊出现尾差或分母为 0',
      target: '调整尾差归集规则',
      note: '确保总额严格守恒后才可提交审批',
    },
    route: '/config-center/rules',
    routeLabel: '前往汇率与分摊规则',
  } as ConfigStageSpec,
  'recon-rules': {
    id: 'recon-rules',
    title: '对账规则配置流程',
    subtitle: '维护对账双方、匹配主键、容差阈值及历史数据匹配试跑',
    step1Title: '匹配主键与容差配置',
    step1Desc: '设置单据关联键、跨日窗口与容差阈值',
    step1Inputs: ['三层对账场景定义', '双方数据源字段'],
    step1Actions: ['定义主匹配键、金额容差与 7 天跨日挂账窗口'],
    step1Outputs: ['对账规则配置草稿'],
    step2Title: '历史样本匹配试跑',
    step2Desc: '预演匹配率与差异分类分布',
    step2Actions: ['在历史样例集上试跑规则，核对正常平账率与异常分类准确性'],
    step2Exception: {
      condition: '试跑误匹配或产生大量伪单边差异',
      target: '回退调整匹配键与容差',
      note: '严禁未试跑直接覆盖线上规则',
    },
    route: '/config-center/recon-rules',
    routeLabel: '前往对账规则配置',
  },
  'voucher-rules': {
    id: 'voucher-rules',
    title: '制证规则配置流程',
    subtitle: '维护制证责任边界、借贷科目模板与历史样例分录预览',
    step1Title: '触发条件与科目映射',
    step1Desc: '明确平台制证 vs ERP 边界及借贷科目',
    step1Inputs: ['会计科目表', '业务事件触发条件', '必备单据依据清单'],
    step1Actions: ['配置借贷科目、辅助核算维度及缺失依据时的拦截/暂挂策略'],
    step1Outputs: ['制证规则草稿'],
    step2Title: '历史样例分录预览',
    step2Desc: '试算借贷平衡与摘要格式',
    step2Actions: ['带入真实业务单据试算分录预览，验证借贷平衡及外币折算'],
    step2Exception: {
      condition: '借贷不平或越界覆盖 ERP 负责场景',
      target: '拦截发布并返回修订',
      note: '确保与财务 ERP 职责边界清晰不冲突',
    },
    route: '/config-center/voucher-rules',
    routeLabel: '前往制证规则配置',
  },
  decisions: {
    id: 'decisions',
    title: 'DMN 业务决策表配置流程',
    subtitle: '以表格化条件与结论管理异常判责、决策命中测试与生效发布',
    step1Title: '决策条件与结论维护',
    step1Desc: '维护单据状态、缺失原单与判责动作',
    step1Inputs: ['高频财务异常场景（如缺原单退款 REF-B）', '会计政策口径'],
    step1Actions: ['按条件列（场景/原单匹配/扣款依据）定义输出结论（制证方式/差异单/科目）'],
    step1Outputs: ['DMN 决策表草稿版本'],
    step2Title: '典型单据决策命中测试',
    step2Desc: '输入 AMZ-202601-8801 / REF-B 验证命中',
    step2Actions: ['跑通正常退款与缺原单反例 REF-B，确认无规则冲突或漏命中'],
    step2Exception: {
      condition: '多条规则命中冲突或出现未覆盖盲区',
      target: '提示补齐互斥条件',
      note: '确保任意异常单据有唯一确定去向',
    },
    route: '/config-center/decisions',
    routeLabel: '前往业务决策表',
  },
}

function makeConfigFlow(
  key: keyof typeof CONFIG_SPECS
): BusinessFlowDefinition {
  const spec = CONFIG_SPECS[key]
  return {
    id: spec.id,
    title: spec.title,
    subtitle: spec.subtitle,
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: 'cfg-step-1',
    lanes: CONFIG_LANES,
    nodes: [
      {
        id: 'cfg-step-1',
        stepNumber: '1',
        laneId: 'lane-cfg-edit',
        shape: 'start-end',
        title: spec.step1Title,
        shortDesc: spec.step1Desc,
        col: 0,
        owner: '财务系统管理员 / 业务 PM',
        inputs: spec.step1Inputs,
        actions: spec.step1Actions,
        outputs: spec.step1Outputs,
        exceptions: [
          {
            condition: '业务口径尚未达成一致',
            target: '暂存草稿待评审',
            note: '不得跳过业务确认直接上线影响当期核算',
          },
        ],
        targetRoute: spec.route,
        targetLabel: spec.routeLabel,
      },
      {
        id: 'cfg-step-2',
        stepNumber: '2',
        laneId: 'lane-cfg-test',
        shape: 'action',
        title: spec.step2Title,
        shortDesc: spec.step2Desc,
        col: 1,
        owner: '规则校验与试算引擎',
        inputs: spec.step1Outputs,
        actions: spec.step2Actions,
        outputs: ['试算验证报告与影响范围清单'],
        exceptions: [spec.step2Exception],
        targetRoute: spec.route,
        targetLabel: spec.routeLabel,
      },
      {
        id: 'cfg-step-3',
        stepNumber: '3',
        laneId: 'lane-cfg-approve',
        shape: 'decision',
        title: '财务复核审批？',
        shortDesc: '确认口径影响与生效账期',
        col: 2,
        owner: '财务主管 / 财务总监',
        inputs: ['试算验证报告', '版本变更说明'],
        actions: ['复核变更对在途账期与历史快照的影响，决定批准或退回'],
        outputs: ['审批通过记录'],
        exceptions: [
          {
            condition: '审批驳回或需补充样例说明',
            target: '退回配置草稿修订',
            note: '保留驳回意见供追溯',
          },
        ],
        targetRoute: spec.route,
        targetLabel: '查看版本记录',
      },
      {
        id: 'cfg-step-4',
        stepNumber: '4',
        laneId: 'lane-cfg-approve',
        shape: 'start-end',
        title: '新版本发布生效',
        shortDesc: '按生效账期切换 · 历史版本可回溯',
        col: 3,
        owner: '配置中心版本引擎',
        inputs: ['审批通过记录'],
        actions: ['生成递增版本号并通知下游对账/制证/分析任务生效，历史账期保留旧版口径'],
        outputs: ['生效规则版本（如 v2.4）'],
        exceptions: [
          {
            condition: '需重算历史已出数账期',
            target: '触发上游幂等回补',
            note: '按账期显式触发重跑，不静默篡改已封账报表',
          },
        ],
        targetRoute: '/pipeline-monitor/recon-jobs',
        targetLabel: '前往对账任务调度',
      },
    ],
    edges: [
      { from: 'cfg-step-1', to: 'cfg-step-2', kind: 'main', label: '进入试算' },
      { from: 'cfg-step-2', to: 'cfg-step-3', kind: 'main', label: '提交审批' },
      { from: 'cfg-step-3', to: 'cfg-step-4', kind: 'main', label: '审批通过' },
      { from: 'cfg-step-3', to: 'cfg-step-1', kind: 'exception', label: '驳回修订' },
    ],
  }
}

/**
 * 6. 调度监控流程（上游数据同步 / 对账任务调度 / 下游推送监控）
 */
const PIPELINE_LANES: FlowLane[] = [
  { id: 'lane-pipe-up', label: '上游同步', sublabel: '5 大源域入仓', accent: 'blue' },
  { id: 'lane-pipe-recon', label: '对账调度', sublabel: '门禁与跑批', accent: 'violet' },
  { id: 'lane-pipe-down', label: '下游推送', sublabel: 'ERP / BI / AI', accent: 'emerald' },
  { id: 'lane-pipe-ops', label: '异常处理', sublabel: 'AI 诊断与回补', accent: 'rose' },
]

const PIPELINE_NODES: FlowNode[] = [
  {
    id: 'pipe-upstream',
    stepNumber: '1',
    laneId: 'lane-pipe-up',
    shape: 'start-end',
    title: '上游数据同步',
    shortDesc: '依赖检查 → 拉取 5 大源域入 ODS',
    col: 0,
    owner: '数据运维 / 调度引擎',
    inputs: ['平台/商超/海外仓/支付/银行数据源'],
    actions: ['按调度周期执行拉取，记录入库条数、耗时与近 14 天到账趋势'],
    outputs: ['ODS 分区数据表'],
    exceptions: [
      {
        condition: '接口失败或 Schema 变更（如 Wayfair DSV）',
        target: '阻断下游 → AI Check 诊断',
        note: '自动告警飞书并阻断对应渠道的对账任务',
      },
    ],
    targetRoute: '/pipeline-monitor/upstream',
    targetLabel: '前往上游数据同步',
    sampleDocId: 'WFR-202602-3319',
  },
  {
    id: 'pipe-gate',
    stepNumber: '2',
    laneId: 'lane-pipe-recon',
    shape: 'decision',
    title: '前置依赖与质检？',
    shortDesc: '校验账单齐全、去重与总量守恒',
    col: 1,
    owner: '完整性门禁服务',
    inputs: ['ODS 分区状态', '4 项完整性规则'],
    actions: ['核查上游任务是否全部成功且通过门禁校验'],
    outputs: ['对账调度放行信号'],
    exceptions: [
      {
        condition: '任一依赖失败或校验不通过',
        target: '拦截跑批 → 跳转排障/重跑',
        note: '防止带病数据进入对账与凭证环节',
      },
    ],
    targetRoute: '/pipeline-monitor/upstream',
    targetLabel: '查看上游阻断源',
  },
  {
    id: 'pipe-recon',
    stepNumber: '3',
    laneId: 'lane-pipe-recon',
    shape: 'action',
    title: '对账任务调度执行',
    shortDesc: '日对账 / 双周结算 / 月结跑批',
    col: 2,
    owner: '对账引擎调度器',
    inputs: ['已放行账单分区', '对账规则配置'],
    actions: ['按周期执行三层对账引擎跑批，产出匹配数、异常数与质量指标'],
    outputs: ['DWD/DWS 对账结果与异常清单'],
    exceptions: [
      {
        condition: '对账产出未核销高优差异',
        target: '提示人工核查并拦截部分推送',
        note: '存在未闭环差异的批次不得跳过门禁推送 ERP',
      },
    ],
    targetRoute: '/pipeline-monitor/recon-jobs',
    targetLabel: '前往对账任务调度',
  },
  {
    id: 'pipe-downstream',
    stepNumber: '4',
    laneId: 'lane-pipe-down',
    shape: 'start-end',
    title: '下游推送与回执确认',
    shortDesc: '交付财务 ERP / BI 看板 / AI 指标库',
    col: 3,
    owner: '下游分发服务 / 财务运维',
    inputs: ['通过质检的对账与凭证结果'],
    actions: ['异步推送至财务 ERP、刷新 BI 看板并同步 AI Copilot 指标视图，核验回执号'],
    outputs: ['ERP 凭证回执号', 'BI 快照版本号'],
    exceptions: [
      {
        condition: '推送失败、超时或回执未知',
        target: '查回执后幂等重推',
        note: '先查询下游回执状态再决定是否重推，避免重复记账',
      },
    ],
    targetRoute: '/pipeline-monitor/downstream',
    targetLabel: '前往下游推送监控',
  },
  {
    id: 'pipe-retry',
    laneId: 'lane-pipe-ops',
    shape: 'action',
    title: 'AI 诊断 / 幂等回补重跑',
    shortDesc: '修复映射补丁、查回执或按账期回补',
    col: 2,
    owner: '系统维护者 + AI Copilot',
    inputs: ['报错日志与 Schema Diff', '回补账期与渠道参数'],
    actions: ['应用 AI 字段映射补丁或以 Upsert/事务覆写策略执行幂等历史回补'],
    outputs: ['运维审计留痕记录', '恢复正常的分区数据'],
    exceptions: [
      {
        condition: '需重推历史已拦截任务',
        target: '补丁生效后逐级恢复下游',
        note: '自动记录操作人、时间与影响单号',
      },
    ],
    targetRoute: '/pipeline-monitor/upstream',
    targetLabel: '前往排障与回补',
  },
]

const PIPELINE_EDGES: FlowEdge[] = [
  { from: 'pipe-upstream', to: 'pipe-gate', kind: 'main', label: 'ODS 入库完成' },
  { from: 'pipe-gate', to: 'pipe-recon', kind: 'main', label: '依赖与质检通过' },
  { from: 'pipe-gate', to: 'pipe-retry', kind: 'exception', label: '门禁拦截/缺数' },
  { from: 'pipe-recon', to: 'pipe-downstream', kind: 'main', label: '质检通过→交付' },
  { from: 'pipe-downstream', to: 'pipe-retry', kind: 'exception', label: '失败→查回执/重跑' },
  { from: 'pipe-retry', to: 'pipe-gate', kind: 'exception', label: '修复后重校验' },
]

function makePipelineFlow(
  id: 'upstream' | 'recon-jobs' | 'downstream',
  title: string,
  subtitle: string,
  currentNodeId: string
): BusinessFlowDefinition {
  return {
    id,
    title,
    subtitle,
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: currentNodeId,
    lanes: PIPELINE_LANES,
    nodes: PIPELINE_NODES,
    edges: PIPELINE_EDGES,
  }
}

/**
 * 7. 数据治理流程（数仓血缘 / 数据字典 / 指标口径字典 / 单据关系图）
 */
const GOVERNANCE_LANES: FlowLane[] = [
  { id: 'lane-gov-std', label: '模型与字段标准', sublabel: '数据字典', accent: 'blue' },
  { id: 'lane-gov-lineage', label: '链路与影响分析', sublabel: '数仓血缘', accent: 'violet' },
  { id: 'lane-gov-metric', label: '业务口径确认', sublabel: '指标字典', accent: 'emerald' },
  { id: 'lane-gov-doc', label: '单据级穿透核查', sublabel: '单据关系图', accent: 'amber' },
]

const GOVERNANCE_NODES: FlowNode[] = [
  {
    id: 'gov-dictionary',
    stepNumber: '1',
    laneId: 'lane-gov-std',
    shape: 'start-end',
    title: '字段标准与精度维护',
    shortDesc: '定义粒度主键、NUMERIC(14,2) 与脱敏分级',
    col: 0,
    owner: '数据治理架构师',
    inputs: ['核心财务表结构', '财务精度与 L1-L3 脱敏红线'],
    actions: ['规范金额定点精度、表主键粒度与敏感字段脱敏策略'],
    outputs: ['标准化数据字典'],
    exceptions: [
      {
        condition: '发现浮点金额字段或主键不唯一',
        target: '阻断上线并整改表结构',
        note: '金额严禁使用 FLOAT/DOUBLE，防止汇总尾差',
      },
    ],
    targetRoute: '/data-governance/dictionary',
    targetLabel: '前往数据字典',
  },
  {
    id: 'gov-lineage',
    stepNumber: '2',
    laneId: 'lane-gov-lineage',
    shape: 'action',
    title: '血缘与变更影响分析',
    shortDesc: '追踪 ODS → DWD → DWS → ADS 防膨胀约束',
    col: 1,
    owner: '数仓工程师 / 财务数据 PM',
    inputs: ['标准化数据字典', 'ETL/SQL 加工依赖'],
    actions: ['点击任意表高亮上下游血缘，评估字段变更或分摊口径调整的影响范围'],
    outputs: ['全链路血缘图与影响评估单'],
    exceptions: [
      {
        condition: '多箱拆箱关联导致金额重复膨胀',
        target: '核验防膨胀约束规则',
        note: '先聚合后关联，确保 ODS vs ADS 总量守恒差额=$0.00',
      },
    ],
    targetRoute: '/data-governance/lineage',
    targetLabel: '前往数仓血缘',
  },
  {
    id: 'gov-metrics',
    stepNumber: '3',
    laneId: 'lane-gov-metric',
    shape: 'decision',
    title: '指标口径业务确认？',
    shortDesc: '对齐财务与运营公式、算例及版本号',
    col: 2,
    owner: '财务总监 / 业务负责人',
    inputs: ['血缘加工逻辑', '业务与财务口径对照算例'],
    actions: ['评审并确认 GMV/净销售额/金额退款率/ACOS/TACOS 等核心口径与版本'],
    outputs: ['已确认指标口径字典（供 BI 与 AI Copilot 引用）'],
    exceptions: [
      {
        condition: '口径仍有争议或未签字确认',
        target: '标记「待业务确认」暂缓发布',
        note: '不可将未确认口径作为正式考核标准',
      },
    ],
    targetRoute: '/data-governance/metrics',
    targetLabel: '前往指标口径字典',
  },
  {
    id: 'gov-relations',
    stepNumber: '4',
    laneId: 'lane-gov-doc',
    shape: 'start-end',
    title: '查单与关联异常处理',
    shortDesc: '以 AMZ-202601-8801 穿透订单/出库/售后/结算/凭证',
    col: 3,
    owner: '财务分析 / 应收会计',
    inputs: ['业务单号（AMZ-202601-8801）', '跨系统单据关联键'],
    actions: ['按单号还原跨系统全链路时间线，一键定位关联差异与对应凭证'],
    outputs: ['单据穿透证据链与异常处理跳转'],
    exceptions: [
      {
        condition: '跨系统单据断链（如缺原单 REF-B）',
        target: '跳转差异处理与 DMN 决策表',
        note: '记录断链节点并转差异中心跟踪闭环',
      },
    ],
    targetRoute: '/data-governance/relations',
    targetLabel: '前往单据关系图',
    sampleDocId: 'AMZ-202601-8801',
  },
]

const GOVERNANCE_EDGES: FlowEdge[] = [
  { from: 'gov-dictionary', to: 'gov-lineage', kind: 'main', label: '标准约束入仓' },
  { from: 'gov-lineage', to: 'gov-metrics', kind: 'main', label: 'ADS 口径定义' },
  { from: 'gov-metrics', to: 'gov-relations', kind: 'main', label: '单据算例验证' },
  { from: 'gov-metrics', to: 'gov-dictionary', kind: 'exception', label: '口径争议→修订字段' },
  { from: 'gov-relations', to: 'gov-lineage', kind: 'exception', label: '单据断链→血缘回溯' },
]

function makeGovernanceFlow(
  id: 'lineage' | 'dictionary' | 'metrics' | 'relations',
  title: string,
  subtitle: string,
  currentNodeId: string
): BusinessFlowDefinition {
  return {
    id,
    title,
    subtitle,
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: currentNodeId,
    lanes: GOVERNANCE_LANES,
    nodes: GOVERNANCE_NODES,
    edges: GOVERNANCE_EDGES,
  }
}

export const BUSINESS_FLOW_REGISTRY: Record<
  BusinessFlowId,
  BusinessFlowDefinition
> = {
  // 1. 经营分析 & SKU 利润 & 差异处理 —— 共用 6 步泳道主流程（按页面切换当前高亮节点）
  overview: makeCoreFlow(
    'overview',
    '业财端到端主流程图（聚焦：经营总览）',
    '基于 3P 跨月退款示例 AMZ-202601-8801，展示从下单履约到经营总览的全链路交接',
    'step-6-analytics'
  ),
  'sales-ads': makeCoreFlow(
    'sales-ads',
    '业财端到端主流程图（聚焦：销售与广告归因）',
    '展示前台下单入中台如何经由售后退款与财务核对进入财务净销售额与广告归因',
    'step-1-order'
  ),
  inventory: makeCoreFlow(
    'inventory',
    '业财端到端主流程图（聚焦：海外仓出库与快照）',
    '展示中台推单后海外仓按拆箱 BOM 出库、补发配件箱及仓租体积分摊的上下游关系',
    'step-2-wms'
  ),
  cashflow: makeCoreFlow(
    'cashflow',
    '业财端到端主流程图（聚焦：渠道结算与银行回款）',
    '展示货款、佣金与退款轧差形成净打款 225 及银行到账核验的完整资金链路',
    'step-5-settlement'
  ),
  'sku-profit': makeCoreFlow(
    'sku-profit',
    '业财端到端主流程图（聚焦：SKU 利润核算）',
    '打开 SKU 利润页默认突出第 6 步：展示订单净销售 270 如何汇聚已确认费用与售后成本算出单品利润',
    'step-6-analytics'
  ),
  exceptions: makeCoreFlow(
    'exceptions',
    '业财端到端主流程图（聚焦：财务核对与差异处理）',
    '打开差异处理中心默认突出第 4 步：展示中台与平台核对、缺原单走 DMN 决策表（反例 REF-B）的闭环',
    'step-4-recon'
  ),

  // 2. 对账中心 & 原始账单
  'recon-overview': {
    id: 'recon-overview',
    title: '三层对账与账单门禁业务流程图',
    subtitle: '原始账单收齐 → 4 项完整性校验 → 业务/结算/资金三层独立核对 → 差异与分节点制证',
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: 'recon-3layer',
    sampleDocId: 'AMZ-202601-8801',
    lanes: RECON_BILLS_LANES,
    nodes: RECON_BILLS_NODES,
    edges: RECON_BILLS_EDGES,
  },
  bills: {
    id: 'bills',
    title: '原始账单与完整性门禁业务流程图',
    subtitle: '展示 5 类原始账单如何经过 4 项门禁校验后放行进入三层对账引擎',
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: 'bills-ingest',
    sampleDocId: 'WFR-202602-3319',
    lanes: RECON_BILLS_LANES,
    nodes: RECON_BILLS_NODES,
    edges: RECON_BILLS_EDGES,
  },

  // 3. 凭证中心（支持按工作台/台账/调整/月结动态高亮节点）
  vouchers: {
    id: 'vouchers',
    title: '凭证制证、审核推送与更正月结流程图',
    subtitle: '差异认领 → 依据校验 → 生成草稿 → 台账复核推送 ERP；已记账更正与月末未清项分别走支路',
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: 'vch-draft',
    sampleDocId: 'REF-B',
    lanes: VOUCHERS_LANES,
    nodes: VOUCHERS_NODES,
    edges: VOUCHERS_EDGES,
  },

  // 4. AI Copilot
  'ai-copilot': {
    id: 'ai-copilot',
    title: 'AI Copilot 受控问答业务流程图',
    subtitle: '选择指标与范围 → 权限与口径校验 → 授权 ADS 数据查询 → 结果及口径引用',
    version: 'v1.0',
    statusLabel: '演示流程 · 待业务确认',
    supportedModes: ['3P', 'DSV', 'DI', 'DTC'],
    defaultMode: '3P',
    defaultCurrentNodeId: 'ai-select',
    lanes: COPILOT_LANES,
    nodes: COPILOT_NODES,
    edges: COPILOT_EDGES,
  },

  // 5. 配置中心 6 页
  connectors: makeConfigFlow('connectors'),
  'sku-bom': makeConfigFlow('sku-bom'),
  'fx-rules': makeConfigFlow('fx-rules'),
  'recon-rules': makeConfigFlow('recon-rules'),
  'voucher-rules': makeConfigFlow('voucher-rules'),
  decisions: makeConfigFlow('decisions'),

  // 6. 调度监控 3 页
  upstream: makePipelineFlow(
    'upstream',
    '业财数据管道调度流程图（聚焦：上游数据同步）',
    '依赖检查 → 5 大源域入库 → 前置门禁 → 对账跑批 → 下游推送与回执确认',
    'pipe-upstream'
  ),
  'recon-jobs': makePipelineFlow(
    'recon-jobs',
    '业财数据管道调度流程图（聚焦：对账任务调度）',
    '前置门禁校验通过后触发日/双周/月对账跑批，异常阻断回跳上游排障',
    'pipe-recon'
  ),
  downstream: makePipelineFlow(
    'downstream',
    '业财数据管道调度流程图（聚焦：下游推送监控）',
    '质检通过后交付财务 ERP、BI 看板与 AI 指标库，失败先查回执再幂等重推',
    'pipe-downstream'
  ),

  // 7. 数据治理 4 页
  lineage: makeGovernanceFlow(
    'lineage',
    '数据治理与口径确认流程图（聚焦：数仓血缘）',
    '字段标准维护 → 数仓血缘与变更影响分析 → 指标口径确认 → 单据穿透核查',
    'gov-lineage'
  ),
  dictionary: makeGovernanceFlow(
    'dictionary',
    '数据治理与口径确认流程图（聚焦：数据字典）',
    '维护 NUMERIC(14,2) 精度、主键粒度与脱敏分级，向下约束血缘加工与指标口径',
    'gov-dictionary'
  ),
  metrics: makeGovernanceFlow(
    'metrics',
    '数据治理与口径确认流程图（聚焦：指标口径字典）',
    '业务与财务共同确认核心指标公式、算例与版本号，统一 BI 与 AI Copilot 口径',
    'gov-metrics'
  ),
  relations: makeGovernanceFlow(
    'relations',
    '数据治理与口径确认流程图（聚焦：单据关系图）',
    '以单号穿透订单、出库、售后、结算与凭证全链路，断链异常直达差异中心',
    'gov-relations'
  ),
}

export function resolveFlowNode(node: FlowNode, mode: BusinessMode): FlowNode {
  const override = node.modeOverrides?.[mode]
  if (!override) return node
  return {
    ...node,
    title: override.title ?? node.title,
    shortDesc: override.shortDesc ?? node.shortDesc,
    owner: override.owner ?? node.owner,
    inputs: override.inputs ?? node.inputs,
    actions: override.actions ?? node.actions,
    outputs: override.outputs ?? node.outputs,
    exceptions: override.exceptions ?? node.exceptions,
    sampleDocId: override.sampleDocId ?? node.sampleDocId,
  }
}
