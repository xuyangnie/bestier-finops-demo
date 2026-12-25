import { INITIAL_VOUCHER_RULES } from './voucher-rules-data'

export type DmnInputKey =
  | 'evidenceOk'
  | 'originMatched'
  | 'normalAllowed'
  | 'suspenseApproved'

export type DmnBooleanCell = true | false | '-'

export type DmnJudgmentOutput = '正常制证' | '差异制证' | '待核实'

export type DmnHitPolicy = 'FIRST'

export interface DmnInputColumn {
  key: DmnInputKey
  label: string
  typeName: 'Boolean'
  description: string
}

export interface DmnRuleRow {
  id: string
  inputs: Record<DmnInputKey, DmnBooleanCell>
  outputs: {
    judgment: DmnJudgmentOutput
    templateId: string | null
  }
  annotation: string
  detailNote: string
  enabled: boolean
  isFallback?: boolean
}

export interface DmnDecisionVersionSnapshot {
  version: string
  status: 'published' | 'archived' | 'draft'
  effectiveFrom: string
  effectiveTo: string | null
  publishedAt?: string
  approvedBy?: string
  changeLog: string
  rules: DmnRuleRow[]
}

export interface DmnDecisionItem {
  id: string
  name: string
  entity: string
  ledgerBook: string
  channelScope: string
  bizScene: string
  hitPolicy: DmnHitPolicy
  hitPolicyLabel: string
  isPlaceholder?: boolean
  placeholderNote?: string
  inputColumns: DmnInputColumn[]
  publishedVersion: DmnDecisionVersionSnapshot
  historyVersions: DmnDecisionVersionSnapshot[]
  draftVersion: DmnDecisionVersionSnapshot | null
}

export type DmnFactsInput = Partial<Record<DmnInputKey, unknown>>

export interface DmnEvaluationResult {
  decisionId: string
  version: string
  matched: boolean
  matchedRuleId: string | null
  matchedRuleIndex: number | null
  judgment: DmnJudgmentOutput
  templateId: string | null
  reason: string
  detailNote?: string
  missingFields: string[]
  otherMatchingRuleIds: string[]
  factsSnapshot: Record<DmnInputKey, boolean | null>
  evaluatedAt: string
}

export interface DmnValidationIssue {
  id: string
  severity: 'error' | 'warning'
  code:
    | 'duplicate_rule'
    | 'unreachable_rule'
    | 'overlap_covered'
    | 'fallback_position'
    | 'invalid_template'
    | 'effective_range_conflict'
  ruleId?: string
  message: string
}

export interface DmnPresetCase {
  id: string
  code: 'REF-A' | 'REF-B'
  title: string
  orderNo: string | null
  amountUsd: number
  description: string
  trackingNote?: string
  facts: Record<DmnInputKey, boolean>
}

export const DMN_INPUT_COLUMNS: DmnInputColumn[] = [
  {
    key: 'evidenceOk',
    label: '依据可靠',
    typeName: 'Boolean',
    description: '主体金额及平台实际扣款已核实且无重复风险',
  },
  {
    key: 'originMatched',
    label: '原单匹配',
    typeName: 'Boolean',
    description: '已唯一匹配中台原销售订单行（未知结果不可充当 false）',
  },
  {
    key: 'normalAllowed',
    label: '正常规则适用',
    typeName: 'Boolean',
    description: '满足普通销售退回与折让制证政策',
  },
  {
    key: 'suspenseApproved',
    label: '批准暂挂',
    typeName: 'Boolean',
    description: '须有有效财务审批依据，不能因原单为空自动为真',
  },
]

export const DMN_JUDGMENT_OPTIONS: DmnJudgmentOutput[] = [
  '正常制证',
  '差异制证',
  '待核实',
]

export const VALID_VOUCHER_TEMPLATE_MAP: Record<
  string,
  { id: string; ruleCode: string; name: string; bizScene: string }
> = Object.fromEntries(
  INITIAL_VOUCHER_RULES.map((rule) => [
    rule.id,
    {
      id: rule.id,
      ruleCode: rule.ruleCode,
      name: rule.name,
      bizScene: rule.bizScene,
    },
  ])
)

