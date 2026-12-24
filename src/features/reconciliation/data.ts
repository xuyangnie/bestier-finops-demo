export type ChannelMode = '3P' | 'DSV' | 'DI' | 'DTC'

export type ReconciliationScenario =
  | '交易与退款'
  | '结算与资金'
  | '商超应收'
  | '海外仓与物流'

export type RawBillCategory =
  | '内部业务账单'
  | '电商平台账单'
  | '商超账单'
  | '物流与海外仓账单'
  | '资金与银行流水'

export type VarianceNature = '短款' | '长款' | '渠道单边' | '尾差'

export type ExceptionCategory =
  | '平台多扣佣金'
  | '回款多收暂收'
  | '回款少收保留应收'
  | '退款缺失原单暂挂'
  | '跨月部分退款'
  | 'DSV 破损索赔'
  | '孤儿 SKU 拦截'
  | '汇率尾差自动核销'
  | '海外仓重复计费冲回'

export type ExceptionStatus = 'pending' | 'resolved'

export type ExceptionWorkflowStatus =
  | '待处理'
  | '跨日挂账 (7天)'
  | '外部申诉中'
  | '调账审批中'
  | '已闭环'
  | '已自动核销'
  | '已关闭'

export interface ExceptionAuditLog {
  id: string
  timestamp: string
  operator: string
  action: string
  referenceDoc: string
  note?: string
}

export interface ComparisonLine {
  label: string
  systemAmount: string
  platformAmount: string
  diff: string
  isHighlight?: boolean
}

export interface ReconciliationException {
  id: string
  orderNo: string
  relatedDocNo: string
  channelName: string
  channelMode: ChannelMode
  scenario: ReconciliationScenario
  varianceNature: VarianceNature
  category: ExceptionCategory
  period: string
  diffAmountUsd: number
  summary: string
  status: ExceptionStatus
  workflowStatus: ExceptionWorkflowStatus
  resolvedNote?: string
  resolvedAt?: string
  systemReceivableUsd: number
  platformSettlementUsd: number
  comparisonLines: ComparisonLine[]
  aiAttribution: {
    confidence: number
    rootCause: string
    evidence: string[]
    recommendedAction: string
  }
  actionType: 'backfill' | 'claim_confirm' | 'sku_mapping' | 'auto_closed'
  orphanAsin?: string
  suggestedSku?: string
  auditLogs: ExceptionAuditLog[]
}

export interface IntegrityCheckItem {
  key: 'fileComplete' | 'dedupCheck' | 'detailMatchesSummary' | 'schemaParse'
  label: string
  passed: boolean
  detail: string
}

export interface RawBill {
  id: string
  fileName: string
  billTitle: string
  channelName: string
  channelMode: ChannelMode
  billCategory: RawBillCategory
  scenario: ReconciliationScenario
  period: string
  ingestSource:
    | '中台同步快照'
    | 'API 自动拉取'
    | 'SFTP 定时同步'
    | 'EDI / PDF 解析'
    | '手工上传'
  receivedAt: string
  rowCount: number
  totalAmountUsd: number
  gateStatus: 'passed' | 'blocked'
  blockedReason?: string
  relatedJob?: string
  relatedExceptionOrderNo?: string
  checks: IntegrityCheckItem[]
  previewColumns: string[]
  previewRows: Record<string, string>[]
}

export interface ReportChannelRow {
  id: string
  channelName: string
  channelMode: ChannelMode
  scenario: ReconciliationScenario
  businessAmountUsd: number
  externalAmountUsd: number
  autoMatchRate: number
  diffAmountUsd: number
  aging0to7: number
  aging8to30: number
  agingOver30: number
  status: '已对平' | '存在未平' | '待申诉'
  note: string
}

export type VoucherStatus = 'pending_review' | 'needs_attention' | 'posted' | 'manual_adjust'

export interface VoucherEntry {
  id: string
  accountCode: string
  accountName: string
  summary: string
  debitUsd: number
  creditUsd: number
}

export interface VoucherDraft {
  id: string
  voucherNo: string
  sourceDocNo: string
  channelName: string
  channelMode: ChannelMode
  postingDate: string
  period: string
  exchangeRate: number
  summary: string
  aiConfidence: number
  aiNote: string
  totalDebitUsd: number
  totalCreditUsd: number
  status: VoucherStatus
  hasUnresolvedException?: boolean
  relatedExceptionNo?: string
  bankReceiptStatus?: string
  adjustReason?: string
  entries: VoucherEntry[]
}

export const EXCHANGE_RATE_USD_TO_RMB = 7.2

export const STANDARD_SKU_OPTIONS = [
  { code: 'BS-DESK-001', name: 'Bestier 63" L 型电竞桌 (0.18 CBM)' },
  { code: 'BS-CAB-002', name: 'Bestier 工业风储物边柜 (0.11 CBM)' },
  { code: 'BS-TV-003', name: 'Bestier 70" LED 电视柜 (0.24 CBM)' },
  { code: 'BS-SHELF-004', name: 'Bestier 5 层客厅书架 (0.09 CBM)' },
  { code: 'BS-BAR-005', name: 'Bestier 家庭吧台酒柜 (0.16 CBM)' },
]

