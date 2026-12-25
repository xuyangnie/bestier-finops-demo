import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Code2,
  CopyPlus,
  Download,
  FlaskConical,
  History,
  Info,
  Lock,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Power,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  DMN_INPUT_COLUMNS,
  DMN_JUDGMENT_OPTIONS,
  INITIAL_DMN_DECISIONS,
  PRESET_REFUND_CASES,
  VALID_VOUCHER_TEMPLATE_MAP,
  evaluateDecision,
  exportDecisionToDmnXml,
  formatCellDisplay,
  formatJudgmentDisplay,
  formatTemplateDisplay,
  getTemplateLabel,
  validateDecisionTable,
  type DmnBooleanCell,
  type DmnDecisionItem,
  type DmnDecisionVersionSnapshot,
  type DmnEvaluationResult,
  type DmnInputKey,
  type DmnJudgmentOutput,
  type DmnRuleRow,
} from '../dmn-decisions-data'
import { INITIAL_VOUCHER_RULES } from '../voucher-rules-data'

function getJudgmentBadgeClass(judgment: DmnJudgmentOutput): string {
  switch (judgment) {
    case '正常制证':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '差异制证':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '待核实':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
  }
}

function getCellBadgeClass(value: DmnBooleanCell): string {
  if (value === true) {
    return 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300'
  }
  if (value === false) {
    return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
  }
  return 'border-border bg-muted/40 text-muted-foreground'
}

function cycleBooleanCell(current: DmnBooleanCell): DmnBooleanCell {
  if (current === true) return false
  if (current === false) return '-'
  return true
}

function incrementMinorVersion(version: string): string {
  const match = /^v(\d+)\.(\d+)/.exec(version)
  if (!match) return `${version}.1`
  return `v${match[1]}.${Number(match[2]) + 1}`
}

type SimFactValue = boolean | null