export const INITIAL_DMN_DECISIONS: DmnDecisionItem[] = [
  {
    id: 'refund_voucher_eligibility',
    name: 'Amazon US · 退款制证判断',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Amazon US · 3P',
    bizScene: '退款',
    hitPolicy: 'FIRST',
    hitPolicyLabel: 'F · 按行首个命中',
    inputColumns: DMN_INPUT_COLUMNS,
    publishedVersion: {
      version: 'v1.2',
      status: 'published',
      effectiveFrom: '2026-02-01',
      effectiveTo: null,
      publishedAt: '2026-02-01 09:30',
      approvedBy: '财务复核 · 林敏（模拟）',
      changeLog: '固化缺扣款依据优先拦截（R1），明确缺原单暂挂审批边界（R3）。',
      rules: [
        {
          id: 'R1',
          inputs: {
            evidenceOk: false,
            originMatched: '-',
            normalAllowed: '-',
            suspenseApproved: '-',
          },
          outputs: {
            judgment: '待核实',
            templateId: null,
          },
          annotation: '缺扣款依据或重复风险',
          detailNote:
            '仅有退款申请、未核实平台实际扣款或存在重复扣款风险时，优先拦截并标为「待核实」，即使误选暂挂批准也不放行。',
          enabled: true,
        },
        {
          id: 'R2',
          inputs: {
            evidenceOk: true,
            originMatched: true,
            normalAllowed: true,
            suspenseApproved: '-',
          },
          outputs: {
            judgment: '正常制证',
            templateId: 'vr-amz-ref-normal',
          },
          annotation: '原单及依据齐全',
          detailNote:
            '原销售订单、平台退款流水与结算实际扣款三方核对一致且符合普通退款政策，沿用现有模板 vr-amz-ref-normal 生成正常销售退回凭证草稿。',
          enabled: true,
        },
        {
          id: 'R3',
          inputs: {
            evidenceOk: true,
            originMatched: false,
            normalAllowed: '-',
            suspenseApproved: true,
          },
          outputs: {
            judgment: '差异制证',
            templateId: 'vr-amz-ref-suspense',
          },
          annotation: '缺原单但可暂挂，差异继续追查',
          detailNote:
            '未匹配到中台原单，但已核实平台实际扣款且取得有效财务批准暂挂方案。沿用模板 vr-amz-ref-suspense 挂「其他应收款—待核销渠道退款暂挂」，差异单持续跟踪原单。',
          enabled: true,
        },
        {
          id: 'R4',
          inputs: {
            evidenceOk: '-',
            originMatched: '-',
            normalAllowed: '-',
            suspenseApproved: '-',
          },
          outputs: {
            judgment: '待核实',
            templateId: null,
          },
          annotation: '未满足批准条件，转人工',
          detailNote:
            '固定末行兜底规则：未命中前述任何制证路径（如撤回暂挂批准或不适用普通规则）时，一律转人工核实，不自动猜科目。',
          enabled: true,
          isFallback: true,
        },
      ],
    },
    historyVersions: [
      {
        version: 'v1.1',
        status: 'archived',
        effectiveFrom: '2026-01-01',
        effectiveTo: '2026-01-31',
        publishedAt: '2026-01-01 10:00',
        approvedBy: '财务复核 · 林敏（模拟）',
        changeLog: '初版上线：支持正常退款制证与人工兜底，尚未开放缺原单暂挂路径。',
        rules: [
          {
            id: 'R1',
            inputs: {
              evidenceOk: false,
              originMatched: '-',
              normalAllowed: '-',
              suspenseApproved: '-',
            },
            outputs: {
              judgment: '待核实',
              templateId: null,
            },
            annotation: '缺扣款依据或重复风险',
            detailNote: '基础依据门禁，缺扣款证据直接转待核实。',
            enabled: true,
          },
          {
            id: 'R2',
            inputs: {
              evidenceOk: true,
              originMatched: true,
              normalAllowed: true,
              suspenseApproved: '-',
            },
            outputs: {
              judgment: '正常制证',
              templateId: 'vr-amz-ref-normal',
            },
            annotation: '原单及依据齐全',
            detailNote: '原单与扣款齐全，走正常退款模板。',
            enabled: true,
          },
          {
            id: 'R4',
            inputs: {
              evidenceOk: '-',
              originMatched: '-',
              normalAllowed: '-',
              suspenseApproved: '-',
            },
            outputs: {
              judgment: '待核实',
              templateId: null,
            },
            annotation: '未满足条件，转人工',
            detailNote: '固定兜底规则。',
            enabled: true,
            isFallback: true,
          },
        ],
      },
    ],
    draftVersion: null,
  },
  {
    id: 'free_replacement_attribution',
    name: '免费补发归属判断',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Amazon US / DTC',
    bizScene: '售后补发',
    hitPolicy: 'FIRST',
    hitPolicyLabel: 'F · 按行首个命中',
    isPlaceholder: true,
    placeholderNote:
      '未来扩展占位（只读）：用于判断免费补发订单应归属「销售费用—售后补发」「质保准备金」或「待核实」，后续与仓库出库单联动。',
    inputColumns: DMN_INPUT_COLUMNS,
    publishedVersion: {
      version: 'v0.1-plan',
      status: 'published',
      effectiveFrom: '2026-04-01',
      effectiveTo: null,
      changeLog: '规划占位，待 Bestier 确认售后补发核算政策后启用。',
      rules: [],
    },
    historyVersions: [],
    draftVersion: null,
  },
  {
    id: 'dsv_deduction_judgment',
    name: 'DSV 商超扣款判断',
    entity: 'Bestier US LLC',
    ledgerBook: '美国电商主账套 (USD)',
    channelScope: 'Wayfair / Home Depot · DSV',
    bizScene: '商超扣款',
    hitPolicy: 'FIRST',
    hitPolicyLabel: 'F · 按行首个命中',
    isPlaceholder: true,
    placeholderNote:
      '未来扩展占位（只读）：用于区分商超回款中的合同返利、违约罚款、破损索赔与争议扣款，决定直接入账、挂暂收/应收或发起申诉。',
    inputColumns: DMN_INPUT_COLUMNS,
    publishedVersion: {
      version: 'v0.1-plan',
      status: 'published',
      effectiveFrom: '2026-04-01',
      effectiveTo: null,
      changeLog: '规划占位，待 DSV 商超扣款编码映射确认后启用。',
      rules: [],
    },
    historyVersions: [],
    draftVersion: null,
  },
]