export const INITIAL_EXCEPTIONS: ReconciliationException[] = [
  {
    id: 'EXC-SET-01',
    orderNo: 'AMZ-001',
    relatedDocNo: 'SET-01 / PAY-01 / PAY-02',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '结算与资金',
    varianceNature: '短款',
    category: '平台多扣佣金',
    period: '2026-02',
    diffAmountUsd: -10.0,
    summary:
      '对账中心 SET-01 检出：应结 $340.00 vs 平台实结 $330.00（银行已足额收到 $330.00，但 AMZ-001 佣金多扣 -$10.00 独立申诉中，严禁自动记损失）',
    status: 'pending',
    workflowStatus: '外部申诉中',
    systemReceivableUsd: 340.0,
    platformSettlementUsd: 330.0,
    comparisonLines: [
      {
        label: 'SET-01 批次应结净额（AMZ-001 + AMZ-002）',
        systemAmount: '$340.00',
        platformAmount: '$340.00',
        diff: '$0.00',
      },
      {
        label: 'AMZ-001 平台佣金多扣（合约 15% vs 实扣超额）',
        systemAmount: '$0.00',
        platformAmount: '-$10.00',
        diff: '-$10.00',
        isHighlight: true,
      },
      {
        label: '结算单实结 & 银行两笔实收合计（PAY-01 $200 + PAY-02 $130）',
        systemAmount: '$340.00',
        platformAmount: '$330.00',
        diff: '-$10.00 (资金层已平，结算层争议 -$10.00)',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 96,
      rootCause:
        '与「对账中心」SET-01 及「凭证中心」SET-01 全链路贯通：银行已按实结金额 $330.00 足额到账，但 AMZ-001 佣金被平台多扣 $10.00。凭证中心已核实已收 $330.00，争议 $10.00 保留在原应收余额并由差异处理中心持续跟进外部申诉。',
      evidence: [
        '对账中心三层核对：业务层已平、结算层 SET-01 差异 -$10.00、资金层 PAY-01($200)+PAY-02($130) 足额到账',
        '凭证中心已按实收 $330.00 核销，余 $10.00 留存原应收，未自动记为费用/损失',
      ],
      recommendedAction:
        '向 Amazon Seller Support 提交佣金费率复核 Case；若补款到账则核销剩余应收，若申诉驳回且经审批再做调整凭证。',
    },
    actionType: 'claim_confirm',
    auditLogs: [
      {
        id: 'LOG-SET-01',
        timestamp: '2026-02-18 09:15',
        operator: '三层对账引擎',
        action: '由对账中心自动汇总差异单 EXC-SET-01',
        referenceDoc: 'SET-01 / AMZ-001',
        note: '结算层检出佣金多扣 -$10.00，自动转入差异处理中心工单池',
      },
    ],
  },
  {
    id: 'EXC-20260218-L01',
    orderNo: 'AMZ-L01',
    relatedDocNo: 'PAY-L01-0218 / VCH-20260218-L01',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '结算与资金',
    varianceNature: '长款',
    category: '回款多收暂收',
    period: '2026-02',
    diffAmountUsd: 100.0,
    summary:
      'AMZ-L01 回款多收 +$100.00（已确认应收 $10,000 vs 银行实收 $10,100），已按获批政策挂「待查暂收款」入账，严禁与同日短款 AMZ-S01 抵消',
    status: 'pending',
    workflowStatus: '待处理',
    systemReceivableUsd: 10000.0,
    platformSettlementUsd: 10100.0,
    comparisonLines: [
      {
        label: 'AMZ-L01 已确认渠道净应收',
        systemAmount: '$10,000.00',
        platformAmount: '$10,000.00',
        diff: '$0.00',
      },
      {
        label: '平台打款与银行实收（BNK-L01-0218，打款与银行已对平）',
        systemAmount: '$10,000.00',
        platformAmount: '$10,100.00',
        diff: '+$100.00 (多收暂收待查)',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 95,
      rootCause:
        '与「凭证中心」AMZ-L01 复用同一差异编号（不另建第二张差异单）：银行确已多收 $100.00，首日已按获批方案生成暂收凭证 VCH-20260218-L01。需向平台核实是否重复打款，确认后在凭证中心走重分类（待查→待退）与原路退款清账。',
      evidence: [
        '银行回单 BNK-L01-0218 实收 $10,100.00（与平台打款 $10,100.00 一致）',
        '凭证中心已生成首日暂收凭证 VCH-20260218-L01，推送 ERP 后差异单仍保持未关闭',
      ],
      recommendedAction:
        '跟进平台确认是否重复打款；确认后执行重分类并原路退回 $100.00，核实退款回单入账后闭环。',
    },
    actionType: 'backfill',
    auditLogs: [
      {
        id: 'LOG-L01-1',
        timestamp: '2026-02-18 10:12',
        operator: '三层对账引擎',
        action: '检出回款长款 +$100.00 并联动凭证中心',
        referenceDoc: 'AMZ-L01 / VCH-20260218-L01',
        note: '独立保留长款方向与余额，不与同日短款 AMZ-S01 净额抵消',
      },
    ],
  },
  {
    id: 'EXC-20260218-S01',
    orderNo: 'AMZ-S01',
    relatedDocNo: 'PAY-S01-0218 / VCH-20260218-S01',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '结算与资金',
    varianceNature: '短款',
    category: '回款少收保留应收',
    period: '2026-02',
    diffAmountUsd: -100.0,
    summary:
      'AMZ-S01 回款少收 -$100.00（已确认应收 $10,000 vs 银行实收 $9,900），实收冲减应收、余款 $100 保留原应收（不重复挂其他应收），跟踪平台补款',
    status: 'pending',
    workflowStatus: '待处理',
    systemReceivableUsd: 10000.0,
    platformSettlementUsd: 9900.0,
    comparisonLines: [
      {
        label: 'AMZ-S01 已确认渠道净应收',
        systemAmount: '$10,000.00',
        platformAmount: '$10,000.00',
        diff: '$0.00',
      },
      {
        label: '平台打款与银行实收（BNK-S01-0218，打款与银行已对平）',
        systemAmount: '$10,000.00',
        platformAmount: '$9,900.00',
        diff: '-$100.00 (原应收余 $100 待补款)',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 95,
      rootCause:
        '与「凭证中心」AMZ-S01 复用同一差异编号：银行实收 $9,900.00 已冲减原渠道应收，余款 $100.00 留在原应收余额持续追踪，未新增第二笔「其他应收款」。严禁与同日长款 AMZ-L01 抵消关单。',
      evidence: [
        '银行回单 BNK-S01-0218 实收 $9,900.00（与平台打款 $9,900.00 一致）',
        '凭证中心已生成首日实收凭证 VCH-20260218-S01，待平台补款 $100.00 到账后核销同一应收',
      ],
      recommendedAction:
        '向平台发起漏付核查；取得平台补款确认并收到补款回单后，在凭证中心核销原应收余额并闭环。',
    },
    actionType: 'claim_confirm',
    auditLogs: [
      {
        id: 'LOG-S01-1',
        timestamp: '2026-02-18 10:18',
        operator: '三层对账引擎',
        action: '检出回款短款 -$100.00 并联动凭证中心',
        referenceDoc: 'AMZ-S01 / VCH-20260218-S01',
        note: '独立保留短款方向与余额，不与同日长款 AMZ-L01 净额抵消',
      },
    ],
  },
  {
    id: 'EXC-20260218-REFB',
    orderNo: 'REF-B',
    relatedDocNo: 'BAT-20260218-REF / 凭证中心',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '交易与退款',
    varianceNature: '渠道单边',
    category: '退款缺失原单暂挂',
    period: '2026-02',
    diffAmountUsd: -40.0,
    summary:
      '退款流水 REF-B（$40.00）已核实平台实际扣款，但中台未找到原销售订单；凭证中心已按获批方案暂挂，差异中心持续追踪补关联原单',
    status: 'pending',
    workflowStatus: '待处理',
    systemReceivableUsd: 0.0,
    platformSettlementUsd: -40.0,
    comparisonLines: [
      {
        label: '中台原销售订单关联记录',
        systemAmount: '$0.00 (未找到原单)',
        platformAmount: '-$40.00 (独立退款流水 REF-B)',
        diff: '-$40.00 (渠道单边)',
        isHighlight: true,
      },
      {
        label: '平台结算实际扣款核实',
        systemAmount: '按获批暂挂方案入账 $40.00',
        platformAmount: '-$40.00 (已核实扣款)',
        diff: '$0.00 (差异单保留待找原单)',
      },
    ],
    aiAttribution: {
      confidence: 94,
      rootCause:
        '与「凭证中心」BAT-20260218-REF 贯通：REF-B 缺中台原单关联，但已有独立平台退款流水和结算扣款记录（$40.00）。按获批方案先挂暂挂科目（不直接假定为销售退回），待渠道运营找回原单（如 AMZ-099）后再修订草稿或发起重分类，累计资金影响始终为 $40.00。',
      evidence: [
        '独立平台退款流水 REF-B（已核实平台扣款 $40.00）',
        '与同日 REF-A（$40.00）金额相同，按退款交易号独立追踪，绝不按金额去重',
      ],
      recommendedAction:
        '通知渠道运营核查跨系统漏同步原单；找回原单后联动凭证中心修订或重分类，核实后闭环。',
    },
    actionType: 'backfill',
    auditLogs: [
      {
        id: 'LOG-REFB-1',
        timestamp: '2026-02-18 14:10',
        operator: '三层对账引擎',
        action: '检出退款渠道单边 REF-B (-$40.00)',
        referenceDoc: 'BAT-20260218-REF',
        note: '已核实扣款按暂挂方案放行制证，差异单留存追踪原单',
      },
    ],
  },
  {
    id: 'EXC-001',
    orderNo: 'AMZ-202601-8801',
    relatedDocNo: 'SET-AMZ-202602-01 / REF-202602-104',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '交易与退款',
    varianceNature: '短款',
    category: '跨月部分退款',
    period: '2026-02',
    diffAmountUsd: -30.0,
    summary:
      '原应收 $255.00 勾稽 2026-02-04 部分退款 REF-202602-104（-$30.00，退货数 0）后预期净额 $225.00，与结算单一致（剩余未解释差异 $0.00）',
    status: 'pending',
    workflowStatus: '待处理',
    systemReceivableUsd: 255.0,
    platformSettlementUsd: 225.0,
    comparisonLines: [
      {
        label: '商品总售价 (BS-DESK-001 + BS-CAB-002)',
        systemAmount: '$300.00',
        platformAmount: '$300.00',
        diff: '$0.00',
      },
      {
        label: '价外销售税 (Marketplace Facilitator Tax)',
        systemAmount: '$0.00 (价外代收代缴)',
        platformAmount: '$24.00 (收扣抵销 $0.00)',
        diff: '$0.00',
      },
      {
        label: '平台佣金 (15%)',
        systemAmount: '-$45.00',
        platformAmount: '-$45.00',
        diff: '$0.00',
      },
      {
        label: '系统原应收净额 (1 月发货挂账)',
        systemAmount: '$255.00',
        platformAmount: '$255.00',
        diff: '$0.00',
      },
      {
        label: '勾稽 2026-02-04 已知部分退款 (REF-202602-104，退货数 0)',
        systemAmount: '-$30.00 (已勾稽)',
        platformAmount: '-$30.00',
        diff: '$0.00',
        isHighlight: true,
      },
      {
        label: '预期结算净额 vs 结算单 SET-AMZ-202602-01 净额',
        systemAmount: '$225.00',
        platformAmount: '$225.00',
        diff: '$0.00 (剩余未解释差异 $0.00)',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 97,
      rootCause:
        '该订单于 2026-01-28 发货并已于 1 月确认全额营收 $300.00 及系统原应收 $255.00（货款 $300.00 − 佣金 $45.00）。2026-02-03 因桌板破损补发配件箱 PKG-8801-D（运费 $15 + 配件 $10），2026-02-04 发生已知部分退款 REF-202602-104（-$30.00，退货数量 0）。勾稽该笔部分退款后，预期结算净额 $225.00 与 2026-02-10 结算单 SET-AMZ-202602-01 净额 $225.00 完全一致，剩余未解释差异为 $0.00（不会重复生成第二笔退款）。',
      evidence: [
        '2026-02-03 补发配件箱 PKG-8801-D（运费 $15 + 配件 $10，海外仓已签收）',
        '2026-02-04 部分退款流水 REF-202602-104（-$30.00，退货数量 0），属质量补偿折让而非整单退货',
        '系统原应收 $255.00 勾稽 2 月 4 日已知退款 -$30.00 后预期净额 $225.00，与结算单净额 $225.00 一致，剩余未解释差异 $0.00，不再重复生成第二笔退款',
      ],
      recommendedAction:
        '确认勾稽 2026-02-04 已知部分退款 REF-202602-104 归入 2026-02 销售退回与折让（不重复生单），闭环后解锁凭证 VCH-202602-001 过账。',
    },
    actionType: 'backfill',
    auditLogs: [
      {
        id: 'LOG-101',
        timestamp: '2026-02-10 04:15',
        operator: '系统对账引擎',
        action: '自动检出跨月结算短款 -$30.00',
        referenceDoc: 'SET-AMZ-202602-01',
        note: '1 月原应收 $255.00 vs 2 月结算净额 $225.00',
      },
      {
        id: 'LOG-102',
        timestamp: '2026-02-10 04:16',
        operator: 'AI 归因助手',
        action: '完成证据链自动勾稽（置信度 97%）',
        referenceDoc: 'REF-202602-104 / PKG-8801-D',
        note: '匹配 2026-02-04 已知部分退款 -$30.00，剩余未解释差异 $0.00',
      },
    ],
  },
  {
    id: 'EXC-002',
    orderNo: 'WFR-202602-3319',
    relatedDocNo: 'job_wayfair_dsv_settlement_sync',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    scenario: '商超应收',
    varianceNature: '短款',
    category: 'DSV 破损索赔',
    period: '2026-02',
    diffAmountUsd: -45.0,
    summary:
      '单件 BS-TV-003 电视柜账单预扣破损索赔 -$45.00（系统预期 $202.40 vs 账单净额 $157.40），暂列待申诉争议款',
    status: 'pending',
    workflowStatus: '待处理',
    systemReceivableUsd: 202.4,
    platformSettlementUsd: 157.4,
    comparisonLines: [
      {
        label: 'DSV 供货价 (单件 BS-TV-003 电视柜)',
        systemAmount: '$220.00',
        platformAmount: '$220.00',
        diff: '$0.00',
      },
      {
        label: '协议折让 (8%)',
        systemAmount: '-$17.60',
        platformAmount: '-$17.60',
        diff: '$0.00',
      },
      {
        label: '系统预期应收净额',
        systemAmount: '$202.40',
        platformAmount: '$202.40',
        diff: '$0.00',
      },
      {
        label: '破损索赔预扣 (damage_allowance_usd · 待申诉争议款)',
        systemAmount: '$0.00',
        platformAmount: '-$45.00',
        diff: '-$45.00',
        isHighlight: true,
      },
      {
        label: '平台账单净额',
        systemAmount: '$202.40',
        platformAmount: '$157.40',
        diff: '-$45.00',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 84,
      rootCause:
        '本单为单件 BS-TV-003 电视柜（供货价 $220.00，8% 协议折让 -$17.60，系统预期应收 $202.40）。Wayfair 2 月结算 CSV 解析出新增字段 damage_allowance_usd 预扣 -$45.00，使平台账单净额降至 $157.40。注意：CSV 字段解析成功仅代表捕获扣款，不等同于最终确认承担索赔；当前按「待申诉争议款」暂挂其他应收款，需核验破损证据后再区分申诉追回或最终确认承担。',
      evidence: [
        '上游任务 job_wayfair_dsv_settlement_sync 仅完成字段 damage_allowance_usd 解析，未确认我方承担责任',
        '该笔预扣 $45.00 占单件供货价 $220.00 的 20.5%，显著高于常规 8% 协议折让及 3% 破损补贴基线',
        '海外仓 WMS 无对应退货入库记录，已按「待申诉争议款」暂挂其他应收款，严禁自动计入当期损益',
      ],
      recommendedAction:
        '区分「待申诉争议款」与「最终确认承担」：优先发起平台申诉并维持其他应收款挂账，仅在核实确属我方责任后方可确认承担并更新凭证 VCH-202602-002。',
    },
    actionType: 'claim_confirm',
    auditLogs: [
      {
        id: 'LOG-201',
        timestamp: '2026-02-16 06:02',
        operator: '完整性校验门禁',
        action: '捕获 Wayfair CSV 新增字段 damage_allowance_usd',
        referenceDoc: 'WFR-DSV-202602-024.csv',
        note: '关联任务 job_wayfair_dsv_settlement_sync 触发 Schema 变更告警',
      },
      {
        id: 'LOG-202',
        timestamp: '2026-02-16 09:20',
        operator: 'AI 归因助手',
        action: '识别预扣破损索赔 -$45.00，标记为待申诉争议款',
        referenceDoc: 'WFR-202602-3319',
        note: '已暂挂「其他应收款-待申诉争议款」，严禁自动计入损益',
      },
    ],
  },
  {
    id: 'EXC-003',
    orderNo: 'AMZ-202602-9102',
    relatedDocNo: 'ASIN: B0D9NEW88X',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '交易与退款',
    varianceNature: '渠道单边',
    category: '孤儿 SKU 拦截',
    period: '2026-02',
    diffAmountUsd: 189.0,
    summary: '新品 ASIN B0D9NEW88X 缺失内部标准 SKU 映射，已被质量闸门拦截未入利润表',
    status: 'pending',
    workflowStatus: '待处理',
    systemReceivableUsd: 0.0,
    platformSettlementUsd: 189.0,
    comparisonLines: [
      {
        label: '平台订单成交额 (ASIN: B0D9NEW88X)',
        systemAmount: '$0.00 (质量闸门拦截)',
        platformAmount: '$189.00',
        diff: '+$189.00',
        isHighlight: true,
      },
      {
        label: '内部标准 SKU 成本 & CBM 分摊',
        systemAmount: '缺失映射 (无法挂接)',
        platformAmount: '-',
        diff: '阻断入仓',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 92,
      rootCause:
        '运营团队于 2026-02-14 上架新款 5 层胡桃木客厅书架（ASIN: B0D9NEW88X），尚未在主数据表维护外部 ASIN 到内部标准 SKU 的映射关系，DWD 层质量闸门触发阻断以防无成本营收流入 ADS 利润表。',
      evidence: [
        '商品标题包含 "Bestier 5-Tier Bookshelf"，尺寸与体积（0.09 CBM）高度匹配 BS-SHELF-004',
        '当前阻断 1 笔订单（$189.00），补录映射后可在 30 秒内完成幂等重跑',
      ],
      recommendedAction: '将 ASIN B0D9NEW88X 映射至标准 SKU BS-SHELF-004，并触发 DWD→ADS 增量重跑。',
    },
    actionType: 'sku_mapping',
    orphanAsin: 'B0D9NEW88X',
    suggestedSku: 'BS-SHELF-004',
    auditLogs: [
      {
        id: 'LOG-301',
        timestamp: '2026-02-14 11:05',
        operator: 'DWD 质量闸门',
        action: '阻断孤儿新品订单入仓（渠道单边 +$189.00）',
        referenceDoc: 'ASIN: B0D9NEW88X',
        note: '缺失外部 ASIN 至内部标准 SKU 映射关系，已拦截防止无成本营收污染利润表',
      },
    ],
  },
  {
    id: 'EXC-004',
    orderNo: 'SHP-202602-4410',
    relatedDocNo: 'STRIPE-PO-20260218',
    channelName: 'Shopify',
    channelMode: 'DTC',
    scenario: '结算与资金',
    varianceNature: '尾差',
    category: '汇率尾差自动核销',
    period: '2026-02',
    diffAmountUsd: -1.28,
    summary: 'Shopify 支付网关手续费及多币种结汇尾差 $1.28，低于 $5 阈值已自动归入汇兑损益',
    status: 'resolved',
    workflowStatus: '已自动核销',
    resolvedNote: '系统规则 AUTO-FX-01 自动核销，计入「财务费用-汇兑损益」',
    resolvedAt: '2026-02-19 03:12',
    systemReceivableUsd: 1223.46,
    platformSettlementUsd: 1222.18,
    comparisonLines: [
      {
        label: '独立站订单总额',
        systemAmount: '$1,260.00',
        platformAmount: '$1,260.00',
        diff: '$0.00',
      },
      {
        label: 'Stripe 支付网关手续费 (2.9%)',
        systemAmount: '-$36.54',
        platformAmount: '-$36.54',
        diff: '$0.00',
      },
      {
        label: '结汇汇率尾差 (CAD/USD 折算)',
        systemAmount: '$0.00',
        platformAmount: '-$1.28',
        diff: '-$1.28',
        isHighlight: true,
      },
      {
        label: '银行实收净额',
        systemAmount: '$1,223.46',
        platformAmount: '$1,222.18',
        diff: '-$1.28',
      },
    ],
    aiAttribution: {
      confidence: 99,
      rootCause:
        '加拿大买家通过 Shopify Payments 付款，Stripe 清算汇率与月度标准记账汇率存在 $1.28 尾差，绝对值低于财务制度设定的 $5.00 自动核销容差阈值。',
      evidence: [
        '命中自动对账规则 AUTO-FX-01（|差额| ≤ $5.00 且来源为支付网关汇兑）',
        '已自动生成凭证 VCH-202602-004 并完成过账闭环',
      ],
      recommendedAction: '无需人工介入，已自动闭环归档。',
    },
    actionType: 'auto_closed',
    auditLogs: [
      {
        id: 'LOG-401',
        timestamp: '2026-02-19 03:10',
        operator: '系统对账引擎',
        action: '检出 CAD/USD 结汇尾差 -$1.28',
        referenceDoc: 'STRIPE-PO-20260218',
      },
      {
        id: 'LOG-402',
        timestamp: '2026-02-19 03:12',
        operator: '自动核销规则 AUTO-FX-01',
        action: '自动核销并过账至「财务费用-汇兑损益」',
        referenceDoc: 'VCH-202602-004',
        note: '绝对值 $1.28 ≤ $5.00 自动核销容差阈值',
      },
    ],
  },
  {
    id: 'EXC-005',
    orderNo: 'WMS-USW-202602-118',
    relatedDocNo: 'WMS-US-WEST-202602.xlsx',
    channelName: '美西海外仓 WMS',
    channelMode: '3P',
    scenario: '海外仓与物流',
    varianceNature: '长款',
    category: '海外仓重复计费冲回',
    period: '2026-02',
    diffAmountUsd: 62.5,
    summary:
      '美西海外仓 2 月作业账单冲回 1 月大件体积重重复计费 +$62.50（长款），已核对确认并冲减当期仓储操作费',
    status: 'resolved',
    workflowStatus: '已关闭',
    resolvedNote: '财务已核对美西仓复核单，确认长款 +$62.50 冲减 2026-02 仓储操作费并关闭差异',
    resolvedAt: '2026-02-22 16:40',
    systemReceivableUsd: 18420.0,
    platformSettlementUsd: 18357.5,
    comparisonLines: [
      {
        label: '2026-02 海外仓出库操作费与库租',
        systemAmount: '$18,420.00',
        platformAmount: '$18,420.00',
        diff: '$0.00',
      },
      {
        label: '1 月体积重重复计费账单冲回 (Credit Memo)',
        systemAmount: '$0.00',
        platformAmount: '-$62.50 (应付减少 / 长款)',
        diff: '+$62.50',
        isHighlight: true,
      },
      {
        label: '本期实付海外仓账单净额',
        systemAmount: '$18,420.00',
        platformAmount: '$18,357.50',
        diff: '+$62.50',
        isHighlight: true,
      },
    ],
    aiAttribution: {
      confidence: 96,
      rootCause:
        '美西海外仓对 1 月 BS-TV-003（0.24 CBM）拆箱件误按整箱重复计收超尺寸附加费，经运营申诉后在 2 月账单中以 Credit Memo 形式冲回 $62.50，形成应付少付（长款）差异。',
      evidence: [
        '关联原始账单 WMS-US-WEST-202602.xlsx 附带 Credit Memo CM-USW-0221',
        '复核明细与 1 月申诉工单金额 $62.50 完全一致',
      ],
      recommendedAction: '确认冲减当期仓储操作费并归档关闭。',
    },
    actionType: 'auto_closed',
    auditLogs: [
      {
        id: 'LOG-501',
        timestamp: '2026-02-21 08:30',
        operator: '系统对账引擎',
        action: '检出海外仓账单长款 +$62.50',
        referenceDoc: 'WMS-US-WEST-202602.xlsx',
      },
      {
        id: 'LOG-502',
        timestamp: '2026-02-22 16:40',
        operator: '林晓 (财务专员)',
        action: '确认长款冲回并关闭差异',
        referenceDoc: 'CM-USW-0221',
        note: '冲减 2026-02 海外仓操作费 $62.50',
      },
    ],
  },
]

export const INITIAL_VOUCHERS: VoucherDraft[] = [
  {
    id: 'VCH-001',
    voucherNo: 'VCH-202602-001',
    sourceDocNo: 'SET-AMZ-202602-01',
    channelName: 'Amazon US',
    channelMode: '3P',
    postingDate: '2026-02-10',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary:
      'Amazon US 2026-02 结算与跨月退款勾稽凭证（冲销 1 月已确认应收，无银行流水 · 待核到账）',
    aiConfidence: 98,
    aiNote:
      'AMZ-202601-8801 已于 1 月发货时确认主营业务收入 $300.00 与应收账款，2 月结算凭证不再重复贷记收入；本凭证冲销 1 月商品应收 $300.00，勾稽 2026-02-04 已知部分退款 REF-202602-104（$30.00）并完整列示 $24.00 平台代收代缴销售税收扣抵销，净结算额 $225.00 挂「应收账款-Amazon待核到账」（无银行流水，状态：待核到账）。因关联差异 EXC-001 尚未闭环，已禁止批量过账。',
    totalDebitUsd: 324.0,
    totalCreditUsd: 324.0,
    status: 'pending_review',
    hasUnresolvedException: true,
    relatedExceptionNo: 'EXC-001 (AMZ-202601-8801)',
    bankReceiptStatus: '无银行流水，状态：待核到账',
    entries: [
      {
        id: 'E-101',
        accountCode: '1122.01.02',
        accountName: '应收账款-Amazon待核到账',
        summary: 'SET-AMZ-202602-01 结算净额（无银行流水，状态：待核到账）',
        debitUsd: 225.0,
        creditUsd: 0,
      },
      {
        id: 'E-102',
        accountCode: '6601.01',
        accountName: '销售费用-平台佣金',
        summary: 'Amazon US 15% 平台销售佣金',
        debitUsd: 45.0,
        creditUsd: 0,
      },
      {
        id: 'E-103',
        accountCode: '6001.09',
        accountName: '销售退回与折让-部分退款',
        summary: 'AMZ-202601-8801 勾稽 2026-02-04 退款 REF-202602-104（退货数 0）',
        debitUsd: 30.0,
        creditUsd: 0,
      },
      {
        id: 'E-104',
        accountCode: '1221.05',
        accountName: '其他应收款-平台代扣销售税',
        summary: 'Amazon Marketplace 代收代缴销售税收扣抵销',
        debitUsd: 24.0,
        creditUsd: 0,
      },
      {
        id: 'E-105',
        accountCode: '1122.01.01',
        accountName: '应收账款-Amazon商品款',
        summary: '冲销 1 月发货已确认收入 $300.00 对应原应收（不重复贷记收入）',
        debitUsd: 0,
        creditUsd: 300.0,
      },
      {
        id: 'E-106',
        accountCode: '2221.05',
        accountName: '应交税费-代收美国销售税',
        summary: 'Amazon 平台代收美国销售税（价外收扣抵销）',
        debitUsd: 0,
        creditUsd: 24.0,
      },
    ],
  },
  {
    id: 'VCH-002',
    voucherNo: 'VCH-202602-002',
    sourceDocNo: 'WFR-202602-3319',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    postingDate: '2026-02-16',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary:
      'Wayfair DSV 单件 BS-TV-003 结算与破损索赔争议暂挂草稿（供货价 $220 / 折让 $17.60 / 争议 $45）',
    aiConfidence: 82,
    aiNote:
      '按单件 BS-TV-003 电视柜供货价 $220.00、8% 协议折让 $17.60 与平台账单净额 $157.40 编制草稿；破损索赔预扣 $45.00（damage_allowance_usd）仅完成 CSV 解析，尚未确认承担，已暂挂「其他应收款-待申诉争议款」。因关联差异 EXC-002 未闭环且置信度低于 90%，严禁自动或批量过账。',
    totalDebitUsd: 220.0,
    totalCreditUsd: 220.0,
    status: 'needs_attention',
    hasUnresolvedException: true,
    relatedExceptionNo: 'EXC-002 (WFR-202602-3319)',
    entries: [
      {
        id: 'E-201',
        accountCode: '1122.02',
        accountName: '应收账款-Wayfair DSV',
        summary: 'WFR-202602-3319 平台账单净额（预期 $202.40 − 预扣 $45.00）',
        debitUsd: 157.4,
        creditUsd: 0,
      },
      {
        id: 'E-202',
        accountCode: '6001.08',
        accountName: '销售折让-Wayfair 协议折让',
        summary: 'BS-TV-003 供货价 8% 协议折让',
        debitUsd: 17.6,
        creditUsd: 0,
      },
      {
        id: 'E-203',
        accountCode: '1221.08',
        accountName: '其他应收款-待申诉争议款',
        summary: 'Wayfair 破损索赔预扣（damage_allowance_usd，待核查申诉）',
        debitUsd: 45.0,
        creditUsd: 0,
      },
      {
        id: 'E-204',
        accountCode: '6001.02',
        accountName: '主营业务收入-DSV 渠道销售',
        summary: '单件 BS-TV-003 电视柜 DSV 供货价',
        debitUsd: 0,
        creditUsd: 220.0,
      },
    ],
  },
  {
    id: 'VCH-003',
    voucherNo: 'VCH-202602-003',
    sourceDocNo: 'WMT-DI-202602-007',
    channelName: 'Walmart DI Vendor',
    channelMode: 'DI',
    postingDate: '2026-02-18',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary: 'Walmart DI 整柜 FOB 采购发票收入确认（Net 60 账期，无对账差异）',
    aiConfidence: 99,
    aiNote:
      'DI 商超直采模式按 FOB 装船提单确认全额应收（Net 60），无对账差异、无海外仓尾程运费与站内广告扣款，科目匹配完全符合 B2B 收入准则，允许批量过账。',
    totalDebitUsd: 48600.0,
    totalCreditUsd: 48600.0,
    status: 'pending_review',
    hasUnresolvedException: false,
    entries: [
      {
        id: 'E-301',
        accountCode: '1122.03',
        accountName: '应收账款-Walmart DI',
        summary: 'WMT-DI-202602-007 整柜 FOB 采购应收（Net 60）',
        debitUsd: 48600.0,
        creditUsd: 0,
      },
      {
        id: 'E-302',
        accountCode: '6001.03',
        accountName: '主营业务收入-DI 电竞桌系列',
        summary: 'BS-DESK-001 × 180 件（FOB $150/件）',
        debitUsd: 0,
        creditUsd: 27000.0,
      },
      {
        id: 'E-303',
        accountCode: '6001.03',
        accountName: '主营业务收入-DI 电视柜系列',
        summary: 'BS-TV-003 × 120 件（FOB $180/件）',
        debitUsd: 0,
        creditUsd: 21600.0,
      },
    ],
  },
  {
    id: 'VCH-004',
    voucherNo: 'VCH-202602-004',
    sourceDocNo: 'SHP-202602-4410',
    channelName: 'Shopify',
    channelMode: 'DTC',
    postingDate: '2026-02-19',
    period: '2026-02',
    exchangeRate: EXCHANGE_RATE_USD_TO_RMB,
    summary: 'Shopify 独立站收款结算及汇率尾差自动核销（关联差异已闭环）',
    aiConfidence: 97,
    aiNote:
      '已自动核对 Stripe 清算流水，网关手续费 2.9%（$36.54）与汇兑尾差（$1.28）均已闭环（EXC-004 已自动核销），凭证已完成过账。',
    totalDebitUsd: 1260.0,
    totalCreditUsd: 1260.0,
    status: 'posted',
    hasUnresolvedException: false,
    entries: [
      {
        id: 'E-401',
        accountCode: '1002.04',
        accountName: '银行存款-Stripe USD 账户',
        summary: 'SHP-202602-4410 独立站实收净额',
        debitUsd: 1222.18,
        creditUsd: 0,
      },
      {
        id: 'E-402',
        accountCode: '6603.02',
        accountName: '财务费用-支付网关手续费',
        summary: 'Stripe 支付网关手续费 (2.9%)',
        debitUsd: 36.54,
        creditUsd: 0,
      },
      {
        id: 'E-403',
        accountCode: '6603.01',
        accountName: '财务费用-汇兑损益',
        summary: '低于 $5 阈值汇兑尾差自动核销',
        debitUsd: 1.28,
        creditUsd: 0,
      },
      {
        id: 'E-404',
        accountCode: '6001.04',
        accountName: '主营业务收入-DTC 独立站销售',
        summary: 'Shopify 独立站商品销售收入',
        debitUsd: 0,
        creditUsd: 1260.0,
      },
    ],
  },
]

export const INITIAL_RAW_BILLS: RawBill[] = [
  {
    id: 'BILL-000A',
    fileName: 'OMS-ORDER-REFUND-202602.parquet',
    billTitle: '自研业务中台 2026-02 全渠道订单与退款明细快照',
    channelName: '自研 OMS 中台',
    channelMode: '3P',
    billCategory: '内部业务账单',
    scenario: '交易与退款',
    period: '2026-02',
    ingestSource: '中台同步快照',
    receivedAt: '2026-02-28 05:45',
    rowCount: 7957,
    totalAmountUsd: 1480000.0,
    gateStatus: 'passed',
    relatedExceptionOrderNo: 'AMZ-202601-8801',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: '2026-02 全月 28 天业务中台订单/退款增量快照完整到达。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'oms_order_id + refund_id 联合主键去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '7,957 笔有效成交净额 $1,480,000.00 与中台日结汇总完全一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: '命中内部中台标准契约 oms_order_event_v3。',
      },
    ],
    previewColumns: [
      'oms_order_id',
      'channel',
      'event_type',
      'sku',
      'net_amount_usd',
      'biz_date',
    ],
    previewRows: [
      {
        oms_order_id: 'AMZ-202601-8801',
        channel: 'Amazon US (3P)',
        event_type: 'PartialRefund (REF-202602-104)',
        sku: 'BS-DESK-001',
        net_amount_usd: '-$30.00',
        biz_date: '2026-02-04',
      },
      {
        oms_order_id: 'WFR-202602-3319',
        channel: 'Wayfair US (DSV)',
        event_type: 'PO Shipment',
        sku: 'BS-TV-003',
        net_amount_usd: '$202.40',
        biz_date: '2026-02-12',
      },
      {
        oms_order_id: 'WMT-DI-202602-007',
        channel: 'Walmart DI',
        event_type: 'FOB Invoice',
        sku: 'BS-CAB-002',
        net_amount_usd: '$28,400.00',
        biz_date: '2026-02-18',
      },
    ],
  },
  {
    id: 'BILL-000B',
    fileName: 'WMS-SHIP-BOM-202602.parquet',
    billTitle: '自研业务中台 2026-02 拆箱包裹发货与免费补发单',
    channelName: '自研 WMS 中台',
    channelMode: '3P',
    billCategory: '内部业务账单',
    scenario: '海外仓与物流',
    period: '2026-02',
    ingestSource: '中台同步快照',
    receivedAt: '2026-02-28 05:47',
    rowCount: 11420,
    totalAmountUsd: 195600.0,
    gateStatus: 'passed',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: '美西/美东海外仓出库单与一单多箱 BOM 轨迹完整同步。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'package_no + tracking_no 去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '11,420 个包裹预估尾程与补发成本 $195,600.00 校验一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: '命中内部仓储发货契约 wms_package_bom_v2。',
      },
    ],
    previewColumns: [
      'package_no',
      'oms_order_id',
      'box_type',
      'sku',
      'est_cost_usd',
      'ship_date',
    ],
    previewRows: [
      {
        package_no: 'PKG-8801-D',
        oms_order_id: 'AMZ-202601-8801',
        box_type: '破损免费补发配件箱',
        sku: 'BS-DESK-001',
        est_cost_usd: '$25.00',
        ship_date: '2026-02-03',
      },
      {
        package_no: 'PKG-3319-A',
        oms_order_id: 'WFR-202602-3319',
        box_type: '双箱主件 (1/2)',
        sku: 'BS-TV-003',
        est_cost_usd: '$18.50',
        ship_date: '2026-02-12',
      },
    ],
  },
  {
    id: 'BILL-001',
    fileName: 'SET-AMZ-202602-01.csv',
    billTitle: 'Amazon US 2026-02 平台结算单',
    channelName: 'Amazon US',
    channelMode: '3P',
    billCategory: '电商平台账单',
    scenario: '结算与资金',
    period: '2026-02',
    ingestSource: 'API 自动拉取',
    receivedAt: '2026-02-10 04:05',
    rowCount: 1842,
    totalAmountUsd: 312400.0,
    gateStatus: 'passed',
    relatedExceptionOrderNo: 'AMZ-202601-8801',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: '2026-02-01 ~ 2026-02-10 结算周期文件完整到达，无断档。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'settlement_id + transaction_id 联合主键去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '1,842 条明细汇总净额 $312,400.00 与账单表头合计一致（差额 $0.00）。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: '命中 Amazon Settlement V2 标准模板（28 列全部匹配）。',
      },
    ],
    previewColumns: [
      'settlement_id',
      'order_id',
      'transaction_type',
      'amount_type',
      'amount_usd',
      'posted_date',
    ],
    previewRows: [
      {
        settlement_id: 'SET-AMZ-202602-01',
        order_id: 'AMZ-202601-8801',
        transaction_type: 'Order',
        amount_type: 'ItemPrice / Principal',
        amount_usd: '$300.00',
        posted_date: '2026-02-10',
      },
      {
        settlement_id: 'SET-AMZ-202602-01',
        order_id: 'AMZ-202601-8801',
        transaction_type: 'Order',
        amount_type: 'Commission (15%)',
        amount_usd: '-$45.00',
        posted_date: '2026-02-10',
      },
      {
        settlement_id: 'SET-AMZ-202602-01',
        order_id: 'AMZ-202601-8801',
        transaction_type: 'Refund',
        amount_type: 'PartialRefund (REF-202602-104)',
        amount_usd: '-$30.00',
        posted_date: '2026-02-10',
      },
      {
        settlement_id: 'SET-AMZ-202602-01',
        order_id: 'AMZ-202601-8801',
        transaction_type: 'Tax',
        amount_type: 'MarketplaceFacilitatorTax',
        amount_usd: '$0.00 (±$24.00)',
        posted_date: '2026-02-10',
      },
    ],
  },
  {
    id: 'BILL-002',
    fileName: 'AMZ-TXN-202602.csv',
    billTitle: 'Amazon US 2026-02 订单与退款流水',
    channelName: 'Amazon US',
    channelMode: '3P',
    billCategory: '电商平台账单',
    scenario: '交易与退款',
    period: '2026-02',
    ingestSource: 'API 自动拉取',
    receivedAt: '2026-02-28 02:18',
    rowCount: 3615,
    totalAmountUsd: 694359.0,
    gateStatus: 'passed',
    relatedExceptionOrderNo: 'AMZ-202602-9102',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: 'SP-API 28 天日度交易分片已全部拉取并合并。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'order_id + order_item_id + event_type 去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '3,615 条交易/退款明细汇总 $694,359.00 与平台汇总报告一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: 'SP-API Financial Events Schema v4.2 解析通过。',
      },
    ],
    previewColumns: [
      'order_id',
      'asin',
      'event_type',
      'qty',
      'net_amount_usd',
      'event_date',
    ],
    previewRows: [
      {
        order_id: 'AMZ-202601-8801',
        asin: 'B08BESTIER01',
        event_type: 'PartialRefund (REF-202602-104)',
        qty: '0',
        net_amount_usd: '-$30.00',
        event_date: '2026-02-04',
      },
      {
        order_id: 'AMZ-202602-9102',
        asin: 'B0D9NEW88X',
        event_type: 'Shipment',
        qty: '1',
        net_amount_usd: '$189.00',
        event_date: '2026-02-14',
      },
      {
        order_id: 'AMZ-202602-9145',
        asin: 'B08BESTIER03',
        event_type: 'Shipment',
        qty: '2',
        net_amount_usd: '$478.00',
        event_date: '2026-02-15',
      },
    ],
  },
  {
    id: 'BILL-003',
    fileName: 'WFR-DSV-202602-024.csv',
    billTitle: 'Wayfair US DSV 2026-02 结算账单',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    billCategory: '商超账单',
    scenario: '商超应收',
    period: '2026-02',
    ingestSource: 'SFTP 定时同步',
    receivedAt: '2026-02-16 06:01',
    rowCount: 412,
    totalAmountUsd: 168455.0,
    gateStatus: 'blocked',
    blockedReason: 'Schema 新增未注册字段 damage_allowance_usd，门禁拦截防静默漏扣',
    relatedJob: 'job_wayfair_dsv_settlement_sync',
    relatedExceptionOrderNo: 'WFR-202602-3319',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: 'Wayfair Partner Home SFTP 2 月批次文件已完整落盘（SHA-256 校验通过）。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'po_number + invoice_no 去重通过，无重复记录。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '412 行明细实付汇总 $168,455.00 与账单表尾合计一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: false,
        detail:
          '检测到未注册新增列 damage_allowance_usd（共影响 1 笔单据 WFR-202602-3319，预扣 -$45.00）。门禁已阻断自动入账，待调度监控 AI Check 确认映射规则。',
      },
    ],
    previewColumns: [
      'po_number',
      'sku',
      'wholesale_usd',
      'allowance_8pct',
      'damage_allowance_usd [NEW]',
      'net_payable_usd',
    ],
    previewRows: [
      {
        po_number: 'WFR-202602-3319',
        sku: 'BS-TV-003',
        wholesale_usd: '$220.00',
        allowance_8pct: '-$17.60',
        'damage_allowance_usd [NEW]': '-$45.00',
        net_payable_usd: '$157.40',
      },
      {
        po_number: 'WFR-202602-3320',
        sku: 'BS-DESK-001',
        wholesale_usd: '$185.00',
        allowance_8pct: '-$14.80',
        'damage_allowance_usd [NEW]': '$0.00',
        net_payable_usd: '$170.20',
      },
      {
        po_number: 'WFR-202602-3321',
        sku: 'BS-CAB-002',
        wholesale_usd: '$110.00',
        allowance_8pct: '-$8.80',
        'damage_allowance_usd [NEW]': '$0.00',
        net_payable_usd: '$101.20',
      },
    ],
  },
  {
    id: 'BILL-004',
    fileName: 'WMT-DI-INV-202602.pdf/csv',
    billTitle: 'Walmart DI 付款通知与直采发票清单',
    channelName: 'Walmart DI Vendor',
    channelMode: 'DI',
    billCategory: '商超账单',
    scenario: '商超应收',
    period: '2026-02',
    ingestSource: 'EDI / PDF 解析',
    receivedAt: '2026-02-18 10:12',
    rowCount: 18,
    totalAmountUsd: 145800.0,
    gateStatus: 'passed',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: 'EDI 820 Remittance Advice 与商业发票 PDF 已双源配对归档。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'di_po_number + container_no 去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '18 笔 FOB 整柜发票合计 $145,800.00，与付款通知总额完全一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: 'Walmart EDI 820 / DI Vendor 模板解析通过（Net 60 账期字段完整）。',
      },
    ],
    previewColumns: [
      'di_po_number',
      'sku',
      'qty',
      'incoterms',
      'payment_terms',
      'invoice_usd',
    ],
    previewRows: [
      {
        di_po_number: 'WMT-DI-202602-007',
        sku: 'BS-DESK-001',
        qty: '180',
        incoterms: 'FOB Yantian',
        payment_terms: 'Net 60',
        invoice_usd: '$27,000.00',
      },
      {
        di_po_number: 'WMT-DI-202602-007',
        sku: 'BS-TV-003',
        qty: '120',
        incoterms: 'FOB Yantian',
        payment_terms: 'Net 60',
        invoice_usd: '$21,600.00',
      },
      {
        di_po_number: 'WMT-DI-202602-008',
        sku: 'BS-BAR-005',
        qty: '240',
        incoterms: 'FOB Yantian',
        payment_terms: 'Net 60',
        invoice_usd: '$38,400.00',
      },
    ],
  },
  {
    id: 'BILL-005',
    fileName: 'SHOPIFY-PAYOUT-202602.json',
    billTitle: 'Stripe / Shopify 独立站资金清算流水',
    channelName: 'Shopify',
    channelMode: 'DTC',
    billCategory: '资金与银行流水',
    scenario: '结算与资金',
    period: '2026-02',
    ingestSource: 'API 自动拉取',
    receivedAt: '2026-02-28 03:00',
    rowCount: 628,
    totalAmountUsd: 92600.0,
    gateStatus: 'passed',
    relatedExceptionOrderNo: 'SHP-202602-4410',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: 'Stripe Balance Transactions API 2 月全量 Payout 批次已收齐。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'payout_id + balance_txn_id 去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '628 条清算明细汇总 $92,600.00 与银行到账回单一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: 'Stripe Payout JSON Schema v2025-12 解析通过。',
      },
    ],
    previewColumns: [
      'payout_id',
      'order_no',
      'gross_usd',
      'gateway_fee_usd',
      'fx_diff_usd',
      'net_usd',
    ],
    previewRows: [
      {
        payout_id: 'STRIPE-PO-20260218',
        order_no: 'SHP-202602-4410',
        gross_usd: '$1,260.00',
        gateway_fee_usd: '-$36.54',
        fx_diff_usd: '-$1.28',
        net_usd: '$1,222.18',
      },
      {
        payout_id: 'STRIPE-PO-20260219',
        order_no: 'SHP-202602-4429',
        gross_usd: '$598.00',
        gateway_fee_usd: '-$17.34',
        fx_diff_usd: '$0.00',
        net_usd: '$580.66',
      },
    ],
  },
  {
    id: 'BILL-006',
    fileName: 'WMS-US-WEST-202602.xlsx',
    billTitle: '美西海外仓 2026-02 作业与库租账单',
    channelName: '美西海外仓 WMS',
    channelMode: '3P',
    billCategory: '物流与海外仓账单',
    scenario: '海外仓与物流',
    period: '2026-02',
    ingestSource: '手工上传',
    receivedAt: '2026-02-21 08:15',
    rowCount: 1290,
    totalAmountUsd: 29850.0,
    gateStatus: 'passed',
    relatedExceptionOrderNo: 'WMS-USW-202602-118',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: '操作费、库租费、退件处理费与 Credit Memo 4 个 Sheet 完整。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'wms_bill_id + outbound_no 去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '1,290 条作业明细净额 $29,850.00 与账单封面总额一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: '美西仓 Excel 账单标准字段映射通过。',
      },
    ],
    previewColumns: [
      'bill_ref',
      'sku_box',
      'fee_type',
      'cbm',
      'amount_usd',
      'billing_date',
    ],
    previewRows: [
      {
        bill_ref: 'WMS-USW-202602-118',
        sku_box: 'TV-003-BOX1',
        fee_type: 'Credit Memo (重泡比冲回)',
        cbm: '0.24',
        amount_usd: '-$62.50',
        billing_date: '2026-02-21',
      },
      {
        bill_ref: 'WMS-USW-202602-042',
        sku_box: 'DESK-001-BOX1',
        fee_type: 'Outbound Handling',
        cbm: '0.18',
        amount_usd: '$14.50',
        billing_date: '2026-02-03',
      },
    ],
  },
  {
    id: 'BILL-007',
    fileName: 'FEDEX-LASTMILE-202602.csv',
    billTitle: 'FedEx 2026-02 尾程派送与补发物流账单',
    channelName: 'FedEx Ground',
    channelMode: '3P',
    billCategory: '物流与海外仓账单',
    scenario: '海外仓与物流',
    period: '2026-02',
    ingestSource: 'SFTP 定时同步',
    receivedAt: '2026-02-27 05:40',
    rowCount: 2145,
    totalAmountUsd: 36650.0,
    gateStatus: 'passed',
    checks: [
      {
        key: 'fileComplete',
        label: '文件齐全',
        passed: true,
        detail: 'FedEx 2 月 4 周周结 CSV 账单已全部收齐。',
      },
      {
        key: 'dedupCheck',
        label: '去重校验',
        passed: true,
        detail: 'tracking_no + charge_code 联合主键去重通过，重复行 0 条。',
      },
      {
        key: 'detailMatchesSummary',
        label: '明细=汇总',
        passed: true,
        detail: '2,145 条包裹运费明细合计 $36,650.00，与发票总额一致。',
      },
      {
        key: 'schemaParse',
        label: 'Schema 解析',
        passed: true,
        detail: 'FedEx Ground Invoice CSV 模板解析通过。',
      },
    ],
    previewColumns: [
      'package_id',
      'order_no',
      'service_type',
      'zone',
      'freight_usd',
      'ship_date',
    ],
    previewRows: [
      {
        package_id: 'PKG-8801-D',
        order_no: 'AMZ-202601-8801',
        service_type: 'FedEx Home Delivery (售后补发)',
        zone: 'Zone 5',
        freight_usd: '$15.00',
        ship_date: '2026-02-03',
      },
      {
        package_id: 'PKG-9145-A',
        order_no: 'AMZ-202602-9145',
        service_type: 'FedEx Ground Oversize',
        zone: 'Zone 4',
        freight_usd: '$24.80',
        ship_date: '2026-02-15',
      },
    ],
  },
]

