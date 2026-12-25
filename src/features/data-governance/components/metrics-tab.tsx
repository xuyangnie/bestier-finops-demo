import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FilePenLine,
  GitBranch,
  GitCompareArrows,
  MoreHorizontal,
  Network,
  RotateCcw,
  Search as SearchIcon,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  METRIC_SPECS,
  type MetricApprovalStatus,
  type MetricDomain,
  type MetricSpecItem,
} from '../data/governance-data'
import { MetricDetailSheet } from './metric-info-popover'

interface DraftRevisionState {
  version: string
  formula: string
  exampleResult: string
  diffSummary: string
  status: '草稿' | '待确认'
  disputeNote?: string
}

const ALL_DOMAINS: MetricDomain[] = [
  '收入与销售',
  '利润与成本',
  '库存与履约',
  '售后与退款',
  '财务对账',
  '渠道结算',
]

function ApprovalStatusDot({ status }: { status: MetricApprovalStatus }) {
  if (status === '已生效') {
    return (
      <span className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-foreground'>
        <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
        <span>已生效</span>
      </span>
    )
  }
  if (status === '待确认') {
    return (
      <span className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-amber-700 dark:text-amber-400'>
        <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500' />
        <span>待确认</span>
      </span>
    )
  }
  return (
    <span className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground'>
      <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/50' />
      <span>草稿</span>
    </span>
  )
}

export interface MetricsTabProps {
  initialMetricId?: string
}

