import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowRight,
  DatabaseZap,
  ExternalLink,
  FileCode2,
  Filter,
  GitBranch,
  Info,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusDot } from '@/components/ui/status-dot'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  CLEANING_RULE_GROUPS,
  DATASET_PRESETS,
  INITIAL_DRY_RUN_ROWS,
  type DatasetPresetId,
  type DryRunInputRow,
  type FieldMappingRule,
  type ValidationHealth,
} from '../ingestion-cleaning-data'

export interface DatasetCleaningTarget {
  connectorId: string
  connectorName: string
  defaultPresetId: DatasetPresetId
}

interface DatasetCleaningSheetProps {
  open: boolean
  target: DatasetCleaningTarget | null
  onOpenChange: (open: boolean) => void
  onValidationSync?: (
    connectorId: string,
    health: ValidationHealth,
    summary: string
  ) => void
}

interface EvaluatedDryRunRow {
  row: DryRunInputRow
  outcome: 'success' | 'duplicate' | 'pending_link' | 'failed'
  targetLabel: string
  parsedAmountUsd: number | null
  note: string
}

type CleaningTabKey = 'params' | 'mapping' | 'cleaning' | 'dryrun'

function formatUsd(value: number): string {
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toFixed(2)}`
}

export function DatasetCleaningSheet({
  open,
  target,
  onOpenChange,
  onValidationSync,
}: DatasetCleaningSheetProps) {
  const navigate = useNavigate()
  const router = useRouter()

  const [presetId, setPresetId] = useState<DatasetPresetId>('amz-us-refund')
  const [activeTab, setActiveTab] = useState<CleaningTabKey>('params')

  // Field mapping state per preset
  const [mappingsByPreset, setMappingsByPreset] = useState<
    Record<DatasetPresetId, FieldMappingRule[]>
  >(() => ({
    'amz-us-refund': DATASET_PRESETS['amz-us-refund'].fieldMappings.map((m) => ({
      ...m,
    })),
    'erp-order-line': DATASET_PRESETS['erp-order-line'].fieldMappings.map(
      (m) => ({ ...m })
    ),
    'wms-parcel-bill': DATASET_PRESETS['wms-parcel-bill'].fieldMappings.map(
      (m) => ({ ...m })
    ),
  }))

  const [mappingFilter, setMappingFilter] = useState<'all' | 'issues'>('all')
  const [selectedMappingId, setSelectedMappingId] = useState<string | null>(
    'map-refund-amount'
  )

  // Schema drift simulation: amount -> refundValue (on Amazon US refund preset)
  const [simulateSchemaRename, setSimulateSchemaRename] = useState(false)

  // Dry-run state (independent 4-row test batch)
  const [row4Fixed, setRow4Fixed] = useState(false)
  const [hasRunDryRun, setHasRunDryRun] = useState(true)
  const [dryRunCount, setDryRunCount] = useState(1)
  const [warningConfirmed, setWarningConfirmed] = useState(false)
  const [simulatedPublished, setSimulatedPublished] = useState(false)

  // Sync preset when opening from a connector row
  useEffect(() => {
    if (open && target) {
      setPresetId(target.defaultPresetId)
      setActiveTab('params')
      const firstId =
        DATASET_PRESETS[target.defaultPresetId].fieldMappings[0]?.id ?? null
      setSelectedMappingId(
        target.defaultPresetId === 'amz-us-refund'
          ? 'map-refund-amount'
          : firstId
      )
    }
  }, [open, target])

  const preset = DATASET_PRESETS[presetId]
  const currentMappings = mappingsByPreset[presetId]

  const isAmzRefund = presetId === 'amz-us-refund'

  // Determine available upstream source columns (simulated)
  const upstreamColumns = useMemo(() => {
    const base = new Set(currentMappings.map((m) => m.expectedSourceField))
    if (isAmzRefund && simulateSchemaRename) {
      base.delete('amount')
      base.add('refundValue')
    }
    return base
  }, [currentMappings, isAmzRefund, simulateSchemaRename])

  // Evaluate each mapping row's validation status
  const evaluatedMappings = useMemo(() => {
    return currentMappings.map((rule) => {
      const trimmedSource = rule.sourceField.trim()
      if (!trimmedSource) {
        return {
          rule,
          status: 'error' as const,
          statusMessage: '必填源字段未映射',
        }
      }
      if (!upstreamColumns.has(trimmedSource)) {
        const hint =
          isAmzRefund && simulateSchemaRename && rule.isAmountColumn
            ? '上游字段 amount 已改名为 refundValue，必填金额列校验失败'
            : `上游样例中未找到字段 ${trimmedSource}`
        return {
          rule,
          status: 'error' as const,
          statusMessage: hint,
        }
      }
      return {
        rule,
        status: 'ok' as const,
        statusMessage:
          isAmzRefund &&
          simulateSchemaRename &&
          rule.isAmountColumn &&
          trimmedSource === 'refundValue'
            ? '已改配为 refundValue · 校验通过'
            : '校验通过',
      }
    })
  }, [currentMappings, upstreamColumns, isAmzRefund, simulateSchemaRename])

  const requiredTotal = evaluatedMappings.filter((m) => m.rule.required).length
  const requiredMappedValid = evaluatedMappings.filter(
    (m) => m.rule.required && m.status === 'ok'
  ).length
  const hasMappingError = requiredMappedValid < requiredTotal

  // Sync validation state back to parent connectors table for Amazon US
  useEffect(() => {
    if (!onValidationSync || !isAmzRefund) return
    if (hasMappingError) {
      onValidationSync(
        'ecom-amz',
        'blocked',
        '必填列 amount 缺失（上游改名 refundValue），已阻断发布'
      )
    } else if (simulateSchemaRename) {
      onValidationSync(
        'ecom-amz',
        'passed',
        '3/3 数据集校验通过（已适配 refundValue）'
      )
    } else {
      onValidationSync('ecom-amz', 'passed', '3/3 数据集校验通过')
    }
  }, [hasMappingError, simulateSchemaRename, isAmzRefund, onValidationSync])

  const filteredMappings = useMemo(() => {
    if (mappingFilter === 'issues') {
      return evaluatedMappings.filter((m) => m.status !== 'ok')
    }
    return evaluatedMappings
  }, [evaluatedMappings, mappingFilter])

  const selectedMapping = useMemo(() => {
    return (
      evaluatedMappings.find((m) => m.rule.id === selectedMappingId) ??
      evaluatedMappings[0] ??
      null
    )
  }, [evaluatedMappings, selectedMappingId])

  const handleUpdateSourceField = (mappingId: string, nextSource: string) => {
    setMappingsByPreset((prev) => ({
      ...prev,
      [presetId]: prev[presetId].map((item) =>
        item.id === mappingId ? { ...item, sourceField: nextSource } : item
      ),
    }))
    setSimulatedPublished(false)
  }

  // Evaluate 4-row dry-run batch
  const dryRunRows: DryRunInputRow[] = useMemo(() => {
    return INITIAL_DRY_RUN_ROWS.map((row) => {
      if (row.lineNo === 4 && row4Fixed) {
        return {
          ...row,
          amountRaw: '10.00',
          rawSummary: 'TEST-04，已修正为有效数据 USD 10（其他字段齐全）',
        }
      }
      return row
    })
  }, [row4Fixed])

  const evaluatedDryRun: EvaluatedDryRunRow[] = useMemo(() => {
    return dryRunRows.map((row) => {
      // If amount column mapping itself is broken, every row fails amount resolution
      if (isAmzRefund && hasMappingError) {
        return {
          row,
          outcome: 'failed',
          targetLabel: '暂停批次（金额列未映射）',
          parsedAmountUsd: null,
          note: '关键金额列 amount 在上游已改名，无法提取金额，请先在「字段映射」修复为 refundValue',
        }
      }

      if (row.isDuplicateOfFirst) {
        return {
          row,
          outcome: 'duplicate',
          targetLabel: '跳过重复（保留原始行）',
          parsedAmountUsd: 0,
          note: '同来源、退款行号及版本与第 1 行一致，安全跳过，正式明细与金额不翻倍',
        }
      }

      const parsed = Number(row.amountRaw)
      if (!Number.isFinite(parsed) || row.amountRaw.trim() === '') {
        return {
          row,
          outcome: 'failed',
          targetLabel: '隔离明细（类型解析失败）',
          parsedAmountUsd: null,
          note: `金额原值 "${row.amountRaw}" 非合法十进制定点数，原值已留存，金额标为「未知」`,
        }
      }

      const signedUsd = -Math.abs(parsed)

      if (row.missingOrderConfirmedDebit) {
        return {
          row,
          outcome: 'pending_link',
          targetLabel: '待关联 1 行（资金事件保留）',
          parsedAmountUsd: signedUsd,
          note: '扣款已证实但缺原单，严禁填假 order_id；交由 DMN 决策表判定是否暂挂',
        }
      }

      return {
        row,
        outcome: 'success',
        targetLabel: '正式明细 (dwd_refund)',
        parsedAmountUsd: signedUsd,
        note:
          row.lineNo === 1
            ? '已映射 BS-DESK-001 / OI-8801-01，按美西切日 2026-02-04，转为负数一次'
            : '修正后解析通过，写入独立测试批次正式明细（与 8801 生产利润隔离）',
      }
    })
  }, [dryRunRows, isAmzRefund, hasMappingError])

  const dryRunStats = useMemo(() => {
    const successRows = evaluatedDryRun.filter((r) => r.outcome === 'success')
    const duplicateRows = evaluatedDryRun.filter(
      (r) => r.outcome === 'duplicate'
    )
    const pendingRows = evaluatedDryRun.filter(
      (r) => r.outcome === 'pending_link'
    )
    const failedRows = evaluatedDryRun.filter((r) => r.outcome === 'failed')

    const formalAmountUsd = successRows.reduce(
      (sum, r) => sum + (r.parsedAmountUsd ?? 0),
      0
    )
    const pendingAmountUsd = pendingRows.reduce(
      (sum, r) => sum + (r.parsedAmountUsd ?? 0),
      0
    )

    return {
      total: evaluatedDryRun.length,
      successCount: successRows.length,
      duplicateCount: duplicateRows.length,
      pendingCount: pendingRows.length,
      failedCount: failedRows.length,
      formalAmountUsd,
      pendingAmountUsd,
    }
  }, [evaluatedDryRun])

  const canPublish =
    hasRunDryRun &&
    !hasMappingError &&
    dryRunStats.failedCount === 0 &&
    (dryRunStats.pendingCount === 0 || warningConfirmed)

  const publishBlockerReason = useMemo(() => {
    if (hasMappingError) {
      return '必填字段映射存在异常（关键金额列未就绪）'
    }
    if (!hasRunDryRun) {
      return '请先执行一次试跑校验'
    }
    if (dryRunStats.failedCount > 0) {
      return `试跑存在 ${dryRunStats.failedCount} 行解析失败（未知金额），禁止发布`
    }
    if (dryRunStats.pendingCount > 0 && !warningConfirmed) {
      return '请勾选确认「待关联」分流告警后解锁发布'
    }
    return null
  }, [
    hasMappingError,
    hasRunDryRun,
    dryRunStats.failedCount,
    dryRunStats.pendingCount,
    warningConfirmed,
  ])

  const handleSaveDraft = () => {
    toast.success(
      `已保存「${preset.datasetName}」配置草稿（${preset.draftVersion}，未写入正式生产表）`
    )
  }

  const handleRunDryRun = () => {
    setActiveTab('dryrun')
    setHasRunDryRun(true)
    setDryRunCount((c) => c + 1)
    setSimulatedPublished(false)
    if (hasMappingError) {
      toast.error(
        '试跑阻断：必填金额列 amount 在上游已改名，请先在「字段映射」修改为 refundValue'
      )
      return
    }
    if (dryRunStats.failedCount > 0) {
      toast.warning(
        `试跑完成（第 ${dryRunCount + 1} 次）：4 行 = ${dryRunStats.successCount} 成功 + ${dryRunStats.duplicateCount} 重复 + ${dryRunStats.pendingCount} 待关联 + ${dryRunStats.failedCount} 解析失败（存在未知金额，已阻断发布）`
      )
    } else {
      toast.success(
        `试跑通过（第 ${dryRunCount + 1} 次）：4 行 = ${dryRunStats.successCount} 成功 + ${dryRunStats.duplicateCount} 重复 + ${dryRunStats.pendingCount} 待关联 + 0 失败，幂等核对金额未翻倍`
      )
    }
  }

  const handleSimulatedPublish = () => {
    if (!canPublish) return
    setSimulatedPublished(true)
    toast.success(
      `已提交发布审批（模拟）· 版本 ${preset.draftVersion}（仅作用于新批次，不覆盖既有凭证与已锁期间）`
    )
  }

  const handleNavigateUpstream = () => {
    onOpenChange(false)
    navigate({ to: '/pipeline-monitor/upstream' })
  }

  const handleNavigateDecisions = () => {
    onOpenChange(false)
    router.history.push('/config-center/decisions')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' size='l2'>
        {/* Minimal Fixed Header */}
        <SheetHeader className='border-b bg-background px-6 py-3.5 pe-12'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='min-w-0 space-y-0.5'>
              <SheetTitle className='flex flex-wrap items-center gap-2.5 text-base'>
                <DatabaseZap className='h-4 w-4 shrink-0 text-primary' />
                <span>数据集与清洗</span>
                <StatusDot
                  tone={hasMappingError ? 'danger' : 'success'}
                  label={hasMappingError ? '校验阻断' : '校验通过'}
                />
                {simulatedPublished && (
                  <StatusDot tone='info' label='已提交发布审批' />
                )}
              </SheetTitle>
              <SheetDescription className='truncate text-xs'>
                {target?.connectorName ?? preset.connectorName} · 目标表{' '}
                <code className='font-mono text-foreground'>
                  {preset.targetTable}
                </code>{' '}
                · 版本{' '}
                <span className='font-mono tabular-nums'>
                  {preset.currentVersion}
                </span>
              </SheetDescription>
            </div>

            {/* Dataset Switcher + Simulation Settings Gear Popover */}
            <div className='flex items-center gap-2'>
              <Select
                value={presetId}
                onValueChange={(val) => {
                  const next = val as DatasetPresetId
                  setPresetId(next)
                  setSelectedMappingId(
                    next === 'amz-us-refund'
                      ? 'map-refund-amount'
                      : (DATASET_PRESETS[next].fieldMappings[0]?.id ?? null)
                  )
                }}
              >
                <SelectTrigger className='h-8 w-[260px] text-xs'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.keys(DATASET_PRESETS) as Array<DatasetPresetId>
                  ).map((id) => (
                    <SelectItem key={id} value={id} className='text-xs'>
                      {DATASET_PRESETS[id].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    className='relative h-8 w-8 shrink-0'
                    aria-label='仿真设置'
                    title='仿真设置'
                  >
                    <Settings className='h-4 w-4' />
                    {simulateSchemaRename && isAmzRefund && (
                      <span
                        aria-hidden='true'
                        className='absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-500'
                      />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align='end' className='w-80 space-y-3 p-4'>
                  <div className='space-y-1'>
                    <div className='text-xs font-semibold text-foreground'>
                      仿真设置
                    </div>
                    <p className='text-xs leading-relaxed text-muted-foreground'>
                      当前为样例试跑模式（非真实渠道直连），仅维护单据级映射与核对规则，云端凭据以脱敏引用管理，试跑绝不写入正式生产表。
                    </p>
                  </div>

                  <Separator />

                  {isAmzRefund ? (
                    <div className='flex items-start justify-between gap-3'>
                      <div className='space-y-0.5'>
                        <Label
                          htmlFor='sim-schema-rename'
                          className='cursor-pointer text-xs font-medium'
                        >
                          模拟上游字段改名（amount → refundValue）
                        </Label>
                        <p className='text-[11px] leading-relaxed text-muted-foreground'>
                          开启后模拟 Amazon US 上游账单字段变更，验证必填列缺失阻断与热修复流程。
                        </p>
                      </div>
                      <Switch
                        id='sim-schema-rename'
                        checked={simulateSchemaRename}
                        onCheckedChange={(checked) => {
                          setSimulateSchemaRename(checked)
                          setSimulatedPublished(false)
                          if (!checked) {
                            handleUpdateSourceField(
                              'map-refund-amount',
                              'amount'
                            )
                            toast.info('已还原上游样例字段为 amount')
                          } else {
                            toast.warning(
                              '已模拟上游账单字段改名：连接仍正常，但必填列 amount 校验失败并阻断发布'
                            )
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <p className='text-[11px] text-muted-foreground'>
                      切换至「Amazon US 退款」数据集可开启上游字段改名（amount →
                      refundValue）仿真开关。
                    </p>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </SheetHeader>

        {/* L3 4 Tabs directly under Header */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as CleaningTabKey)}
          className='flex min-h-0 flex-1 flex-col'
        >
          <div className='border-b bg-muted/20 px-6 py-2'>
            <TabsList className='grid w-full grid-cols-4'>
              <TabsTrigger value='params' className='gap-1.5 text-xs'>
                <FileCode2 className='h-3.5 w-3.5' />
                连接与解析参数
              </TabsTrigger>
              <TabsTrigger value='mapping' className='gap-1.5 text-xs'>
                <SlidersHorizontal className='h-3.5 w-3.5' />
                字段映射
                <span
                  className={`text-[11px] tabular-nums ${
                    hasMappingError
                      ? 'font-semibold text-destructive'
                      : 'text-muted-foreground'
                  }`}
                >
                  {requiredMappedValid}/{requiredTotal}
                </span>
              </TabsTrigger>
              <TabsTrigger value='cleaning' className='gap-1.5 text-xs'>
                <ShieldCheck className='h-3.5 w-3.5' />
                清洗与校验
              </TabsTrigger>
              <TabsTrigger value='dryrun' className='gap-1.5 text-xs'>
                <Play className='h-3.5 w-3.5' />
                试跑与发布
                <span
                  className={`text-[11px] tabular-nums ${
                    dryRunStats.failedCount > 0
                      ? 'font-semibold text-destructive'
                      : 'text-muted-foreground'
                  }`}
                >
                  {dryRunStats.failedCount > 0
                    ? `${dryRunStats.failedCount} 失败`
                    : '4 行'}
                </span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className='flex-1 overflow-y-auto px-6 py-4'>
            {/* TAB 1: 连接与解析参数 */}
            <TabsContent value='params' className='m-0 space-y-5'>
              {hasMappingError && (
                <Alert variant='destructive'>
                  <AlertCircle className='h-4 w-4' />
                  <AlertTitle className='text-xs font-semibold'>
                    数据校验阻断：必填字段映射存在异常
                  </AlertTitle>
                  <AlertDescription className='mt-1 flex flex-wrap items-center justify-between gap-2 text-xs'>
                    <span>
                      上游连通正常，但必填列{' '}
                      <code className='font-mono'>amount</code>{' '}
                      缺失（已改名为{' '}
                      <code className='font-mono'>refundValue</code>
                      ），请前往「字段映射」修复。
                    </span>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-7 border-destructive/40 bg-background text-xs text-destructive hover:bg-destructive/10'
                      onClick={() => setActiveTab('mapping')}
                    >
                      前往字段映射
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {/* Dataset Metadata Section */}
              <div className='space-y-2.5'>
                <h3 className='text-xs font-semibold text-foreground'>
                  数据集元信息与运行状态
                </h3>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                  <div className='rounded-lg border bg-card p-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      目标标准表
                    </div>
                    <div className='mt-1 break-all font-mono text-xs font-medium'>
                      {preset.targetTable}
                    </div>
                  </div>
                  <div className='rounded-lg border bg-card p-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      接入方式
                    </div>
                    <div className='mt-1 text-xs font-medium'>
                      {preset.accessType}
                    </div>
                  </div>
                  <div className='rounded-lg border bg-card p-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      行粒度
                    </div>
                    <div className='mt-1 text-xs font-medium'>
                      {preset.rowGrain}
                    </div>
                  </div>
                  <div className='rounded-lg border bg-card p-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      当前版本与最近成功
                    </div>
                    <div className='mt-1 text-xs font-medium tabular-nums'>
                      <span className='font-mono'>{preset.currentVersion}</span>
                      <span className='text-muted-foreground'>
                        {' '}
                        · {preset.lastSuccessAt}
                      </span>
                    </div>
                  </div>
                  <div className='rounded-lg border bg-card p-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      通道连通性
                    </div>
                    <div className='mt-1'>
                      <StatusDot tone='success' label='连通正常' />
                    </div>
                  </div>
                  <div className='rounded-lg border bg-card p-3'>
                    <div className='text-[11px] text-muted-foreground'>
                      数据结构校验
                    </div>
                    <div className='mt-1'>
                      <StatusDot
                        tone={hasMappingError ? 'danger' : 'success'}
                        label={
                          hasMappingError
                            ? '必填列缺失（已阻断）'
                            : '结构校验通过'
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Technical Connection & Parsing Parameters (Spacious 2x3 Grid, No Truncation) */}
              <div className='space-y-2.5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <h3 className='text-xs font-semibold text-foreground'>
                    技术连接与解析参数（随接入方式自动切换）
                  </h3>
                  <span className='text-[11px] text-muted-foreground'>
                    凭据仅以脱敏引用保存，支持只读审计
                  </span>
                </div>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                  {preset.technicalParams.map((param) => (
                    <div
                      key={param.label}
                      className='rounded-lg border bg-card p-3.5'
                    >
                      <div className='text-[11px] text-muted-foreground'>
                        {param.label}
                      </div>
                      <div
                        className={`mt-1 break-words text-xs leading-relaxed ${
                          param.mono ? 'font-mono text-[11px]' : 'font-medium'
                        }`}
                      >
                        {param.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Referenced Rules */}
              <div className='space-y-2'>
                <h3 className='text-xs font-semibold text-foreground'>
                  引用已有规则
                </h3>
                <div className='flex flex-wrap items-center gap-2'>
                  {preset.referencedRules.map((refRule) => (
                    <span
                      key={refRule}
                      className='rounded bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground'
                    >
                      {refRule}
                    </span>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: 字段映射 (Full-width 7-row mapping table) */}
            <TabsContent value='mapping' className='m-0 space-y-3.5'>
              {/* Toolbar */}
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <div className='flex flex-wrap items-center gap-3'>
                  <span className='text-xs text-muted-foreground tabular-nums'>
                    必填已映射：
                    <span
                      className={`font-semibold ${
                        hasMappingError ? 'text-destructive' : 'text-foreground'
                      }`}
                    >
                      {requiredMappedValid} / {requiredTotal}
                    </span>
                  </span>
                  <div className='flex items-center rounded-md border p-0.5'>
                    <Button
                      type='button'
                      size='sm'
                      variant={mappingFilter === 'all' ? 'secondary' : 'ghost'}
                      className='h-6 px-2 text-xs'
                      onClick={() => setMappingFilter('all')}
                    >
                      全部 ({evaluatedMappings.length})
                    </Button>
                    <Button
                      type='button'
                      size='sm'
                      variant={
                        mappingFilter === 'issues' ? 'secondary' : 'ghost'
                      }
                      className='h-6 gap-1 px-2 text-xs'
                      onClick={() => setMappingFilter('issues')}
                    >
                      <Filter className='h-3 w-3' />
                      异常 (
                      {
                        evaluatedMappings.filter((m) => m.status !== 'ok')
                          .length
                      }
                      )
                    </Button>
                  </div>
                </div>

                <span className='text-[11px] text-muted-foreground'>
                  仅支持受控函数白名单 · 禁止任意可执行脚本
                </span>
              </div>

              {/* Schema Drift Alert Banner */}
              {isAmzRefund && simulateSchemaRename && hasMappingError && (
                <Alert variant='destructive'>
                  <AlertCircle className='h-4 w-4' />
                  <AlertTitle className='text-xs font-semibold'>
                    连接成功 ≠ 账单解析成功：上游字段 amount 已改名为
                    refundValue
                  </AlertTitle>
                  <AlertDescription className='mt-1 flex flex-wrap items-center justify-between gap-2 text-xs'>
                    <span>
                      SP-API 通道连通正常，但依赖必填金额列{' '}
                      <code className='font-mono'>amount</code>{' '}
                      的映射校验失败，已自动阻断发布。请在下表将源字段修改为{' '}
                      <code className='font-mono'>refundValue</code>。
                    </span>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-7 border-destructive/40 bg-background text-xs text-destructive hover:bg-destructive/10'
                      onClick={() => {
                        handleUpdateSourceField(
                          'map-refund-amount',
                          'refundValue'
                        )
                        toast.success(
                          '已将源字段修改为 refundValue，必填字段校验恢复通过（v2.4 → v2.5-draft）'
                        )
                      }}
                    >
                      <Wrench className='mr-1.5 h-3.5 w-3.5' />
                      一键改配为 refundValue
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {isAmzRefund && simulateSchemaRename && !hasMappingError && (
                <Alert className='border-emerald-500/30 bg-emerald-500/5'>
                  <GitBranch className='h-4 w-4 text-emerald-600' />
                  <AlertTitle className='text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
                    字段改名已修复（版本差异：{preset.currentVersion} →{' '}
                    {preset.draftVersion}）
                  </AlertTitle>
                  <AlertDescription className='text-xs text-muted-foreground'>
                    源字段 <code className='font-mono'>amount</code> 已更新为{' '}
                    <code className='font-mono'>refundValue</code>
                    ，全部 {requiredTotal}/{requiredTotal} 必填字段校验通过。请前往「试跑与发布」验证测试批次。
                  </AlertDescription>
                </Alert>
              )}

              {/* Full-width 7-row Field Mapping Table */}
              <div className='rounded-lg border bg-card'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className='w-[200px]'>源字段与样例</TableHead>
                      <TableHead>转换规则（受控函数）</TableHead>
                      <TableHead className='w-[190px]'>目标标准字段</TableHead>
                      <TableHead className='w-[220px]'>结果与校验</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMappings.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className='py-8 text-center text-xs text-muted-foreground'
                        >
                          当前无未映射或异常字段，所有必填映射均校验通过。
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMappings.map(
                        ({ rule, status, statusMessage }) => {
                          const isSelected =
                            selectedMapping?.rule.id === rule.id
                          return (
                            <TableRow
                              key={rule.id}
                              className={`cursor-pointer ${
                                status === 'error'
                                  ? 'bg-destructive/5 hover:bg-destructive/10'
                                  : isSelected
                                    ? 'bg-muted/50'
                                    : ''
                              }`}
                              onClick={() => setSelectedMappingId(rule.id)}
                            >
                              <TableCell>
                                <div className='flex flex-col gap-1'>
                                  {isAmzRefund &&
                                  rule.isAmountColumn &&
                                  simulateSchemaRename ? (
                                    <div
                                      className='flex items-center gap-1'
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Input
                                        value={rule.sourceField}
                                        onChange={(e) =>
                                          handleUpdateSourceField(
                                            rule.id,
                                            e.target.value
                                          )
                                        }
                                        className={`h-7 font-mono text-xs ${
                                          status === 'error'
                                            ? 'border-destructive focus-visible:ring-destructive'
                                            : 'border-emerald-500'
                                        }`}
                                        placeholder='输入 refundValue'
                                      />
                                    </div>
                                  ) : (
                                    <div className='flex items-center gap-1.5'>
                                      <code className='rounded bg-muted/70 px-1.5 py-0.5 font-mono text-xs font-medium'>
                                        {rule.sourceField}
                                      </code>
                                      {rule.required && (
                                        <span className='text-[10px] text-destructive'>
                                          *
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  <span
                                    className='truncate font-mono text-[11px] text-muted-foreground'
                                    title={rule.sourceSample}
                                  >
                                    样例：{rule.sourceSample}
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell>
                                <div className='flex flex-col gap-0.5'>
                                  <code className='w-fit rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] text-foreground'>
                                    {rule.transformFn}
                                  </code>
                                  <span className='text-xs text-muted-foreground'>
                                    {rule.transformDesc}
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell>
                                <div className='flex flex-col gap-0.5'>
                                  <div className='flex items-center gap-1'>
                                    <ArrowRight className='h-3 w-3 shrink-0 text-muted-foreground' />
                                    <code className='font-mono text-xs font-medium'>
                                      {rule.targetField}
                                    </code>
                                  </div>
                                  <span className='font-mono text-[11px] text-muted-foreground'>
                                    {rule.targetType}
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell>
                                <div className='flex flex-col gap-0.5'>
                                  {status === 'error' ? (
                                    <StatusDot
                                      tone='danger'
                                      label='校验失败（阻断）'
                                    />
                                  ) : (
                                    <StatusDot
                                      tone='success'
                                      label={
                                        <span className='font-mono'>
                                          {rule.outputPreview}
                                        </span>
                                      }
                                    />
                                  )}
                                  <span
                                    className='truncate text-[11px] text-muted-foreground'
                                    title={statusMessage}
                                  >
                                    {statusMessage}
                                  </span>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        }
                      )
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Selected Mapping Rule Detail Panel */}
              {selectedMapping && (
                <div className='rounded-lg border bg-muted/20 p-3.5'>
                  <div className='mb-2.5 flex items-center gap-2 text-xs font-medium'>
                    <span>字段约束与异常去向：</span>
                    <code className='rounded bg-background px-1.5 py-0.5 font-mono'>
                      {selectedMapping.rule.sourceField} →{' '}
                      {selectedMapping.rule.targetField}
                    </code>
                  </div>
                  <div className='grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4'>
                    <div className='rounded border bg-background p-2.5'>
                      <div className='text-[11px] text-muted-foreground'>
                        必填性
                      </div>
                      <div className='mt-0.5 font-medium'>
                        {selectedMapping.rule.required
                          ? '必填（缺失阻断或隔离）'
                          : '可选'}
                      </div>
                    </div>
                    <div className='rounded border bg-background p-2.5'>
                      <div className='text-[11px] text-muted-foreground'>
                        查找来源 / 依赖字典
                      </div>
                      <div className='mt-0.5 font-medium'>
                        {selectedMapping.rule.lookupSource}
                      </div>
                    </div>
                    <div className='rounded border bg-background p-2.5'>
                      <div className='text-[11px] text-muted-foreground'>
                        空值与零值策略
                      </div>
                      <div className='mt-0.5 font-medium'>
                        {selectedMapping.rule.nullPolicy}
                      </div>
                    </div>
                    <div className='rounded border bg-background p-2.5'>
                      <div className='text-[11px] text-muted-foreground'>
                        异常去向
                      </div>
                      <div className='mt-0.5 font-medium'>
                        {selectedMapping.rule.errorRouting}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* TAB 3: 清洗与校验 */}
            <TabsContent value='cleaning' className='m-0 space-y-4'>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                {CLEANING_RULE_GROUPS.map((group) => (
                  <div
                    key={group.id}
                    className='flex flex-col gap-2.5 rounded-lg border bg-card p-4'
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <h4 className='text-sm font-semibold'>{group.title}</h4>
                      <span className='rounded bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground'>
                        {group.badge}
                      </span>
                    </div>
                    <Separator />
                    <div className='space-y-3'>
                      {group.items.map((item) => (
                        <div key={item.label} className='space-y-1'>
                          <div className='flex flex-wrap items-center gap-2 text-xs font-medium'>
                            {item.severity === 'info' && (
                              <StatusDot tone='neutral' label='提示' />
                            )}
                            {item.severity === 'quarantine' && (
                              <StatusDot tone='warning' label='隔离明细' />
                            )}
                            {item.severity === 'block' && (
                              <StatusDot tone='danger' label='暂停批次' />
                            )}
                            <span>{item.label}</span>
                          </div>
                          <p className='text-xs leading-relaxed text-muted-foreground'>
                            {item.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Exception & Ops Section jumping to existing /pipeline-monitor/upstream */}
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-4'>
                <div className='space-y-1'>
                  <div className='flex items-center gap-2 text-sm font-semibold'>
                    <Info className='h-4 w-4 text-primary' />
                    <span>异常监控、失败通知与历史回补</span>
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    字段新增提示、关键金额列消失暂停发布、重试上限 3
                    次与指定区间回补均统一归口至上游同步任务监控，不在此重复建设调度中心。
                  </p>
                </div>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='gap-1.5 text-xs'
                  onClick={handleNavigateUpstream}
                >
                  <ExternalLink className='h-3.5 w-3.5' />
                  查看上游同步任务
                </Button>
              </div>
            </TabsContent>

            {/* TAB 4: 试跑与发布 */}
            <TabsContent value='dryrun' className='m-0 space-y-4'>
              {/* Isolation Banner & Quick Actions */}
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 px-4 py-3'>
                <div className='space-y-0.5'>
                  <div className='flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground'>
                    <span>
                      独立测试批次：BATCH-TEST-20260204-01（4 行样例）
                    </span>
                    <span className='rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-normal text-muted-foreground tabular-nums'>
                      已试跑 {dryRunCount} 次 · 幂等不翻倍
                    </span>
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    本批次与 AMZ-202601-8801
                    生产利润完全隔离，仅统计本批输入，试跑绝不写入正式表。
                  </p>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  {!row4Fixed ? (
                    <Button
                      type='button'
                      size='sm'
                      variant='default'
                      className='h-8 gap-1.5 text-xs'
                      onClick={() => {
                        setRow4Fixed(true)
                        setSimulatedPublished(false)
                        toast.info(
                          '已将第 4 行 TEST-04 修正为有效数据 USD 10，请点击「重新试跑」验证'
                        )
                      }}
                    >
                      <Wrench className='h-3.5 w-3.5' />
                      修正第 4 行为有效数据（USD 10）
                    </Button>
                  ) : (
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-8 gap-1.5 text-xs'
                      onClick={() => {
                        setRow4Fixed(false)
                        setWarningConfirmed(false)
                        setSimulatedPublished(false)
                        toast.info('已还原第 4 行为错误文本 abc（演示重置）')
                      }}
                    >
                      <RotateCcw className='h-3.5 w-3.5' />
                      还原第 4 行错误数据
                    </Button>
                  )}

                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    className='h-8 gap-1.5 text-xs'
                    onClick={handleRunDryRun}
                  >
                    <RefreshCw className='h-3.5 w-3.5' />
                    重新试跑
                  </Button>
                </div>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                <div className='rounded-lg border bg-card p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    本批处理分布（共 {dryRunStats.total} 行）
                  </div>
                  <div className='mt-1 text-xs font-semibold tabular-nums'>
                    {dryRunStats.successCount} 成功 +{' '}
                    {dryRunStats.duplicateCount} 重复 +{' '}
                    {dryRunStats.pendingCount} 待关联 +{' '}
                    <span
                      className={
                        dryRunStats.failedCount > 0 ? 'text-destructive' : ''
                      }
                    >
                      {dryRunStats.failedCount} 失败
                    </span>
                  </div>
                </div>

                <div className='rounded-lg border bg-card p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    正式明细汇总（dwd_refund）
                  </div>
                  <div className='mt-1 font-mono text-base font-semibold tabular-nums'>
                    {formatUsd(dryRunStats.formalAmountUsd)}
                  </div>
                </div>

                <div className='rounded-lg border bg-card p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    待关联资金事件（不填假 order_id）
                  </div>
                  <div className='mt-1 font-mono text-base font-semibold tabular-nums'>
                    {formatUsd(dryRunStats.pendingAmountUsd)}
                  </div>
                </div>

                <div className='rounded-lg border bg-card p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    总金额校验状态
                  </div>
                  <div className='mt-1.5'>
                    {dryRunStats.failedCount > 0 ? (
                      <StatusDot
                        tone='danger'
                        label='存在未知金额 · 禁止通过'
                      />
                    ) : (
                      <StatusDot tone='success' label='金额全部解析 · 通过' />
                    )}
                  </div>
                </div>
              </div>

              {/* 4-Row Test Batch Table */}
              <div className='rounded-lg border bg-card'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className='w-[56px]'>行号</TableHead>
                      <TableHead className='w-[210px]'>输入单据与原值</TableHead>
                      <TableHead className='w-[140px]'>
                        金额（原值 → 输出）
                      </TableHead>
                      <TableHead className='w-[180px]'>预期去向</TableHead>
                      <TableHead>规则判定说明</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {evaluatedDryRun.map(
                      ({
                        row,
                        outcome,
                        targetLabel,
                        parsedAmountUsd,
                        note,
                      }) => (
                        <TableRow key={row.lineNo}>
                          <TableCell className='font-mono text-xs tabular-nums'>
                            #{row.lineNo}
                          </TableCell>
                          <TableCell>
                            <div className='flex flex-col gap-0.5'>
                              <div className='flex items-center gap-1.5'>
                                <code className='font-mono text-xs font-medium'>
                                  {row.refundNo}
                                </code>
                                <span className='font-mono text-[10px] text-muted-foreground'>
                                  {row.version}
                                </span>
                              </div>
                              <span className='text-[11px] text-muted-foreground'>
                                {row.rawSummary}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className='flex items-center gap-1 font-mono text-xs tabular-nums'>
                              <span className='text-muted-foreground'>
                                {row.amountRaw}
                              </span>
                              <ArrowRight className='h-3 w-3 shrink-0 text-muted-foreground' />
                              {parsedAmountUsd === null ? (
                                <span className='font-medium text-destructive'>
                                  未知
                                </span>
                              ) : outcome === 'duplicate' ? (
                                <span className='text-muted-foreground'>
                                  不计入
                                </span>
                              ) : (
                                <span className='font-medium'>
                                  {formatUsd(parsedAmountUsd)}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {outcome === 'success' && (
                              <StatusDot tone='success' label={targetLabel} />
                            )}
                            {outcome === 'duplicate' && (
                              <StatusDot tone='neutral' label={targetLabel} />
                            )}
                            {outcome === 'pending_link' && (
                              <StatusDot tone='warning' label={targetLabel} />
                            )}
                            {outcome === 'failed' && (
                              <StatusDot tone='danger' label={targetLabel} />
                            )}
                          </TableCell>
                          <TableCell>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                              <span className='text-xs text-muted-foreground'>
                                {note}
                              </span>
                              {outcome === 'pending_link' && (
                                <Button
                                  type='button'
                                  variant='outline'
                                  size='sm'
                                  className='h-6 gap-1 px-2 text-[11px]'
                                  onClick={handleNavigateDecisions}
                                >
                                  <ExternalLink className='h-3 w-3' />
                                  查看决策表
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Warning Acknowledgement to Unlock Publish */}
              {!hasMappingError &&
                dryRunStats.failedCount === 0 &&
                dryRunStats.pendingCount > 0 && (
                  <div className='flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5'>
                    <Checkbox
                      id='confirm-pending-warning'
                      checked={warningConfirmed}
                      onCheckedChange={(checked) =>
                        setWarningConfirmed(Boolean(checked))
                      }
                      className='mt-0.5'
                    />
                    <div className='space-y-1'>
                      <Label
                        htmlFor='confirm-pending-warning'
                        className='cursor-pointer text-xs font-medium text-amber-800 dark:text-amber-300'
                      >
                        我已确认待关联告警并同意按规则分流（解锁「申请发布（模拟）」）
                      </Label>
                      <p className='text-xs text-muted-foreground'>
                        第 3 行 <code className='font-mono'>REF-B</code>（
                        <span className='font-mono'>-$40.00</span>
                        ）已核实扣款但缺失原单，系统将保留渠道资金事件并分流至待关联区（绝不填假{' '}
                        <code className='font-mono'>order_id</code>
                        ），不影响正式退款表入账。
                      </p>
                    </div>
                  </div>
                )}
            </TabsContent>
          </div>
        </Tabs>

        {/* Fixed Footer */}
        <SheetFooter className='border-t bg-background px-6 py-3.5'>
          <div className='flex w-full flex-wrap items-center justify-between gap-3'>
            <div>
              {publishBlockerReason ? (
                <StatusDot tone='warning' label={publishBlockerReason} />
              ) : (
                <StatusDot
                  tone='success'
                  label='发布条件已全部满足（无解析失败、无必填映射缺失）'
                />
              )}
            </div>

            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='gap-1.5 text-xs'
                onClick={handleSaveDraft}
              >
                <Save className='h-3.5 w-3.5' />
                保存草稿
              </Button>
              <Button
                type='button'
                variant='secondary'
                size='sm'
                className='gap-1.5 text-xs'
                onClick={handleRunDryRun}
              >
                <Play className='h-3.5 w-3.5' />
                试跑
              </Button>
              <Button
                type='button'
                size='sm'
                disabled={!canPublish}
                className='gap-1.5 text-xs'
                onClick={handleSimulatedPublish}
              >
                <Send className='h-3.5 w-3.5' />
                申请发布（模拟）
              </Button>
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
