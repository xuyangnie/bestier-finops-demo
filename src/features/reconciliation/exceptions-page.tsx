import { useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  History,
  Link2,
  MessageSquareWarning,
  MoreHorizontal,
  RefreshCw,
  Scale,
  Search as SearchIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Label } from '@/components/ui/label'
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
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusDot, type StatusDotTone } from '@/components/ui/status-dot'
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import {
  type ExceptionWorkflowStatus,
  INITIAL_EXCEPTIONS,
  type ReconciliationException,
  type ReconciliationScenario,
  STANDARD_SKU_OPTIONS,
  type VarianceNature,
} from './data'
import { ReconDatePicker, formatYmd } from './components/recon-date-picker'
import { formatUsd } from './utils'

type ExcColKey =
  | 'relatedDoc'
  | 'channel'
  | 'scenario'
  | 'varianceNature'
  | 'category'
  | 'diffAmount'
  | 'summary'
  | 'status'

type DrawerTabKey = 'compare' | 'action' | 'audit'

interface PendingConfirmAction {
  exc: ReconciliationException
  title: string
  description: string
  confirmLabel: string
  params: {
    nextStatus: 'pending' | 'resolved'
    nextWorkflowStatus: ExceptionWorkflowStatus
    actionLabel: string
    referenceDoc: string
    note: string
    toastTitle: string
    toastDesc: string
  }
}

const EXC_COL_LABELS: Record<ExcColKey, string> = {
  relatedDoc: '关联单据',
  channel: '渠道',
  scenario: '对账场景',
  varianceNature: '差异性质',
  category: '异常分类',
  diffAmount: '差异金额',
  summary: '差异说明',
  status: '处理状态',
}

function getWorkflowStatusTone(
  workflowStatus: ExceptionWorkflowStatus
): StatusDotTone {
  switch (workflowStatus) {
    case '待处理':
      return 'danger'
    case '跨日挂账 (7天)':
    case '外部申诉中':
    case '调账审批中':
      return 'warning'
    case '已闭环':
    case '已自动核销':
    case '已关闭':
      return 'success'
    default:
      return 'neutral'
  }
}

function getDiffAmountClass(exc: ReconciliationException): string {
  if (exc.status === 'resolved') {
    return 'text-muted-foreground'
  }
  if (exc.diffAmountUsd < 0) {
    return 'text-destructive'
  }
  if (Math.abs(exc.diffAmountUsd) >= 100) {
    return 'text-amber-700 dark:text-amber-400'
  }
  return 'text-foreground'
}

