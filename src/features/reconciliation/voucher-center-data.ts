export type VoucherCenterTab = 'workbench' | 'ledger' | 'adjustments'

export type DemoAsOfDate = '2026-02-18' | '2026-02-19' | '2026-02-20'

export type PlatformAuditStatus =
  | '草稿'
  | '待审核'
  | '已退回'
  | '已审核'
  | '已作废'

export type ErpDeliveryStatus =
  | '未推送'
  | '发送中'
  | '已接收'
  | '失败'
  | '结果未知'

export type ErpPostingStatus = '未确认' | '未记账' | '已记账' | '已冲销'

export type AccountingPeriodStatus = '开放' | '关闭' | '状态未知'

export type DiffLifecycleStatus =
  | '待查'
  | '待退平台'
  | '待补款'
  | '申诉中'
  | '已关闭'

export type ItemVoucherJudgment = '正常制证' | '差异制证' | '待核实'

export type RefundScenarioMode = 'default_2of2' | 'control_1of2'

export interface RefundBatchItem {
  id: string
  refundTxNo: string
  originalOrderNo: string | null
  sku: string
  declaredAmountUsd: number
  platformDeductedUsd: number | null
  evidenceText: string
  judgment: ItemVoucherJudgment
  diffNo?: string
  diffTag?: string
  missingReason?: string
  owner?: string
  entries: VoucherEntryLine[]
}

export interface VoucherEntryLine {
  id: string
  summary: string
  accountCode: string
  accountName: string
  auxiliary: string
  currency: 'USD'
  debitUsd: number
  creditUsd: number
  baseCurrencyDebit: number
  baseCurrencyCredit: number
  sourceCount: number
  sourceHint: string
}

export interface SourceOrderSample {
  orderNo: string
  platformTxNo: string
  sku: string
  amountUsd: number
  status: '正常' | '缺失原单' | '已关联批次'
  note?: string
}

export interface WorkbenchBatch {
  id: string
  batchNo: string
  bizDate: string
  entity: string
  ledgerBook: string
  channel: string
  channelMode: '3P' | 'DSV' | 'DI' | 'DTC'
  bizType: '销售' | '退款' | '收款与核销' | '结算回款'
  sourceCount: number
  currency: 'USD'
  amountUsd: number
  /** Strictly three item-level judgments: normal + diff + pendingVerify === sourceCount */
  counts: {
    normalCount: number
    diffCount: number
    pendingVerifyCount: number
  }
  checkSummary: string
  ruleVersion: string
  exchangeRate: number
  rateSource: string
  /** Optional diff breakdown for receipt discrepancy batches (AMZ-L01 / AMZ-S01 / SET-01) */
  diffDetail?: {
    exceptionNo: string
    direction: '多收（暂收待查）' | '少收（保留应收）' | '扣费争议（申诉中）'
    confirmedArUsd: number
    platformPayoutUsd: number
    bankReceivedUsd: number
    diffAmountUsd: number
    approvedPolicy: string
    hasApprovedPolicy: boolean
    timelineNote: string
    branchHints: string[]
  }
  /** Optional pending-verification detail (e.g. Wayfair missing bank receipt) */
  verifyDetail?: {
    missingEvidence: string
    owner: string
  }
  /** Optional refund item-level dual scenarios (Section 3.5) */
  refundItems?: RefundBatchItem[]
  refundControlItems?: RefundBatchItem[]
  previewSummary: string
  previewEntries: VoucherEntryLine[]
  sourceSamples: SourceOrderSample[]
  generatedVoucherId?: string
  linkedSettlementId?: string
}

export interface VoucherFlowLog {
  id: string
  time: string
  actor: string
  action: string
  detail: string
}

export interface VoucherEvidenceDoc {
  id: string
  type: '订单清单' | '平台结算单' | '银行回单' | '平台确认函' | '修订账单' | '审核依据'
  name: string
  refNo: string
  status: '齐备' | '缺失'
  reconJumpQuery?: string
}

export interface LedgerVoucher {
  id: string
  voucherNo: string
  bizDate: string
  postingDate: string
  period: string
  entity: string
  ledgerBook: string
  channel: string
  channelMode: '3P' | 'DSV' | 'DI' | 'DTC'
  voucherType:
    | '销售汇总'
    | '销售退款'
    | '退款暂挂（待找原单）'
    | '回款核销（长款暂收）'
    | '回款核销（短款实收）'
    | '重分类（待查转待退）'
    | '清账（原路退款）'
    | '清账（补款核销）'
    | '结算回款'
    | '平台费用'
    | '跨期补记调整'
    | '重复入账冲销'
  summary: string
  currency: 'USD'
  totalDebitUsd: number
  totalCreditUsd: number
  exchangeRate: number
  rateSource: string
  ruleVersion: string
  /** Four decoupled status dimensions */
  platformStatus: PlatformAuditStatus
  deliveryStatus: ErpDeliveryStatus
  erpPostingStatus: ErpPostingStatus
  periodStatus: AccountingPeriodStatus
  /** Decoupled ERP identifiers */
  tradeId?: string
  erpVoucherId?: string
  officialVoucherNo?: string
  erpReceiptNote?: string
  /** Source & diff linkages */
  sourceBatchNo: string
  sourceDocRefs: string[]
  relatedExceptionNo?: string
  diffStatus?: DiffLifecycleStatus
  openDiffAmountUsd?: number
  openDiffDirection?: '多收暂收' | '剩余应收' | '争议扣款'
  relatedOriginalVoucherNo?: string
  relatedAdjustmentId?: string
  missingEvidence?: string
  /** AI is strictly advisory in detail drawer, never overrides deterministic checks */
  aiAdvisoryNote?: string
  entries: VoucherEntryLine[]
  evidences: VoucherEvidenceDoc[]
  flowLogs: VoucherFlowLog[]
  sourceSamples: SourceOrderSample[]
}

export interface AdjustmentCase {
  id: string
  adjustmentNo: string
  category: '跨期补记' | '重复冲销' | '长款暂收跟踪' | '短款应收跟踪' | '退款重分类'
  originalVoucherNo: string
  originalPeriod: string
  originalPeriodStatus: AccountingPeriodStatus
  targetPeriod: string
  channel: string
  reason: string
  proposedAction: '本期补记差额' | '反向冲销重做' | '重分类并原路退回' | '跟踪平台补款核销'
  originalAmountUsd: number
  revisedAmountUsd: number
  deltaAmountUsd: number
  /** Preserves sign & direction — never net across cases */
  direction: '补记费用' | '冲销费用' | '未清暂收（多收）' | '剩余应收（少收）'
  status: '待审批' | '待制证' | '待核实' | '待退平台' | '待补款' | '已关闭'
  owner: string
  exceptionNo?: string
  evidenceSummary: string
  approvalRequirement: string
  linkedVoucherNos: string[]
  /** For supplement / reversal preview */
  originalEntries: VoucherEntryLine[]
  proposedEntries: VoucherEntryLine[]
  timeline: Array<{
    date: string
    stage: string
    voucherNo?: string
    note: string
  }>
}

export const CURRENT_LEDGER_CONTEXT = {
  entity: 'Bestier US LLC',
  ledgerBook: '美国电商主账套（USD 本位币）',
  period: '2026-02',
  erpName: '财务 ERP（异步回执接口 · 模拟）',
  exchangeRate: 1.0,
  rateDisplay: 'USD 本位币（折算 RMB 参考汇率 7.20）',
}

export const DEMO_VOUCHER_DATES: Array<{
  ymd: DemoAsOfDate
  label: string
  date: Date
}> = [
  { ymd: '2026-02-18', label: '02-18 首日制证', date: new Date(2026, 1, 18) },
  { ymd: '2026-02-19', label: '02-19 确认原因', date: new Date(2026, 1, 19) },
  { ymd: '2026-02-20', label: '02-20 补退清账', date: new Date(2026, 1, 20) },
]

function makeLine(
  id: string,
  summary: string,
  accountCode: string,
  accountName: string,
  auxiliary: string,
  debitUsd: number,
  creditUsd: number,
  sourceCount: number,
  sourceHint: string
): VoucherEntryLine {
  return {
    id,
    summary,
    accountCode,
    accountName,
    auxiliary,
    currency: 'USD',
    debitUsd,
    creditUsd,
    baseCurrencyDebit: debitUsd,
    baseCurrencyCredit: creditUsd,
    sourceCount,
    sourceHint,
  }
}

