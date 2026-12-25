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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import {
  formatUsd,
  getChannelBadgeClass,
  getVarianceNatureBadgeClass,
  getWorkflowStatusBadgeClass,
} from './utils'

type ExcColKey =
  | 'relatedDoc'
  | 'channel'
  | 'scenario'
  | 'varianceNature'
  | 'category'
  | 'diffAmount'
  | 'summary'
  | 'status'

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
    relatedDoc: true,
    channel: true,
    scenario: true,
    varianceNature: true,
    category: true,
    diffAmount: true,
    summary: true,
    status: true,
  })

  const toggleCol = (key: ExcColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [excSearch, setExcSearch] = useState('')
  const [selectedExcId, setSelectedExcId] = useState<string | null>(null)
  const [selectedSku, setSelectedSku] = useState<string>('BS-SHELF-004')

  const selectedExc = useMemo(
    () => exceptions.find((item) => item.id === selectedExcId) ?? null,
    [exceptions, selectedExcId]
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

  const handleOpenException = (exc: ReconciliationException) => {
    setSelectedExcId(exc.id)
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
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl font-bold tracking-tight'>差异处理中心</h1>
            <ReconDatePicker
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              allLabel='2026-02 整月'
            />
            <Badge
              variant={pendingExcCount > 0 ? 'outline' : 'secondary'}
              className={
                pendingExcCount > 0
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 tabular-nums dark:text-amber-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 tabular-nums dark:text-emerald-300'
              }
            >
              {pendingExcCount > 0
                ? `${pendingExcCount} 笔待处理`
                : '全部已闭环'}
            </Badge>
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
            <Scale className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>总量守恒</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              $0.00
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-1.5'>
            <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>重复计数</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              0
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-1.5'>
            <Link2
              className={`h-4 w-4 ${
                orphanBlockedCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <span className='text-muted-foreground'>SKU 映射率</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                orphanBlockedCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {skuMappingRate.toFixed(1)}%
            </span>
            {orphanBlockedCount > 0 && (
              <span className='text-xs text-amber-700 dark:text-amber-300'>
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
                    { key: 'resolved', label: '已闭环' },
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
                    <TableHead>业务单号</TableHead>
                    {visibleCols.relatedDoc && <TableHead>关联单据</TableHead>}
                    {visibleCols.channel && <TableHead>渠道</TableHead>}
                    {visibleCols.scenario && <TableHead>对账场景</TableHead>}
                    {visibleCols.varianceNature && (
                      <TableHead>差异性质</TableHead>
                    )}
                    {visibleCols.category && <TableHead>异常分类</TableHead>}
                    {visibleCols.diffAmount && (
                      <TableHead className='text-right'>差异金额</TableHead>
                    )}
                    {visibleCols.summary && <TableHead>差异说明</TableHead>}
                    {visibleCols.status && <TableHead>处理状态</TableHead>}
                    <TableHead className='text-right'>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExceptions.map((exc) => (
                    <TableRow
                      key={exc.id}
                      className='cursor-pointer hover:bg-muted/50'
                      onClick={() => handleOpenException(exc)}
                    >
                      <TableCell className='font-mono text-xs font-medium'>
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
                        <TableCell>
                          <div className='flex items-center gap-1.5'>
                            <span className='text-xs'>{exc.channelName}</span>
                            <Badge
                              variant='outline'
                              className={`text-[10px] ${getChannelBadgeClass(exc.channelMode)}`}
                            >
                              {exc.channelMode}
                            </Badge>
                          </div>
                        </TableCell>
                      )}
                      {visibleCols.scenario && (
                        <TableCell className='text-xs text-muted-foreground'>
                          {exc.scenario}
                        </TableCell>
                      )}
                      {visibleCols.varianceNature && (
                        <TableCell>
                          <Badge
                            variant='outline'
                            className={`text-[11px] ${getVarianceNatureBadgeClass(exc.varianceNature)}`}
                          >
                            {exc.varianceNature}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.category && (
                        <TableCell>
                          <Badge
                            variant='secondary'
                            className='text-[11px] font-normal'
                          >
                            {exc.category}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.diffAmount && (
                        <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                          <span
                            className={
                              exc.status === 'resolved'
                                ? 'text-muted-foreground'
                                : exc.diffAmountUsd < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                            }
                          >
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
                        <TableCell>
                          <Badge
                            variant='outline'
                            className={`text-[11px] ${getWorkflowStatusBadgeClass(exc.workflowStatus)}`}
                          >
                            {exc.workflowStatus}
                          </Badge>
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
                              onClick={() => handleOpenException(exc)}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查看对比与处理
                            </DropdownMenuItem>
                            {exc.status === 'pending' && (
                              <>
                                <DropdownMenuSeparator />
                                {exc.actionType === 'sku_mapping' ? (
                                  <DropdownMenuItem
                                    onClick={() => handleOpenException(exc)}
                                  >
                                    <Link2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    补录 SKU 映射
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleTransitionException(exc, {
                                        nextStatus: 'resolved',
                                        nextWorkflowStatus: '已闭环',
                                        actionLabel: '确认勾稽闭环',
                                        referenceDoc: exc.relatedDocNo,
                                        note:
                                          exc.actionType === 'backfill'
                                            ? '已确认勾稽 2026-02-04 已知部分退款 REF-202602-104（-$30.00，退货数 0），归入 2026-02 销售退回与折让且不重复生单'
                                            : `财务已核验单据 ${exc.orderNo} 勾稽证据并完成业财闭环`,
                                        toastTitle: '已确认勾稽闭环',
                                        toastDesc: `单据 ${exc.orderNo} 已标记为已闭环，关联凭证已解锁。`,
                                      })
                                    }
                                  >
                                    <CheckCircle2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    确认勾稽闭环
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
                        colSpan={10}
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

      {/* Exception Detail Sheet */}
      <Sheet
        open={Boolean(selectedExc)}
        onOpenChange={(open) => {
          if (!open) setSelectedExcId(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          {selectedExc && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge
                    variant='outline'
                    className={getChannelBadgeClass(selectedExc.channelMode)}
                  >
                    {selectedExc.channelName} · {selectedExc.channelMode}
                  </Badge>
                  <Badge variant='secondary'>{selectedExc.scenario}</Badge>
                  <Badge
                    variant='outline'
                    className={getVarianceNatureBadgeClass(
                      selectedExc.varianceNature
                    )}
                  >
                    {selectedExc.varianceNature}
                  </Badge>
                  <Badge
                    variant='outline'
                    className={getWorkflowStatusBadgeClass(
                      selectedExc.workflowStatus
                    )}
                  >
                    {selectedExc.workflowStatus}
                  </Badge>
                </div>
                <SheetTitle className='mt-2 font-mono text-lg'>
                  {selectedExc.orderNo}
                </SheetTitle>
                <SheetDescription>
                  关联单据：{selectedExc.relatedDocNo} · 账期{' '}
                  {selectedExc.period} · 分类：{selectedExc.category}
                </SheetDescription>
              </SheetHeader>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <div className='flex flex-col gap-6'>
                {/* Section 1: Raw Document Comparison */}
                <div className='space-y-2.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                      <FileSpreadsheet className='h-4 w-4 text-muted-foreground' />
                      原始单据比对（系统应收 vs 平台结算）
                    </h3>
                    <span className='shrink-0 font-mono text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400'>
                      净差异：{formatUsd(selectedExc.diffAmountUsd, true)}
                    </span>
                  </div>
                  <div className='overflow-x-auto rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='min-w-[180px] text-xs'>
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
                                  ? 'font-semibold text-rose-600 dark:text-rose-400'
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

                {/* Section 2: AI Attribution */}
                <div className='rounded-lg border border-primary/20 bg-primary/5 p-4'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-1.5 text-sm font-semibold'>
                      <Sparkles className='h-4 w-4 text-primary' />
                      AI 自动归因与处理建议
                    </div>
                    <Badge
                      variant='outline'
                      className='bg-background font-mono text-xs tabular-nums'
                    >
                      置信度 {selectedExc.aiAttribution.confidence}%
                    </Badge>
                  </div>
                  <p className='mt-2 text-sm leading-relaxed text-foreground/90'>
                    {selectedExc.aiAttribution.rootCause}
                  </p>
                  <ul className='mt-3 space-y-1.5 text-xs text-muted-foreground'>
                    {selectedExc.aiAttribution.evidence.map((ev) => (
                      <li key={ev} className='flex items-start gap-2'>
                        <ArrowRight className='mt-0.5 h-3.5 w-3.5 shrink-0 text-primary' />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                  <Separator className='my-3' />
                  <div className='text-xs font-medium text-foreground'>
                    建议动作：{selectedExc.aiAttribution.recommendedAction}
                  </div>
                </div>

                {/* Section 3: Standard Financial Resolution Actions */}
                {selectedExc.status === 'resolved' ? (
                  <div className='rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4'>
                    <div className='flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300'>
                      <CheckCircle2 className='h-4 w-4' />
                      该差异已完成业财闭环（{selectedExc.workflowStatus}）
                    </div>
                    <p className='mt-1.5 text-xs text-emerald-800/90 dark:text-emerald-200/90'>
                      处理结论：{selectedExc.resolvedNote}
                    </p>
                    {selectedExc.resolvedAt && (
                      <p className='mt-1 text-xs text-muted-foreground tabular-nums'>
                        闭环时间：{selectedExc.resolvedAt}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className='space-y-3 rounded-lg border p-4'>
                    <div className='flex items-center justify-between gap-2'>
                      <h4 className='text-sm font-semibold'>
                        标准财务差异处置动作
                      </h4>
                      <span className='text-xs text-muted-foreground'>
                        所有操作将自动写入下方审计留痕
                      </span>
                    </div>

                    {selectedExc.actionType === 'sku_mapping' && (
                      <div className='space-y-2 pb-1'>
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

                    <div className='flex flex-wrap gap-2 pt-1'>
                      {selectedExc.actionType === 'sku_mapping' ? (
                        <Button
                          onClick={() =>
                            handleTransitionException(selectedExc, {
                              nextStatus: 'resolved',
                              nextWorkflowStatus: '已闭环',
                              actionLabel: `补录 SKU 映射并确认勾稽闭环 (${selectedExc.orphanAsin} → ${selectedSku})`,
                              referenceDoc: `${selectedExc.orphanAsin} → ${selectedSku}`,
                              note: `已补录映射 ${selectedExc.orphanAsin} → ${selectedSku}，完成 DWD→ADS 幂等重跑并解除质量闸门阻断`,
                              toastTitle: '已补录 SKU 映射并完成闭环',
                              toastDesc: `孤儿 ASIN ${selectedExc.orphanAsin} 已关联至 ${selectedSku}，SKU 映射完整率恢复至 100.0%。`,
                            })
                          }
                        >
                          <Link2 className='mr-2 h-4 w-4' />
                          确认勾稽闭环（补录映射并重跑）
                        </Button>
                      ) : (
                        <Button
                          onClick={() =>
                            handleTransitionException(selectedExc, {
                              nextStatus: 'resolved',
                              nextWorkflowStatus: '已闭环',
                              actionLabel: '确认勾稽闭环',
                              referenceDoc: selectedExc.relatedDocNo,
                              note:
                                selectedExc.actionType === 'backfill'
                                  ? '已确认勾稽 2026-02-04 已知部分退款 REF-202602-104（-$30.00，退货数 0），归入 2026-02 销售退回与折让且不重复生单'
                                  : `财务已核验单据 ${selectedExc.orderNo} 勾稽证据并完成业财闭环`,
                              toastTitle: '已确认勾稽闭环',
                              toastDesc: `单据 ${selectedExc.orderNo} 已标记为已闭环，关联凭证已解锁。`,
                            })
                          }
                        >
                          <CheckCircle2 className='mr-2 h-4 w-4' />
                          确认勾稽闭环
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
                        onClick={() =>
                          handleTransitionException(selectedExc, {
                            nextStatus: 'pending',
                            nextWorkflowStatus: '调账审批中',
                            actionLabel: '调账核销 (提交审批)',
                            referenceDoc: `ADJ-${selectedExc.orderNo}`,
                            note: `已生成手工调账核销申请单（金额 ${formatUsd(selectedExc.diffAmountUsd, true)}），提交财务经理复核审批后过账`,
                            toastTitle: '已提交调账核销审批',
                            toastDesc: `单据 ${selectedExc.orderNo} 调账申请已送交财务主管审批。`,
                          })
                        }
                      >
                        <FileCheck2 className='mr-2 h-4 w-4' />
                        调账核销 (提交审批)
                      </Button>
                    </div>
                  </div>
                )}

                {/* Section 4: Audit Log Timeline */}
                <div className='space-y-3'>
                  <h4 className='flex items-center gap-1.5 text-sm font-semibold'>
                    <History className='h-4 w-4 text-muted-foreground' />
                    处理留痕 / 审计日志
                  </h4>
                  <div className='space-y-3 rounded-lg border bg-muted/20 p-4'>
                    {selectedExc.auditLogs.map((log, index) => (
                      <div key={log.id} className='flex gap-3'>
                        <div className='flex flex-col items-center'>
                          <div className='mt-1 h-2 w-2 rounded-full bg-primary' />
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
                              凭证/单据：{log.referenceDoc}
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
                </div>
                </div>
              </div>

              <SheetFooter className='border-t px-6 py-4'>
                <Button
                  variant='outline'
                  onClick={() => setSelectedExcId(null)}
                >
                  关闭
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