export const PRESET_REFUND_CASES: DmnPresetCase[] = [
  {
    id: 'case-ref-a',
    code: 'REF-A',
    title: 'REF-A · 原单齐全正常退款',
    orderNo: 'AMZ-001',
    amountUsd: 40,
    description:
      '原销售订单 AMZ-001、平台退款流水与结算实际扣款（$40）三方相符，满足普通退款政策。',
    facts: {
      evidenceOk: true,
      originMatched: true,
      normalAllowed: true,
      suspenseApproved: false,
    },
  },
  {
    id: 'case-ref-b',
    code: 'REF-B',
    title: 'REF-B · 缺原单但已核实扣款且获批暂挂',
    orderNo: null,
    amountUsd: 40,
    description:
      '中台未匹配到原单，但已核实平台实际扣款 USD 40 且取得财务批准暂挂方案（注：与关系图示例 REF-202602-104 为两笔不同退款）。',
    trackingNote: 'USD 40 待追踪原单，差异单持续保留',
    facts: {
      evidenceOk: true,
      originMatched: false,
      normalAllowed: false,
      suspenseApproved: true,
    },
  },
]

export function formatCellDisplay(
  value: DmnBooleanCell,
  showFeel: boolean
): string {
  if (showFeel) {
    if (value === true) return 'true'
    if (value === false) return 'false'
    return '-'
  }
  if (value === true) return '是'
  if (value === false) return '否'
  return '任意'
}

export function formatJudgmentDisplay(
  value: DmnJudgmentOutput,
  showFeel: boolean
): string {
  return showFeel ? `"${value}"` : value
}

export function formatTemplateDisplay(
  templateId: string | null,
  showFeel: boolean
): string {
  if (showFeel) {
    return templateId ? `"${templateId}"` : 'null'
  }
  if (!templateId) return '无（转人工）'
  const tpl = VALID_VOUCHER_TEMPLATE_MAP[templateId]
  return tpl ? `${templateId}` : `${templateId}（未登记）`
}