export function buildInitialWorkbenchBatches(
  asOfDate: DemoAsOfDate
): WorkbenchBatch[] {
  const isDay2 = asOfDate === '2026-02-19'
  const isDay3 = asOfDate === '2026-02-20'

  const baseBatches: WorkbenchBatch[] = [
    {
      id: 'bat-sales-0218',
      batchNo: 'BAT-20260218-SAL',
      bizDate: '2026-02-18',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      bizType: '销售',
      sourceCount: 100,
      currency: 'USD',
      amountUsd: 20000,
      counts: { normalCount: 100, diffCount: 0, pendingVerifyCount: 0 },
      checkSummary: '100 笔履约订单均符合收入确认条件，财务已批准按日汇总制证',
      ruleVersion: 'RULE-AMZ-SAL-v2.4',
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      previewSummary:
        'Amazon US 3P 2026-02-18 销售日汇总（100 笔 × $200.00，确认渠道应收与主营业务收入）',
      previewEntries: [
        makeLine(
          'e-sal-1',
          'Amazon US 02-18 销售日汇总（100 笔）',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US | 币种: USD',
          20000,
          0,
          100,
          '关联 100 笔已发货订单（AMZ-001 等）'
        ),
        makeLine(
          'e-sal-2',
          'Amazon US 02-18 销售日汇总（100 笔）',
          '6001.01',
          '主营业务收入—3P 平台销售',
          '店铺: Amazon US | 类目: 家具',
          0,
          20000,
          100,
          '按收入确认政策（发货交付）汇总'
        ),
      ],
      sourceSamples: [
        {
          orderNo: 'AMZ-001',
          platformTxNo: 'TXN-9001',
          sku: 'BS-DESK-55-OAK',
          amountUsd: 200,
          status: '正常',
        },
        {
          orderNo: 'AMZ-002',
          platformTxNo: 'TXN-9002',
          sku: 'BS-TV-70-BLK',
          amountUsd: 200,
          status: '正常',
        },
        {
          orderNo: 'AMZ-003',
          platformTxNo: 'TXN-9003',
          sku: 'BS-SHELF-5T-WAL',
          amountUsd: 200,
          status: '正常',
        },
        {
          orderNo: 'AMZ-004 ~ AMZ-100（其余 97 笔）',
          platformTxNo: 'TXN-9004 ~ TXN-9100',
          sku: '多款家具 SKU 汇总',
          amountUsd: 19400,
          status: '正常',
        },
      ],
    },
    {
      id: 'bat-amz-l01',
      batchNo: 'AMZ-L01',
      bizDate: '2026-02-18',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      bizType: '收款与核销',
      sourceCount: 1,
      currency: 'USD',
      amountUsd: 10100,
      counts: { normalCount: 0, diffCount: 1, pendingVerifyCount: 0 },
      checkSummary:
        '多收 $100 · 暂收待查（打款与银行已对平，已批准暂收规则，允许入账并保留差异跟踪）',
      ruleVersion: 'RULE-REC-LONG-v1.3',
      exchangeRate: 1.0,
      rateSource: '银行实收原币 USD',
      diffDetail: {
        exceptionNo: 'EXC-20260218-L01',
        direction: '多收（暂收待查）',
        confirmedArUsd: 10000,
        platformPayoutUsd: 10100,
        bankReceivedUsd: 10100,
        diffAmountUsd: 100,
        approvedPolicy:
          '银行确已多收且已确认属待查暂收款：冲销原应收 $10,000，多收 $100 挂「其他应付款—待查暂收款」，关联原差异单持续追踪。严禁与同日短款抵消。',
        hasApprovedPolicy: true,
        timelineNote: isDay3
          ? '02-20 已原路退回 $100 并核实扣款，清账凭证见台账，余额已归零'
          : isDay2
            ? '02-19 已取得平台重复付款确认，需重分类至「应退平台款」，尚未付款'
            : '02-18 首日银行实收 $10,100，可按批准规则生成暂收凭证，差异仍保持「待查」',
        branchHints: [
          '若后续查明为平台重复打款：重分类至「其他应付款—应退平台款」，原路退回并核实回单后关闭。',
          '若后续查明为漏记的真实订单：先补业务单据与收入确认依据，再另行核销，不可自动走退款。',
        ],
      },
      previewSummary:
        'AMZ-L01 回款核销（银行实收 $10,100，核销渠道应收 $10,000，多收 $100 暂收待查）',
      previewEntries: [
        makeLine(
          'e-l01-1',
          'Amazon US 回款 AMZ-L01 银行实收',
          '1002.01',
          '银行存款—花旗美元户',
          '账户: Citi-USD-8801 | 批次: AMZ-L01',
          10100,
          0,
          1,
          '银行回单 BNK-L01-0218（实收 $10,100）'
        ),
        makeLine(
          'e-l01-2',
          '核销 Amazon US 已确认渠道应收',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US | 批次: AMZ-L01',
          0,
          10000,
          1,
          '已确认净应收 $10,000（不再重复确认收入）'
        ),
        makeLine(
          'e-l01-3',
          '多收 $100 暂收待查（关联 EXC-20260218-L01）',
          '2241.09',
          '其他应付款—待查暂收款',
          '差异单: EXC-20260218-L01 | 店铺: Amazon US',
          0,
          100,
          1,
          '暂收待查，推送 ERP 后仍不自动关闭差异'
        ),
      ],
      sourceSamples: [
        {
          orderNo: 'BATCH-AMZ-L01（结算批次）',
          platformTxNo: 'PAY-L01-0218',
          sku: '批次级回款（不虚构订单分摊）',
          amountUsd: 10100,
          status: '已关联批次',
          note: '平台打款 $10,100 与银行流水 $10,100 对平；差异在应收($10,000)与实收之间',
        },
      ],
      generatedVoucherId: 'vch-l01-day1',
    },
    {
      id: 'bat-amz-s01',
      batchNo: 'AMZ-S01',
      bizDate: '2026-02-18',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      bizType: '收款与核销',
      sourceCount: 1,
      currency: 'USD',
      amountUsd: 9900,
      counts: { normalCount: 0, diffCount: 1, pendingVerifyCount: 0 },
      checkSummary:
        '少收 $100 · 保留应收（实收冲减应收，余款 $100 留在原应收余额，不重复挂其他应收）',
      ruleVersion: 'RULE-REC-SHORT-v1.3',
      exchangeRate: 1.0,
      rateSource: '银行实收原币 USD',
      diffDetail: {
        exceptionNo: 'EXC-20260218-S01',
        direction: '少收（保留应收）',
        confirmedArUsd: 10000,
        platformPayoutUsd: 9900,
        bankReceivedUsd: 9900,
        diffAmountUsd: -100,
        approvedPolicy:
          '银行确已少收且剩余债权依据充分：按实收 $9,900 冲减渠道应收，剩余 $100 保留在原应收账款余额，不新增第二笔「其他应收款」。',
        hasApprovedPolicy: true,
        timelineNote: isDay3
          ? '02-20 平台补款 $100 到账，清账凭证见台账，两笔回款核销同一笔应收，余额归零'
          : isDay2
            ? '02-19 平台确认漏付 $100，无新增分录，差异状态更新为「待补款」'
            : '02-18 首日银行实收 $9,900，可先冲减 $9,900 应收，余款 $100 保留待查',
        branchHints: [
          '跨日到账：保留在途追踪，次日到账后直接核销同一应收。',
          '若核实为合同允许且未入账的手续费：取得依据后按平台费用规则处理，冲减剩余应收。',
          '若核实为原应收多记：走更正流程，不机械挂其他应收款。',
        ],
      },
      previewSummary:
        'AMZ-S01 回款核销（银行实收 $9,900，冲减渠道应收 $9,900，余款 $100 留存原应收）',
      previewEntries: [
        makeLine(
          'e-s01-1',
          'Amazon US 回款 AMZ-S01 银行实收',
          '1002.01',
          '银行存款—花旗美元户',
          '账户: Citi-USD-8801 | 批次: AMZ-S01',
          9900,
          0,
          1,
          '银行回单 BNK-S01-0218（实收 $9,900）'
        ),
        makeLine(
          'e-s01-2',
          '按实收冲减渠道应收（余 $100 保留原应收）',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US | 差异单: EXC-20260218-S01',
          0,
          9900,
          1,
          '原应收 $10,000 核销 $9,900，余额 $100 持续追踪'
        ),
      ],
      sourceSamples: [
        {
          orderNo: 'BATCH-AMZ-S01（结算批次）',
          platformTxNo: 'PAY-S01-0218',
          sku: '批次级回款（不虚构订单分摊）',
          amountUsd: 9900,
          status: '已关联批次',
          note: '平台打款 $9,900 与银行流水 $9,900 对平；余 $100 留存原应收',
        },
      ],
      generatedVoucherId: 'vch-s01-day1',
    },
    {
      id: 'bat-set-01',
      batchNo: 'SET-01',
      bizDate: '2026-02-18',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      bizType: '结算回款',
      sourceCount: 2,
      currency: 'USD',
      amountUsd: 330,
      counts: { normalCount: 1, diffCount: 1, pendingVerifyCount: 0 },
      checkSummary:
        '贯通对账中心 SET-01：应结 $340 / 实结并到账 $330，争议扣费 -$10 保持申诉中',
      ruleVersion: 'RULE-REC-SHORT-v1.3',
      exchangeRate: 1.0,
      rateSource: '银行实收原币 USD',
      linkedSettlementId: 'SET-01',
      diffDetail: {
        exceptionNo: 'EXC-SET-01',
        direction: '扣费争议（申诉中）',
        confirmedArUsd: 340,
        platformPayoutUsd: 330,
        bankReceivedUsd: 330,
        diffAmountUsd: -10,
        approvedPolicy:
          '核实已到账 $330（PAY-01 $200 + PAY-02 $130），争议佣金 -$10 保留在原应收并持续申诉，严禁自动记为损失。',
        hasApprovedPolicy: true,
        timelineNote:
          '与「对账中心」SET-01 / AMZ-001 全链路贯通；银行足额收到打款 ≠ 佣金无争议',
        branchHints: [
          '申诉成功后：收到平台补款 $10 时再核销剩余应收。',
          '申诉驳回且经财务审批后：再按批准的费用/损益科目做调整凭证。',
        ],
      },
      previewSummary:
        'SET-01 结算回款核销（银行实收 $330，争议佣金 -$10 保留在原应收申诉中）',
      previewEntries: [
        makeLine(
          'e-set01-1',
          'Amazon US 结算单 SET-01 两笔到账合计',
          '1002.01',
          '银行存款—花旗美元户',
          '回单: BNK-01($200) + BNK-02($130)',
          330,
          0,
          2,
          'PAY-01($200) + PAY-02($130)'
        ),
        makeLine(
          'e-set01-2',
          '核销 SET-01 已收渠道应收（争议 $10 留存）',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '结算单: SET-01 | 关联订单: AMZ-001/002',
          0,
          330,
          2,
          '原应收 $340 核销 $330，余 $10 挂申诉跟踪'
        ),
      ],
      sourceSamples: [
        {
          orderNo: 'AMZ-001',
          platformTxNo: 'TXN-9001',
          sku: '佣金多扣 -$10（申诉中）',
          amountUsd: 160,
          status: '已关联批次',
        },
        {
          orderNo: 'AMZ-002',
          platformTxNo: 'TXN-9002',
          sku: '已对平',
          amountUsd: 170,
          status: '已关联批次',
        },
      ],
    },
    {
      id: 'bat-refund-0218',
      batchNo: 'BAT-20260218-REF',
      bizDate: '2026-02-18',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      bizType: '退款',
      sourceCount: 2,
      currency: 'USD',
      amountUsd: 80,
      counts: { normalCount: 1, diffCount: 1, pendingVerifyCount: 0 },
      checkSummary:
        'REF-A 正常制证（$40），REF-B 原单未找到但已核实实际扣款且获批暂挂（差异制证 $40）；可在详情切换 1/2 对照样例',
      ruleVersion: 'RULE-AMZ-REF-v2.2',
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      refundItems: [
        {
          id: 'ref-item-a',
          refundTxNo: 'REF-A',
          originalOrderNo: 'AMZ-002',
          sku: 'BS-TV-70-BLK',
          declaredAmountUsd: 40,
          platformDeductedUsd: 40,
          evidenceText: '原订单 AMZ-002、平台退款流水与结算扣款记录三方相符',
          judgment: '正常制证',
          entries: [
            makeLine(
              'e-refa-1',
              'Amazon US 正常退款 REF-A（关联原单 AMZ-002）',
              '6001.02',
              '主营业务收入—销售退回与折让',
              '店铺: Amazon US | 退款号: REF-A',
              40,
              0,
              1,
              '原单 AMZ-002 核对一致'
            ),
            makeLine(
              'e-refa-2',
              'Amazon US 正常退款 REF-A 冲减渠道应收',
              '1122.01',
              '应收账款—渠道应收（Amazon US）',
              '店铺: Amazon US | 退款号: REF-A',
              0,
              40,
              1,
              '正常销售退回扣减渠道应收'
            ),
          ],
        },
        {
          id: 'ref-item-b',
          refundTxNo: 'REF-B',
          originalOrderNo: null,
          sku: '原单未匹配（按退款交易号 REF-B 追踪）',
          declaredAmountUsd: 40,
          platformDeductedUsd: 40,
          evidenceText:
            '有独立平台退款流水与结算扣款记录（$40），已确认归属及金额，财务已批准暂挂方案',
          judgment: '差异制证',
          diffNo: 'EXC-20260218-REFB',
          diffTag: '待找原单',
          owner: '渠道运营 · 林晓',
          entries: [
            makeLine(
              'e-refb-1',
              'Amazon US 退款 REF-B 暂挂待找原单（已核实扣款，非直接确认销售退回）',
              '1221.08',
              '其他应收款—待核销渠道退款暂挂',
              '差异单: EXC-20260218-REFB | 退款号: REF-B',
              40,
              0,
              1,
              '按财务批准暂挂方案入账，不直接假定为销售退回'
            ),
            makeLine(
              'e-refb-2',
              'Amazon US 退款 REF-B 平台实际扣款冲减渠道应收',
              '1122.01',
              '应收账款—渠道应收（Amazon US）',
              '店铺: Amazon US | 退款号: REF-B',
              0,
              40,
              1,
              '已核实结算扣款 $40；推送 ERP 不自动关闭差异'
            ),
          ],
        },
      ],
      refundControlItems: [
        {
          id: 'ref-ctrl-a',
          refundTxNo: 'REF-A',
          originalOrderNo: 'AMZ-002',
          sku: 'BS-TV-70-BLK',
          declaredAmountUsd: 40,
          platformDeductedUsd: 40,
          evidenceText: '原订单 AMZ-002、平台退款流水与结算扣款记录三方相符',
          judgment: '正常制证',
          entries: [
            makeLine(
              'e-refca-1',
              'Amazon US 正常退款 REF-A（关联原单 AMZ-002）',
              '6001.02',
              '主营业务收入—销售退回与折让',
              '店铺: Amazon US | 退款号: REF-A',
              40,
              0,
              1,
              '原单 AMZ-002 核对一致'
            ),
            makeLine(
              'e-refca-2',
              'Amazon US 正常退款 REF-A 冲减渠道应收',
              '1122.01',
              '应收账款—渠道应收（Amazon US）',
              '店铺: Amazon US | 退款号: REF-A',
              0,
              40,
              1,
              '本次仅生成 A 的 $40，不把 B 申请金额当作已发生扣款'
            ),
          ],
        },
        {
          id: 'ref-ctrl-b',
          refundTxNo: 'REF-B',
          originalOrderNo: null,
          sku: '原单未匹配（仅退款申请，未核实扣款）',
          declaredAmountUsd: 40,
          platformDeductedUsd: null,
          evidenceText:
            '仅有退款申请 $40，尚未核实平台是否实际扣款，且无获批暂挂处理方案',
          judgment: '待核实',
          diffNo: 'EXC-20260218-REFB-CTRL',
          diffTag: '缺扣款证据/未获批',
          missingReason:
            '缺项：1) 结算单中尚未核实平台实际扣款记录；2) 尚无财务批准的暂挂处理方案。不得将申请金额当作已发生扣款。',
          owner: '应收会计 · 陈明',
          entries: [
            makeLine(
              'e-refcb-1',
              'Amazon US 退款 REF-B 暂挂待找原单（补齐扣款证据并获批后）',
              '1221.08',
              '其他应收款—待核销渠道退款暂挂',
              '差异单: EXC-20260218-REFB-CTRL | 退款号: REF-B',
              40,
              0,
              1,
              '补齐依据并获批后仅单独处理剩余 B'
            ),
            makeLine(
              'e-refcb-2',
              'Amazon US 退款 REF-B 平台实际扣款冲减渠道应收',
              '1122.01',
              '应收账款—渠道应收（Amazon US）',
              '店铺: Amazon US | 退款号: REF-B',
              0,
              40,
              1,
              '补齐扣款依据后入账'
            ),
          ],
        },
      ],
      previewSummary:
        'Amazon US 3P 2026-02-18 退款（REF-A 正常退款 $40 + REF-B 差异暂挂 $40，合计 $80）',
      previewEntries: [
        makeLine(
          'e-ref-1',
          'Amazon US 正常退款 REF-A（关联原单 AMZ-002）',
          '6001.02',
          '主营业务收入—销售退回与折让',
          '店铺: Amazon US | 退款号: REF-A',
          40,
          0,
          1,
          '正常制证 $40'
        ),
        makeLine(
          'e-ref-2',
          'Amazon US 退款 REF-B 暂挂待找原单（已核实扣款，按获批方案暂挂）',
          '1221.08',
          '其他应收款—待核销渠道退款暂挂',
          '差异单: EXC-20260218-REFB | 退款号: REF-B',
          40,
          0,
          1,
          '差异制证 $40（不直接假定为销售退回）'
        ),
        makeLine(
          'e-ref-3',
          'Amazon US 02-18 退款扣减渠道应收（REF-A + REF-B）',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US',
          0,
          80,
          2,
          '两笔平台实际扣款合计 $80'
        ),
      ],
      sourceSamples: [
        {
          orderNo: 'AMZ-002',
          platformTxNo: 'REF-A',
          sku: 'BS-TV-70-BLK',
          amountUsd: 40,
          status: '正常',
        },
        {
          orderNo: '（未找到原单）',
          platformTxNo: 'REF-B',
          sku: '按退款交易号 REF-B 独立检索',
          amountUsd: 40,
          status: '缺失原单',
          note: '原单未找到，已核实平台实际扣款 $40，按批准方案暂挂',
        },
      ],
    },
    {
      id: 'bat-blocked-0218',
      batchNo: 'BAT-20260218-BLK',
      bizDate: '2026-02-18',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Wayfair US',
      channelMode: 'DSV',
      bizType: '收款与核销',
      sourceCount: 1,
      currency: 'USD',
      amountUsd: 16800,
      counts: { normalCount: 0, diffCount: 0, pendingVerifyCount: 1 },
      checkSummary: '缺少银行回单且无批准扣款处理方案，归为待核实，暂不生成草稿',
      ruleVersion: 'RULE-WFR-DSV-v1.1',
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      verifyDetail: {
        missingEvidence:
          'Wayfair DSV 结算单存在未注册扣款字段 damage_allowance_usd，且银行回单未到账、无批准处理方案',
        owner: '应收会计 · 陈明',
      },
      previewSummary: 'Wayfair US DSV 结算回款（待核实：缺银行回单与扣款批准方案）',
      previewEntries: [],
      sourceSamples: [
        {
          orderNo: 'WFR-DSV-202602-024',
          platformTxNo: 'WFR-SET-024',
          sku: 'DSV 整批结算',
          amountUsd: 16800,
          status: '缺失原单',
          note: '缺少银行回单与破损扣款审批依据，单笔及批量入口均暂不生成草稿',
        },
      ],
    },
  ]

  return baseBatches
}