export const MONTHLY_REPORT_ROWS: ReportChannelRow[] = [
  {
    id: 'RPT-M-01',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '交易与退款',
    businessAmountUsd: 694200.0,
    externalAmountUsd: 694359.0,
    autoMatchRate: 99.6,
    diffAmountUsd: 159.0,
    aging0to7: 1,
    aging8to30: 1,
    agingOver30: 0,
    status: '存在未平',
    note: '含 AMZ-202601-8801 (-$30) 与孤儿 ASIN AMZ-202602-9102 (+$189)',
  },
  {
    id: 'RPT-M-02',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '结算与资金',
    businessAmountUsd: 312400.0,
    externalAmountUsd: 312400.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: 'SET-AMZ-202602-01 结算净额与业务账核对一致',
  },
  {
    id: 'RPT-M-03',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    scenario: '商超应收',
    businessAmountUsd: 168500.0,
    externalAmountUsd: 168455.0,
    autoMatchRate: 98.8,
    diffAmountUsd: -45.0,
    aging0to7: 0,
    aging8to30: 1,
    agingOver30: 0,
    status: '待申诉',
    note: 'WFR-202602-3319 破损索赔预扣 -$45.00 暂挂争议款',
  },
  {
    id: 'RPT-M-04',
    channelName: 'Walmart DI Vendor',
    channelMode: 'DI',
    scenario: '商超应收',
    businessAmountUsd: 145800.0,
    externalAmountUsd: 145800.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: 'WMT-DI-202602-007 等 FOB 整柜应收全量对平（Net 60）',
  },
  {
    id: 'RPT-M-05',
    channelName: 'Shopify / Stripe',
    channelMode: 'DTC',
    scenario: '结算与资金',
    businessAmountUsd: 92600.0,
    externalAmountUsd: 92600.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: 'SHP-202602-4410 汇兑尾差 $1.28 已命中自动核销规则',
  },
  {
    id: 'RPT-M-06',
    channelName: '美西海外仓 & FedEx',
    channelMode: '3P',
    scenario: '海外仓与物流',
    businessAmountUsd: 66500.0,
    externalAmountUsd: 66500.0,
    autoMatchRate: 99.1,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: 'WMS 长款 +$62.50 已确认冲减仓储费并关闭',
  },
]