export function MetricsTab({ initialMetricId }: MetricsTabProps) {
  const navigate = useNavigate()
  const [metrics, setMetrics] = useState<MetricSpecItem[]>(METRIC_SPECS)
  const [draftRevisions, setDraftRevisions] = useState<
    Record<string, DraftRevisionState>
  >({})

  // 搜索与筛选
  const [keyword, setKeyword] = useState('')
  const [domainFilter, setDomainFilter] = useState<string>('ALL')
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')

  // 默认严格展示 6 列（指标名称/编码、业务域、当前口径摘要、版本、确认状态、操作）
  // 原「公式 / 责任人 / 单位」等辅助列收进列设置与 L2 75vw 详情抽屉
  const [visibleCols, setVisibleCols] = useState({
    metricId: false,
    unit: false,
    formula: false,
    owner: false,
    channels: false,
    effectiveMonth: false,
    lastVerifiedDate: false,
  })

  // 75vw 公共抽屉状态
  const [selectedMetricId, setSelectedMetricId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [openRevisionOnShow, setOpenRevisionOnShow] = useState(false)

  // 退回填争议点表单状态
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [disputeInput, setDisputeInput] = useState('')

  useEffect(() => {
    if (
      initialMetricId &&
      METRIC_SPECS.some((m) => m.metricId === initialMetricId)
    ) {
      setSelectedMetricId(initialMetricId)
      setOpenRevisionOnShow(false)
      setSheetOpen(true)
    }
  }, [initialMetricId])

  const ownerOptions = useMemo(() => {
    return Array.from(new Set(metrics.map((m) => m.owner)))
  }, [metrics])

  const filteredMetrics = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return metrics.filter((m) => {
      if (domainFilter !== 'ALL' && m.domain !== domainFilter) return false
      if (ownerFilter !== 'ALL' && m.owner !== ownerFilter) return false
      if (statusFilter !== 'ALL' && m.approvalStatus !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.metricId.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.aliases.some((a) => a.toLowerCase().includes(q)) ||
        m.summaryFormula.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q)
      )
    })
  }, [metrics, keyword, domainFilter, ownerFilter, statusFilter])

  const selectedMetric = useMemo(
    () => metrics.find((m) => m.metricId === selectedMetricId) ?? null,
    [metrics, selectedMetricId]
  )

  const openMetricDrawer = (metricId: string, focusRevision = false) => {
    setSelectedMetricId(metricId)
    setOpenRevisionOnShow(focusRevision)
    setRejectingId(null)
    setDisputeInput('')
    setSheetOpen(true)
  }

  // 主指标状态流转：草稿 -> 待确认 -> 已生效
  const updateMetricStatus = (
    metricId: string,
    nextStatus: MetricApprovalStatus,
    disputeNote?: string
  ) => {
    const today = '2026-02-22'
    setMetrics((prev) =>
      prev.map((m) => {
        if (m.metricId !== metricId) return m
        return {
          ...m,
          approvalStatus: nextStatus,
          disputeNote: nextStatus === '草稿' ? disputeNote : undefined,
          lastVerifiedDate:
            nextStatus === '已生效' ? today : m.lastVerifiedDate,
          signOffs:
            nextStatus === '已生效'
              ? m.signOffs.map((s) =>
                  s.status === '待复核' || s.status === '待确认'
                    ? { ...s, status: '已签字', signedAt: today }
                    : s
                )
              : m.signOffs,
        }
      })
    )
  }

  const handleSubmitForReview = (metric: MetricSpecItem) => {
    updateMetricStatus(metric.metricId, '待确认')
    toast.success(`已将「${metric.name}」提交至三方待确认队列`)
  }

  const handleApproveEffective = (metric: MetricSpecItem) => {
    updateMetricStatus(metric.metricId, '已生效')
    toast.success(
      `「${metric.name}」已完成三方确认并正式生效（${metric.version}）`
    )
  }

  const handleConfirmReject = (metric: MetricSpecItem) => {
    const reason = disputeInput.trim()
    if (!reason) {
      toast.error('退回必须填写具体争议点，便于责任人修订')
      return
    }
    updateMetricStatus(metric.metricId, '草稿', reason)
    setRejectingId(null)
    setDisputeInput('')
    toast.warning(`已将「${metric.name}」退回至草稿，争议点已记录`)
  }

  // 创建未发布草稿修订（绝不影响已生效卡片与主表当前版本）
  const handleStartDraftRevision = (metric: MetricSpecItem) => {
    setDraftRevisions((prev) => {
      if (prev[metric.metricId]) return prev
      return {
        ...prev,
        [metric.metricId]: {
          version: 'v2.5-draft',
          formula: `${metric.formula}（草案：细化异常冲销与跨期归属校验）`,
          exampleResult: `${metric.perspectives[0]?.result ?? '同算例试算'}（草案试算预览）`,
          diffSummary: '草稿修订尚未发布，不会替换已生效版本的页面展示值。',
          status: '草稿',
        },
      }
    })
    openMetricDrawer(metric.metricId, true)
    toast.info(
      `已为「${metric.name}」创建 v2.5-draft 未发布草稿（不影响当前已生效值）`
    )
  }

  const handlePublishDraftRevision = (metric: MetricSpecItem) => {
    const draft = draftRevisions[metric.metricId]
    if (!draft) return
    const today = '2026-02-22'
    setMetrics((prev) =>
      prev.map((m) => {
        if (m.metricId !== metric.metricId) return m
        return {
          ...m,
          version: 'v2.5',
          formula: draft.formula,
          approvalStatus: '已生效',
          lastVerifiedDate: today,
          changeLog: `v2.5 ${draft.diffSummary}`,
          revisionDiff: {
            previousVersion: m.version,
            previousFormula: m.formula,
            previousExampleResult: m.perspectives[0]?.result ?? m.sampleCase,
            newVersion: 'v2.5',
            newFormula: draft.formula,
            newExampleResult: draft.exampleResult,
            diffSummary: draft.diffSummary,
          },
        }
      })
    )
    setDraftRevisions((prev) => {
      const next = { ...prev }
      delete next[metric.metricId]
      return next
    })
    toast.success(`已发布「${metric.name}」新版本 v2.5 并覆盖生效口径`)
  }

  const handleDiscardDraft = (metricId: string) => {
    setDraftRevisions((prev) => {
      const next = { ...prev }
      delete next[metricId]
      return next
    })
    toast.info('已放弃未发布草稿，当前已生效口径保持不变')
  }

  const activeDraft = selectedMetric
    ? draftRevisions[selectedMetric.metricId]
    : undefined

  const workflowSection = selectedMetric ? (
    <section className='space-y-3 rounded-lg border border-dashed bg-muted/20 p-4 text-xs'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <ShieldCheck className='h-4 w-4 text-primary' />
          <span className='font-semibold text-foreground'>
            口径确认流转与改版沙箱
          </span>
        </div>
        <div className='flex items-center gap-1.5 text-[11px]'>
          {(['草稿', '待确认', '已生效'] as const).map((step, idx) => (
            <span key={step} className='inline-flex items-center gap-1'>
              <Badge
                variant={
                  selectedMetric.approvalStatus === step
                    ? 'default'
                    : 'outline'
                }
                className='h-5 px-1.5 text-[10px]'
              >
                {step}
              </Badge>
              {idx < 2 && <span className='text-muted-foreground'>→</span>}
            </span>
          ))}
        </div>
      </div>

      {selectedMetric.disputeNote && (
        <div className='flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200'>
          <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0' />
          <div>
            <strong>退回争议点：</strong>
            {selectedMetric.disputeNote}
          </div>
        </div>
      )}

      {/* 主流程操作按钮 */}
      <div className='flex flex-wrap items-center gap-2'>
        {selectedMetric.approvalStatus === '草稿' && (
          <Button
            type='button'
            size='sm'
            className='h-7 gap-1.5 text-xs'
            onClick={() => handleSubmitForReview(selectedMetric)}
          >
            <Send className='h-3.5 w-3.5' />
            提交三方待确认
          </Button>
        )}

        {selectedMetric.approvalStatus === '待确认' && (
          <>
            <Button
              type='button'
              size='sm'
              className='h-7 gap-1.5 text-xs'
              onClick={() => handleApproveEffective(selectedMetric)}
            >
              <CheckCircle2 className='h-3.5 w-3.5' />
              三方确认并生效
            </Button>
            <Button
              type='button'
              size='sm'
              variant='outline'
              className='h-7 gap-1.5 border-amber-500/40 text-xs text-amber-700 hover:bg-amber-500/10 dark:text-amber-300'
              onClick={() => setRejectingId(selectedMetric.metricId)}
            >
              <RotateCcw className='h-3.5 w-3.5' />
              退回（填争议点）
            </Button>
          </>
        )}

        {selectedMetric.approvalStatus === '已生效' && !activeDraft && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='h-7 gap-1.5 text-xs'
            onClick={() => handleStartDraftRevision(selectedMetric)}
          >
            <FilePenLine className='h-3.5 w-3.5' />
            新建改版草稿（不影响当前已生效值）
          </Button>
        )}
      </div>

      {/* 退回填争议点输入区 */}
      {rejectingId === selectedMetric.metricId && (
        <div className='space-y-2 rounded-md border bg-background p-3'>
          <div className='font-medium text-foreground'>
            填写退回争议点（必填）
          </div>
          <Textarea
            value={disputeInput}
            onChange={(e) => setDisputeInput(e.target.value)}
            placeholder='例如：供应链与财务对海外仓配件标准领料价的月度更新频率尚未达成一致...'
            className='min-h-[68px] text-xs'
          />
          <div className='flex items-center justify-end gap-2'>
            <Button
              type='button'
              size='sm'
              variant='ghost'
              className='h-7 text-xs'
              onClick={() => {
                setRejectingId(null)
                setDisputeInput('')
              }}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              variant='destructive'
              className='h-7 text-xs'
              onClick={() => handleConfirmReject(selectedMetric)}
            >
              确认退回草稿
            </Button>
          </div>
        </div>
      )}

      {/* 未发布草稿编辑与新旧公式/算例对比 */}
      {activeDraft && (
        <div className='space-y-3 rounded-md border border-blue-500/30 bg-background p-3.5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <Badge
                variant='outline'
                className='border-blue-500/40 bg-blue-500/10 font-mono text-[11px] text-blue-700 dark:text-blue-300'
              >
                {activeDraft.version} · {activeDraft.status}
              </Badge>
              <span className='text-[11px] text-muted-foreground'>
                未发布草稿仅在此沙箱可见，不影响已发布看板卡片与报表数值
              </span>
            </div>
            <Button
              type='button'
              size='sm'
              variant='ghost'
              className='h-6 px-2 text-[11px] text-muted-foreground'
              onClick={() => handleDiscardDraft(selectedMetric.metricId)}
            >
              放弃草稿
            </Button>
          </div>

          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='space-y-1.5 rounded border bg-muted/30 p-2.5'>
              <div className='font-semibold text-muted-foreground'>
                当前已生效公式（{selectedMetric.version}）
              </div>
              <div className='font-mono text-[11px] text-foreground'>
                {selectedMetric.formula}
              </div>
              <div className='border-t pt-1.5 text-[11px]'>
                <span className='text-muted-foreground'>同算例当前结果：</span>
                <span className='font-mono font-medium text-foreground'>
                  {selectedMetric.perspectives[0]?.result ?? '—'}
                </span>
              </div>
            </div>

            <div className='space-y-1.5 rounded border border-blue-500/30 bg-blue-500/5 p-2.5'>
              <div className='font-semibold text-blue-700 dark:text-blue-300'>
                草稿修订公式（{activeDraft.version}）
              </div>
              <Textarea
                value={activeDraft.formula}
                onChange={(e) =>
                  setDraftRevisions((prev) => ({
                    ...prev,
                    [selectedMetric.metricId]: {
                      ...activeDraft,
                      formula: e.target.value,
                    },
                  }))
                }
                className='min-h-[56px] bg-background font-mono text-[11px]'
              />
              <div className='space-y-1 pt-1'>
                <div className='text-[11px] text-muted-foreground'>
                  同算例草案新结果：
                </div>
                <Input
                  value={activeDraft.exampleResult}
                  onChange={(e) =>
                    setDraftRevisions((prev) => ({
                      ...prev,
                      [selectedMetric.metricId]: {
                        ...activeDraft,
                        exampleResult: e.target.value,
                      },
                    }))
                  }
                  className='h-7 bg-background font-mono text-[11px]'
                />
              </div>
            </div>
          </div>

          <div className='flex flex-wrap items-center justify-end gap-2'>
            {activeDraft.status === '草稿' ? (
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-7 gap-1.5 text-xs'
                onClick={() => {
                  setDraftRevisions((prev) => ({
                    ...prev,
                    [selectedMetric.metricId]: {
                      ...activeDraft,
                      status: '待确认',
                    },
                  }))
                  toast.success('草稿已提交三方待确认（仍未替换已生效版本）')
                }}
              >
                <Send className='h-3.5 w-3.5' />
                提交草稿待确认
              </Button>
            ) : (
              <Button
                type='button'
                size='sm'
                className='h-7 gap-1.5 text-xs'
                onClick={() => handlePublishDraftRevision(selectedMetric)}
              >
                <CheckCircle2 className='h-3.5 w-3.5' />
                通过确认并发布 v2.5
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  ) : null

  const colSpanCount =
    6 +
    (visibleCols.metricId ? 1 : 0) +
    (visibleCols.unit ? 1 : 0) +
    (visibleCols.formula ? 1 : 0) +
    (visibleCols.owner ? 1 : 0) +
    (visibleCols.channels ? 1 : 0) +
    (visibleCols.effectiveMonth ? 1 : 0) +
    (visibleCols.lastVerifiedDate ? 1 : 0)

  return (
    <TooltipProvider delayDuration={180}>
      <div className='flex flex-col gap-4'>
        {/* 筛选与列设置工具栏 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-1 flex-wrap items-center gap-2'>
            <div className='relative w-full sm:w-64'>
              <SearchIcon className='absolute top-2 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder='搜索指标名称、别名、ID 或公式...'
                className='h-8 pl-8 text-xs'
              />
            </div>

            <Select value={domainFilter} onValueChange={setDomainFilter}>
              <SelectTrigger className='h-8 w-36 text-xs'>
                <SelectValue placeholder='业务域' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  全部业务域
                </SelectItem>
                {ALL_DOMAINS.map((d) => (
                  <SelectItem key={d} value={d} className='text-xs'>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={ownerFilter} onValueChange={setOwnerFilter}>
              <SelectTrigger className='h-8 w-40 text-xs'>
                <SelectValue placeholder='责任人' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  全部责任人
                </SelectItem>
                {ownerOptions.map((o) => (
                  <SelectItem key={o} value={o} className='text-xs'>
                    {o}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className='h-8 w-32 text-xs'>
                <SelectValue placeholder='确认状态' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  全部状态
                </SelectItem>
                <SelectItem value='已生效' className='text-xs'>
                  已生效
                </SelectItem>
                <SelectItem value='待确认' className='text-xs'>
                  待确认
                </SelectItem>
                <SelectItem value='草稿' className='text-xs'>
                  草稿
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className='flex items-center gap-2'>
            <span className='hidden text-xs text-muted-foreground tabular-nums xl:inline'>
              共 {filteredMetrics.length} / {metrics.length} 条标准口径
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant='outline'
                  size='sm'
                  className='h-8 gap-1.5 text-xs'
                >
                  <MixerHorizontalIcon className='h-3.5 w-3.5' />
                  列设置
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-44'>
                <DropdownMenuLabel className='text-xs'>
                  辅助列配置
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(
                  [
                    ['metricId', '指标 ID'],
                    ['unit', '单位'],
                    ['formula', '完整计算公式'],
                    ['owner', '责任人'],
                    ['channels', '适用模式'],
                    ['effectiveMonth', '生效账期'],
                    ['lastVerifiedDate', '最近验收'],
                  ] as const
                ).map(([key, label]) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={(v) =>
                      setVisibleCols((p) => ({ ...p, [key]: Boolean(v) }))
                    }
                  >
                    {label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 6 列精简主表（1440px 零横向溢出） */}
        <div className='overflow-x-auto rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='min-w-[200px] pl-4 text-xs'>
                  指标名称 / 编码
                </TableHead>
                {visibleCols.metricId && (
                  <TableHead className='text-xs'>指标 ID</TableHead>
                )}
                <TableHead className='w-[116px] text-xs'>业务域</TableHead>
                <TableHead className='w-[260px] text-xs'>
                  当前口径摘要
                </TableHead>
                {visibleCols.unit && (
                  <TableHead className='w-[76px] text-xs'>单位</TableHead>
                )}
                {visibleCols.formula && (
                  <TableHead className='w-[260px] text-xs'>
                    完整计算公式
                  </TableHead>
                )}
                {visibleCols.owner && (
                  <TableHead className='text-xs'>责任人</TableHead>
                )}
                {visibleCols.channels && (
                  <TableHead className='text-xs'>适用模式</TableHead>
                )}
                <TableHead className='w-[72px] text-xs'>版本</TableHead>
                <TableHead className='w-[96px] text-xs'>确认状态</TableHead>
                {visibleCols.effectiveMonth && (
                  <TableHead className='text-xs'>生效账期</TableHead>
                )}
                {visibleCols.lastVerifiedDate && (
                  <TableHead className='text-xs'>最近验收</TableHead>
                )}
                <TableHead className='w-[64px] pr-4 text-right text-xs'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredMetrics.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={colSpanCount}
                    className='h-24 text-center text-xs text-muted-foreground'
                  >
                    未找到匹配的指标口径记录，请调整搜索词或筛选条件。
                  </TableCell>
                </TableRow>
              ) : (
                filteredMetrics.map((metric) => {
                  const hasDraft = Boolean(draftRevisions[metric.metricId])
                  const isSelected =
                    sheetOpen && selectedMetricId === metric.metricId

                  return (
                    <TableRow
                      key={metric.metricId}
                      className={cn(
                        'cursor-pointer',
                        isSelected
                          ? 'bg-primary/5 hover:bg-primary/10'
                          : 'hover:bg-muted/40'
                      )}
                      onClick={() => openMetricDrawer(metric.metricId, false)}
                    >
                      <TableCell className='pl-4'>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className='min-w-0'>
                              <div className='inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-foreground'>
                                <span>{metric.name}</span>
                                {hasDraft && (
                                  <span className='rounded bg-blue-500/10 px-1 py-0.5 text-[10px] font-normal text-blue-700 dark:text-blue-400'>
                                    含草稿
                                  </span>
                                )}
                              </div>
                              <div className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                                {metric.code}
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side='top' className='max-w-xs text-xs'>
                            <div className='font-mono text-[11px] opacity-80'>
                              {metric.metricId} · {metric.code}
                            </div>
                            {metric.aliases.length > 0 && (
                              <div className='mt-0.5'>
                                别名：{metric.aliases.join(' / ')}
                              </div>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>

                      {visibleCols.metricId && (
                        <TableCell className='font-mono text-xs whitespace-nowrap text-muted-foreground'>
                          {metric.metricId}
                        </TableCell>
                      )}

                      <TableCell className='text-xs whitespace-nowrap text-muted-foreground'>
                        {metric.domain}
                      </TableCell>

                      <TableCell className='max-w-[260px] text-xs text-muted-foreground'>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className='block truncate font-mono text-[11px] text-foreground/90'>
                              {metric.summaryFormula}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side='top' className='max-w-md text-xs'>
                            {metric.formula}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>

                      {visibleCols.unit && (
                        <TableCell className='font-mono text-xs whitespace-nowrap text-muted-foreground'>
                          {metric.unit}
                        </TableCell>
                      )}

                      {visibleCols.formula && (
                        <TableCell className='max-w-[260px] text-xs text-muted-foreground'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='block truncate font-mono text-[11px]'>
                                {metric.formula}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent
                              side='top'
                              className='max-w-md text-xs'
                            >
                              {metric.formula}
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}

                      {visibleCols.owner && (
                        <TableCell className='text-xs whitespace-nowrap text-muted-foreground'>
                          {metric.owner}
                        </TableCell>
                      )}

                      {visibleCols.channels && (
                        <TableCell className='text-xs whitespace-nowrap text-muted-foreground'>
                          {metric.channels.join(' / ')}
                        </TableCell>
                      )}

                      <TableCell className='font-mono text-xs whitespace-nowrap text-muted-foreground'>
                        {metric.version}
                      </TableCell>

                      <TableCell className='whitespace-nowrap'>
                        <ApprovalStatusDot status={metric.approvalStatus} />
                      </TableCell>

                      {visibleCols.effectiveMonth && (
                        <TableCell className='font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums'>
                          {metric.effectiveMonth}
                        </TableCell>
                      )}

                      {visibleCols.lastVerifiedDate && (
                        <TableCell className='font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums'>
                          {metric.lastVerifiedDate}
                        </TableCell>
                      )}

                      <TableCell
                        className='pr-4 text-right'
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-7 w-7'
                              aria-label={`操作 ${metric.name}`}
                            >
                              <MoreHorizontal className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-48'>
                            <DropdownMenuItem
                              className='gap-2 text-xs'
                              onClick={() =>
                                openMetricDrawer(metric.metricId, false)
                              }
                            >
                              <Eye className='h-3.5 w-3.5 text-muted-foreground' />
                              查看口径详情
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className='gap-2 text-xs'
                              onClick={() =>
                                openMetricDrawer(metric.metricId, true)
                              }
                            >
                              <GitCompareArrows className='h-3.5 w-3.5 text-muted-foreground' />
                              改版对比与流转
                            </DropdownMenuItem>
                            {metric.approvalStatus === '已生效' && (
                              <DropdownMenuItem
                                className='gap-2 text-xs'
                                onClick={() =>
                                  handleStartDraftRevision(metric)
                                }
                              >
                                <FilePenLine className='h-3.5 w-3.5 text-muted-foreground' />
                                新建改版草稿
                              </DropdownMenuItem>
                            )}
                            {metric.approvalStatus === '草稿' && (
                              <DropdownMenuItem
                                className='gap-2 text-xs'
                                onClick={() => handleSubmitForReview(metric)}
                              >
                                <Send className='h-3.5 w-3.5 text-muted-foreground' />
                                提交待确认
                              </DropdownMenuItem>
                            )}
                            {metric.approvalStatus === '待确认' && (
                              <DropdownMenuItem
                                className='gap-2 text-xs'
                                onClick={() => handleApproveEffective(metric)}
                              >
                                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                                三方确认并生效
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className='gap-2 text-xs'
                              onClick={() =>
                                navigate({ to: '/data-governance/lineage' })
                              }
                            >
                              <GitBranch className='h-3.5 w-3.5 text-muted-foreground' />
                              查看数仓血缘
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className='gap-2 text-xs'
                              onClick={() =>
                                navigate({
                                  to: '/data-governance/relations' as '/data-governance/lineage',
                                })
                              }
                            >
                              <Network className='h-3.5 w-3.5 text-muted-foreground' />
                              查看例单关系图
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* 公共 75vw 右侧详情抽屉（与 MetricInfoBadge 共用同一组件） */}
      <MetricDetailSheet
        metric={selectedMetric}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        hideDictionaryLink
        defaultOpenRevision={openRevisionOnShow}
        extraSections={workflowSection}
      />
    </TooltipProvider>
  )
}
