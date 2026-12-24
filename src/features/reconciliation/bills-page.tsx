import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  MoreHorizontal,
  RefreshCw,
  Search as SearchIcon,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import {
  INITIAL_RAW_BILLS,
  type RawBill,
  type ReconciliationScenario,
} from './data'
import { formatUsd, getChannelBadgeClass } from './utils'

type ScenarioTab = 'all' | ReconciliationScenario

type BillColumnKey =
  | 'ingestSource'
  | 'channel'
  | 'scenario'
  | 'rowCount'
  | 'amount'
  | 'receivedAt'
  | 'integrity'
  | 'gateStatus'

const BILL_COLUMN_LABELS: Record<BillColumnKey, string> = {
  ingestSource: '来源',
  channel: '渠道',
  scenario: '对账场景',
  rowCount: '明细行数',
  amount: '账单金额',
  receivedAt: '接收时间',
  integrity: '完整性校验',
  gateStatus: '门禁状态',
}

function formatYmd(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function BillsPage() {
  const [bills, setBills] = useState<RawBill[]>(INITIAL_RAW_BILLS)
  const [scenarioTab, setScenarioTab] = useState<ScenarioTab>('all')
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [dateOpen, setDateOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null)
  const [visibleCols, setVisibleCols] = useState<Record<BillColumnKey, boolean>>({
    ingestSource: true,
    channel: true,
    scenario: true,
    rowCount: true,
    amount: true,
    receivedAt: false,
    integrity: true,
    gateStatus: true,
  })

  const toggleCol = (key: BillColumnKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const selectedBill = useMemo(
    () => bills.find((b) => b.id === selectedBillId) ?? null,
    [bills, selectedBillId]
  )

  const totalCount = bills.length
  const passedCount = useMemo(
    () => bills.filter((b) => b.gateStatus === 'passed').length,
    [bills]
  )
  const blockedCount = totalCount - passedCount
  const passRate = totalCount > 0 ? (passedCount / totalCount) * 100 : 100

  const filteredBills = useMemo(() => {
    const datePrefix = selectedDate ? formatYmd(selectedDate) : null
    return bills.filter((bill) => {
      if (scenarioTab !== 'all' && bill.scenario !== scenarioTab) return false
      if (datePrefix && !bill.receivedAt.startsWith(datePrefix)) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        return (
          bill.fileName.toLowerCase().includes(q) ||
          bill.billTitle.toLowerCase().includes(q) ||
          bill.channelName.toLowerCase().includes(q) ||
          bill.scenario.toLowerCase().includes(q) ||
          bill.ingestSource.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [bills, scenarioTab, selectedDate, searchQuery])

  const handleManualUpload = () => {
    toast.success('已打开原始账单手工上传通道', {
      description:
        '支持 CSV / XLSX / PDF / JSON 格式，上传后将自动触发 4 项完整性校验门禁。',
    })
  }

  const handleRepull = (bill: RawBill) => {
    setBills((prev) =>
      prev.map((item) =>
        item.id === bill.id
          ? { ...item, receivedAt: '2026-02-28 14:20 (已重拉)' }
          : item
      )
    )
    if (bill.gateStatus === 'blocked') {
      toast.warning(`重新拉取 ${bill.fileName} 完成，门禁仍处于拦截状态`, {
        description:
          'Schema 仍包含未注册字段 damage_allowance_usd，请前往调度监控完成 AI Check 后放行。',
      })
    } else {
      toast.success(`已重新拉取并校验 ${bill.fileName}`, {
        description: '4 项完整性校验门禁全部通过（差额 $0.00）。',
      })
    }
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
          <h1 className='text-2xl font-bold tracking-tight'>原始账单管理</h1>
          <Button size='sm' onClick={handleManualUpload}>
            <Upload className='mr-2 h-4 w-4' />
            手工上传账单
          </Button>
        </div>

        {/* Compact Integrity Gate Summary Strip */}
        <div className='flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-sm'>
          <div className='flex items-center gap-1.5'>
            <FileCheck2 className='h-4 w-4 text-primary' />
            <span className='text-muted-foreground'>已收齐账单</span>
            <span className='font-mono font-semibold tabular-nums'>
              {totalCount} 份
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-1.5'>
            <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>完整性校验通过率</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              {passRate.toFixed(1)}%
            </span>
            <span className='text-xs text-muted-foreground tabular-nums'>
              ({passedCount}/{totalCount})
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-1.5'>
            <ShieldAlert
              className={`h-4 w-4 ${
                blockedCount > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <span className='text-muted-foreground'>门禁拦截账单</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                blockedCount > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {blockedCount}
            </span>
            {blockedCount > 0 && (
              <span className='text-xs text-rose-700 dark:text-rose-300'>
                （Wayfair DSV · Schema 变更拦截）
              </span>
            )}
          </div>

          <span className='ms-auto hidden text-xs text-muted-foreground tabular-nums lg:inline'>
            门禁规则：文件齐全 · 去重 · 明细=汇总 · Schema
          </span>
        </div>

        {/* Scenario Tabs, Date Query, Search & Column View Toggle */}
        <div className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <Tabs
              value={scenarioTab}
              onValueChange={(v) => setScenarioTab(v as ScenarioTab)}
            >
              <TabsList className='h-8 flex-wrap'>
                <TabsTrigger value='all' className='px-2.5 text-xs'>
                  全部场景
                </TabsTrigger>
                <TabsTrigger value='交易与退款' className='px-2.5 text-xs'>
                  交易与退款
                </TabsTrigger>
                <TabsTrigger value='结算与资金' className='px-2.5 text-xs'>
                  结算与资金
                </TabsTrigger>
                <TabsTrigger value='商超应收' className='px-2.5 text-xs'>
                  商超应收
                </TabsTrigger>
                <TabsTrigger value='海外仓与物流' className='px-2.5 text-xs'>
                  海外仓与物流
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className='flex flex-wrap items-center gap-2'>
              {/* Date Picker Query */}
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-8 gap-1.5 px-2.5 text-xs font-normal'
                  >
                    <CalendarIcon className='h-3.5 w-3.5 text-muted-foreground' />
                    <span className='tabular-nums'>
                      {selectedDate ? formatYmd(selectedDate) : '账单日期：全部'}
                    </span>
                    {selectedDate && (
                      <X
                        className='ms-1 h-3 w-3 text-muted-foreground hover:text-foreground'
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedDate(undefined)
                        }}
                      />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align='end' className='w-auto p-0'>
                  <Calendar
                    mode='single'
                    defaultMonth={new Date(2026, 1, 1)}
                    selected={selectedDate}
                    onSelect={(day) => {
                      setSelectedDate(day)
                      setDateOpen(false)
                    }}
                  />
                  <div className='flex items-center justify-between border-t px-3 py-2'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-6 px-2 text-xs'
                      onClick={() => {
                        setSelectedDate(undefined)
                        setDateOpen(false)
                      }}
                    >
                      查看全部日期
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-6 px-2 text-xs'
                      onClick={() => {
                        setSelectedDate(new Date(2026, 1, 28))
                        setDateOpen(false)
                      }}
                    >
                      今日 (02-28)
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Search Input */}
              <div className='relative w-48 sm:w-56'>
                <SearchIcon className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  placeholder='搜索文件名 / 渠道...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className='h-8 pl-8 text-xs'
                />
              </div>

              {/* Built-in Column Visibility Toggle */}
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
                  {(Object.keys(BILL_COLUMN_LABELS) as BillColumnKey[]).map(
                    (colKey) => (
                      <DropdownMenuCheckboxItem
                        key={colKey}
                        className='text-xs'
                        checked={visibleCols[colKey]}
                        onCheckedChange={() => toggleCol(colKey)}
                      >
                        {BILL_COLUMN_LABELS[colKey]}
                      </DropdownMenuCheckboxItem>
                    )
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Main Raw Bills Table (Single-line atomic columns) */}
          <TooltipProvider delayDuration={150}>
            <div className='overflow-x-auto rounded-md border bg-card'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>账单文件名</TableHead>
                    {visibleCols.ingestSource && <TableHead>来源</TableHead>}
                    {visibleCols.channel && <TableHead>渠道</TableHead>}
                    {visibleCols.scenario && <TableHead>对账场景</TableHead>}
                    {visibleCols.rowCount && (
                      <TableHead className='text-right'>明细行数</TableHead>
                    )}
                    {visibleCols.amount && (
                      <TableHead className='text-right'>账单金额</TableHead>
                    )}
                    {visibleCols.receivedAt && <TableHead>接收时间</TableHead>}
                    {visibleCols.integrity && <TableHead>完整性校验</TableHead>}
                    {visibleCols.gateStatus && <TableHead>门禁状态</TableHead>}
                    <TableHead className='text-right'>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBills.map((bill) => {
                    const passedChecks = bill.checks.filter(
                      (c) => c.passed
                    ).length
                    const totalChecks = bill.checks.length
                    const allPassed = passedChecks === totalChecks
                    return (
                      <TableRow
                        key={bill.id}
                        className='cursor-pointer hover:bg-muted/50'
                        onClick={() => setSelectedBillId(bill.id)}
                      >
                        <TableCell>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='block max-w-[220px] truncate font-mono text-xs font-medium'>
                                {bill.fileName}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side='top' className='max-w-xs'>
                              <p className='font-mono text-xs font-medium'>
                                {bill.fileName}
                              </p>
                              <p className='mt-0.5 text-[11px] opacity-85'>
                                {bill.billTitle}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                        {visibleCols.ingestSource && (
                          <TableCell className='text-xs text-muted-foreground'>
                            {bill.ingestSource}
                          </TableCell>
                        )}
                        {visibleCols.channel && (
                          <TableCell>
                            <div className='flex items-center gap-1.5'>
                              <span className='text-xs'>{bill.channelName}</span>
                              <Badge
                                variant='outline'
                                className={`text-[10px] ${getChannelBadgeClass(bill.channelMode)}`}
                              >
                                {bill.channelMode}
                              </Badge>
                            </div>
                          </TableCell>
                        )}
                        {visibleCols.scenario && (
                          <TableCell className='text-xs text-muted-foreground'>
                            {bill.scenario}
                          </TableCell>
                        )}
                        {visibleCols.rowCount && (
                          <TableCell className='text-right font-mono text-xs tabular-nums'>
                            {bill.rowCount.toLocaleString('en-US')}
                          </TableCell>
                        )}
                        {visibleCols.amount && (
                          <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                            {formatUsd(bill.totalAmountUsd)}
                          </TableCell>
                        )}
                        {visibleCols.receivedAt && (
                          <TableCell className='font-mono text-xs text-muted-foreground tabular-nums'>
                            {bill.receivedAt}
                          </TableCell>
                        )}
                        {visibleCols.integrity && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge
                                  variant='outline'
                                  className={
                                    allPassed
                                      ? 'cursor-default border-emerald-500/30 bg-emerald-500/10 text-[11px] font-normal text-emerald-700 dark:text-emerald-300'
                                      : 'cursor-default border-rose-500/30 bg-rose-500/10 text-[11px] font-medium text-rose-700 dark:text-rose-300'
                                  }
                                >
                                  {allPassed ? (
                                    <CheckCircle2 className='mr-1 h-3 w-3' />
                                  ) : (
                                    <XCircle className='mr-1 h-3 w-3' />
                                  )}
                                  {passedChecks}/{totalChecks}{' '}
                                  {allPassed ? '通过' : '拦截'}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent
                                side='top'
                                className='w-64 space-y-1.5 p-3'
                              >
                                <div className='text-xs font-semibold'>
                                  对账前 4 项完整性校验明细
                                </div>
                                {bill.checks.map((chk) => (
                                  <div
                                    key={chk.key}
                                    className='flex items-center justify-between gap-2 text-[11px]'
                                  >
                                    <span>{chk.label}</span>
                                    <span
                                      className={
                                        chk.passed
                                          ? 'text-emerald-400'
                                          : 'font-medium text-rose-400'
                                      }
                                    >
                                      {chk.passed ? '通过' : '拦截'}
                                    </span>
                                  </div>
                                ))}
                                {bill.blockedReason && (
                                  <p className='border-t border-white/15 pt-1.5 text-[11px] text-rose-300'>
                                    {bill.blockedReason}
                                  </p>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          </TableCell>
                        )}
                        {visibleCols.gateStatus && (
                          <TableCell>
                            {bill.gateStatus === 'passed' ? (
                              <Badge
                                variant='outline'
                                className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                              >
                                已放行对账
                              </Badge>
                            ) : (
                              <Badge
                                variant='outline'
                                className='border-rose-500/30 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-300'
                              >
                                门禁拦截
                              </Badge>
                            )}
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
                                onClick={() => setSelectedBillId(bill.id)}
                              >
                                查看校验与预览
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleRepull(bill)}
                              >
                                重新拉取账单
                              </DropdownMenuItem>
                              {bill.gateStatus === 'blocked' && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem asChild>
                                    <Link to='/reconciliation/exceptions'>
                                      跳转异常处理
                                    </Link>
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filteredBills.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={10}
                        className='h-24 text-center text-sm text-muted-foreground'
                      >
                        当前筛选条件下暂无原始账单记录
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TooltipProvider>
        </div>
      </Main>

      {/* Integrity Gate & Raw Bill Preview Sheet */}
      <Sheet
        open={Boolean(selectedBill)}
        onOpenChange={(open) => {
          if (!open) setSelectedBillId(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          {selectedBill && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge
                    variant='outline'
                    className={getChannelBadgeClass(selectedBill.channelMode)}
                  >
                    {selectedBill.channelName} · {selectedBill.channelMode}
                  </Badge>
                  <Badge variant='secondary'>{selectedBill.scenario}</Badge>
                  {selectedBill.gateStatus === 'passed' ? (
                    <Badge
                      variant='outline'
                      className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    >
                      门禁已放行
                    </Badge>
                  ) : (
                    <Badge
                      variant='outline'
                      className='border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    >
                      门禁拦截
                    </Badge>
                  )}
                </div>
                <SheetTitle className='mt-2 font-mono text-lg'>
                  {selectedBill.fileName}
                </SheetTitle>
                <SheetDescription>
                  {selectedBill.billTitle} · {selectedBill.ingestSource} ·
                  接收时间 {selectedBill.receivedAt} · 共{' '}
                  {selectedBill.rowCount.toLocaleString('en-US')} 行（
                  {formatUsd(selectedBill.totalAmountUsd)}）
                </SheetDescription>
              </SheetHeader>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <div className='flex flex-col gap-6'>
                {/* Blocked Alert Banner */}
                {selectedBill.gateStatus === 'blocked' && (
                  <div className='rounded-lg border border-rose-500/30 bg-rose-500/10 p-4'>
                    <div className='flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300'>
                      <AlertTriangle className='h-4 w-4' />
                      对账前完整性校验门禁已拦截入仓
                    </div>
                    <p className='mt-1.5 text-xs leading-relaxed text-rose-800/90 dark:text-rose-200/90'>
                      {selectedBill.blockedReason}。关联任务：
                      <span className='font-mono font-semibold'>
                        {selectedBill.relatedJob}
                      </span>
                      ，影响单号：
                      <span className='font-mono font-semibold'>
                        {selectedBill.relatedExceptionOrderNo}
                      </span>
                      。
                    </p>
                  </div>
                )}

                {/* Section 1: 4-Item Integrity Gate Details */}
                <div className='space-y-2.5'>
                  <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                    <ShieldCheck className='h-4 w-4 text-muted-foreground' />4
                    项完整性校验明细
                  </h3>
                  <div className='grid gap-2.5 sm:grid-cols-2'>
                    {selectedBill.checks.map((chk) => (
                      <div
                        key={chk.key}
                        className={`rounded-lg border p-3.5 ${
                          chk.passed
                            ? 'bg-card'
                            : 'border-rose-500/30 bg-rose-500/5'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <span className='text-sm font-medium'>
                            {chk.label}
                          </span>
                          {chk.passed ? (
                            <Badge
                              variant='outline'
                              className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                            >
                              <CheckCircle2 className='mr-1 h-3 w-3' />
                              通过
                            </Badge>
                          ) : (
                            <Badge
                              variant='outline'
                              className='border-rose-500/30 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-300'
                            >
                              <XCircle className='mr-1 h-3 w-3' />
                              拦截
                            </Badge>
                          )}
                        </div>
                        <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                          {chk.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 2: Raw Bill Field Preview Table */}
                <div className='space-y-2.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                      <FileSpreadsheet className='h-4 w-4 text-muted-foreground' />
                      原始账单字段预览（前 {selectedBill.previewRows.length}{' '}
                      条抽样）
                    </h3>
                    <span className='text-xs text-muted-foreground tabular-nums'>
                      账期 {selectedBill.period}
                    </span>
                  </div>
                  <div className='overflow-x-auto rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {selectedBill.previewColumns.map((col) => (
                            <TableHead
                              key={col}
                              className={`font-mono text-xs whitespace-nowrap ${
                                col.includes('[NEW]')
                                  ? 'bg-rose-500/10 font-semibold text-rose-700 dark:text-rose-300'
                                  : ''
                              }`}
                            >
                              {col}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedBill.previewRows.map((row, idx) => (
                          <TableRow key={idx}>
                            {selectedBill.previewColumns.map((col) => (
                              <TableCell
                                key={col}
                                className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                                  col.includes('[NEW]')
                                    ? 'bg-rose-500/5 font-semibold text-rose-700 dark:text-rose-300'
                                    : ''
                                }`}
                              >
                                {row[col]}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Section 3: Cross-Module Quick Links */}
                <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-4'>
                  <div className='space-y-0.5'>
                    <div className='text-sm font-medium'>下游联动处理</div>
                    <div className='text-xs text-muted-foreground'>
                      {selectedBill.gateStatus === 'blocked'
                        ? '前往调度监控执行 AI Check 修复 Schema 映射，或在差异处理中心跟踪争议款。'
                        : '原始账单已通过门禁进入对账引擎，可在差异处理中心核查异常单据。'}
                    </div>
                  </div>
                  <div className='flex flex-wrap gap-2'>
                    <Button variant='outline' size='sm' asChild>
                      <Link to='/reconciliation/exceptions'>
                        前往差异处理中心
                        <ArrowUpRight className='ml-1.5 h-3.5 w-3.5' />
                      </Link>
                    </Button>
                    <Button
                      variant={
                        selectedBill.gateStatus === 'blocked'
                          ? 'default'
                          : 'outline'
                      }
                      size='sm'
                      asChild
                    >
                      <Link to='/pipeline-monitor'>
                        前往调度监控
                        <ArrowUpRight className='ml-1.5 h-3.5 w-3.5' />
                      </Link>
                    </Button>
                  </div>
                </div>
                </div>
              </div>

              <SheetFooter className='border-t px-6 py-4'>
                <Button
                  variant='outline'
                  onClick={() => handleRepull(selectedBill)}
                >
                  <RefreshCw className='mr-2 h-4 w-4' />
                  重新拉取并校验
                </Button>
                <Button
                  variant='secondary'
                  onClick={() => setSelectedBillId(null)}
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