export const DAILY_REPORT_ROWS: ReportChannelRow[] = [
  {
    id: 'RPT-D-01',
    channelName: 'Amazon US',
    channelMode: '3P',
    scenario: '交易与退款',
    businessAmountUsd: 26840.0,
    externalAmountUsd: 26840.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: '2026-02-28 日度 SP-API 订单与退款流水全量自动对平',
  },
  {
    id: 'RPT-D-02',
    channelName: 'Wayfair US',
    channelMode: 'DSV',
    scenario: '商超应收',
    businessAmountUsd: 6420.0,
    externalAmountUsd: 6375.0,
    autoMatchRate: 99.3,
    diffAmountUsd: -45.0,
    aging0to7: 1,
    aging8to30: 0,
    agingOver30: 0,
    status: '待申诉',
    note: '存量争议单 WFR-202602-3319 跟踪中',
  },
  {
    id: 'RPT-D-03',
    channelName: 'Walmart DI Vendor',
    channelMode: 'DI',
    scenario: '商超应收',
    businessAmountUsd: 12400.0,
    externalAmountUsd: 12400.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: '当日无新增差异',
  },
  {
    id: 'RPT-D-04',
    channelName: 'Shopify / Stripe',
    channelMode: 'DTC',
    scenario: '结算与资金',
    businessAmountUsd: 4860.0,
    externalAmountUsd: 4860.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: 'Stripe 日结批次已核对到账',
  },
  {
    id: 'RPT-D-05',
    channelName: '美西海外仓 & FedEx',
    channelMode: '3P',
    scenario: '海外仓与物流',
    businessAmountUsd: 3680.0,
    externalAmountUsd: 3680.0,
    autoMatchRate: 100.0,
    diffAmountUsd: 0.0,
    aging0to7: 0,
    aging8to30: 0,
    agingOver30: 0,
    status: '已对平',
    note: '当日出库与尾程轨迹费用已核对一致',
  },
]