export function buildInitialLedgerVouchers(
  asOfDate: DemoAsOfDate
): LedgerVoucher[] {
  const isDay2OrLater = asOfDate === '2026-02-19' || asOfDate === '2026-02-20'
  const isDay3 = asOfDate === '2026-02-20'

  const list: LedgerVoucher[] = [
    // 1. Long payment day 1 voucher (AMZ-L01)
    {
      id: 'vch-l01-day1',
      voucherNo: 'VCH-20260218-L01',
      bizDate: '2026-02-18',
      postingDate: '2026-02-18',
      period: '2026-02',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      voucherType: '回款核销（长款暂收）',
      summary: 'Amazon US 回款 AMZ-L01（实收 $10,100，多收 $100 暂收待查）',
      currency: 'USD',
      totalDebitUsd: 10100,
      totalCreditUsd: 10100,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（银行实收原币）',
      ruleVersion: 'RULE-REC-LONG-v1.3',
      platformStatus: '已审核',
      deliveryStatus: '已接收',
      erpPostingStatus: isDay2OrLater ? '已记账' : '未确认',
      periodStatus: '开放',
      tradeId: 'TRD-20260218-L01-001',
      erpVoucherId: '883',
      officialVoucherNo: isDay2OrLater ? '记-202602-0188' : undefined,
      erpReceiptNote: isDay2OrLater
        ? '财务已核实 ERP 正式记账（记-202602-0188）'
        : 'ERP 异步接口返回新增成功（ID 883），尚未取得正式记账依据；差异单仍待查',
      sourceBatchNo: 'AMZ-L01',
      sourceDocRefs: ['AMZ-L01', 'PAY-L01-0218', 'BNK-L01-0218'],
      relatedExceptionNo: 'EXC-20260218-L01',
      diffStatus: isDay3 ? '已关闭' : isDay2OrLater ? '待退平台' : '待查',
      openDiffAmountUsd: isDay3 ? 0 : 100,
      openDiffDirection: '多收暂收',
      aiAdvisoryNote:
        'AI 辅助提示：该批次多收 $100 已按批准的暂收规则入账，不与同日短款 AMZ-S01 抵消。待平台确认是否重复打款后再走重分类与退款。',
      entries: [
        makeLine(
          'vl1-1',
          'Amazon US 回款 AMZ-L01 银行实收',
          '1002.01',
          '银行存款—花旗美元户',
          '账户: Citi-USD-8801 | 批次: AMZ-L01',
          10100,
          0,
          1,
          '银行回单 BNK-L01-0218'
        ),
        makeLine(
          'vl1-2',
          '核销 Amazon US 已确认渠道应收',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US | 批次: AMZ-L01',
          0,
          10000,
          1,
          '原应收已清，不重复确认收入'
        ),
        makeLine(
          'vl1-3',
          '多收 $100 暂收待查（关联 EXC-20260218-L01）',
          '2241.09',
          '其他应付款—待查暂收款',
          '差异单: EXC-20260218-L01',
          0,
          100,
          1,
          '推送 ERP 后差异仍保持待查'
        ),
      ],
      evidences: [
        {
          id: 'ev-l01-1',
          type: '银行回单',
          name: 'Citi-USD-BNK-L01-0218.pdf',
          refNo: 'BNK-L01-0218',
          status: '齐备',
          reconJumpQuery: 'PAY-01',
        },
        {
          id: 'ev-l01-2',
          type: '平台结算单',
          name: 'AMZ-PAYOUT-L01-0218.csv',
          refNo: 'AMZ-L01',
          status: '齐备',
          reconJumpQuery: 'SET-01',
        },
        {
          id: 'ev-l01-3',
          type: '审核依据',
          name: '财务批准：多收暂收款处理政策 v1.3',
          refNo: 'RULE-REC-LONG-v1.3',
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: 'fl-l01-1',
          time: '2026-02-18 10:12:08',
          actor: '应收会计 · 陈明',
          action: '生成草稿',
          detail: '由批次 AMZ-L01 生成，校验通过（事实依据、规则、借贷平衡、期间开放）',
        },
        {
          id: 'fl-l01-2',
          time: '2026-02-18 10:25:40',
          actor: '财务主管 · 王琳',
          action: '平台审核通过',
          detail: '确认多收 $100 挂待查暂收，不与 AMZ-S01 抵消',
        },
        {
          id: 'fl-l01-3',
          time: '2026-02-18 10:26:02',
          actor: '系统异步推送',
          action: '调用 ERP 新增凭证接口（异步）',
          detail: '请求号 TRD-20260218-L01-001，轮询成功返回 ERP ID 883（已创建，待财务核实记账）',
        },
      ],
      sourceSamples: [
        {
          orderNo: 'BATCH-AMZ-L01',
          platformTxNo: 'PAY-L01-0218',
          sku: '批次级回款核销',
          amountUsd: 10100,
          status: '已关联批次',
        },
      ],
    },

    // 2. Short payment day 1 voucher (AMZ-S01)
    {
      id: 'vch-s01-day1',
      voucherNo: 'VCH-20260218-S01',
      bizDate: '2026-02-18',
      postingDate: '2026-02-18',
      period: '2026-02',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      voucherType: '回款核销（短款实收）',
      summary: 'Amazon US 回款 AMZ-S01（实收 $9,900，余 $100 保留在原应收）',
      currency: 'USD',
      totalDebitUsd: 9900,
      totalCreditUsd: 9900,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（银行实收原币）',
      ruleVersion: 'RULE-REC-SHORT-v1.3',
      platformStatus: '已审核',
      deliveryStatus: isDay2OrLater ? '已接收' : '未推送',
      erpPostingStatus: isDay2OrLater ? '已记账' : '未确认',
      periodStatus: '开放',
      tradeId: isDay2OrLater ? 'TRD-20260218-S01-001' : undefined,
      erpVoucherId: isDay2OrLater ? '886' : undefined,
      officialVoucherNo: isDay2OrLater ? '记-202602-0189' : undefined,
      erpReceiptNote: isDay2OrLater
        ? '财务已核实 ERP 正式记账（记-202602-0189）；02-20 补款 $100 已关联核销同一笔应收'
        : undefined,
      sourceBatchNo: 'AMZ-S01',
      sourceDocRefs: ['AMZ-S01', 'PAY-S01-0218', 'BNK-S01-0218'],
      relatedExceptionNo: 'EXC-20260218-S01',
      diffStatus: isDay3 ? '已关闭' : isDay2OrLater ? '待补款' : '待查',
      openDiffAmountUsd: isDay3 ? 0 : 100,
      openDiffDirection: '剩余应收',
      aiAdvisoryNote:
        'AI 辅助提示：实收 $9,900 冲减渠道应收，原应收保留余额 $100，未新增第二笔「其他应收款」。推送 ERP 后请继续跟踪平台补款。',
      entries: [
        makeLine(
          'vs1-1',
          'Amazon US 回款 AMZ-S01 银行实收',
          '1002.01',
          '银行存款—花旗美元户',
          '账户: Citi-USD-8801 | 批次: AMZ-S01',
          9900,
          0,
          1,
          '银行回单 BNK-S01-0218'
        ),
        makeLine(
          'vs1-2',
          '按实收冲减渠道应收（余 $100 保留原应收）',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US | 差异单: EXC-20260218-S01',
          0,
          9900,
          1,
          '剩余应收余额 $100（预计余额）'
        ),
      ],
      evidences: [
        {
          id: 'ev-s01-1',
          type: '银行回单',
          name: 'Citi-USD-BNK-S01-0218.pdf',
          refNo: 'BNK-S01-0218',
          status: '齐备',
        },
        {
          id: 'ev-s01-2',
          type: '平台结算单',
          name: 'AMZ-PAYOUT-S01-0218.csv',
          refNo: 'AMZ-S01',
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: 'fl-s01-1',
          time: '2026-02-18 10:18:22',
          actor: '应收会计 · 陈明',
          action: '生成草稿',
          detail: '由批次 AMZ-S01 生成，实收冲减应收 $9,900，余 $100 留存原应收',
        },
        {
          id: 'fl-s01-2',
          time: '2026-02-18 10:28:11',
          actor: '财务主管 · 王琳',
          action: '平台审核通过',
          detail: '可推送 ERP（可演示异步推送与超时查询原请求）',
        },
      ],
      sourceSamples: [
        {
          orderNo: 'BATCH-AMZ-S01',
          platformTxNo: 'PAY-S01-0218',
          sku: '批次级回款核销',
          amountUsd: 9900,
          status: '已关联批次',
        },
      ],
    },

    // 3. Timeout / unknown result voucher to demonstrate idempotency check
    {
      id: 'vch-timeout-0218',
      voucherNo: 'VCH-20260218-009',
      bizDate: '2026-02-18',
      postingDate: '2026-02-18',
      period: '2026-02',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      voucherType: '平台费用',
      summary: 'Amazon US 02-18 平台佣金与 FBA 履约费汇总',
      currency: 'USD',
      totalDebitUsd: 3420,
      totalCreditUsd: 3420,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      ruleVersion: 'RULE-AMZ-FEE-v2.0',
      platformStatus: '已审核',
      deliveryStatus: '结果未知',
      erpPostingStatus: '未确认',
      periodStatus: '开放',
      tradeId: 'TRD-20260218-FEE-009',
      erpReceiptNote:
        '接口调用超时（未收到终态回执）。严禁直接重推，请先按原请求编号 TRD-20260218-FEE-009 查询 ERP 落单结果。',
      sourceBatchNo: 'BAT-20260218-FEE',
      sourceDocRefs: ['SET-01', 'AMZ-FEE-20260218'],
      entries: [
        makeLine(
          'vf-1',
          'Amazon US 平台销售佣金',
          '6601.03',
          '销售费用—平台佣金',
          '店铺: Amazon US',
          2120,
          0,
          100,
          '按结算费用明细汇总'
        ),
        makeLine(
          'vf-2',
          'Amazon US FBA 履约配送费',
          '6601.04',
          '销售费用—履约与尾程费',
          '店铺: Amazon US',
          1300,
          0,
          100,
          '按结算费用明细汇总'
        ),
        makeLine(
          'vf-3',
          '平台结算扣费抵减渠道应收',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '店铺: Amazon US',
          0,
          3420,
          100,
          '避免结算单与广告账单重复记费'
        ),
      ],
      evidences: [
        {
          id: 'ev-f1',
          type: '平台结算单',
          name: 'AMZ-FEE-20260218.csv',
          refNo: 'SET-01',
          status: '齐备',
          reconJumpQuery: 'SET-01',
        },
      ],
      flowLogs: [
        {
          id: 'fl-f1',
          time: '2026-02-18 11:05:10',
          actor: '财务主管 · 王琳',
          action: '平台审核通过',
          detail: '借贷平衡校验通过',
        },
        {
          id: 'fl-f2',
          time: '2026-02-18 11:05:45',
          actor: '系统异步推送',
          action: '调用 ERP 超时（结果未知）',
          detail: '已保留原请求号 TRD-20260218-FEE-009，锁死重推按钮，需先查询原请求结果',
        },
      ],
      sourceSamples: [
        {
          orderNo: 'AMZ-001 ~ AMZ-100',
          platformTxNo: 'SET-01',
          sku: '平台佣金与 FBA 费用汇总',
          amountUsd: 3420,
          status: '已关联批次',
        },
      ],
    },

    // 4. Historical closed-period voucher (2026-01) for supplement demo
    {
      id: 'vch-hist-jan-089',
      voucherNo: 'VCH-202601-089',
      bizDate: '2026-01-31',
      postingDate: '2026-01-31',
      period: '2026-01',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      voucherType: '平台费用',
      summary: '2026-01 Amazon US 仓储与推广服务费（原账单 $1,000）',
      currency: 'USD',
      totalDebitUsd: 1000,
      totalCreditUsd: 1000,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      ruleVersion: 'RULE-AMZ-FEE-v1.9',
      platformStatus: '已审核',
      deliveryStatus: '已接收',
      erpPostingStatus: '已记账',
      periodStatus: '关闭',
      tradeId: 'TRD-20260131-089',
      erpVoucherId: '742',
      officialVoucherNo: '记-202601-0089',
      erpReceiptNote: '财务核实模拟记录：2026-01 期间已在 ERP 正式记账并关账，禁止覆盖改写',
      sourceBatchNo: 'BAT-20260131-FEE',
      sourceDocRefs: ['AMZ-STORAGE-202601.csv'],
      relatedAdjustmentId: 'adj-001',
      entries: [
        makeLine(
          'vh1-1',
          '2026-01 Amazon 仓储与推广费（原账单）',
          '6601.05',
          '销售费用—仓储与平台服务费',
          '店铺: Amazon US | 期间: 2026-01',
          1000,
          0,
          1,
          '2026-01 原始账单 $1,000'
        ),
        makeLine(
          'vh1-2',
          '应付平台服务费',
          '2202.03',
          '应付账款—平台服务商',
          '供应商: Amazon Services LLC',
          0,
          1000,
          1,
          '原账单核对一致'
        ),
      ],
      evidences: [
        {
          id: 'ev-h1',
          type: '平台结算单',
          name: 'AMZ-STORAGE-202601.csv',
          refNo: 'AMZ-STG-01',
          status: '齐备',
        },
        {
          id: 'ev-h2',
          type: '修订账单',
          name: 'AMZ-STORAGE-202601-REV.csv（2月收到修订 $1,100）',
          refNo: 'AMZ-STG-01-REV',
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: 'fl-h1',
          time: '2026-01-31 18:10:00',
          actor: '财务核实记录',
          action: 'ERP 已记账且期间关闭',
          detail: '正式凭证号 记-202601-0089；2 月收到修订账单差额 +$100，已发起调整单 ADJ-202602-001',
        },
      ],
      sourceSamples: [
        {
          orderNo: 'AMZ-STG-202601',
          platformTxNo: 'INV-202601-889',
          sku: '月度仓储服务费',
          amountUsd: 1000,
          status: '已关联批次',
        },
      ],
    },

    // 5. Duplicate fee voucher ($500) for reversal demo
    {
      id: 'vch-dup-feb-012',
      voucherNo: 'VCH-202602-012',
      bizDate: '2026-02-12',
      postingDate: '2026-02-12',
      period: '2026-02',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      voucherType: '平台费用',
      summary: '2026-02 广告推广费重复记入凭证（USD 500 · 待冲销）',
      currency: 'USD',
      totalDebitUsd: 500,
      totalCreditUsd: 500,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      ruleVersion: 'RULE-AMZ-ADS-v2.0',
      platformStatus: '已审核',
      deliveryStatus: '已接收',
      erpPostingStatus: '已记账',
      periodStatus: '开放',
      tradeId: 'TRD-20260212-012',
      erpVoucherId: '819',
      officialVoucherNo: '记-202602-0112',
      erpReceiptNote: '财务核实模拟记录：已记账，核查发现与 记-202602-0108 重复，需走反向冲销审批',
      sourceBatchNo: 'BAT-20260212-ADS',
      sourceDocRefs: ['AMZ-ADS-20260212.csv'],
      relatedAdjustmentId: 'adj-002',
      entries: [
        makeLine(
          'vd1-1',
          'Amazon US 站内广告费（重复记入）',
          '6601.02',
          '销售费用—站内广告费',
          '店铺: Amazon US',
          500,
          0,
          1,
          '与 记-202602-0108 重复'
        ),
        makeLine(
          'vd1-2',
          '应付广告推广费',
          '2202.04',
          '应付账款—广告服务商',
          '供应商: Amazon Advertising',
          0,
          500,
          1,
          '需生成反向分录冲销，禁止直接改写原凭证'
        ),
      ],
      evidences: [
        {
          id: 'ev-d1',
          type: '平台结算单',
          name: 'AMZ-ADS-20260212-DUP.csv',
          refNo: 'ADS-0212-DUP',
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: 'fl-d1',
          time: '2026-02-12 16:40:00',
          actor: '财务核实记录',
          action: 'ERP 已记账（发现重复）',
          detail: '正式凭证号 记-202602-0112，已发起反向冲销单 ADJ-202602-002',
        },
      ],
      sourceSamples: [
        {
          orderNo: 'ADS-CAMP-20260212',
          platformTxNo: 'INV-ADS-0212',
          sku: 'Amazon SP 广告费（重复）',
          amountUsd: 500,
          status: '已关联批次',
        },
      ],
    },
  ]

  // Day 2 (2026-02-19): Reclassification voucher for AMZ-L01 (待查暂收 -> 应退平台)
  if (isDay2OrLater) {
    list.unshift({
      id: 'vch-l01-day2',
      voucherNo: 'VCH-20260219-L01R',
      bizDate: '2026-02-19',
      postingDate: '2026-02-19',
      period: '2026-02',
      entity: 'Bestier US LLC',
      ledgerBook: '美国电商主账套',
      channel: 'Amazon US',
      channelMode: '3P',
      voucherType: '重分类（待查转待退）',
      summary: 'AMZ-L01 取得重复付款确认，多收 $100 由待查暂收转应退平台款',
      currency: 'USD',
      totalDebitUsd: 100,
      totalCreditUsd: 100,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      ruleVersion: 'RULE-REC-LONG-v1.3',
      platformStatus: '已审核',
      deliveryStatus: '已接收',
      erpPostingStatus: isDay3 ? '已记账' : '未确认',
      periodStatus: '开放',
      tradeId: 'TRD-20260219-L01R',
      erpVoucherId: '904',
      officialVoucherNo: isDay3 ? '记-202602-0204' : undefined,
      erpReceiptNote: isDay3
        ? '财务已核实 ERP 记账（记-202602-0204）'
        : 'ERP 已创建 ID 904；尚未付款，差异状态为「待退平台」仍未关闭',
      sourceBatchNo: 'AMZ-L01',
      sourceDocRefs: ['AMZ-L01', 'AMZ-CONFIRM-DUP-0219'],
      relatedExceptionNo: 'EXC-20260218-L01',
      diffStatus: isDay3 ? '已关闭' : '待退平台',
      openDiffAmountUsd: isDay3 ? 0 : 100,
      openDiffDirection: '多收暂收',
      relatedOriginalVoucherNo: 'VCH-20260218-L01',
      entries: [
        makeLine(
          'vl2-1',
          'AMZ-L01 多收款确认重复打款，转出待查暂收',
          '2241.09',
          '其他应付款—待查暂收款',
          '差异单: EXC-20260218-L01',
          100,
          0,
          1,
          '冲平 02-18 暂收余额'
        ),
        makeLine(
          'vl2-2',
          'AMZ-L01 重分类为应退平台款（待原路退回）',
          '2241.10',
          '其他应付款—应退平台款',
          '差异单: EXC-20260218-L01 | 对象: Amazon US',
          0,
          100,
          1,
          '尚未付款，差异仍未关闭'
        ),
      ],
      evidences: [
        {
          id: 'ev-l02-1',
          type: '平台确认函',
          name: 'AMZ-CASE-DUP-PAY-0219.pdf',
          refNo: 'CASE-DUP-0219',
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: 'fl-l02-1',
          time: '2026-02-19 14:20:00',
          actor: '应收会计 · 陈明',
          action: '生成重分类凭证并推送',
          detail: '关联原凭证 VCH-20260218-L01，不覆盖首日记录；ERP 返回 ID 904',
        },
      ],
      sourceSamples: [
        {
          orderNo: 'BATCH-AMZ-L01',
          platformTxNo: 'CASE-DUP-0219',
          sku: '平台重复打款确认函',
          amountUsd: 100,
          status: '已关联批次',
        },
      ],
    })
  }

  // Day 3 (2026-02-20): Clearing vouchers for AMZ-L01 (refund out) and AMZ-S01 (supplement in)
  if (isDay3) {
    list.unshift(
      {
        id: 'vch-l01-day3',
        voucherNo: 'VCH-20260220-L01C',
        bizDate: '2026-02-20',
        postingDate: '2026-02-20',
        period: '2026-02',
        entity: 'Bestier US LLC',
        ledgerBook: '美国电商主账套',
        channel: 'Amazon US',
        channelMode: '3P',
        voucherType: '清账（原路退款）',
        summary: 'AMZ-L01 多收 $100 按约原路退回平台并核实扣款（清账）',
        currency: 'USD',
        totalDebitUsd: 100,
        totalCreditUsd: 100,
        exchangeRate: 1.0,
        rateSource: 'USD 本位币（银行实付原币）',
        ruleVersion: 'RULE-REC-LONG-v1.3',
        platformStatus: '已审核',
        deliveryStatus: '已接收',
        erpPostingStatus: '已记账',
        periodStatus: '开放',
        tradeId: 'TRD-20260220-L01C',
        erpVoucherId: '921',
        officialVoucherNo: '记-202602-0221',
        erpReceiptNote: '已关联退款回单并核实 ERP 入账，未清暂收余额归零，差异单已关闭',
        sourceBatchNo: 'AMZ-L01',
        sourceDocRefs: ['AMZ-L01', 'BNK-REFUND-L01-0220'],
        relatedExceptionNo: 'EXC-20260218-L01',
        diffStatus: '已关闭',
        openDiffAmountUsd: 0,
        openDiffDirection: '多收暂收',
        relatedOriginalVoucherNo: 'VCH-20260218-L01',
        entries: [
          makeLine(
            'vl3-1',
            '原路退回 Amazon US 重复打款 $100',
            '2241.10',
            '其他应付款—应退平台款',
            '差异单: EXC-20260218-L01',
            100,
            0,
            1,
            '应退平台款余额归零'
          ),
          makeLine(
            'vl3-2',
            '银行原路退款扣款',
            '1002.01',
            '银行存款—花旗美元户',
            '回单: BNK-REFUND-L01-0220',
            0,
            100,
            1,
            '核实银行扣款回单'
          ),
        ],
        evidences: [
          {
            id: 'ev-l03-1',
            type: '银行回单',
            name: 'Citi-USD-REFUND-L01-0220.pdf',
            refNo: 'BNK-REFUND-L01-0220',
            status: '齐备',
          },
        ],
        flowLogs: [
          {
            id: 'fl-l03-1',
            time: '2026-02-20 15:10:00',
            actor: '财务主管 · 王琳',
            action: '核实入账并关闭差异',
            detail: 'ERP 正式凭证号 记-202602-0221，保留首日与重分类全链路凭证，差异单关闭',
          },
        ],
        sourceSamples: [
          {
            orderNo: 'BATCH-AMZ-L01',
            platformTxNo: 'BNK-REFUND-L01-0220',
            sku: '原路退回清账',
            amountUsd: 100,
            status: '已关联批次',
          },
        ],
      },
      {
        id: 'vch-s01-day3',
        voucherNo: 'VCH-20260220-S01C',
        bizDate: '2026-02-20',
        postingDate: '2026-02-20',
        period: '2026-02',
        entity: 'Bestier US LLC',
        ledgerBook: '美国电商主账套',
        channel: 'Amazon US',
        channelMode: '3P',
        voucherType: '清账（补款核销）',
        summary: 'AMZ-S01 平台补款 $100 到账，核销原渠道应收剩余余额（清账）',
        currency: 'USD',
        totalDebitUsd: 100,
        totalCreditUsd: 100,
        exchangeRate: 1.0,
        rateSource: 'USD 本位币（银行实收原币）',
        ruleVersion: 'RULE-REC-SHORT-v1.3',
        platformStatus: '已审核',
        deliveryStatus: '已接收',
        erpPostingStatus: '已记账',
        periodStatus: '开放',
        tradeId: 'TRD-20260220-S01C',
        erpVoucherId: '922',
        officialVoucherNo: '记-202602-0222',
        erpReceiptNote: '两笔回款（$9,900 + $100）关联同一笔渠道应收，余额归零，差异单已关闭',
        sourceBatchNo: 'AMZ-S01',
        sourceDocRefs: ['AMZ-S01', 'BNK-SUPP-S01-0220'],
        relatedExceptionNo: 'EXC-20260218-S01',
        diffStatus: '已关闭',
        openDiffAmountUsd: 0,
        openDiffDirection: '剩余应收',
        relatedOriginalVoucherNo: 'VCH-20260218-S01',
        entries: [
          makeLine(
            'vs3-1',
            'AMZ-S01 平台漏付补款 $100 银行到账',
            '1002.01',
            '银行存款—花旗美元户',
            '回单: BNK-SUPP-S01-0220',
            100,
            0,
            1,
            '补款回单核实一致'
          ),
          makeLine(
            'vs3-2',
            '核销 AMZ-S01 原渠道应收剩余余额 $100',
            '1122.01',
            '应收账款—渠道应收（Amazon US）',
            '差异单: EXC-20260218-S01',
            0,
            100,
            1,
            '与 02-18 实收 $9,900 共同清零原应收 $10,000'
          ),
        ],
        evidences: [
          {
            id: 'ev-s03-1',
            type: '银行回单',
            name: 'Citi-USD-SUPP-S01-0220.pdf',
            refNo: 'BNK-SUPP-S01-0220',
            status: '齐备',
          },
          {
            id: 'ev-s03-2',
            type: '平台确认函',
            name: 'AMZ-CASE-SHORT-PAY-0219.pdf',
            refNo: 'CASE-SHORT-0219',
            status: '齐备',
          },
        ],
        flowLogs: [
          {
            id: 'fl-s03-1',
            time: '2026-02-20 15:25:00',
            actor: '财务主管 · 王琳',
            action: '核实入账并关闭差异',
            detail: 'ERP 正式凭证号 记-202602-0222，原应收余额归零，差异单关闭',
          },
        ],
        sourceSamples: [
          {
            orderNo: 'BATCH-AMZ-S01',
            platformTxNo: 'BNK-SUPP-S01-0220',
            sku: '平台漏付补款清账',
            amountUsd: 100,
            status: '已关联批次',
          },
        ],
      }
    )
  }

  return list
}