export function ExceptionsPage() {
  const [exceptions, setExceptions] =
    useState<ReconciliationException[]>(INITIAL_EXCEPTIONS)
  const [excFilter, setExcFilter] = useState<'all' | 'pending' | 'resolved'>(
    'all'
  )
  const [scenarioFilter, setScenarioFilter] = useState<
    'all' | ReconciliationScenario
  >('all')
  const [natureFilter, setNatureFilter] = useState<'all' | VarianceNature>(
    'all'
  )
  const [visibleCols, setVisibleCols] = useState<Record<ExcColKey, boolean>>({
    relatedDoc: false,
    channel: true,
    scenario: true,
    varianceNature: false,
    category: true,
    diffAmount: true,
    summary: false,
    status: true,
  })

  const toggleCol = (key: ExcColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [excSearch, setExcSearch] = useState('')
  const [selectedExcId, setSelectedExcId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<DrawerTabKey>('compare')
  const [selectedSku, setSelectedSku] = useState<string>('BS-SHELF-004')
  const [confirmAction, setConfirmAction] =
    useState<PendingConfirmAction | null>(null)

  const selectedExc = useMemo(
    () => exceptions.find((item) => item.id === selectedExcId) ?? null,
    [exceptions, selectedExcId]
  )

  const visibleColumnCount = useMemo(
    () => 2 + Object.values(visibleCols).filter(Boolean).length,
    [visibleCols]
  )

  const dateScopedExceptions = useMemo(() => {
    if (!selectedDate) return exceptions
    const ymd = formatYmd(selectedDate)
    if (ymd === '2026-02-28') {
      return exceptions.filter(
        (e) =>
          e.status === 'pending' ||
          e.auditLogs.some((log) => log.timestamp.startsWith(ymd))
      )
    }
    return exceptions.filter(
      (e) =>
        e.auditLogs.some((log) => log.timestamp.startsWith(ymd)) ||
        Boolean(e.resolvedAt?.startsWith(ymd))
    )
  }, [exceptions, selectedDate])

  const pendingExcCount = useMemo(
    () => dateScopedExceptions.filter((e) => e.status === 'pending').length,
    [dateScopedExceptions]
  )

  const orphanBlockedCount = useMemo(
    () =>
      dateScopedExceptions.filter(
        (e) => e.actionType === 'sku_mapping' && e.status === 'pending'
      ).length,
    [dateScopedExceptions]
  )

  const skuMappingRate = orphanBlockedCount > 0 ? 99.4 : 100.0

  const filteredExceptions = useMemo(() => {
    return dateScopedExceptions.filter((item) => {
      if (excFilter !== 'all' && item.status !== excFilter) return false
      if (scenarioFilter !== 'all' && item.scenario !== scenarioFilter)
        return false
      if (natureFilter !== 'all' && item.varianceNature !== natureFilter)
        return false
      if (excSearch.trim()) {
        const q = excSearch.toLowerCase()
        return (
          item.orderNo.toLowerCase().includes(q) ||
          item.relatedDocNo.toLowerCase().includes(q) ||
          item.channelName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.scenario.toLowerCase().includes(q) ||
          item.varianceNature.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [dateScopedExceptions, excFilter, scenarioFilter, natureFilter, excSearch])

  const handleOpenException = (
    exc: ReconciliationException,
    tab: DrawerTabKey = 'compare'
  ) => {
    setSelectedExcId(exc.id)
    setActiveTab(tab)
    if (exc.suggestedSku) {
      setSelectedSku(exc.suggestedSku)
    }
  }

  const handleTransitionException = (
    exc: ReconciliationException,
    params: {
      nextStatus: 'pending' | 'resolved'
      nextWorkflowStatus: ExceptionWorkflowStatus
      actionLabel: string
      referenceDoc: string
      note: string
      toastTitle: string
      toastDesc: string
    }
  ) => {
    const timestamp = '2026-02-28 14:35'
    setExceptions((prev) =>
      prev.map((item) =>
        item.id === exc.id
          ? {
              ...item,
              status: params.nextStatus,
              workflowStatus: params.nextWorkflowStatus,
              resolvedNote:
                params.nextStatus === 'resolved'
                  ? params.note
                  : item.resolvedNote,
              resolvedAt:
                params.nextStatus === 'resolved'
                  ? `${timestamp} (刚刚)`
                  : item.resolvedAt,
              auditLogs: [
                ...item.auditLogs,
                {
                  id: `LOG-${Date.now()}`,
                  timestamp,
                  operator: '当前财务复核员',
                  action: params.actionLabel,
                  referenceDoc: params.referenceDoc,
                  note: params.note,
                },
              ],
            }
          : item
      )
    )
    toast.success(params.toastTitle, { description: params.toastDesc })
  }

  const requestConfirmVerify = (exc: ReconciliationException) => {
    const note =
      exc.actionType === 'backfill'
        ? '已核对 2026-02-04 已知部分退款 REF-202602-104（-$30.00，退货数 0），归入 2026-02 销售退回与折让且不重复生单'
        : `财务已核验单据 ${exc.orderNo} 凭据无误并完成核销关闭`

    setConfirmAction({
      exc,
      title: '确认核对无误并关闭差异',
      description: `单据 ${exc.orderNo}（差异金额 ${formatUsd(exc.diffAmountUsd, true)}）将被标记为已核销关闭，同时解除关联凭证阻断并写入审计日志。`,
      confirmLabel: '确认核对无误',
      params: {
        nextStatus: 'resolved',
        nextWorkflowStatus: '已闭环',
        actionLabel: '确认核对无误',
        referenceDoc: exc.relatedDocNo,
        note,
        toastTitle: '已确认核对无误',
        toastDesc: `单据 ${exc.orderNo} 已核销关闭，关联凭证已解锁。`,
      },
    })
  }

  const requestConfirmWriteOff = (exc: ReconciliationException) => {
    setConfirmAction({
      exc,
      title: '提交调账核销审批',
      description: `将为单据 ${exc.orderNo} 生成手工调账核销申请单（金额 ${formatUsd(exc.diffAmountUsd, true)}），提交财务主管复核审批后过账。`,
      confirmLabel: '确认提交审批',
      params: {
        nextStatus: 'pending',
        nextWorkflowStatus: '调账审批中',
        actionLabel: '调账核销（提交审批）',
        referenceDoc: `ADJ-${exc.orderNo}`,
        note: `已生成手工调账核销申请单（金额 ${formatUsd(exc.diffAmountUsd, true)}），提交财务经理复核审批后过账`,
        toastTitle: '已提交调账核销审批',
        toastDesc: `单据 ${exc.orderNo} 调账申请已送交财务主管审批。`,
      },
    })
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5'>
        {/* Clean Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex flex-wrap items-center gap-3'>
            <h1 className='text-2xl font-bold tracking-tight'>差异处理中心</h1>
            <ReconDatePicker
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              allLabel='2026-02 整月'
            />
            <StatusDot
              tone={pendingExcCount > 0 ? 'warning' : 'success'}
              label={
                pendingExcCount > 0
                  ? `${pendingExcCount} 笔待处理`
                  : '全部已处理'
              }
              className='tabular-nums'
            />
          </div>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() =>
                toast.success('已完成 2026-02 全渠道质量校验扫描', {
                  description:
                    'ODS vs ADS 总量守恒差额 $0.00，主键重复计数 0 异常。',
                })
              }
            >
              <RefreshCw className='mr-2 h-4 w-4' />
              重新执行校验
            </Button>
            <BusinessFlowMoreButton
              flowId='exceptions'
              currentNodeId='step-4-recon'
            />
          </div>
        </div>

        {/* 1-Line Minimal Quality Gate Summary Strip */}
        <div className='flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-sm'>
          <div className='flex items-center gap-1.5'>
            <Scale className='h-4 w-4 text-muted-foreground' />
            <span className='text-muted-foreground'>总量守恒</span>
            <span className='font-mono font-semibold tabular-nums text-foreground'>
              $0.00
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-1.5'>
            <ShieldCheck className='h-4 w-4 text-muted-foreground' />
            <span className='text-muted-foreground'>重复计数</span>
            <span className='font-mono font-semibold tabular-nums text-foreground'>
              0
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-1.5'>
            <Link2 className='h-4 w-4 text-muted-foreground' />
            <span className='text-muted-foreground'>SKU 映射率</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                orphanBlockedCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-foreground'
              }`}
            >
              {skuMappingRate.toFixed(1)}%
            </span>
            {orphanBlockedCount > 0 && (
              <span className='text-xs text-amber-700 dark:text-amber-400'>
                （{orphanBlockedCount} 个孤儿 ASIN 拦截）
              </span>
            )}
          </div>

          <span className='ms-auto hidden text-xs text-muted-foreground tabular-nums lg:inline'>
            记账汇率 1 USD = 7.20 RMB
          </span>
        </div>

        {/* Single-Focus Exceptions Table Section */}
        <div className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <div className='relative w-full sm:w-64'>
                <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
                <Input
                  placeholder='搜索单号 / 关联单据 / 渠道 / ASIN...'
                  value={excSearch}
                  onChange={(e) => setExcSearch(e.target.value)}
                  className='h-9 pl-8 text-sm'
                />
              </div>

              <Select
                value={scenarioFilter}
                onValueChange={(v) =>
                  setScenarioFilter(v as 'all' | ReconciliationScenario)
                }
              >
                <SelectTrigger className='h-9 w-[150px] text-xs'>
                  <SelectValue placeholder='对账场景' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部对账场景</SelectItem>
                  <SelectItem value='交易与退款'>交易与退款</SelectItem>
                  <SelectItem value='商超应收'>商超应收</SelectItem>
                  <SelectItem value='结算与资金'>结算与资金</SelectItem>
                  <SelectItem value='海外仓与物流'>海外仓与物流</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={natureFilter}
                onValueChange={(v) =>
                  setNatureFilter(v as 'all' | VarianceNature)
                }
              >
                <SelectTrigger className='h-9 w-[136px] text-xs'>
                  <SelectValue placeholder='差异性质' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>全部差异性质</SelectItem>
                  <SelectItem value='短款'>短款</SelectItem>
                  <SelectItem value='长款'>长款</SelectItem>
                  <SelectItem value='渠道单边'>渠道单边</SelectItem>
                  <SelectItem value='尾差'>尾差</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='flex items-center gap-2'>
              <div className='flex items-center rounded-md border p-0.5'>
                {(
                  [
                    { key: 'all', label: '全部' },
                    { key: 'pending', label: '待处理' },
                    { key: 'resolved', label: '已处理' },
                  ] as const
                ).map((tab) => (
                  <Button
                    key={tab.key}
                    size='sm'
                    variant={excFilter === tab.key ? 'secondary' : 'ghost'}
                    className='h-7 px-3 text-xs'
                    onClick={() => setExcFilter(tab.key)}
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 gap-1.5 text-xs'
                  >
                    <MixerHorizontalIcon className='h-3.5 w-3.5' />
                    列设置
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-40'>
                  <DropdownMenuLabel className='text-xs'>
                    显示列
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {(Object.keys(EXC_COL_LABELS) as ExcColKey[]).map((colKey) => (
                    <DropdownMenuCheckboxItem
                      key={colKey}
                      className='text-xs'
                      checked={visibleCols[colKey]}
                      onCheckedChange={() => toggleCol(colKey)}
                    >
                      {EXC_COL_LABELS[colKey]}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <TooltipProvider delayDuration={150}>
            <div className='overflow-x-auto rounded-md border bg-card'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className='whitespace-nowrap'>单据编号</TableHead>
                    {visibleCols.relatedDoc && (
                      <TableHead className='whitespace-nowrap'>
                        关联单据
                      </TableHead>
                    )}
                    {visibleCols.channel && (
                      <TableHead className='whitespace-nowrap'>渠道</TableHead>
                    )}
                    {visibleCols.scenario && (
                      <TableHead className='whitespace-nowrap'>
                        对账场景
                      </TableHead>
                    )}
                    {visibleCols.varianceNature && (
                      <TableHead className='whitespace-nowrap'>
                        差异性质
                      </TableHead>
                    )}
                    {visibleCols.category && (
                      <TableHead className='whitespace-nowrap'>
                        异常分类
                      </TableHead>
                    )}
                    {visibleCols.diffAmount && (
                      <TableHead className='text-right whitespace-nowrap'>
                        差异金额
                      </TableHead>
                    )}
                    {visibleCols.summary && (
                      <TableHead className='whitespace-nowrap'>
                        差异说明
                      </TableHead>
                    )}
                    {visibleCols.status && (
                      <TableHead className='w-[128px] whitespace-nowrap'>
                        处理状态
                      </TableHead>
                    )}
                    <TableHead className='w-[64px] text-right whitespace-nowrap'>
                      操作
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExceptions.map((exc) => (
                    <TableRow
                      key={exc.id}
                      className='cursor-pointer hover:bg-muted/50'
                      onClick={() => handleOpenException(exc)}
                    >
                      <TableCell className='font-mono text-xs font-medium whitespace-nowrap'>
                        {exc.orderNo}
                      </TableCell>
                      {visibleCols.relatedDoc && (
                        <TableCell className='max-w-[160px]'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='block truncate font-mono text-xs text-muted-foreground'>
                                {exc.relatedDocNo}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side='top' className='p-2 text-xs'>
                              {exc.relatedDocNo}
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}
                      {visibleCols.channel && (
                        <TableCell className='text-xs whitespace-nowrap'>
                          <span className='text-foreground'>
                            {exc.channelName}
                          </span>
                          <span className='ml-1.5 text-muted-foreground'>
                            {exc.channelMode}
                          </span>
                        </TableCell>
                      )}
                      {visibleCols.scenario && (
                        <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                          {exc.scenario}
                        </TableCell>
                      )}
                      {visibleCols.varianceNature && (
                        <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                          {exc.varianceNature}
                        </TableCell>
                      )}
                      {visibleCols.category && (
                        <TableCell className='text-xs text-foreground whitespace-nowrap'>
                          {exc.category}
                        </TableCell>
                      )}
                      {visibleCols.diffAmount && (
                        <TableCell className='text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap'>
                          <span className={getDiffAmountClass(exc)}>
                            {formatUsd(exc.diffAmountUsd, true)}
                          </span>
                        </TableCell>
                      )}
                      {visibleCols.summary && (
                        <TableCell className='max-w-[200px]'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='block truncate text-xs text-muted-foreground'>
                                {exc.summary}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side='top' className='max-w-sm p-2.5'>
                              <p className='text-xs leading-relaxed'>
                                {exc.summary}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}
                      {visibleCols.status && (
                        <TableCell className='whitespace-nowrap'>
                          <StatusDot
                            tone={getWorkflowStatusTone(exc.workflowStatus)}
                            label={exc.workflowStatus}
                          />
                        </TableCell>
                      )}
                      <TableCell
                        className='text-right'
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-8 w-8'
                              onClick={(e) => e.stopPropagation()}
                              aria-label='操作'
                            >
                              <MoreHorizontal className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-44'>
                            <DropdownMenuItem
                              onClick={() => handleOpenException(exc, 'compare')}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查看详情与处置
                            </DropdownMenuItem>
                            {exc.status === 'pending' && (
                              <>
                                <DropdownMenuSeparator />
                                {exc.actionType === 'sku_mapping' ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleOpenException(exc, 'action')
                                    }
                                  >
                                    <Link2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    补录 SKU 映射
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    onClick={() => requestConfirmVerify(exc)}
                                  >
                                    <CheckCircle2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    确认核对无误
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleTransitionException(exc, {
                                      nextStatus: 'pending',
                                      nextWorkflowStatus: '跨日挂账 (7天)',
                                      actionLabel: '跨日挂账 (7天)',
                                      referenceDoc: `SUSP-${exc.orderNo}`,
                                      note: '因跨期/清算在途时间差，暂挂其他应收/应付过渡科目 7 天，到期自动复核提醒',
                                      toastTitle: '已转入跨日挂账 (7天)',
                                      toastDesc: `单据 ${exc.orderNo} 已挂账跟踪，7 天后未自动平账将升级预警。`,
                                    })
                                  }
                                >
                                  <Clock className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  跨日挂账 (7天)
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredExceptions.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={visibleColumnCount}
                        className='h-24 text-center text-sm text-muted-foreground'
                      >
                        <div className='flex flex-col items-center justify-center gap-2'>
                          <span>
                            {selectedDate
                              ? `${formatYmd(selectedDate)} 暂无匹配的对账差异记录`
                              : '当前筛选条件下暂无对账差异记录'}
                          </span>
                          {selectedDate && (
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              className='h-7 text-xs'
                              onClick={() => setSelectedDate(undefined)}
                            >
                              查看 2026-02 整月
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TooltipProvider>
        </div>
      </Main>

      {/* L2 75vw Exception Detail Sheet with L3 3 Tabs */}
      <Sheet
        open={Boolean(selectedExc)}
        onOpenChange={(open) => {
          if (!open) setSelectedExcId(null)
        }}
      >
        <SheetContent side='right' size='l2'>
          {selectedExc && (
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as DrawerTabKey)}
              className='flex h-full flex-col gap-0'
            >
              <SheetHeader className='border-b px-6 pt-5 pb-4 pe-12'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex flex-wrap items-center gap-3'>
                    <SheetTitle className='font-mono text-lg'>
                      {selectedExc.orderNo}
                    </SheetTitle>
                    <span className='text-xs text-muted-foreground'>
                      {selectedExc.channelName} · {selectedExc.channelMode}
                    </span>
                    <StatusDot
                      tone={getWorkflowStatusTone(selectedExc.workflowStatus)}
                      label={selectedExc.workflowStatus}
                    />
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${getDiffAmountClass(selectedExc)}`}
                  >
                    差异 {formatUsd(selectedExc.diffAmountUsd, true)}
                  </span>
                </div>
                <SheetDescription className='mt-1 text-xs'>
                  {selectedExc.scenario} · {selectedExc.category}（
                  {selectedExc.varianceNature}）· 账期 {selectedExc.period} ·
                  关联单据{' '}
                  <span className='font-mono'>{selectedExc.relatedDocNo}</span>
                </SheetDescription>
              </SheetHeader>

              <div className='border-b bg-muted/20 px-6 py-2.5'>
                <TabsList>
                  <TabsTrigger value='compare' className='px-3 text-xs'>
                    <FileSpreadsheet className='h-3.5 w-3.5' />
                    数据比对
                  </TabsTrigger>
                  <TabsTrigger value='action' className='px-3 text-xs'>
                    <Sparkles className='h-3.5 w-3.5' />
                    AI 归因与处置
                  </TabsTrigger>
                  <TabsTrigger value='audit' className='px-3 text-xs'>
                    <History className='h-3.5 w-3.5' />
                    审计日志 ({selectedExc.auditLogs.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                {/* L3 Tab 1: Raw Document Comparison & Evidence */}
                <TabsContent value='compare' className='mt-0 space-y-5'>
                  <div className='grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-4 text-xs sm:grid-cols-4'>
                    <div>
                      <div className='text-muted-foreground'>关联单据</div>
                      <div className='mt-1 font-mono font-medium break-all text-foreground'>
                        {selectedExc.relatedDocNo}
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground'>差异性质</div>
                      <div className='mt-1 font-medium text-foreground'>
                        {selectedExc.varianceNature} · {selectedExc.scenario}
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground'>系统应收总额</div>
                      <div className='mt-1 font-mono font-semibold tabular-nums text-foreground'>
                        {formatUsd(selectedExc.systemReceivableUsd)}
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground'>平台结算总额</div>
                      <div className='mt-1 font-mono font-semibold tabular-nums text-foreground'>
                        {formatUsd(selectedExc.platformSettlementUsd)}
                      </div>
                    </div>
                  </div>

                  <div className='space-y-2.5'>
                    <div className='flex items-center justify-between gap-2'>
                      <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                        <FileSpreadsheet className='h-4 w-4 text-muted-foreground' />
                        双边原始数据比对（系统应收 vs 平台结算）
                      </h3>
                      <span
                        className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${getDiffAmountClass(selectedExc)}`}
                      >
                        净差异：{formatUsd(selectedExc.diffAmountUsd, true)}
                      </span>
                    </div>
                    <div className='overflow-x-auto rounded-md border'>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className='min-w-[200px] text-xs'>
                              核算项目
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              系统应收
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              平台结算
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              差额
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedExc.comparisonLines.map((line) => (
                            <TableRow
                              key={line.label}
                              className={
                                line.isHighlight
                                  ? 'bg-amber-500/5 font-medium'
                                  : ''
                              }
                            >
                              <TableCell className='text-xs leading-relaxed whitespace-normal'>
                                {line.label}
                              </TableCell>
                              <TableCell className='text-right font-mono text-xs tabular-nums whitespace-normal'>
                                {line.systemAmount}
                              </TableCell>
                              <TableCell className='text-right font-mono text-xs tabular-nums whitespace-normal'>
                                {line.platformAmount}
                              </TableCell>
                              <TableCell
                                className={`text-right font-mono text-xs tabular-nums whitespace-normal ${
                                  line.isHighlight
                                    ? 'font-semibold text-destructive'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {line.diff}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <div className='space-y-1.5 rounded-lg border p-4'>
                    <h4 className='text-xs font-semibold text-foreground'>
                      差异说明与原始凭据
                    </h4>
                    <p className='text-xs leading-relaxed text-muted-foreground'>
                      {selectedExc.summary}
                    </p>
                  </div>
                </TabsContent>

                {/* L3 Tab 2: AI Attribution & Financial Resolution Actions */}
                <TabsContent value='action' className='mt-0 space-y-5'>
                  <div className='rounded-lg border bg-muted/20 p-4'>
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-1.5 text-sm font-semibold'>
                        <Sparkles className='h-4 w-4 text-primary' />
                        AI 归因分析
                      </div>
                      <span className='font-mono text-xs text-muted-foreground tabular-nums'>
                        置信度 {selectedExc.aiAttribution.confidence}%
                      </span>
                    </div>
                    <p className='mt-2 text-sm leading-relaxed text-foreground/90'>
                      {selectedExc.aiAttribution.rootCause}
                    </p>
                    <ul className='mt-3 space-y-1.5 text-xs text-muted-foreground'>
                      {selectedExc.aiAttribution.evidence.map((ev) => (
                        <li key={ev} className='flex items-start gap-2'>
                          <ArrowRight className='mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                          <span>{ev}</span>
                        </li>
                      ))}
                    </ul>
                    <Separator className='my-3' />
                    <div className='text-xs font-medium text-foreground'>
                      建议动作：{selectedExc.aiAttribution.recommendedAction}
                    </div>
                  </div>

                  {selectedExc.status === 'resolved' ? (
                    <div className='rounded-lg border p-4'>
                      <div className='flex items-center justify-between gap-2'>
                        <StatusDot
                          tone='success'
                          label={`该差异已完成核销处理（${selectedExc.workflowStatus}）`}
                        />
                        {selectedExc.resolvedAt && (
                          <span className='font-mono text-xs text-muted-foreground tabular-nums'>
                            {selectedExc.resolvedAt}
                          </span>
                        )}
                      </div>
                      <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                        处理结论：{selectedExc.resolvedNote}
                      </p>
                    </div>
                  ) : (
                    <div className='space-y-4 rounded-lg border p-4'>
                      <div className='flex items-center justify-between gap-2'>
                        <h4 className='text-sm font-semibold'>
                          财务差异处置动作
                        </h4>
                        <span className='text-xs text-muted-foreground'>
                          所有操作将自动写入「审计日志」
                        </span>
                      </div>

                      {selectedExc.actionType === 'sku_mapping' && (
                        <div className='space-y-2'>
                          <Label htmlFor='sku-map-select' className='text-xs'>
                            外部 ASIN{' '}
                            <span className='font-mono font-semibold'>
                              {selectedExc.orphanAsin}
                            </span>{' '}
                            映射到内部标准 SKU
                          </Label>
                          <Select
                            value={selectedSku}
                            onValueChange={setSelectedSku}
                          >
                            <SelectTrigger id='sku-map-select'>
                              <SelectValue placeholder='选择内部标准 SKU' />
                            </SelectTrigger>
                            <SelectContent>
                              {STANDARD_SKU_OPTIONS.map((sku) => (
                                <SelectItem key={sku.code} value={sku.code}>
                                  {sku.code} — {sku.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div className='flex flex-wrap gap-2'>
                        {selectedExc.actionType === 'sku_mapping' ? (
                          <Button
                            onClick={() =>
                              handleTransitionException(selectedExc, {
                                nextStatus: 'resolved',
                                nextWorkflowStatus: '已闭环',
                                actionLabel: `补录 SKU 映射并重跑 (${selectedExc.orphanAsin} → ${selectedSku})`,
                                referenceDoc: `${selectedExc.orphanAsin} → ${selectedSku}`,
                                note: `已补录映射 ${selectedExc.orphanAsin} → ${selectedSku}，完成 DWD→ADS 幂等重跑并解除质量闸门阻断`,
                                toastTitle: '已补录 SKU 映射并重跑完成',
                                toastDesc: `孤儿 ASIN ${selectedExc.orphanAsin} 已关联至 ${selectedSku}，SKU 映射完整率恢复至 100.0%。`,
                              })
                            }
                          >
                            <Link2 className='mr-2 h-4 w-4' />
                            补录映射并重跑
                          </Button>
                        ) : (
                          <Button
                            onClick={() => requestConfirmVerify(selectedExc)}
                          >
                            <CheckCircle2 className='mr-2 h-4 w-4' />
                            确认核对无误
                          </Button>
                        )}

                        <Button
                          variant='outline'
                          onClick={() =>
                            handleTransitionException(selectedExc, {
                              nextStatus: 'pending',
                              nextWorkflowStatus: '跨日挂账 (7天)',
                              actionLabel: '跨日挂账 (7天)',
                              referenceDoc: `SUSP-${selectedExc.orderNo}`,
                              note: '因跨期/清算在途时间差，暂挂其他应收/应付过渡科目 7 天，到期自动复核提醒',
                              toastTitle: '已转入跨日挂账 (7天)',
                              toastDesc: `单据 ${selectedExc.orderNo} 已挂账跟踪，7 天后未自动平账将升级预警。`,
                            })
                          }
                        >
                          <Clock className='mr-2 h-4 w-4' />
                          跨日挂账 (7天)
                        </Button>

                        <Button
                          variant='outline'
                          onClick={() =>
                            handleTransitionException(selectedExc, {
                              nextStatus: 'pending',
                              nextWorkflowStatus: '外部申诉中',
                              actionLabel: '发起外部申诉',
                              referenceDoc: `CASE-${selectedExc.orderNo}`,
                              note: `维持「待申诉争议款」暂挂其他应收款 ${formatUsd(Math.abs(selectedExc.diffAmountUsd))}，已转交渠道运营向平台发起争议申诉`,
                              toastTitle: '已发起外部申诉（暂挂争议款）',
                              toastDesc: `单据 ${selectedExc.orderNo} 已进入外部申诉跟踪流程，未计入当期损益。`,
                            })
                          }
                        >
                          <MessageSquareWarning className='mr-2 h-4 w-4' />
                          发起外部申诉
                        </Button>

                        <Button
                          variant='outline'
                          onClick={() => requestConfirmWriteOff(selectedExc)}
                        >
                          <FileCheck2 className='mr-2 h-4 w-4' />
                          调账核销（提交审批）
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* L3 Tab 3: Audit Log Timeline */}
                <TabsContent value='audit' className='mt-0 space-y-3'>
                  <div className='flex items-center justify-between'>
                    <h4 className='flex items-center gap-1.5 text-sm font-semibold'>
                      <History className='h-4 w-4 text-muted-foreground' />
                      流转与审计日志
                    </h4>
                    <span className='text-xs text-muted-foreground tabular-nums'>
                      共 {selectedExc.auditLogs.length} 条记录
                    </span>
                  </div>
                  <div className='space-y-3 rounded-lg border bg-muted/20 p-4'>
                    {selectedExc.auditLogs.map((log, index) => (
                      <div key={log.id} className='flex gap-3'>
                        <div className='flex flex-col items-center'>
                          <div className='mt-1 h-2 w-2 rounded-full bg-foreground/70' />
                          {index < selectedExc.auditLogs.length - 1 && (
                            <div className='mt-1 w-px flex-1 bg-border' />
                          )}
                        </div>
                        <div className='flex-1 pb-2'>
                          <div className='flex flex-wrap items-center justify-between gap-2'>
                            <span className='text-xs font-semibold text-foreground'>
                              {log.action}
                            </span>
                            <span className='font-mono text-[11px] text-muted-foreground tabular-nums'>
                              {log.timestamp}
                            </span>
                          </div>
                          <div className='mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
                            <span>操作人：{log.operator}</span>
                            <span>·</span>
                            <span className='font-mono'>
                              凭据：{log.referenceDoc}
                            </span>
                          </div>
                          {log.note && (
                            <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                              {log.note}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          )}
        </SheetContent>
      </Sheet>

      {/* L3 Confirmation Dialog for Sensitive Financial Actions */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null)
        }}
      >
        <DialogContent className='sm:max-w-md'>
          {confirmAction && (
            <>
              <DialogHeader>
                <DialogTitle>{confirmAction.title}</DialogTitle>
                <DialogDescription className='leading-relaxed'>
                  {confirmAction.description}
                </DialogDescription>
              </DialogHeader>
              <div className='rounded-md border bg-muted/30 p-3 text-xs space-y-1'>
                <div className='flex justify-between gap-2'>
                  <span className='text-muted-foreground'>凭据编号</span>
                  <span className='font-mono text-foreground'>
                    {confirmAction.params.referenceDoc}
                  </span>
                </div>
                <div className='flex justify-between gap-2'>
                  <span className='text-muted-foreground'>差异金额</span>
                  <span className='font-mono font-semibold tabular-nums text-foreground'>
                    {formatUsd(confirmAction.exc.diffAmountUsd, true)}
                  </span>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setConfirmAction(null)}
                >
                  取消
                </Button>
                <Button
                  type='button'
                  onClick={() => {
                    handleTransitionException(
                      confirmAction.exc,
                      confirmAction.params
                    )
                    setConfirmAction(null)
                  }}
                >
                  {confirmAction.confirmLabel}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