export function getTemplateLabel(templateId: string | null): string {
  if (!templateId) return '无处理模板（暂不制证）'
  const tpl = VALID_VOUCHER_TEMPLATE_MAP[templateId]
  return tpl ? `${tpl.name} (${tpl.ruleCode})` : `${templateId}（未知模板）`
}

/**
 * Pure DMN Decision Table evaluation engine.
 * Supports FIRST hit policy, Boolean / wildcard '-' inputs, and constant outputs.
 * Returns "待核实" with explicit missingFields if any input is missing/invalid.
 */
export function evaluateDecision(
  decision: {
    id: string
    version: string
    rules: DmnRuleRow[]
    inputColumns?: DmnInputColumn[]
  },
  facts: DmnFactsInput
): DmnEvaluationResult {
  const columns = decision.inputColumns ?? DMN_INPUT_COLUMNS
  const evaluatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19)
  const missingFields: string[] = []
  const factsSnapshot: Record<DmnInputKey, boolean | null> = {
    evidenceOk: null,
    originMatched: null,
    normalAllowed: null,
    suspenseApproved: null,
  }

  for (const col of columns) {
    const raw = facts[col.key]
    if (typeof raw !== 'boolean') {
      const reasonTag =
        raw === undefined || raw === null
          ? '缺失'
          : `非法类型(${typeof raw})`
      missingFields.push(`${col.label} (${col.key}: ${reasonTag})`)
      factsSnapshot[col.key] = null
    } else {
      factsSnapshot[col.key] = raw
    }
  }

  if (missingFields.length > 0) {
    return {
      decisionId: decision.id,
      version: decision.version,
      matched: false,
      matchedRuleId: null,
      matchedRuleIndex: null,
      judgment: '待核实',
      templateId: null,
      reason: `输入缺失或类型非法（未知结果不可充当 false），执行前拦截转待核实`,
      missingFields,
      otherMatchingRuleIds: [],
      factsSnapshot,
      evaluatedAt,
    }
  }

  const enabledRules = decision.rules.filter((r) => r.enabled)
  if (!decision.version || enabledRules.length === 0) {
    return {
      decisionId: decision.id,
      version: decision.version || 'N/A',
      matched: false,
      matchedRuleId: null,
      matchedRuleIndex: null,
      judgment: '待核实',
      templateId: null,
      reason: '无法选定有效决策版本或当前无启用规则，转待核实',
      missingFields: [],
      otherMatchingRuleIds: [],
      factsSnapshot,
      evaluatedAt,
    }
  }

  const matchingRules: { rule: DmnRuleRow; index: number }[] = []

  for (let i = 0; i < decision.rules.length; i++) {
    const rule = decision.rules[i]
    if (!rule.enabled) continue

    const isMatch = columns.every((col) => {
      const cell = rule.inputs[col.key]
      if (cell === '-') return true
      return cell === factsSnapshot[col.key]
    })

    if (isMatch) {
      matchingRules.push({ rule, index: i })
    }
  }

  if (matchingRules.length === 0) {
    return {
      decisionId: decision.id,
      version: decision.version,
      matched: false,
      matchedRuleId: null,
      matchedRuleIndex: null,
      judgment: '待核实',
      templateId: null,
      reason: '未命中任何启用规则，按安全边界转待核实',
      missingFields: [],
      otherMatchingRuleIds: [],
      factsSnapshot,
      evaluatedAt,
    }
  }

  const winner = matchingRules[0]
  return {
    decisionId: decision.id,
    version: decision.version,
    matched: true,
    matchedRuleId: winner.rule.id,
    matchedRuleIndex: winner.index,
    judgment: winner.rule.outputs.judgment,
    templateId: winner.rule.outputs.templateId,
    reason: winner.rule.annotation,
    detailNote: winner.rule.detailNote,
    missingFields: [],
    otherMatchingRuleIds: matchingRules.slice(1).map((m) => m.rule.id),
    factsSnapshot,
    evaluatedAt,
  }
}