export function buildInitialAdjustments(
  asOfDate: DemoAsOfDate
): AdjustmentCase[] {
  const isDay2 = asOfDate === '2026-02-19'
  const isDay3 = asOfDate === '2026-02-20'

  return [
    {
      id: 'adj-001',
      adjustmentNo: 'ADJ-202602-001',
      category: '跨期补记',
      originalVoucherNo: 'VCH-202601-089',
      originalPeriod: '2026-01',
      originalPeriodStatus: '关闭',
      targetPeriod: '2026-02',
      channel: 'Amazon US',
      reason: '2026-01 已记平台仓储服务费 $1,000，2 月收到修订账单 $1,100，少记费用 $100',
      proposedAction: '本期补记差额',
      originalAmountUsd: 1000,
      revisedAmountUsd: 1100,
      deltaAmountUsd: 100,
      direction: '补记费用',
      status: '待审批',
      owner: '费用会计 · 周婷',
      evidenceSummary: '原账单 AMZ-STORAGE-202601.csv ($1,000) + 修订账单 AMZ-STORAGE-202601-REV.csv ($1,100)',
      approvalRequirement: '原期间 2026-01 已关闭，禁止改写历史凭证；需财务经理审批确认计入 2026-02 本期补记',
      linkedVoucherNos: ['VCH-202601-089'],
      originalEntries: [
        makeLine(
          'ao1-1',
          '2026-01 Amazon 仓储与服务费（原记）',
          '6601.05',
          '销售费用—仓储与平台服务费',
          '店铺: Amazon US',
          1000,
          0,
          1,
          '2026-01 已记账'
        ),
        makeLine(
          'ao1-2',
          '应付平台服务费（原记）',
          '2202.03',
          '应付账款—平台服务商',
          '供应商: Amazon Services LLC',
          0,
          1000,
          1,
          '2026-01 已记账'
        ),
      ],
      proposedEntries: [
        makeLine(
          'ap1-1',
          '补记 2026-01 Amazon 仓储服务费修订差额',
          '6601.05',
          '销售费用—仓储与平台服务费',
          '店铺: Amazon US | 关联: VCH-202601-089',
          100,
          0,
          1,
          '差额 $1,100 - $1,000 = $100'
        ),
        makeLine(
          'ap1-2',
          '补记应付平台服务费差额',
          '2202.03',
          '应付账款—平台服务商',
          '供应商: Amazon Services LLC',
          0,
          100,
          1,
          '本期补记，不覆盖 2026-01'
        ),
      ],
      timeline: [
        {
          date: '2026-01-31',
          stage: '原凭证记账且关账',
          voucherNo: 'VCH-202601-089',
          note: '按原账单 $1,000 正式记账（记-202601-0089）',
        },
        {
          date: '2026-02-18',
          stage: '收到修订账单发起补记',
          note: '修订账单金额 $1,100，差额 +$100，待财务经理审批生成 2026-02 补记草稿',
        },
      ],
    },
    {
      id: 'adj-002',
      adjustmentNo: 'ADJ-202602-002',
      category: '重复冲销',
      originalVoucherNo: 'VCH-202602-012',
      originalPeriod: '2026-02',
      originalPeriodStatus: '开放',
      targetPeriod: '2026-02',
      channel: 'Amazon US',
      reason: '广告推广费 $500 与 记-202602-0108 重复记入，需生成反向冲销凭证（禁止直接改写原凭证）',
      proposedAction: '反向冲销重做',
      originalAmountUsd: 500,
      revisedAmountUsd: 0,
      deltaAmountUsd: -500,
      direction: '冲销费用',
      status: '待审批',
      owner: '费用会计 · 周婷',
      evidenceSummary: '重复导入账单 AMZ-ADS-20260212-DUP.csv，已核实 记-202602-0112 属重复凭证',
      approvalRequirement: '冲销单需财务主管审批后生成反向分录草稿；冲销的 ERP 执行方式以联调接口为准',
      linkedVoucherNos: ['VCH-202602-012'],
      originalEntries: [
        makeLine(
          'ao2-1',
          'Amazon US 站内广告费（重复记入）',
          '6601.02',
          '销售费用—站内广告费',
          '店铺: Amazon US',
          500,
          0,
          1,
          '原凭证 记-202602-0112'
        ),
        makeLine(
          'ao2-2',
          '应付广告推广费',
          '2202.04',
          '应付账款—广告服务商',
          '供应商: Amazon Advertising',
          0,
          500,
          1,
          '原凭证 记-202602-0112'
        ),
      ],
      proposedEntries: [
        makeLine(
          'ap2-1',
          '冲销重复记入的 Amazon US 站内广告费',
          '2202.04',
          '应付账款—广告服务商',
          '供应商: Amazon Advertising | 冲销: VCH-202602-012',
          500,
          0,
          1,
          '反向冲销分录'
        ),
        makeLine(
          'ap2-2',
          '冲销重复记入的 Amazon US 站内广告费',
          '6601.02',
          '销售费用—站内广告费',
          '店铺: Amazon US | 冲销: VCH-202602-012',
          0,
          500,
          1,
          '反向冲销分录，保留原凭证审计痕迹'
        ),
      ],
      timeline: [
        {
          date: '2026-02-12',
          stage: '原凭证误重复记账',
          voucherNo: 'VCH-202602-012',
          note: '正式凭证号 记-202602-0112，金额 $500',
        },
        {
          date: '2026-02-18',
          stage: '发起反向冲销申请',
          note: '保留原凭证不覆盖，提交审批生成反向冲销草稿',
        },
      ],
    },
    {
      id: 'adj-l01',
      adjustmentNo: 'EXC-20260218-L01',
      category: '长款暂收跟踪',
      originalVoucherNo: 'VCH-20260218-L01',
      originalPeriod: '2026-02',
      originalPeriodStatus: '开放',
      targetPeriod: '2026-02',
      channel: 'Amazon US',
      reason: 'AMZ-L01 回款多收 $100（复用同一差异编号，不重复建单；严禁与短款抵消）',
      proposedAction: '重分类并原路退回',
      originalAmountUsd: 10100,
      revisedAmountUsd: 10000,
      deltaAmountUsd: isDay3 ? 0 : 100,
      direction: '未清暂收（多收）',
      status: isDay3 ? '已关闭' : isDay2 ? '待退平台' : '待核实',
      owner: '应收会计 · 陈明',
      exceptionNo: 'EXC-20260218-L01',
      evidenceSummary: isDay3
        ? '已齐备：首日回单 + 平台重复打款确认函 + 02-20 银行原路退款回单'
        : isDay2
          ? '已取得平台重复打款确认函，待财务安排原路退回'
          : '已取得银行实收回单 $10,100，待平台确认多收原因',
      approvalRequirement: '确认重复付款后走重分类与原路退款，核实退款回单入账后关闭',
      linkedVoucherNos: isDay3
        ? ['VCH-20260218-L01', 'VCH-20260219-L01R', 'VCH-20260220-L01C']
        : isDay2
          ? ['VCH-20260218-L01', 'VCH-20260219-L01R']
          : ['VCH-20260218-L01'],
      originalEntries: [
        makeLine(
          'aol-1',
          '02-18 多收 $100 挂其他应付款—待查暂收款',
          '2241.09',
          '其他应付款—待查暂收款',
          '差异单: EXC-20260218-L01',
          0,
          100,
          1,
          '首日入账未清余额 $100'
        ),
      ],
      proposedEntries: [
        makeLine(
          'apl-1',
          '重分类：待查暂收转应退平台款',
          '2241.09',
          '其他应付款—待查暂收款',
          '差异单: EXC-20260218-L01',
          100,
          0,
          1,
          '02-19 重分类凭证'
        ),
        makeLine(
          'apl-2',
          '原路退回平台扣款清账',
          '1002.01',
          '银行存款—花旗美元户',
          '回单: BNK-REFUND-L01-0220',
          0,
          100,
          1,
          '02-20 清账凭证'
        ),
      ],
      timeline: [
        {
          date: '2026-02-18',
          stage: '银行实收 $10,100，暂收 $100 待查',
          voucherNo: 'VCH-20260218-L01',
          note: '原应收 $10,000 已清，多收 $100 挂待查暂收',
        },
        ...(isDay2 || isDay3
          ? [
              {
                date: '2026-02-19',
                stage: '确认重复打款，转应退平台款',
                voucherNo: 'VCH-20260219-L01R',
                note: '取得平台确认函，重分类至「应退平台款」，尚未付款',
              },
            ]
          : []),
        ...(isDay3
          ? [
              {
                date: '2026-02-20',
                stage: '原路退回并核实扣款，清账关闭',
                voucherNo: 'VCH-20260220-L01C',
                note: '关联退款回单 BNK-REFUND-L01-0220，未清余额归零',
              },
            ]
          : []),
      ],
    },
    {
      id: 'adj-s01',
      adjustmentNo: 'EXC-20260218-S01',
      category: '短款应收跟踪',
      originalVoucherNo: 'VCH-20260218-S01',
      originalPeriod: '2026-02',
      originalPeriodStatus: '开放',
      targetPeriod: '2026-02',
      channel: 'Amazon US',
      reason: 'AMZ-S01 回款少收 $100（留存原应收余额 $100，未新增其他应收；严禁与长款抵消）',
      proposedAction: '跟踪平台补款核销',
      originalAmountUsd: 10000,
      revisedAmountUsd: 9900,
      deltaAmountUsd: isDay3 ? 0 : -100,
      direction: '剩余应收（少收）',
      status: isDay3 ? '已关闭' : isDay2 ? '待补款' : '待核实',
      owner: '应收会计 · 陈明',
      exceptionNo: 'EXC-20260218-S01',
      evidenceSummary: isDay3
        ? '已齐备：首日回单 $9,900 + 平台漏付确认函 + 02-20 补款回单 $100'
        : isDay2
          ? '02-19 平台已确认漏付 $100（无新增分录），等待补款到账'
          : '已按实收 $9,900 冲减应收，原应收剩余 $100 待查',
      approvalRequirement: '待平台补款到账后核销同一笔渠道应收，核实入账后关闭',
      linkedVoucherNos: isDay3
        ? ['VCH-20260218-S01', 'VCH-20260220-S01C']
        : ['VCH-20260218-S01'],
      originalEntries: [
        makeLine(
          'aos-1',
          '02-18 实收 $9,900 冲减渠道应收（原应收余 $100）',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '差异单: EXC-20260218-S01',
          0,
          9900,
          1,
          '原应收 $10,000 余额 $100'
        ),
      ],
      proposedEntries: [
        makeLine(
          'aps-1',
          '平台补款 $100 到账银行',
          '1002.01',
          '银行存款—花旗美元户',
          '回单: BNK-SUPP-S01-0220',
          100,
          0,
          1,
          '02-20 补款到账'
        ),
        makeLine(
          'aps-2',
          '核销同一笔渠道应收剩余余额 $100',
          '1122.01',
          '应收账款—渠道应收（Amazon US）',
          '差异单: EXC-20260218-S01',
          0,
          100,
          1,
          '两笔回款共同清零原应收'
        ),
      ],
      timeline: [
        {
          date: '2026-02-18',
          stage: '银行实收 $9,900，原应收保留余额 $100',
          voucherNo: 'VCH-20260218-S01',
          note: '未新增第二笔「其他应收款」',
        },
        ...(isDay2 || isDay3
          ? [
              {
                date: '2026-02-19',
                stage: '平台确认漏付 $100（无新增分录）',
                note: '附平台确认记录 CASE-SHORT-0219，状态更新为「待补款」',
              },
            ]
          : []),
        ...(isDay3
          ? [
              {
                date: '2026-02-20',
                stage: '补款 $100 到账并核销同一应收，清账关闭',
                voucherNo: 'VCH-20260220-S01C',
                note: '关联回单 BNK-SUPP-S01-0220，未清余额归零',
              },
            ]
          : []),
      ],
    },
  ]
}
