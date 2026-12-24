export type VoucherOwnerSystem = '业财平台制证' | '财务 ERP 负责'

export interface VoucherRuleAccountMapping {
  side: '借方' | '贷方'
  accountCode: string
  accountName: string
  auxiliary: string
  formula: string
}

export interface VoucherRuleDryRunResult {
  sampleDate: string
  totalSourceCount: number
  generatedVoucherCount: number
  normalCount: number
  diffCount: number
  excludedPendingCount: number
  excludedReason?: string
  note: string
}

export interface VoucherRuleItem {
  id: string
  ruleCode: string
  ruleVersion: string
  name: string
  entity: string
  ledgerBook: string
  channelScope: string
  bizScene:
    | '销售收入'
    | '正常退款'
    | '退款暂挂'
    | '长款暂收'
    | '短款实收'
    | '平台费用'
    | '出库成本'
  ownerSystem: VoucherOwnerSystem
  summaryDimension: string
  triggerCondition: string
  requiredEvidence: string[]
  currencyPolicy: string
  exceptionPolicy: string
  enabled: boolean
  updatedAt: string
  accountMappings: VoucherRuleAccountMapping[]
  dryRunSample: VoucherRuleDryRunResult
}

export const INITIAL_VOUCHER_RULES: VoucherRuleItem[] = [
  {
    id: 'vr-amz-sal',
    ruleCode: 'RULE-AMZ-SAL-v2.4',
    ruleVersion: 'v2.4',
    name: 'Amazon 3P 销售日汇总制证',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Amazon US (3P)',
    bizScene: '销售收入',
    ownerSystem: '业财平台制证',
    summaryDimension: '法人 + 账套 + 入账日 + 店铺 + 币种',
    triggerCondition: '订单已履约发货且通过业务对账，未被 ERP 销售模块重复制证',
    requiredEvidence: ['中台发货履约记录', '平台交易明细', '收入确认政策'],
    currencyPolicy: 'USD 本位币（1:1）；折算报表采用月度统一记账汇率',
    exceptionPolicy: '缺少履约依据的单据标为「待核实」，不阻断同批正常订单制证',
    enabled: true,
    updatedAt: '2026-02-15',
    accountMappings: [
      {
        side: '借方',
        accountCode: '1122.01',
        accountName: '应收账款—渠道应收（Amazon US）',
        auxiliary: '店铺 / 币种',
        formula: 'SUM(已履约订单净销售额)',
      },
      {
        side: '贷方',
        accountCode: '6001.01',
        accountName: '主营业务收入—3P 平台销售',
        auxiliary: '店铺 / 商品类目',
        formula: 'SUM(已履约订单净销售额)',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 100,
      generatedVoucherCount: 1,
      normalCount: 100,
      diffCount: 0,
      excludedPendingCount: 0,
      note: '100 笔销售汇总生成 1 张凭证草稿（借贷各 USD 20,000.00），已记账凭证保留原规则版本 v2.4。',
    },
  },
  {
    id: 'vr-amz-ref-normal',
    ruleCode: 'RULE-AMZ-REF-v2.2',
    ruleVersion: 'v2.2',
    name: 'Amazon 3P 正常退款制证',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Amazon US (3P)',
    bizScene: '正常退款',
    ownerSystem: '业财平台制证',
    summaryDimension: '按退款交易号逐笔 / 按日汇总',
    triggerCondition: '原订单、平台退款流水与结算扣款记录三方相符',
    requiredEvidence: ['中台原销售订单', '平台退款流水', '结算扣款记录'],
    currencyPolicy: '按平台实际扣款原币 USD 入账',
    exceptionPolicy: '找不到原单但已核实实际扣款且获批的，转走「退款暂挂」差异制证规则',
    enabled: true,
    updatedAt: '2026-02-16',
    accountMappings: [
      {
        side: '借方',
        accountCode: '6001.02',
        accountName: '主营业务收入—销售退回与折让',
        auxiliary: '店铺 / 退款交易号',
        formula: '平台实际退款扣款金额',
      },
      {
        side: '贷方',
        accountCode: '1122.01',
        accountName: '应收账款—渠道应收（Amazon US）',
        auxiliary: '店铺 / 退款交易号',
        formula: '平台实际退款扣款金额',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 2,
      generatedVoucherCount: 1,
      normalCount: 1,
      diffCount: 0,
      excludedPendingCount: 1,
      excludedReason: 'REF-B 未找到原单，交由退款暂挂规则或待核实处理',
      note: '按唯一退款流水号防重，同一账套内 REF-A 最多生成 1 张有效草稿。',
    },
  },
  {
    id: 'vr-amz-ref-suspense',
    ruleCode: 'RULE-REF-SUSP-v1.1',
    ruleVersion: 'v1.1',
    name: '缺失原单退款暂挂（差异制证）',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Amazon US (3P)',
    bizScene: '退款暂挂',
    ownerSystem: '业财平台制证',
    summaryDimension: '按退款交易号逐笔（保留差异单关联）',
    triggerCondition:
      '原单未找到，但已核实平台实际扣款且归属明确、已取得财务批准暂挂方案',
    requiredEvidence: ['独立平台退款流水', '结算实际扣款记录', '财务批准暂挂方案'],
    currencyPolicy: '按已核实的平台实际扣款原币 USD 入账',
    exceptionPolicy:
      '仅有退款申请未核实扣款或无获批方案时，标为「待核实」暂不制证；严禁直接假定为销售退回',
    enabled: true,
    updatedAt: '2026-02-18',
    accountMappings: [
      {
        side: '借方',
        accountCode: '1221.08',
        accountName: '其他应收款—待核销渠道退款暂挂',
        auxiliary: '差异单号 / 退款交易号',
        formula: '已核实平台实际扣款金额',
      },
      {
        side: '贷方',
        accountCode: '1122.01',
        accountName: '应收账款—渠道应收（Amazon US）',
        auxiliary: '店铺 / 退款交易号',
        formula: '已核实平台实际扣款金额',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 1,
      generatedVoucherCount: 1,
      normalCount: 0,
      diffCount: 1,
      excludedPendingCount: 0,
      note: 'REF-B 差异制证生成 1 张暂挂草稿（$40）；后续找到原单后仅修订或重分类，渠道应收累计仅冲减 $40。',
    },
  },
  {
    id: 'vr-rec-long',
    ruleCode: 'RULE-REC-LONG-v1.3',
    ruleVersion: 'v1.3',
    name: '渠道回款多收暂收（长款差异制证）',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: '全 3P 电商平台',
    bizScene: '长款暂收',
    ownerSystem: '业财平台制证',
    summaryDimension: '按回款批次（不虚构订单级分摊）',
    triggerCondition: '银行实收大于已确认渠道应收，且暂收方案已获财务批准',
    requiredEvidence: ['银行收款回单', '平台结算打款单', '暂收处理方案审批'],
    currencyPolicy: '按银行实收原币入账，保留币种与方向',
    exceptionPolicy:
      '多收部分挂「其他应付款—待查暂收款」，严禁与同日短款净额抵消；确认重复打款后走重分类与原路退款',
    enabled: true,
    updatedAt: '2026-02-16',
    accountMappings: [
      {
        side: '借方',
        accountCode: '1002.01',
        accountName: '银行存款—花旗美元户',
        auxiliary: '银行账户 / 回款批次',
        formula: '银行实收金额（如 $10,100）',
      },
      {
        side: '贷方',
        accountCode: '1122.01',
        accountName: '应收账款—渠道应收',
        auxiliary: '店铺 / 回款批次',
        formula: '已确认应收金额（如 $10,000）',
      },
      {
        side: '贷方',
        accountCode: '2241.09',
        accountName: '其他应付款—待查暂收款',
        auxiliary: '差异单号 / 店铺',
        formula: '多收差额（如 $100）',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 1,
      generatedVoucherCount: 1,
      normalCount: 0,
      diffCount: 1,
      excludedPendingCount: 0,
      note: 'AMZ-L01 试算生成 1 张回款核销草稿（借银行 $10,100 / 贷应收 $10,000、待查暂收 $100），差异单保持待查。',
    },
  },
  {
    id: 'vr-rec-short',
    ruleCode: 'RULE-REC-SHORT-v1.3',
    ruleVersion: 'v1.3',
    name: '渠道回款少收核销（短款保留应收）',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: '全 3P 电商平台',
    bizScene: '短款实收',
    ownerSystem: '业财平台制证',
    summaryDimension: '按回款批次（不虚构订单级分摊）',
    triggerCondition: '银行实收小于已确认渠道应收，剩余债权依据充分',
    requiredEvidence: ['银行收款回单', '平台结算打款单', '原应收债权依据'],
    currencyPolicy: '按银行实收原币入账，余款保留原应收币种',
    exceptionPolicy:
      '按实收冲减原应收，余款留在原渠道应收余额，不新增第二笔「其他应收款」；缺银行回单时标为「待核实」',
    enabled: true,
    updatedAt: '2026-02-16',
    accountMappings: [
      {
        side: '借方',
        accountCode: '1002.01',
        accountName: '银行存款—花旗美元户',
        auxiliary: '银行账户 / 回款批次',
        formula: '银行实收金额（如 $9,900）',
      },
      {
        side: '贷方',
        accountCode: '1122.01',
        accountName: '应收账款—渠道应收',
        auxiliary: '店铺 / 差异单号',
        formula: '银行实收金额（余款留存原应收）',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 2,
      generatedVoucherCount: 2,
      normalCount: 0,
      diffCount: 2,
      excludedPendingCount: 0,
      note: 'AMZ-S01（实收 $9,900，余 $100）与 SET-01（实收 $330，争议 -$10）均按实收冲减原应收，不自动记损益。',
    },
  },
  {
    id: 'vr-amz-fee',
    ruleCode: 'RULE-AMZ-FEE-v2.0',
    ruleVersion: 'v2.0',
    name: 'Amazon 3P 平台佣金与履约费汇总',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Amazon US (3P)',
    bizScene: '平台费用',
    ownerSystem: '业财平台制证',
    summaryDimension: '法人 + 账套 + 结算日 + 店铺 + 费用类型',
    triggerCondition: '结算费用账单通过完整性门禁，校验未与独立广告账单重复扣费',
    requiredEvidence: ['平台结算费用明细', '合同费率规则'],
    currencyPolicy: 'USD 本位币（1:1）',
    exceptionPolicy: '存在争议扣款时仅对无争议部分入账，争议金额保留差异单申诉',
    enabled: true,
    updatedAt: '2026-02-10',
    accountMappings: [
      {
        side: '借方',
        accountCode: '6601.03 / 6601.04',
        accountName: '销售费用—平台佣金 / 履约与尾程费',
        auxiliary: '店铺 / 费用大类',
        formula: 'SUM(已确认佣金与 FBA 履约费)',
      },
      {
        side: '贷方',
        accountCode: '1122.01',
        accountName: '应收账款—渠道应收（Amazon US）',
        auxiliary: '店铺',
        formula: '结算扣费抵减渠道应收',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 100,
      generatedVoucherCount: 1,
      normalCount: 100,
      diffCount: 0,
      excludedPendingCount: 0,
      note: '汇总生成 1 张费用凭证草稿（USD 3,420.00），推送至 ERP 使用异步请求幂等防重。',
    },
  },
  {
    id: 'vr-erp-cogs',
    ruleCode: 'POLICY-ERP-COGS-v1.0',
    ruleVersion: 'v1.0',
    name: '销售出库成本结转（ERP 负责边界）',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: '全渠道（3P / DSV / DI / DTC）',
    bizScene: '出库成本',
    ownerSystem: '财务 ERP 负责',
    summaryDimension: '由财务 ERP 库存成本核算模块按月/日结生成',
    triggerCondition: 'WMS 出库单同步至财务 ERP，由 ERP 库存核算自动生成总账凭证',
    requiredEvidence: ['WMS 出库单', 'ERP 移动加权平均成本核算表'],
    currencyPolicy: '遵循财务 ERP 库存核算本位币政策',
    exceptionPolicy:
      '本平台不负责制证，不进入「制证工作台」待制证列表与月结统计分母，仅同步 ERP 凭证引用号用于 SKU 毛利穿透',
    enabled: true,
    updatedAt: '2026-02-01',
    accountMappings: [
      {
        side: '借方',
        accountCode: '6401.01',
        accountName: '主营业务成本—商品销售成本（ERP 生成）',
        auxiliary: 'SKU / 仓库',
        formula: '复用 ERP 出库成本核算结果',
      },
      {
        side: '贷方',
        accountCode: '1405.01',
        accountName: '库存商品—海外仓在库（ERP 生成）',
        auxiliary: 'SKU / 仓库',
        formula: '复用 ERP 出库成本核算结果',
      },
    ],
    dryRunSample: {
      sampleDate: '2026-02-18',
      totalSourceCount: 100,
      generatedVoucherCount: 0,
      normalCount: 0,
      diffCount: 0,
      excludedPendingCount: 0,
      note: '责任系统为「财务 ERP 负责」：本平台生成 0 张草稿，仅保留引用号 ERP-COGS-20260218-004 供 SKU 利润核对。',
    },
  },
]