function isAllWildcard(rule: DmnRuleRow): boolean {
  return DMN_INPUT_COLUMNS.every((col) => rule.inputs[col.key] === '-')
}

function inputsEqual(a: DmnRuleRow, b: DmnRuleRow): boolean {
  return DMN_INPUT_COLUMNS.every((col) => a.inputs[col.key] === b.inputs[col.key])
}

/** Returns true if rule `a` covers every input combination that rule `b` matches */
function ruleSubsumes(a: DmnRuleRow, b: DmnRuleRow): boolean {
  return DMN_INPUT_COLUMNS.every(
    (col) => a.inputs[col.key] === '-' || a.inputs[col.key] === b.inputs[col.key]
  )
}

/** Returns true if there exists at least one input tuple matching both `a` and `b` */
function rulesOverlap(a: DmnRuleRow, b: DmnRuleRow): boolean {
  return DMN_INPUT_COLUMNS.every(
    (col) =>
      a.inputs[col.key] === '-' ||
      b.inputs[col.key] === '-' ||
      a.inputs[col.key] === b.inputs[col.key]
  )
}

/**
 * Static validation for DMN decision tables under FIRST hit policy.
 * - Errors block publishing: duplicate rows, unreachable rules, misplaced fallback, invalid template IDs.
 * - Warnings inform without blocking: FIRST overlapping non-fallback rows, missing fallback.
 */