export function DecisionsTab() {
  const [decisions, setDecisions] = useState<DmnDecisionItem[]>(
    INITIAL_DMN_DECISIONS
  )
  const [selectedDecisionId, setSelectedDecisionId] = useState<string>(
    INITIAL_DMN_DECISIONS[0].id
  )
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeVersionKey, setActiveVersionKey] = useState<string>('published')
  const [showFeel, setShowFeel] = useState(false)

  // Row detail side sheet
  const [inspectedRuleId, setInspectedRuleId] = useState<string | null>(null)

  // Publish review sheet
  const [publishOpen, setPublishOpen] = useState(false)
  const [publishEffectiveFrom, setPublishEffectiveFrom] =
    useState('2026-02-20')
  const [publishChangeLog, setPublishChangeLog] = useState(
    '经试算验证后发布新版本，历史单据重放保持原版本快照。'
  )

  // Simulation 75vw drawer state (shared live with edited draft & published)
  const [simOpen, setSimOpen] = useState(false)
  const [selectedCaseCode, setSelectedCaseCode] = useState<'REF-A' | 'REF-B'>(
    'REF-B'
  )
  const [simFacts, setSimFacts] = useState<Record<DmnInputKey, SimFactValue>>({
    ...PRESET_REFUND_CASES[1].facts,
  })
  const [simScenarioLabel, setSimScenarioLabel] = useState<string>(
    'REF-B 默认：已核实扣款且获批暂挂'
  )

  const selectedDecision = useMemo(
    () =>
      decisions.find((d) => d.id === selectedDecisionId) ?? decisions[0],
    [decisions, selectedDecisionId]
  )

  // Resolve currently displayed version snapshot
  const activeSnapshot: DmnDecisionVersionSnapshot = useMemo(() => {
    if (activeVersionKey === 'draft' && selectedDecision.draftVersion) {
      return selectedDecision.draftVersion
    }
    if (activeVersionKey.startsWith('history:')) {
      const ver = activeVersionKey.replace('history:', '')
      const found = selectedDecision.historyVersions.find(
        (h) => h.version === ver
      )
      if (found) return found
    }
    return selectedDecision.publishedVersion
  }, [activeVersionKey, selectedDecision])

  const isEditingDraft =
    !selectedDecision.isPlaceholder &&
    activeSnapshot.status === 'draft' &&
    Boolean(selectedDecision.draftVersion)

  // Static validation for active snapshot (live in draft mode)
  const validationIssues = useMemo(() => {
    if (selectedDecision.isPlaceholder) return []
    return validateDecisionTable(
      activeSnapshot.rules,
      new Set(Object.keys(VALID_VOUCHER_TEMPLATE_MAP)),
      isEditingDraft
        ? {
            effectiveFrom: activeSnapshot.effectiveFrom,
            publishedEffectiveFrom:
              selectedDecision.publishedVersion.effectiveFrom,
          }
        : undefined
    )
  }, [activeSnapshot, isEditingDraft, selectedDecision])

  const errorIssues = useMemo(
    () => validationIssues.filter((i) => i.severity === 'error'),
    [validationIssues]
  )
  const warningIssues = useMemo(
    () => validationIssues.filter((i) => i.severity === 'warning'),
    [validationIssues]
  )

  // Live evaluation results for simulation drawer & main table hit indicator
  const publishedSimResult: DmnEvaluationResult = useMemo(
    () =>
      evaluateDecision(
        {
          id: selectedDecision.id,
          version: selectedDecision.publishedVersion.version,
          rules: selectedDecision.publishedVersion.rules,
          inputColumns: selectedDecision.inputColumns,
        },
        simFacts
      ),
    [selectedDecision, simFacts]
  )

  const draftSimResult: DmnEvaluationResult | null = useMemo(() => {
    if (!selectedDecision.draftVersion) return null
    return evaluateDecision(
      {
        id: selectedDecision.id,
        version: selectedDecision.draftVersion.version,
        rules: selectedDecision.draftVersion.rules,
        inputColumns: selectedDecision.inputColumns,
      },
      simFacts
    )
  }, [selectedDecision, simFacts])

  // Refund batch impact preview (REF-A $40 + REF-B $40)
  const batchImpact = useMemo(() => {
    const refAFacts =
      selectedCaseCode === 'REF-A'
        ? simFacts
        : PRESET_REFUND_CASES[0].facts
    const refBFacts =
      selectedCaseCode === 'REF-B'
        ? simFacts
        : PRESET_REFUND_CASES[1].facts

    const batchItems = [
      {
        code: 'REF-A' as const,
        orderNo: 'AMZ-001',
        amountUsd: 40,
        facts: refAFacts,
      },
      {
        code: 'REF-B' as const,
        orderNo: null,
        amountUsd: 40,
        facts: refBFacts,
      },
    ]

    const evalForSnapshot = (snap: DmnDecisionVersionSnapshot) => {
      const itemResults = batchItems.map((item) => ({
        ...item,
        result: evaluateDecision(
          {
            id: selectedDecision.id,
            version: snap.version,
            rules: snap.rules,
            inputColumns: selectedDecision.inputColumns,
          },
          item.facts
        ),
      }))
      const eligibleCount = itemResults.filter(
        (r) =>
          r.result.judgment === '正常制证' ||
          r.result.judgment === '差异制证'
      ).length
      const eligibleUsd = itemResults.reduce(
        (sum, r) =>
          r.result.judgment === '正常制证' || r.result.judgment === '差异制证'
            ? sum + r.amountUsd
            : sum,
        0
      )
      return {
        version: snap.version,
        total: itemResults.length,
        eligibleCount,
        pendingCount: itemResults.length - eligibleCount,
        eligibleUsd,
        itemResults,
      }
    }

    return {
      published: evalForSnapshot(selectedDecision.publishedVersion),
      draft: selectedDecision.draftVersion
        ? evalForSnapshot(selectedDecision.draftVersion)
        : null,
    }
  }, [selectedCaseCode, selectedDecision, simFacts])

  // Mutate draft rules helper
  const updateDraftRules = (updater: (rules: DmnRuleRow[]) => DmnRuleRow[]) => {
    setDecisions((prev) =>
      prev.map((d) => {
        if (d.id !== selectedDecision.id || !d.draftVersion) return d
        return {
          ...d,
          draftVersion: {
            ...d.draftVersion,
            rules: updater(d.draftVersion.rules),
          },
        }
      })
    )
  }

  const handleSelectDecision = (id: string) => {
    setSelectedDecisionId(id)
    setActiveVersionKey('published')
    setInspectedRuleId(null)
  }

  const handleCopyToDraft = () => {
    if (selectedDecision.isPlaceholder) return
    if (selectedDecision.draftVersion) {
      setActiveVersionKey('draft')
      toast.info(`已切换到现有草稿 ${selectedDecision.draftVersion.version}`)
      return
    }
    const nextVer = `${incrementMinorVersion(selectedDecision.publishedVersion.version)}-draft`
    const clonedRules: DmnRuleRow[] =
      selectedDecision.publishedVersion.rules.map((r) => ({
        ...r,
        inputs: { ...r.inputs },
        outputs: { ...r.outputs },
      }))

    const newDraft: DmnDecisionVersionSnapshot = {
      version: nextVer,
      status: 'draft',
      effectiveFrom: '2026-02-20',
      effectiveTo: null,
      changeLog: `基于 ${selectedDecision.publishedVersion.version} 复制的编辑草稿`,
      rules: clonedRules,
    }

    setDecisions((prev) =>
      prev.map((d) =>
        d.id === selectedDecision.id ? { ...d, draftVersion: newDraft } : d
      )
    )
    setActiveVersionKey('draft')
    toast.success(`已复制为草稿 ${nextVer}`, {
      description: '草稿支持增删行、调序、停用规则与实时试算对比，不影响已发布版本。',
    })
  }

  const handleDiscardDraft = () => {
    if (!selectedDecision.draftVersion) return
    setDecisions((prev) =>
      prev.map((d) =>
        d.id === selectedDecision.id ? { ...d, draftVersion: null } : d
      )
    )
    setActiveVersionKey('published')
    toast.info('已放弃草稿，返回已发布版本')
  }

  const handleAddRuleRow = () => {
    if (!isEditingDraft) return
    updateDraftRules((rules) => {
      const existingNums = rules
        .map((r) => Number(r.id.replace(/\D/g, '')))
        .filter((n) => !Number.isNaN(n))
      const nextNum = (existingNums.length > 0 ? Math.max(...existingNums) : 0) + 1
      const newRule: DmnRuleRow = {
        id: `R${nextNum}`,
        inputs: {
          evidenceOk: true,
          originMatched: false,
          normalAllowed: false,
          suspenseApproved: false,
        },
        outputs: {
          judgment: '待核实',
          templateId: null,
        },
        annotation: '新增例外规则（请完善条件与说明）',
        detailNote: '草稿新增规则，发布前需通过静态校验与试算验证。',
        enabled: true,
      }
      const fallbackIdx = rules.findIndex((r) => r.isFallback)
      if (fallbackIdx >= 0) {
        const next = [...rules]
        next.splice(fallbackIdx, 0, newRule)
        return next
      }
      return [...rules, newRule]
    })
  }

  const handleMoveRule = (index: number, direction: -1 | 1) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) => {
      const targetIdx = index + direction
      if (targetIdx < 0 || targetIdx >= rules.length) return rules
      if (rules[index].isFallback || rules[targetIdx].isFallback) return rules
      const next = [...rules]
      const [moved] = next.splice(index, 1)
      next.splice(targetIdx, 0, moved)
      return next
    })
  }

  const handleToggleRuleEnabled = (ruleId: string) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) =>
      rules.map((r) => {
        if (r.id !== ruleId) return r
        if (r.isFallback) return r
        return { ...r, enabled: !r.enabled }
      })
    )
  }

  const handleDeleteRule = (ruleId: string) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) =>
      rules.filter((r) => !(r.id === ruleId && !r.isFallback))
    )
    if (inspectedRuleId === ruleId) setInspectedRuleId(null)
  }

  const handleCellClick = (ruleId: string, colKey: DmnInputKey) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) =>
      rules.map((r) => {
        if (r.id !== ruleId || r.isFallback) return r
        return {
          ...r,
          inputs: {
            ...r.inputs,
            [colKey]: cycleBooleanCell(r.inputs[colKey]),
          },
        }
      })
    )
  }

  const handleOutputJudgmentChange = (
    ruleId: string,
    judgment: DmnJudgmentOutput
  ) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) =>
      rules.map((r) => {
        if (r.id !== ruleId) return r
        const nextTemplate =
          judgment === '待核实'
            ? null
            : (r.outputs.templateId ??
              (judgment === '正常制证'
                ? 'vr-amz-ref-normal'
                : 'vr-amz-ref-suspense'))
        return {
          ...r,
          outputs: {
            judgment,
            templateId: nextTemplate,
          },
        }
      })
    )
  }

  const handleOutputTemplateChange = (ruleId: string, value: string) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) =>
      rules.map((r) =>
        r.id === ruleId
          ? {
              ...r,
              outputs: {
                ...r.outputs,
                templateId: value === '__NONE__' ? null : value,
              },
            }
          : r
      )
    )
  }

  const handleAnnotationChange = (ruleId: string, annotation: string) => {
    if (!isEditingDraft) return
    updateDraftRules((rules) =>
      rules.map((r) => (r.id === ruleId ? { ...r, annotation } : r))
    )
  }

  const handleConfirmPublish = () => {
    if (!selectedDecision.draftVersion) return
    if (errorIssues.length > 0) {
      toast.error('存在阻断性校验错误，请修复后再发布')
      return
    }
    const newVersionNo = incrementMinorVersion(
      selectedDecision.publishedVersion.version
    )
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16)
    const archivedPrev: DmnDecisionVersionSnapshot = {
      ...selectedDecision.publishedVersion,
      status: 'archived',
      effectiveTo: publishEffectiveFrom,
    }
    const newPublished: DmnDecisionVersionSnapshot = {
      ...selectedDecision.draftVersion,
      version: newVersionNo,
      status: 'published',
      effectiveFrom: publishEffectiveFrom,
      effectiveTo: null,
      publishedAt: nowStr,
      approvedBy: '财务复核 · 林敏（模拟）',
      changeLog: publishChangeLog.trim() || '发布新版本',
    }

    setDecisions((prev) =>
      prev.map((d) =>
        d.id === selectedDecision.id
          ? {
              ...d,
              publishedVersion: newPublished,
              historyVersions: [archivedPrev, ...d.historyVersions],
              draftVersion: null,
            }
          : d
      )
    )
    setActiveVersionKey('published')
    setPublishOpen(false)
    toast.success(`已发布 ${newVersionNo}（模拟财务复核通过）`, {
      description: `原版本 ${archivedPrev.version} 已归档为历史快照；已入账凭证不受影响。`,
    })
  }

  const handleExportDmnXml = () => {
    if (selectedDecision.isPlaceholder) {
      toast.info('当前为规划占位项，暂无可导出的 DMN 规则')
      return
    }
    const xml = exportDecisionToDmnXml(selectedDecision, activeSnapshot)
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${selectedDecision.id}-${activeSnapshot.version}.dmn`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success(
      `已导出 ${selectedDecision.id}-${activeSnapshot.version}.dmn`,
      {
        description:
          '符合 DMN 1.3 XML 规范（模拟导出），可在 dmn-js 或 Camunda Modeler 中重新打开。',
      }
    )
  }

  const applyPresetScenario = (
    code: 'REF-A' | 'REF-B',
    facts: Record<DmnInputKey, SimFactValue>,
    label: string
  ) => {
    setSelectedCaseCode(code)
    setSimFacts({ ...facts })
    setSimScenarioLabel(label)
  }

  const inspectedRule = useMemo(
    () =>
      activeSnapshot.rules.find((r) => r.id === inspectedRuleId) ?? null,
    [activeSnapshot.rules, inspectedRuleId]
  )

  const currentHitRuleId =
    activeSnapshot.status === 'draft'
      ? draftSimResult?.matchedRuleId ?? null
      : activeSnapshot.version === selectedDecision.publishedVersion.version
        ? publishedSimResult.matchedRuleId
        : null

  return (
    <TooltipProvider delayDuration={150}>
      <div className='flex min-h-[600px] gap-4'>
        {/* Left Collapsible Decision List */}
        <aside
          className={`shrink-0 transition-all duration-200 ${
            sidebarCollapsed ? 'w-12' : 'w-64'
          }`}
        >
          <div className='flex h-full flex-col rounded-lg border bg-card'>
            <div className='flex items-center justify-between border-b px-3 py-2.5'>
              {!sidebarCollapsed && (
                <span className='text-xs font-semibold tracking-wide text-muted-foreground'>
                  决策列表 ({decisions.length})
                </span>
              )}
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='h-7 w-7'
                aria-label={sidebarCollapsed ? '展开决策列表' : '收起决策列表'}
                onClick={() => setSidebarCollapsed((v) => !v)}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className='h-4 w-4' />
                ) : (
                  <PanelLeftClose className='h-4 w-4' />
                )}
              </Button>
            </div>

            {!sidebarCollapsed && (
              <div className='flex-1 space-y-1 p-2'>
                {decisions.map((item) => {
                  const isActive = item.id === selectedDecision.id
                  return (
                    <button
                      key={item.id}
                      type='button'
                      onClick={() => handleSelectDecision(item.id)}
                      className={`w-full rounded-md px-2.5 py-2 text-left transition-colors ${
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'hover:bg-muted/60'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-1.5'>
                        <span className='truncate text-xs font-medium'>
                          {item.name}
                        </span>
                        {item.isPlaceholder ? (
                          <Badge
                            variant='outline'
                            className='shrink-0 px-1.5 py-0 text-[10px] font-normal text-muted-foreground'
                          >
                            规划
                          </Badge>
                        ) : (
                          <Badge
                            variant='outline'
                            className='shrink-0 px-1.5 py-0 font-mono text-[10px] font-normal'
                          >
                            {item.publishedVersion.version}
                          </Badge>
                        )}
                      </div>
                      <div className='mt-1 flex items-center justify-between gap-1 text-[11px] text-muted-foreground'>
                        <span className='truncate'>{item.channelScope}</span>
                        {item.draftVersion && (
                          <span className='shrink-0 text-amber-600 dark:text-amber-400'>
                            含草稿
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right Main DMN Decision Table Workspace */}
        <section className='flex min-w-0 flex-1 flex-col gap-4'>
          {/* Streamlined Header: Name, Scope, Version, Simulate, More Actions */}
          <div className='flex flex-wrap items-start justify-between gap-3 rounded-lg border bg-card px-4 py-3.5'>
            <div className='min-w-0 space-y-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <h2 className='text-base font-semibold tracking-tight'>
                  {selectedDecision.name}
                </h2>
                <Badge
                  variant='outline'
                  className='font-mono text-[11px] font-normal text-muted-foreground'
                >
                  {selectedDecision.id}
                </Badge>
                {selectedDecision.isPlaceholder ? (
                  <Badge
                    variant='outline'
                    className='text-[11px] text-muted-foreground'
                  >
                    只读占位
                  </Badge>
                ) : activeSnapshot.status === 'draft' ? (
                  <Badge
                    variant='outline'
                    className='border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300'
                  >
                    草稿编辑中
                  </Badge>
                ) : activeSnapshot.status === 'archived' ? (
                  <Badge
                    variant='outline'
                    className='text-[11px] text-muted-foreground'
                  >
                    历史快照 · 只读
                  </Badge>
                ) : (
                  <Badge
                    variant='outline'
                    className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                  >
                    <Lock className='mr-1 h-3 w-3' />
                    已发布 · 只读
                  </Badge>
                )}
              </div>
              <p className='text-xs text-muted-foreground'>
                适用范围：{selectedDecision.entity} · {selectedDecision.ledgerBook}{' '}
                · {selectedDecision.channelScope} · {selectedDecision.bizScene}
                {!selectedDecision.isPlaceholder && (
                  <span>
                    {' '}
                    · 生效日 {activeSnapshot.effectiveFrom}
                    {activeSnapshot.approvedBy
                      ? ` · ${activeSnapshot.approvedBy}`
                      : ''}
                  </span>
                )}
              </p>
            </div>

            {!selectedDecision.isPlaceholder && (
              <div className='flex flex-wrap items-center gap-2'>
                {/* Version Selector */}
                <Select
                  value={activeVersionKey}
                  onValueChange={setActiveVersionKey}
                >
                  <SelectTrigger className='h-8 w-44 text-xs'>
                    <History className='mr-1.5 h-3.5 w-3.5 text-muted-foreground' />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='published'>
                      {selectedDecision.publishedVersion.version}（已发布）
                    </SelectItem>
                    {selectedDecision.draftVersion && (
                      <SelectItem value='draft'>
                        {selectedDecision.draftVersion.version}（草稿）
                      </SelectItem>
                    )}
                    {selectedDecision.historyVersions.map((h) => (
                      <SelectItem key={h.version} value={`history:${h.version}`}>
                        {h.version}（历史快照）
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Primary Action: Simulate */}
                <Button
                  type='button'
                  size='sm'
                  className='h-8 gap-1.5 text-xs'
                  onClick={() => setSimOpen(true)}
                >
                  <FlaskConical className='h-3.5 w-3.5' />
                  试算
                </Button>

                {/* More Actions Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type='button'
                      variant='outline'
                      size='icon'
                      className='h-8 w-8'
                      aria-label='更多操作'
                    >
                      <MoreHorizontal className='h-4 w-4' />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' className='w-52'>
                    <DropdownMenuItem onClick={handleCopyToDraft}>
                      <CopyPlus className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                      {selectedDecision.draftVersion
                        ? '切换到编辑草稿'
                        : '复制为草稿'}
                    </DropdownMenuItem>
                    {selectedDecision.draftVersion && (
                      <>
                        <DropdownMenuItem
                          onClick={() => {
                            setActiveVersionKey('draft')
                            setPublishOpen(true)
                          }}
                        >
                          <ShieldCheck className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          模拟财务复核并发布
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleDiscardDraft}>
                          <Trash2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          放弃当前草稿
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setShowFeel((v) => !v)}>
                      <Code2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                      {showFeel ? '切换为中文布尔值' : '显示 FEEL 表达式'}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleExportDmnXml}>
                      <Download className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                      导出 DMN 1.3 XML (模拟)
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>

          {/* Placeholder State for Future Decisions */}
          {selectedDecision.isPlaceholder ? (
            <div className='flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-6 py-16 text-center'>
              <Badge variant='outline' className='mb-3 text-xs'>
                未来扩展占位 · 只读
              </Badge>
              <h3 className='text-base font-semibold'>
                {selectedDecision.name}
              </h3>
              <p className='mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground'>
                {selectedDecision.placeholderNote}
              </p>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='mt-5 text-xs'
                onClick={() => handleSelectDecision('refund_voucher_eligibility')}
              >
                返回「Amazon US · 退款制证判断」
              </Button>
            </div>
          ) : (
            <>
              {/* Compact Draft / Display Toolbar */}
              <div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
                <div className='flex flex-wrap items-center gap-3'>
                  <div className='flex items-center gap-2'>
                    <Switch
                      id='dmn-feel-toggle'
                      checked={showFeel}
                      onCheckedChange={setShowFeel}
                    />
                    <Label
                      htmlFor='dmn-feel-toggle'
                      className='cursor-pointer text-xs text-muted-foreground'
                    >
                      FEEL 表达式模式
                    </Label>
                  </div>

                  {isEditingDraft ? (
                    <span className='text-amber-700 dark:text-amber-300'>
                      点击蓝色输入单元格可循环切换「是 / 否 / 任意」；R4 为固定末行兜底
                    </span>
                  ) : (
                    <span className='text-muted-foreground'>
                      已发布版本只读；如需调整规则请点击右上角「··· → 复制为草稿」
                    </span>
                  )}
                </div>

                {isEditingDraft && (
                  <div className='flex items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='h-7 gap-1 text-xs'
                      onClick={handleAddRuleRow}
                    >
                      <Plus className='h-3.5 w-3.5' />
                      新增规则行
                    </Button>
                    <Button
                      type='button'
                      size='sm'
                      className='h-7 gap-1 text-xs'
                      disabled={errorIssues.length > 0}
                      onClick={() => setPublishOpen(true)}
                    >
                      <ShieldCheck className='h-3.5 w-3.5' />
                      复核并发布
                    </Button>
                  </div>
                )}
              </div>

              {/* DMN Decision Table */}
              <div className='overflow-x-auto rounded-lg border bg-card'>
                <Table className='w-full border-collapse'>
                  <TableHeader className='sticky top-0 z-20 bg-card'>
                    {/* Row 1: Zone Group Header (Not color-only: explicit labels + tint) */}
                    <TableRow className='border-b'>
                      <TableHead
                        rowSpan={2}
                        className='sticky left-0 z-30 w-20 border-r bg-muted/60 px-2 align-middle'
                      >
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className='flex cursor-help flex-col gap-0.5'>
                              <span className='font-mono text-xs font-bold text-foreground'>
                                F
                              </span>
                              <span className='text-[10px] font-medium text-muted-foreground'>
                                按行首个命中
                              </span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className='max-w-xs text-xs'>
                            Hit Policy = FIRST：自上而下依次匹配已启用规则，命中首条即停止。允许非兜底规则重叠并提示覆盖关系。
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead
                        colSpan={4}
                        className='border-r bg-sky-50/90 py-1.5 text-center text-xs font-semibold text-sky-900 dark:bg-sky-950/50 dark:text-sky-200'
                      >
                        输入条件（Input · 4 项 Boolean）
                      </TableHead>
                      <TableHead
                        colSpan={2}
                        className='border-r bg-emerald-50/90 py-1.5 text-center text-xs font-semibold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                      >
                        输出结论（Output · 制证建议）
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className='min-w-[140px] bg-muted/30 px-2 align-middle text-xs font-semibold'
                      >
                        注释
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className='w-16 bg-muted/30 px-2 text-right align-middle text-xs font-semibold'
                      >
                        {isEditingDraft ? '操作' : '说明'}
                      </TableHead>
                    </TableRow>

                    {/* Row 2: Column Name + Type */}
                    <TableRow>
                      {selectedDecision.inputColumns.map((col) => (
                        <TableHead
                          key={col.key}
                          className='border-r bg-sky-50/50 py-2 dark:bg-sky-950/30'
                        >
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='cursor-help space-y-0.5'>
                                <div className='text-xs font-semibold text-foreground'>
                                  {col.label}
                                </div>
                                <div className='font-mono text-[10px] text-muted-foreground'>
                                  {col.key} · {col.typeName}
                                </div>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent className='max-w-xs text-xs'>
                              {col.description}
                            </TooltipContent>
                          </Tooltip>
                        </TableHead>
                      ))}
                      <TableHead className='border-r bg-emerald-50/50 py-2 dark:bg-emerald-950/30'>
                        <div className='space-y-0.5'>
                          <div className='text-xs font-semibold text-foreground'>
                            制证判断
                          </div>
                          <div className='font-mono text-[10px] text-muted-foreground'>
                            judgment · String
                          </div>
                        </div>
                      </TableHead>
                      <TableHead className='border-r bg-emerald-50/50 py-2 dark:bg-emerald-950/30'>
                        <div className='space-y-0.5'>
                          <div className='text-xs font-semibold text-foreground'>
                            处理模板
                          </div>
                          <div className='font-mono text-[10px] text-muted-foreground'>
                            templateId · String
                          </div>
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {activeSnapshot.rules.map((rule, idx) => {
                      const isHit = currentHitRuleId === rule.id && rule.enabled
                      const rowIssues = validationIssues.filter(
                        (i) => i.ruleId === rule.id
                      )
                      const hasRowError = rowIssues.some(
                        (i) => i.severity === 'error'
                      )

                      return (
                        <TableRow
                          key={rule.id}
                          className={`${
                            !rule.enabled ? 'opacity-45' : ''
                          } ${
                            isHit
                              ? 'bg-primary/5'
                              : hasRowError
                                ? 'bg-rose-500/5'
                                : ''
                          }`}
                        >
                          {/* Sticky Rule ID + Hit Marker */}
                          <TableCell className='sticky left-0 z-10 border-r bg-card font-mono text-xs font-semibold'>
                            <div className='flex items-center gap-1.5'>
                              <span>{rule.id}</span>
                              {rule.isFallback && (
                                <Badge
                                  variant='outline'
                                  className='px-1 py-0 text-[10px] font-normal text-muted-foreground'
                                >
                                  兜底
                                </Badge>
                              )}
                              {!rule.enabled && (
                                <Badge
                                  variant='outline'
                                  className='border-rose-500/30 px-1 py-0 text-[10px] font-normal text-rose-600'
                                >
                                  停用
                                </Badge>
                              )}
                              {isHit && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className='inline-flex h-2 w-2 rounded-full bg-primary' />
                                  </TooltipTrigger>
                                  <TooltipContent className='text-xs'>
                                    当前试算命中行（{selectedCaseCode}）
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </TableCell>

                          {/* 4 Input Boolean Cells */}
                          {selectedDecision.inputColumns.map((col) => {
                            const val = rule.inputs[col.key]
                            const text = formatCellDisplay(val, showFeel)
                            const editableCell =
                              isEditingDraft && !rule.isFallback
                            return (
                              <TableCell
                                key={col.key}
                                className='border-r bg-sky-50/20 text-center dark:bg-sky-950/10'
                              >
                                {editableCell ? (
                                  <button
                                    type='button'
                                    onClick={() =>
                                      handleCellClick(rule.id, col.key)
                                    }
                                    className={`inline-flex min-w-14 items-center justify-center rounded border px-2 py-1 text-xs font-medium transition-colors hover:ring-1 hover:ring-primary/50 ${
                                      showFeel ? 'font-mono' : ''
                                    } ${getCellBadgeClass(val)}`}
                                    title='点击切换：是 / 否 / 任意'
                                  >
                                    {text}
                                  </button>
                                ) : (
                                  <Badge
                                    variant='outline'
                                    className={`min-w-12 justify-center text-xs font-normal ${
                                      showFeel ? 'font-mono' : ''
                                    } ${getCellBadgeClass(val)}`}
                                  >
                                    {text}
                                  </Badge>
                                )}
                              </TableCell>
                            )
                          })}

                          {/* Output 1: Judgment */}
                          <TableCell className='border-r bg-emerald-50/20 dark:bg-emerald-950/10'>
                            {isEditingDraft ? (
                              <Select
                                value={rule.outputs.judgment}
                                onValueChange={(v) =>
                                  handleOutputJudgmentChange(
                                    rule.id,
                                    v as DmnJudgmentOutput
                                  )
                                }
                              >
                                <SelectTrigger className='h-7 w-28 text-xs'>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {DMN_JUDGMENT_OPTIONS.map((opt) => (
                                    <SelectItem key={opt} value={opt}>
                                      {opt}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge
                                variant='outline'
                                className={`text-xs ${
                                  showFeel ? 'font-mono' : ''
                                } ${getJudgmentBadgeClass(
                                  rule.outputs.judgment
                                )}`}
                              >
                                {formatJudgmentDisplay(
                                  rule.outputs.judgment,
                                  showFeel
                                )}
                              </Badge>
                            )}
                          </TableCell>

                          {/* Output 2: Template ID */}
                          <TableCell className='border-r bg-emerald-50/20 dark:bg-emerald-950/10'>
                            {isEditingDraft ? (
                              <Select
                                value={rule.outputs.templateId ?? '__NONE__'}
                                onValueChange={(v) =>
                                  handleOutputTemplateChange(rule.id, v)
                                }
                              >
                                <SelectTrigger className='h-7 w-44 font-mono text-xs'>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value='__NONE__'>
                                    null（无模板）
                                  </SelectItem>
                                  {INITIAL_VOUCHER_RULES.filter(
                                    (vr) => vr.ownerSystem === '业财平台制证'
                                  ).map((vr) => (
                                    <SelectItem key={vr.id} value={vr.id}>
                                      {vr.id} · {vr.bizScene}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className={`inline-block max-w-[180px] truncate text-xs ${
                                      rule.outputs.templateId
                                        ? 'font-mono text-foreground'
                                        : 'font-mono text-muted-foreground'
                                    }`}
                                  >
                                    {formatTemplateDisplay(
                                      rule.outputs.templateId,
                                      showFeel
                                    )}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className='max-w-xs text-xs'>
                                  {getTemplateLabel(rule.outputs.templateId)}
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TableCell>

                          {/* Annotation */}
                          <TableCell className='text-xs text-muted-foreground'>
                            {isEditingDraft ? (
                              <Input
                                value={rule.annotation}
                                onChange={(e) =>
                                  handleAnnotationChange(
                                    rule.id,
                                    e.target.value
                                  )
                                }
                                className='h-7 text-xs'
                              />
                            ) : (
                              <span>{rule.annotation}</span>
                            )}
                          </TableCell>

                          {/* Row Actions / Inspect */}
                          <TableCell className='text-right'>
                            <div className='flex items-center justify-end gap-0.5'>
                              {isEditingDraft && !rule.isFallback && (
                                <>
                                  <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon'
                                    className='h-7 w-7'
                                    title='上移'
                                    disabled={idx === 0}
                                    onClick={() => handleMoveRule(idx, -1)}
                                  >
                                    <ArrowUp className='h-3.5 w-3.5' />
                                  </Button>
                                  <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon'
                                    className='h-7 w-7'
                                    title='下移'
                                    disabled={
                                      idx >= activeSnapshot.rules.length - 2
                                    }
                                    onClick={() => handleMoveRule(idx, 1)}
                                  >
                                    <ArrowDown className='h-3.5 w-3.5' />
                                  </Button>
                                  <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon'
                                    className='h-7 w-7'
                                    title={rule.enabled ? '停用此行' : '启用此行'}
                                    onClick={() =>
                                      handleToggleRuleEnabled(rule.id)
                                    }
                                  >
                                    <Power
                                      className={`h-3.5 w-3.5 ${
                                        rule.enabled
                                          ? 'text-emerald-600'
                                          : 'text-rose-500'
                                      }`}
                                    />
                                  </Button>
                                  <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon'
                                    className='h-7 w-7 text-muted-foreground hover:text-destructive'
                                    title='删除此行'
                                    onClick={() => handleDeleteRule(rule.id)}
                                  >
                                    <Trash2 className='h-3.5 w-3.5' />
                                  </Button>
                                </>
                              )}
                              <Button
                                type='button'
                                variant='ghost'
                                size='icon'
                                className='h-7 w-7'
                                title='查看规则详述'
                                onClick={() => setInspectedRuleId(rule.id)}
                              >
                                <Info className='h-3.5 w-3.5 text-muted-foreground' />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Static Validation Panel */}
              <div className='rounded-lg border bg-card p-3.5 text-xs'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2 font-semibold'>
                    {errorIssues.length > 0 ? (
                      <>
                        <AlertCircle className='h-4 w-4 text-rose-600' />
                        <span className='text-rose-700 dark:text-rose-300'>
                          静态校验未通过：{errorIssues.length} 项错误，
                          {warningIssues.length} 项提示
                        </span>
                      </>
                    ) : warningIssues.length > 0 ? (
                      <>
                        <AlertTriangle className='h-4 w-4 text-amber-600' />
                        <span className='text-amber-700 dark:text-amber-300'>
                          静态校验通过（含 {warningIssues.length} 项 FIRST
                          重叠/覆盖提示，不阻断发布）
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className='h-4 w-4 text-emerald-600' />
                        <span className='text-emerald-700 dark:text-emerald-300'>
                          静态校验通过：无重复行、无不可达规则、兜底位置正确、引用模板均有效
                        </span>
                      </>
                    )}
                  </div>
                  <span className='text-muted-foreground'>
                    输出仅为制证建议，实际审核、期间与防重检查沿用凭证中心（Demo
                    政策示例，未经 Bestier 确认）
                  </span>
                </div>

                {validationIssues.length > 0 && (
                  <ul className='mt-2.5 space-y-1 border-t pt-2.5'>
                    {validationIssues.map((issue) => (
                      <li
                        key={issue.id}
                        className={`flex items-start gap-2 ${
                          issue.severity === 'error'
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        <span className='mt-0.5 shrink-0 font-mono text-[10px] uppercase'>
                          [{issue.severity === 'error' ? '错误' : '提示'}]
                        </span>
                        <span>{issue.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* 75vw Right-Side Simulation Drawer */}
      <Sheet open={simOpen} onOpenChange={setSimOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex flex-wrap items-center gap-2'>
              <Badge variant='outline' className='font-mono text-xs'>
                {selectedDecision.id}
              </Badge>
              <Badge
                variant='outline'
                className='border-sky-500/30 bg-sky-500/10 text-xs text-sky-700 dark:text-sky-300'
              >
                {selectedDecision.hitPolicyLabel}
              </Badge>
              {selectedDecision.draftVersion && (
                <Badge
                  variant='outline'
                  className='border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300'
                >
                  已开启草稿对比 ({selectedDecision.draftVersion.version})
                </Badge>
              )}
            </div>
            <SheetTitle className='mt-1 text-lg'>
              决策试算与批次影响评估 · {selectedDecision.name}
            </SheetTitle>
            <SheetDescription>
              基于当前实时决策表执行纯函数求值（试算不写入生产状态，不覆盖已入账凭证）
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-5'>
              {/* Preset Case & Quick Verification Scenarios */}
              <div className='space-y-2.5 rounded-lg border bg-muted/20 p-4'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <span className='text-xs font-semibold'>
                    预置样例与验收场景快捷切换
                  </span>
                  <span className='text-xs text-muted-foreground'>
                    当前：{simScenarioLabel}
                  </span>
                </div>
                <div className='flex flex-wrap gap-2'>
                  <Button
                    type='button'
                    size='sm'
                    variant={
                      selectedCaseCode === 'REF-A' &&
                      simFacts.evidenceOk === true &&
                      simFacts.originMatched === true
                        ? 'default'
                        : 'outline'
                    }
                    className='h-7 text-xs'
                    onClick={() =>
                      applyPresetScenario(
                        'REF-A',
                        PRESET_REFUND_CASES[0].facts,
                        'REF-A 默认：真、真、真、否 → 预期 R2 正常制证'
                      )
                    }
                  >
                    REF-A（真、真、真、否）
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant={
                      selectedCaseCode === 'REF-B' &&
                      simFacts.evidenceOk === true &&
                      simFacts.originMatched === false &&
                      simFacts.suspenseApproved === true
                        ? 'default'
                        : 'outline'
                    }
                    className='h-7 text-xs'
                    onClick={() =>
                      applyPresetScenario(
                        'REF-B',
                        PRESET_REFUND_CASES[1].facts,
                        'REF-B 默认：真、否、否、真 → 预期 R3 差异制证 (USD 40 待追踪)'
                      )
                    }
                  >
                    REF-B（真、否、否、真）
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    className='h-7 text-xs'
                    onClick={() =>
                      applyPresetScenario(
                        'REF-B',
                        {
                          evidenceOk: true,
                          originMatched: false,
                          normalAllowed: false,
                          suspenseApproved: false,
                        },
                        'REF-B 撤回暂挂批准（真、否、否、否）→ 预期 R4 待核实'
                      )
                    }
                  >
                    REF-B 撤回暂挂批准
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    className='h-7 text-xs'
                    onClick={() =>
                      applyPresetScenario(
                        'REF-B',
                        {
                          evidenceOk: false,
                          originMatched: false,
                          normalAllowed: false,
                          suspenseApproved: true,
                        },
                        'REF-B 仅退款申请、依据为否（否、否、否、真）→ 预期 R1 待核实'
                      )
                    }
                  >
                    REF-B 依据为否（误选批准）
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    className='h-7 text-xs'
                    onClick={() =>
                      applyPresetScenario(
                        'REF-B',
                        {
                          evidenceOk: true,
                          originMatched: null,
                          normalAllowed: false,
                          suspenseApproved: true,
                        },
                        '输入缺失测试（原单匹配未知）→ 执行前拦截转待核实'
                      )
                    }
                  >
                    缺项拦截测试
                  </Button>
                </div>
                <p className='text-[11px] text-muted-foreground'>
                  说明：REF-B（Amazon US 退款 $40）与跨系统单据关系图示例
                  REF-202602-104 为两笔不同退款，不合并计算。
                </p>
              </div>

              {/* 4 Boolean Input Editors */}
              <div className='space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <h3 className='text-sm font-semibold'>
                    输入事实参数（实时驱动求值引擎）
                  </h3>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    className='h-7 gap-1 text-xs text-muted-foreground'
                    onClick={() =>
                      applyPresetScenario(
                        'REF-B',
                        PRESET_REFUND_CASES[1].facts,
                        '已重置为 REF-B 默认输入'
                      )
                    }
                  >
                    <RotateCcw className='h-3 w-3' />
                    重置为 REF-B
                  </Button>
                </div>

                <div className='grid gap-3 sm:grid-cols-2'>
                  {DMN_INPUT_COLUMNS.map((col) => {
                    const currentVal = simFacts[col.key]
                    return (
                      <div
                        key={col.key}
                        className='flex items-center justify-between gap-3 rounded-lg border bg-card p-3'
                      >
                        <div className='min-w-0 space-y-0.5'>
                          <div className='flex items-center gap-1.5 text-xs font-semibold'>
                            <span>{col.label}</span>
                            <span className='font-mono text-[11px] font-normal text-muted-foreground'>
                              {col.key}
                            </span>
                          </div>
                          <p className='text-[11px] text-muted-foreground'>
                            {col.description}
                          </p>
                        </div>
                        <div className='flex shrink-0 items-center rounded-md border bg-muted/30 p-0.5'>
                          {(
                            [
                              { label: '是', value: true },
                              { label: '否', value: false },
                              { label: '缺失', value: null },
                            ] as const
                          ).map((opt) => (
                            <Button
                              key={String(opt.value)}
                              type='button'
                              size='sm'
                              variant={
                                currentVal === opt.value ? 'secondary' : 'ghost'
                              }
                              className='h-6 px-2 text-xs'
                              onClick={() => {
                                setSimFacts((prev) => ({
                                  ...prev,
                                  [col.key]: opt.value,
                                }))
                                setSimScenarioLabel('自定义试算输入')
                              }}
                            >
                              {opt.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Live Evaluation Comparison: Published vs Draft */}
              <div
                className={`grid gap-4 ${
                  draftSimResult ? 'lg:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                <EvaluationResultCard
                  title={`已发布版本 · ${selectedDecision.publishedVersion.version}`}
                  badgeLabel='生产生效'
                  result={publishedSimResult}
                  caseCode={selectedCaseCode}
                />
                {draftSimResult && selectedDecision.draftVersion && (
                  <EvaluationResultCard
                    title={`草稿版本 · ${selectedDecision.draftVersion.version}`}
                    badgeLabel='草稿预览'
                    isDraft
                    diffFromPublished={
                      draftSimResult.matchedRuleId !==
                        publishedSimResult.matchedRuleId ||
                      draftSimResult.judgment !== publishedSimResult.judgment
                    }
                    result={draftSimResult}
                    caseCode={selectedCaseCode}
                  />
                )}
              </div>

              {/* Diff Highlight Banner when Draft Changes Result */}
              {draftSimResult &&
                selectedDecision.draftVersion &&
                (draftSimResult.matchedRuleId !==
                  publishedSimResult.matchedRuleId ||
                  draftSimResult.judgment !== publishedSimResult.judgment) && (
                  <div className='flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200'>
                    <Sparkles className='mt-0.5 h-4 w-4 shrink-0' />
                    <div className='space-y-1'>
                      <div className='font-semibold'>
                        版本变更影响提示：原版本{' '}
                        {selectedDecision.publishedVersion.version} 仍命中{' '}
                        {publishedSimResult.matchedRuleId ?? '拦截'}（
                        {publishedSimResult.judgment}），草稿{' '}
                        {selectedDecision.draftVersion.version} 命中{' '}
                        {draftSimResult.matchedRuleId ?? '拦截'}（
                        {draftSimResult.judgment}）
                      </div>
                      <p className='opacity-90'>
                        历史已建凭证保留原执行版本快照不变；发布后仅对新到达或重新评估的单据生效。
                      </p>
                    </div>
                  </div>
                )}

              {/* Refund Batch Impact Table (2/2 vs 1/2) */}
              <div className='space-y-2.5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <h3 className='text-sm font-semibold'>
                    当前退款批次影响评估（REF-A $40 + REF-B $40）
                  </h3>
                  <div className='flex flex-wrap items-center gap-2 text-xs'>
                    <Badge variant='outline' className='tabular-nums'>
                      已发布可制证 {batchImpact.published.eligibleCount}/
                      {batchImpact.published.total}（$
                      {batchImpact.published.eligibleUsd}）
                    </Badge>
                    {batchImpact.draft && (
                      <Badge
                        variant='outline'
                        className='border-amber-500/40 bg-amber-500/10 text-amber-700 tabular-nums dark:text-amber-300'
                      >
                        草稿可制证 {batchImpact.draft.eligibleCount}/
                        {batchImpact.draft.total}（$
                        {batchImpact.draft.eligibleUsd}）
                      </Badge>
                    )}
                  </div>
                </div>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>退款流水号</TableHead>
                        <TableHead>原订单</TableHead>
                        <TableHead className='text-right'>金额</TableHead>
                        <TableHead>
                          已发布 ({selectedDecision.publishedVersion.version})
                        </TableHead>
                        {batchImpact.draft && (
                          <TableHead>
                            草稿 ({batchImpact.draft.version})
                          </TableHead>
                        )}
                        <TableHead>说明</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {batchImpact.published.itemResults.map((row, idx) => {
                        const draftRow = batchImpact.draft?.itemResults[idx]
                        const changed =
                          draftRow &&
                          (draftRow.result.judgment !== row.result.judgment ||
                            draftRow.result.matchedRuleId !==
                              row.result.matchedRuleId)
                        return (
                          <TableRow
                            key={row.code}
                            className={changed ? 'bg-amber-500/5' : undefined}
                          >
                            <TableCell className='font-mono text-xs font-medium'>
                              {row.code}
                              {row.code === selectedCaseCode && (
                                <Badge
                                  variant='secondary'
                                  className='ml-1.5 px-1 py-0 text-[10px]'
                                >
                                  当前试算
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className='font-mono text-xs text-muted-foreground'>
                              {row.orderNo ?? '未找到'}
                            </TableCell>
                            <TableCell className='text-right font-mono text-xs tabular-nums'>
                              ${row.amountUsd}.00
                            </TableCell>
                            <TableCell>
                              <div className='flex items-center gap-1.5'>
                                <span className='font-mono text-xs text-muted-foreground'>
                                  {row.result.matchedRuleId ?? '拦截'}
                                </span>
                                <Badge
                                  variant='outline'
                                  className={`text-[11px] ${getJudgmentBadgeClass(
                                    row.result.judgment
                                  )}`}
                                >
                                  {row.result.judgment}
                                </Badge>
                              </div>
                            </TableCell>
                            {draftRow && (
                              <TableCell>
                                <div className='flex items-center gap-1.5'>
                                  <span className='font-mono text-xs text-muted-foreground'>
                                    {draftRow.result.matchedRuleId ?? '拦截'}
                                  </span>
                                  <Badge
                                    variant='outline'
                                    className={`text-[11px] ${getJudgmentBadgeClass(
                                      draftRow.result.judgment
                                    )}`}
                                  >
                                    {draftRow.result.judgment}
                                  </Badge>
                                </div>
                              </TableCell>
                            )}
                            <TableCell className='text-xs text-muted-foreground'>
                              {draftRow
                                ? draftRow.result.reason
                                : row.result.reason}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full flex-wrap items-center justify-between gap-2'>
              <span className='text-xs text-muted-foreground'>
                如需对比停用 R3 效果，可先「复制为草稿」并停用 R3 后再次打开试算
              </span>
              <Button variant='outline' onClick={() => setSimOpen(false)}>
                关闭试算
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 75vw Rule Detail Side Sheet */}
      <Sheet
        open={Boolean(inspectedRule)}
        onOpenChange={(open) => {
          if (!open) setInspectedRuleId(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          {inspectedRule && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex items-center gap-2'>
                  <Badge variant='outline' className='font-mono'>
                    {inspectedRule.id}
                  </Badge>
                  <Badge
                    variant='outline'
                    className={getJudgmentBadgeClass(
                      inspectedRule.outputs.judgment
                    )}
                  >
                    {inspectedRule.outputs.judgment}
                  </Badge>
                  {inspectedRule.isFallback && (
                    <Badge variant='secondary' className='text-xs'>
                      固定末行兜底
                    </Badge>
                  )}
                </div>
                <SheetTitle className='mt-1 text-lg'>
                  规则详述 · {inspectedRule.annotation}
                </SheetTitle>
                <SheetDescription>
                  所属决策：{selectedDecision.name} ({activeSnapshot.version}) ·{' '}
                  {selectedDecision.hitPolicyLabel}
                </SheetDescription>
              </SheetHeader>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <div className='space-y-5'>
                  <div className='rounded-lg border bg-muted/20 p-4 text-sm leading-relaxed'>
                    <div className='mb-1.5 text-xs font-semibold text-muted-foreground'>
                      业务规则与核算边界说明
                    </div>
                    <p>{inspectedRule.detailNote}</p>
                  </div>

                  <div className='grid gap-3 sm:grid-cols-2'>
                    <div className='rounded-lg border bg-sky-50/40 p-4 dark:bg-sky-950/20'>
                      <div className='mb-2 text-xs font-semibold text-sky-900 dark:text-sky-200'>
                        输入条件（Input）
                      </div>
                      <dl className='space-y-2 text-xs'>
                        {selectedDecision.inputColumns.map((col) => (
                          <div
                            key={col.key}
                            className='flex items-center justify-between gap-2'
                          >
                            <dt className='text-muted-foreground'>
                              {col.label} ({col.key})
                            </dt>
                            <dd className='font-mono font-medium'>
                              {formatCellDisplay(
                                inspectedRule.inputs[col.key],
                                false
                              )}{' '}
                              / FEEL:{' '}
                              {formatCellDisplay(
                                inspectedRule.inputs[col.key],
                                true
                              )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className='rounded-lg border bg-emerald-50/40 p-4 dark:bg-emerald-950/20'>
                      <div className='mb-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200'>
                        输出结论（Output）
                      </div>
                      <dl className='space-y-2 text-xs'>
                        <div className='flex items-center justify-between gap-2'>
                          <dt className='text-muted-foreground'>制证判断</dt>
                          <dd className='font-medium'>
                            {inspectedRule.outputs.judgment}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between gap-2'>
                          <dt className='text-muted-foreground'>处理模板 ID</dt>
                          <dd className='font-mono'>
                            {inspectedRule.outputs.templateId ?? 'null'}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between gap-2'>
                          <dt className='text-muted-foreground'>模板说明</dt>
                          <dd className='text-right'>
                            {getTemplateLabel(inspectedRule.outputs.templateId)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <SheetFooter className='border-t px-6 py-4'>
                <Button
                  variant='outline'
                  onClick={() => setInspectedRuleId(null)}
                >
                  关闭
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* 75vw Simulated Financial Review & Publish Sheet */}
      <Sheet open={publishOpen} onOpenChange={setPublishOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='text-lg'>
              模拟财务复核并发布新版本
            </SheetTitle>
            <SheetDescription>
              当前未接入外部审批服务（标注模拟）。发布后将生成新正式版本，原版本{' '}
              {selectedDecision.publishedVersion.version}{' '}
              归档为历史快照，已入账凭证不受影响。
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-4'>
              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label className='text-xs'>拟发布版本号</Label>
                  <Input
                    value={incrementMinorVersion(
                      selectedDecision.publishedVersion.version
                    )}
                    disabled
                    className='font-mono text-sm'
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label htmlFor='dmn-effective-from' className='text-xs'>
                    生效业务日期
                  </Label>
                  <Input
                    id='dmn-effective-from'
                    type='date'
                    value={publishEffectiveFrom}
                    onChange={(e) => setPublishEffectiveFrom(e.target.value)}
                    className='text-sm'
                  />
                </div>
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='dmn-changelog' className='text-xs'>
                  变更说明与复核备注
                </Label>
                <Textarea
                  id='dmn-changelog'
                  rows={3}
                  value={publishChangeLog}
                  onChange={(e) => setPublishChangeLog(e.target.value)}
                />
              </div>

              <div className='rounded-lg border bg-muted/20 p-3.5 text-xs'>
                <div className='font-semibold'>发布前静态校验摘要</div>
                <p className='mt-1 text-muted-foreground'>
                  阻断性错误：{errorIssues.length} 项 · 覆盖/提醒：
                  {warningIssues.length} 项 · 复核人：财务复核 · 林敏（模拟）
                </p>
              </div>
            </div>
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-between gap-2'>
              <Button variant='outline' onClick={() => setPublishOpen(false)}>
                取消
              </Button>
              <Button
                disabled={errorIssues.length > 0}
                onClick={handleConfirmPublish}
              >
                <ShieldCheck className='mr-1.5 h-4 w-4' />
                确认复核并发布
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  )
}

function EvaluationResultCard({
  title,
  badgeLabel,
  result,
  caseCode,
  isDraft = false,
  diffFromPublished = false,
}: {
  title: string
  badgeLabel: string
  result: DmnEvaluationResult
  caseCode: 'REF-A' | 'REF-B'
  isDraft?: boolean
  diffFromPublished?: boolean
}) {
  return (
    <div
      className={`rounded-lg border p-4 ${
        diffFromPublished
          ? 'border-amber-500/50 bg-amber-500/5'
          : 'bg-card'
      }`}
    >
      <div className='flex items-center justify-between gap-2'>
        <span className='text-sm font-semibold'>{title}</span>
        <Badge
          variant='outline'
          className={
            isDraft
              ? 'border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300'
              : 'text-xs'
          }
        >
          {badgeLabel}
        </Badge>
      </div>

      <div className='mt-3 flex flex-wrap items-center gap-2'>
        <Badge variant='outline' className='font-mono text-xs'>
          命中行：{result.matchedRuleId ?? '执行前拦截'}
        </Badge>
        <Badge
          variant='outline'
          className={`text-xs ${getJudgmentBadgeClass(result.judgment)}`}
        >
          {result.judgment}
        </Badge>
        {caseCode === 'REF-B' && result.judgment === '差异制证' && (
          <Badge
            variant='outline'
            className='border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300'
          >
            USD 40 待追踪
          </Badge>
        )}
      </div>

      <dl className='mt-3 space-y-1.5 text-xs'>
        <div className='flex items-start justify-between gap-2'>
          <dt className='shrink-0 text-muted-foreground'>处理模板</dt>
          <dd className='text-right font-mono'>
            {result.templateId ?? 'null（暂不制证）'}
          </dd>
        </div>
        <div className='flex items-start justify-between gap-2'>
          <dt className='shrink-0 text-muted-foreground'>命中原因</dt>
          <dd className='text-right text-foreground'>{result.reason}</dd>
        </div>
        {result.missingFields.length > 0 && (
          <div className='rounded border border-rose-500/30 bg-rose-500/10 p-2 text-rose-700 dark:text-rose-300'>
            <div className='font-semibold'>缺失或非法输入项：</div>
            <ul className='mt-1 list-disc pl-4'>
              {result.missingFields.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}
        {result.otherMatchingRuleIds.length > 0 && (
          <div className='text-[11px] text-muted-foreground'>
            FIRST 策略下同时满足但被优先覆盖的后序行：
            {result.otherMatchingRuleIds.join('、')}
          </div>
        )}
      </dl>
    </div>
  )
}