export function validateDecisionTable(
  rules: DmnRuleRow[],
  validTemplateIds: Set<string> = new Set(Object.keys(VALID_VOUCHER_TEMPLATE_MAP)),
  effectiveRange?: {
    effectiveFrom: string
    publishedEffectiveFrom?: string
  }
): DmnValidationIssue[] {
  const issues: DmnValidationIssue[] = []
  const enabledRules = rules.filter((r) => r.enabled)

  // 1. Effective date range check
  if (
    effectiveRange?.effectiveFrom &&
    effectiveRange.publishedEffectiveFrom &&
    effectiveRange.effectiveFrom < effectiveRange.publishedEffectiveFrom
  ) {
    issues.push({
      id: 'effective-range-conflict',
      severity: 'error',
      code: 'effective_range_conflict',
      message: `草稿生效日期 (${effectiveRange.effectiveFrom}) 早于当前已发布版本生效日 (${effectiveRange.publishedEffectiveFrom})，存在生效区间冲突`,
    })
  }

  // 2. Fallback position check
  const lastEnabled = enabledRules[enabledRules.length - 1]
  if (!lastEnabled || !isAllWildcard(lastEnabled)) {
    issues.push({
      id: 'fallback-missing',
      severity: 'warning',
      code: 'fallback_position',
      message: '建议在末行保留全通配（任意）兜底规则并保持启用，避免未命中情形',
    })
  }

  enabledRules.forEach((rule, idx) => {
    const isLast = idx === enabledRules.length - 1
    if (isAllWildcard(rule) && !isLast) {
      issues.push({
        id: `fallback-pos-${rule.id}`,
        severity: 'error',
        code: 'fallback_position',
        ruleId: rule.id,
        message: `兜底规则 ${rule.id}（全任意条件）必须位于末行，否则后续规则全部不可达`,
      })
    }

    // 3. Template validity check
    if (
      rule.outputs.judgment === '正常制证' ||
      rule.outputs.judgment === '差异制证'
    ) {
      if (!rule.outputs.templateId) {
        issues.push({
          id: `tpl-missing-${rule.id}`,
          severity: 'error',
          code: 'invalid_template',
          ruleId: rule.id,
          message: `规则 ${rule.id} 输出为「${rule.outputs.judgment}」，必须指定有效的制证规则模板 ID`,
        })
      } else if (!validTemplateIds.has(rule.outputs.templateId)) {
        issues.push({
          id: `tpl-invalid-${rule.id}`,
          severity: 'error',
          code: 'invalid_template',
          ruleId: rule.id,
          message: `规则 ${rule.id} 引用的处理模板 "${rule.outputs.templateId}" 不在制证规则配置中`,
        })
      }
    } else if (rule.outputs.judgment === '待核实' && rule.outputs.templateId) {
      issues.push({
        id: `tpl-unneeded-${rule.id}`,
        severity: 'warning',
        code: 'invalid_template',
        ruleId: rule.id,
        message: `规则 ${rule.id} 输出为「待核实」，建议将处理模板置为 null（暂不制证）`,
      })
    }

    // 4. Duplicate / Unreachable / Overlap checks against earlier enabled rules
    for (let prevIdx = 0; prevIdx < idx; prevIdx++) {
      const prev = enabledRules[prevIdx]
      if (inputsEqual(prev, rule)) {
        issues.push({
          id: `dup-${prev.id}-${rule.id}`,
          severity: 'error',
          code: 'duplicate_rule',
          ruleId: rule.id,
          message: `规则 ${rule.id} 与上方规则 ${prev.id} 输入条件完全重复`,
        })
        break
      }

      if (ruleSubsumes(prev, rule)) {
        issues.push({
          id: `unreach-${prev.id}-${rule.id}`,
          severity: 'error',
          code: 'unreachable_rule',
          ruleId: rule.id,
          message: `规则 ${rule.id} 被上方规则 ${prev.id} 完全覆盖，永远不可达`,
        })
        break
      }

      // FIRST allows overlap: warn only for non-fallback rows (never error on expected fallback R4)
      if (!rule.isFallback && !isAllWildcard(rule) && rulesOverlap(prev, rule)) {
        issues.push({
          id: `overlap-${prev.id}-${rule.id}`,
          severity: 'warning',
          code: 'overlap_covered',
          ruleId: rule.id,
          message: `FIRST 重叠提示：规则 ${rule.id} 与上方 ${prev.id} 存在交叉条件，重合部分将优先命中 ${prev.id}`,
        })
      }
    }
  })

  return issues
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Exports a DMN decision version snapshot to a standard DMN 1.3 XML string
 * compatible with dmn-js / Camunda Modeler.
 */
export function exportDecisionToDmnXml(
  decision: DmnDecisionItem,
  snapshot: DmnDecisionVersionSnapshot
): string {
  const inputsXml = decision.inputColumns
    .map(
      (col, idx) => `      <input id="Input_${idx + 1}" label="${escapeXml(col.label)}">
        <inputExpression id="InputExpression_${idx + 1}" typeRef="boolean">
          <text>${escapeXml(col.key)}</text>
        </inputExpression>
      </input>`
    )
    .join('\n')

  const rulesXml = snapshot.rules
    .filter((r) => r.enabled)
    .map((rule) => {
      const inputEntries = decision.inputColumns
        .map((col, idx) => {
          const val = rule.inputs[col.key]
          const feelText = val === '-' ? '' : String(val)
          return `        <inputEntry id="UnaryTests_${rule.id}_${idx + 1}">
          <text>${feelText}</text>
        </inputEntry>`
        })
        .join('\n')

      const judgmentFeel = `"${escapeXml(rule.outputs.judgment)}"`
      const tplFeel = rule.outputs.templateId
        ? `"${escapeXml(rule.outputs.templateId)}"`
        : 'null'

      return `      <rule id="DecisionRule_${escapeXml(rule.id)}">
        <description>${escapeXml(rule.annotation)}</description>
${inputEntries}
        <outputEntry id="LiteralExpression_${rule.id}_1">
          <text>${judgmentFeel}</text>
        </outputEntry>
        <outputEntry id="LiteralExpression_${rule.id}_2">
          <text>${tplFeel}</text>
        </outputEntry>
      </rule>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/"
  id="Definitions_${escapeXml(decision.id)}"
  name="${escapeXml(decision.name)} (${escapeXml(snapshot.version)})"
  namespace="http://bestier.finance.demo/dmn">
  <decision id="${escapeXml(decision.id)}" name="${escapeXml(decision.name)}">
    <decisionTable id="DecisionTable_${escapeXml(decision.id)}" hitPolicy="${decision.hitPolicy}">
${inputsXml}
      <output id="Output_1" label="制证判断" name="judgment" typeRef="string" />
      <output id="Output_2" label="处理模板" name="templateId" typeRef="string" />
${rulesXml}
    </decisionTable>
  </decision>
</definitions>
`
}
