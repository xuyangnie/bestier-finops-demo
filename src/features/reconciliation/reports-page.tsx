import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  CloudDownload,
  Download,
  FileSearch,
  FileSpreadsheet,
  GitBranch,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Scale,
  Search as SearchIcon,
  ShieldAlert,
  ShieldCheck,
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
import { Separator } from '@/components/ui/separator'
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
import {
  FullChainDrawer,
  type FullChainTarget,
} from './components/full-chain-drawer'
import { ReconDatePicker, formatYmd } from './components/recon-date-picker'
import {
  BusinessReconTable,
  FundingReconTable,
  SettlementReconTable,
} from './components/three-layer-tables'
import {
  buildThreeLayerSnapshot,
  type ReconLayer,
} from './three-layer-data'
import { getChannelBadgeClass } from './utils'

type CenterTab = 'overview' | ReconLayer
type ReportPeriodType = 'daily' | 'monthly'

type OverviewColKey =
  | 'entity'
  | 'currency'
  | 'completeness'
  | 'business'
  | 'settlement'
  | 'funding'
  | 'aging'
  | 'note'

const OVERVIEW_COL_LABELS: Record<OverviewColKey, string> = {
  entity: '主体',
  currency: '币种',
  completeness: '账单完整性',
  business: '业务对账 (平/差)',
  settlement: '结算对账 (平/差)',
  funding: '资金对账 (平/未达)',
  aging: '超 7 天未平',
  note: '说明',
}

const DEMO_DATES = [
  { label: '02-16 (跨日挂账)', date: new Date(2026, 1, 16) },
  { label: '02-17 (部分到账)', date: new Date(2026, 1, 17) },
  { label: '02-18 (演示日)', date: new Date(2026, 1, 18) },
]

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<CenterTab>('overview')
  const [reportType, setReportType] = useState<ReportPeriodType>('daily')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2026, 1, 18))
  const [appealedSettlements, setAppealedSettlements] = useState<
    Record<string, boolean>
  >({})

  // Quick full-chain lookup state
  const [chainQuery, setChainQuery] = useState('')
  const [fullChainOpen, setFullChainOpen] = useState(false)
  const [fullChainTarget, setFullChainTarget] =
    useState<FullChainTarget | null>(null)

  // Deep-link filter handoff when jumping from Overview into a layer tab
  const [layerFilterKey, setLayerFilterKey] = useState(0)
  const [handoffChannel, setHandoffChannel] = useState<string>('ALL')
  const [handoffDiffOnly, setHandoffDiffOnly] = useState<boolean>(false)

  // Manual re-reconciliation & bill re-fetch state
  const [runningRowIds, setRunningRowIds] = useState<Record<string, boolean>>(
    {}
  )
  const [fetchedChannelIds, setFetchedChannelIds] = useState<
    Record<string, boolean>
  >({})
  const [rerunTimeByRow, setRerunTimeByRow] = useState<Record<string, string>>(
    {}
  )
  const [batchRerunning, setBatchRerunning] = useState(false)

  // Overview search & column visibility
  const [overviewSearch, setOverviewSearch] = useState('')
  const [visibleCols, setVisibleCols] = useState<
    Record<OverviewColKey, boolean>
  >({
    entity: true,
    currency: true,
    completeness: true,
    business: true,
    settlement: true,
    funding: true,
    aging: false,
    note: true,
  })

  const toggleCol = (key: OverviewColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const asOfDate =
    reportType === 'monthly' ? '2026-02-28' : formatYmd(selectedDate)

  const snapshot = useMemo(
    () => buildThreeLayerSnapshot(asOfDate, appealedSettlements),
    [asOfDate, appealedSettlements]
  )

  const filteredOverviewRows = useMemo(() => {
    const hydratedRows = snapshot.overviewRows.map((row) => {
      if (row.completenessStatus === '待取数' && fetchedChannelIds[row.id]) {
        return {
          ...row,
          completenessStatus: '账单齐全' as const,
          completenessDetail:
            '已手工补拉缺失平台账单并通过 4/4 完整性校验（文件齐全、去重、明细=汇总、Schema 解析）',
          bizMatchedCount: 12,
          bizDiffCount: 0,
          bizStatusLabel: '12 笔全部对平',
          settleMatchedCount: 12,
          settleDiffCount: 0,
          settleStatusLabel: '12 笔结算对平',
          fundingMatchedCount: 2,
          fundingPendingOrDiffCount: 0,
          fundingStatusLabel: '2 笔银行流水全部对平',
          note: `已补拉账单并完成重新对账${rerunTimeByRow[row.id] ? `（${rerunTimeByRow[row.id]}）` : ''}`,
        }
      }
      if (rerunTimeByRow[row.id]) {
        return {
          ...row,
          note: `${row.note} · 已于 ${rerunTimeByRow[row.id]} 手工重跑`,
        }
      }
      return row
    })

    const q = overviewSearch.trim().toLowerCase()
    if (!q) return hydratedRows
    return hydratedRows.filter(
      (r) =>
        r.channel.toLowerCase().includes(q) ||
        r.entity.toLowerCase().includes(q) ||
        r.completenessStatus.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q)
    )
  }, [snapshot.overviewRows, overviewSearch, fetchedChannelIds, rerunTimeByRow])

  const formatNowHm = () => {
    const d = new Date()
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
  }

  const handleRerunChannel = (row: (typeof filteredOverviewRows)[number]) => {
    if (runningRowIds[row.id]) return

    if (row.completenessStatus === '校验阻断') {
      toast.error(`${row.channel} 存在账单完整性阻断，禁止直接重跑对账`, {
        duration: 3200,
        description:
          '上游存在未注册字段或汇总校验未通过，请先前往「原始账单管理」处理门禁拦截后再触发对账。',
      })
      return
    }

    setRunningRowIds((prev) => ({ ...prev, [row.id]: true }))

    if (row.completenessStatus === '待取数') {
      window.setTimeout(() => {
        const ts = formatNowHm()
        setFetchedChannelIds((prev) => ({ ...prev, [row.id]: true }))
        setRerunTimeByRow((prev) => ({ ...prev, [row.id]: ts }))
        setRunningRowIds((prev) => ({ ...prev, [row.id]: false }))
        toast.success(`${row.channel} 已补拉缺失账单并完成重新对账`, {
          duration: 3000,
          description:
            '4/4 完整性校验通过，三层对账均已对平（未产生伪单边差异）。',
        })
      }, 750)
      return
    }

    window.setTimeout(() => {
      const ts = formatNowHm()
      setRerunTimeByRow((prev) => ({ ...prev, [row.id]: ts }))
      setRunningRowIds((prev) => ({ ...prev, [row.id]: false }))
      toast.success(`${row.channel}（${periodLabel}）重新对账完成`, {
        duration: 2800,
        description:
          '已按上游最新数据完成幂等重跑，保留既有申诉与已闭环记录，不重复生成差异单。',
      })
    }, 650)
  }

  const handleBatchRerun = () => {
    if (batchRerunning) return
    setBatchRerunning(true)
    const eligible = filteredOverviewRows.filter(
      (r) => r.completenessStatus === '账单齐全'
    )
    const skipped = filteredOverviewRows.filter(
      (r) => r.completenessStatus !== '账单齐全'
    )

    window.setTimeout(() => {
      const ts = formatNowHm()
      setRerunTimeByRow((prev) => {
        const next = { ...prev }
        for (const r of eligible) next[r.id] = ts
        return next
      })
      setBatchRerunning(false)
      toast.success(`已完成 ${eligible.length} 个账单齐全渠道的重新对账`, {
        duration: 3000,
        description:
          skipped.length > 0
            ? `已自动跳过 ${skipped.length} 个「待取数 / 校验阻断」渠道（${skipped.map((s) => s.channel).join('、')}），防止产生伪单边差异。`
            : '所有渠道均已完成幂等重跑。',
      })
    }, 700)
  }

  const kpiCounts = useMemo(() => {
    const bizMatched = snapshot.businessRecords.filter(
      (r) => r.status === '已对平' || r.status === '跨日已平'
    ).length
    const bizDiff = snapshot.businessRecords.length - bizMatched

    const settleMatched = snapshot.settlementRecords.filter(
      (r) => r.status === '已对平'
    ).length
    const settleDiff = snapshot.settlementRecords.length - settleMatched

    const fundMatched = snapshot.fundingRecords.filter(
      (r) => r.reconStatus === '已对平'
    ).length
    const fundDiffOrPending = snapshot.fundingRecords.length - fundMatched

    const blockedChannels = snapshot.overviewRows.filter(
      (r) => r.completenessStatus !== '账单齐全'
    ).length

    return {
      bizMatched,
      bizDiff,
      settleMatched,
      settleDiff,
      fundMatched,
      fundDiffOrPending,
      blockedChannels,
    }
  }, [snapshot])

  const handleOpenFullChain = (query: string, initialLayer?: ReconLayer) => {
    const trimmed = query.trim()
    if (!trimmed) {
      toast.info('请输入订单号、结算单号、打款号或银行流水号（如 AMZ-001、SET-01、PAY-01）')
      return
    }
    setFullChainTarget({ query: trimmed, initialLayer })
    setFullChainOpen(true)
  }

  const handleAppealSettlement = (settlementId: string) => {
    setAppealedSettlements((prev) => ({ ...prev, [settlementId]: true }))
    toast.success(`已发起 ${settlementId} 平台申诉（状态：申诉中）`, {
      description:
        '已保留 AMZ-001 佣金多扣差异 -$10.00，未篡改为已对平，等待平台赔付结案。',
    })
  }

  const handleJumpToLayer = (
    layer: ReconLayer,
    channel: string,
    diffOnly: boolean
  ) => {
    setHandoffChannel(channel)
    setHandoffDiffOnly(diffOnly)
    setLayerFilterKey((k) => k + 1)
    setActiveTab(layer)
  }

  const handleDatePickerChange = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date)
      setReportType('daily')
    } else {
      setReportType('monthly')
    }
  }

  const periodLabel =
    reportType === 'daily'
      ? `日对账 ${formatYmd(selectedDate)}`
      : '月度汇总 2026-02'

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
        {/* Top-Level Page Header: Title + Date Picker + Full-Chain Quick Lookup */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl font-bold tracking-tight'>对账中心</h1>
            <ReconDatePicker
              selectedDate={reportType === 'daily' ? selectedDate : undefined}
              onSelectDate={handleDatePickerChange}
              allLabel='2026-02 整月'
              allowClear={true}
            />
            <div className='hidden items-center gap-1 md:flex'>
              {DEMO_DATES.map((d) => {
                const isActive =
                  reportType === 'daily' &&
                  formatYmd(selectedDate) === formatYmd(d.date)
                return (
                  <Button
                    key={d.label}
                    type='button'
                    size='sm'
                    variant={isActive ? 'secondary' : 'ghost'}
                    className='h-7 px-2 text-[11px] text-muted-foreground'
                    onClick={() => {
                      setSelectedDate(d.date)
                      setReportType('daily')
                    }}
                  >
                    {d.label}
                  </Button>
                )
              })}
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {/* Full-Chain Quick Search */}
            <form
              className='flex items-center gap-1.5'
              onSubmit={(e) => {
                e.preventDefault()
                handleOpenFullChain(chainQuery)
              }}
            >
              <div className='relative w-56 sm:w-64'>
                <GitBranch className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  value={chainQuery}
                  onChange={(e) => setChainQuery(e.target.value)}
                  placeholder='穿透单号：AMZ-001 / SET-01 / PAY-01'
                  className='h-8 pl-8 text-xs'
                />
              </div>
              <Button type='submit' size='sm' variant='secondary' className='h-8 text-xs'>
                全链路穿透
              </Button>
            </form>

            <div className='flex items-center rounded-md border p-0.5'>
              <Button
                size='sm'
                variant={reportType === 'daily' ? 'secondary' : 'ghost'}
                className='h-7 px-2.5 text-xs'
                onClick={() => setReportType('daily')}
              >
                <Calendar className='mr-1 h-3.5 w-3.5' />
                按日
              </Button>
              <Button
                size='sm'
                variant={reportType === 'monthly' ? 'secondary' : 'ghost'}
                className='h-7 px-2.5 text-xs'
                onClick={() => setReportType('monthly')}
              >
                按月
              </Button>
            </div>

            <Button
              size='sm'
              variant='outline'
              className='h-8 text-xs'
              onClick={() =>
                toast.success(`已导出 ${periodLabel} 三层对账结果`, {
                  description:
                    '包含概览、业务对账、结算对账与资金对账独立分表（三层金额分列不相加）。',
                })
              }
            >
              <Download className='mr-1.5 h-3.5 w-3.5' />
              导出对账结果
            </Button>
          </div>
        </div>

        {/* 4-Tab Navigation: 概览 | 业务对账 | 结算对账 | 资金对账 */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as CenterTab)
            if (v !== 'overview') {
              setHandoffChannel('ALL')
              setHandoffDiffOnly(false)
            }
          }}
          className='space-y-4'
        >
          <TabsList className='h-9'>
            <TabsTrigger value='overview' className='px-4 text-xs'>
              概览
            </TabsTrigger>
            <TabsTrigger value='business' className='gap-1.5 px-4 text-xs'>
              业务对账
              {kpiCounts.bizDiff > 0 && (
                <Badge
                  variant='outline'
                  className='h-4 border-amber-500/40 bg-amber-500/10 px-1 text-[10px] text-amber-700 dark:text-amber-300'
                >
                  {kpiCounts.bizDiff}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value='settlement' className='gap-1.5 px-4 text-xs'>
              结算对账
              {kpiCounts.settleDiff > 0 && (
                <Badge
                  variant='outline'
                  className='h-4 border-rose-500/40 bg-rose-500/10 px-1 text-[10px] text-rose-700 dark:text-rose-300'
                >
                  {kpiCounts.settleDiff}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value='funding' className='gap-1.5 px-4 text-xs'>
              资金对账
              {kpiCounts.fundDiffOrPending > 0 && (
                <Badge
                  variant='outline'
                  className='h-4 border-amber-500/40 bg-amber-500/10 px-1 text-[10px] text-amber-700 dark:text-amber-300'
                >
                  {kpiCounts.fundDiffOrPending}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 概览 */}
          <TabsContent value='overview' className='space-y-4'>
            {/* Compact 3-Layer Counts Strip (对平笔数，不展示无意义百分比，不相加三层金额) */}
            <div className='flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-xs'>
              <div className='flex items-center gap-1.5'>
                <Clock className='h-3.5 w-3.5 text-muted-foreground' />
                <span className='text-muted-foreground'>数据截止</span>
                <span className='font-mono font-semibold tabular-nums'>
                  {asOfDate} 18:00
                </span>
              </div>

              <Separator orientation='vertical' className='hidden h-4 sm:block' />

              <div className='flex items-center gap-1.5'>
                <Scale className='h-3.5 w-3.5 text-primary' />
                <span className='text-muted-foreground'>业务层</span>
                <span className='font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                  对平 {kpiCounts.bizMatched} 笔
                </span>
                {kpiCounts.bizDiff > 0 && (
                  <button
                    type='button'
                    onClick={() => handleJumpToLayer('business', 'Amazon US', true)}
                    className='font-mono font-semibold text-amber-600 hover:underline dark:text-amber-400'
                  >
                    · 挂账/差异 {kpiCounts.bizDiff} 笔
                  </button>
                )}
              </div>

              <Separator orientation='vertical' className='hidden h-4 sm:block' />

              <div className='flex items-center gap-1.5'>
                <ShieldCheck className='h-3.5 w-3.5 text-primary' />
                <span className='text-muted-foreground'>结算层</span>
                <span className='font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                  对平 {kpiCounts.settleMatched} 批
                </span>
                {kpiCounts.settleDiff > 0 && (
                  <button
                    type='button'
                    onClick={() =>
                      handleJumpToLayer('settlement', 'Amazon US', true)
                    }
                    className='font-mono font-semibold text-rose-600 hover:underline dark:text-rose-400'
                  >
                    · 差异 {kpiCounts.settleDiff} 批
                  </button>
                )}
              </div>

              <Separator orientation='vertical' className='hidden h-4 sm:block' />

              <div className='flex items-center gap-1.5'>
                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                <span className='text-muted-foreground'>资金层</span>
                <span className='font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                  对平 {kpiCounts.fundMatched} 笔
                </span>
                {kpiCounts.fundDiffOrPending > 0 && (
                  <button
                    type='button'
                    onClick={() => handleJumpToLayer('funding', 'Amazon US', true)}
                    className='font-mono font-semibold text-amber-600 hover:underline dark:text-amber-400'
                  >
                    · 待核/短款 {kpiCounts.fundDiffOrPending} 笔
                  </button>
                )}
              </div>

              <Separator orientation='vertical' className='hidden h-4 sm:block' />

              <div className='flex items-center gap-1.5'>
                <ShieldAlert className='h-3.5 w-3.5 text-rose-600 dark:text-rose-400' />
                <span className='text-muted-foreground'>待取数 / 校验阻断</span>
                <span className='font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400'>
                  {kpiCounts.blockedChannels} 个渠道
                </span>
                <span className='hidden text-[11px] text-muted-foreground xl:inline'>
                  （不计入核对分母，不造单边账）
                </span>
              </div>
            </div>

            {/* Search & Column View Toggle */}
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div className='relative w-56 sm:w-64'>
                <SearchIcon className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  placeholder='搜索主体 / 渠道 / 完整性...'
                  value={overviewSearch}
                  onChange={(e) => setOverviewSearch(e.target.value)}
                  className='h-8 pl-8 text-xs'
                />
              </div>

              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-8 gap-1.5 text-xs'
                  disabled={batchRerunning}
                  onClick={handleBatchRerun}
                >
                  {batchRerunning ? (
                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                  ) : (
                    <RefreshCw className='h-3.5 w-3.5' />
                  )}
                  {batchRerunning ? '重新对账中...' : '重新对账'}
                </Button>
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
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuLabel className='text-xs'>
                    显示列
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {(Object.keys(OVERVIEW_COL_LABELS) as OverviewColKey[]).map(
                    (colKey) => (
                      <DropdownMenuCheckboxItem
                        key={colKey}
                        className='text-xs'
                        checked={visibleCols[colKey]}
                        onCheckedChange={() => toggleCol(colKey)}
                      >
                        {OVERVIEW_COL_LABELS[colKey]}
                      </DropdownMenuCheckboxItem>
                    )
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              </div>
            </div>

            {/* Overview Channel × 3-Layer Table */}
            <TooltipProvider delayDuration={150}>
              <div className='overflow-x-auto rounded-md border bg-card'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>渠道 / 店铺</TableHead>
                      {visibleCols.entity && <TableHead>主体</TableHead>}
                      {visibleCols.currency && <TableHead>币种</TableHead>}
                      {visibleCols.completeness && (
                        <TableHead>账单完整性</TableHead>
                      )}
                      {visibleCols.business && (
                        <TableHead>业务对账 (平 / 差)</TableHead>
                      )}
                      {visibleCols.settlement && (
                        <TableHead>结算对账 (平 / 差)</TableHead>
                      )}
                      {visibleCols.funding && (
                        <TableHead>资金对账 (平 / 未达)</TableHead>
                      )}
                      {visibleCols.aging && (
                        <TableHead className='text-right'>超 7 天未平</TableHead>
                      )}
                      {visibleCols.note && <TableHead>说明</TableHead>}
                      <TableHead className='sticky right-0 bg-card text-right shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'>
                        操作
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOverviewRows.map((row) => {
                      const isWaiting = row.completenessStatus === '待取数'
                      const isBlocked = row.completenessStatus === '校验阻断'
                      return (
                        <TableRow key={row.id}>
                          <TableCell>
                            <div className='flex items-center gap-1.5'>
                              <span className='text-xs font-medium'>
                                {row.channel}
                              </span>
                              <Badge
                                variant='outline'
                                className={`text-[10px] ${getChannelBadgeClass(row.mode)}`}
                              >
                                {row.mode}
                              </Badge>
                            </div>
                          </TableCell>
                          {visibleCols.entity && (
                            <TableCell className='text-xs text-muted-foreground'>
                              {row.entity}
                            </TableCell>
                          )}
                          {visibleCols.currency && (
                            <TableCell className='font-mono text-xs'>
                              {row.currency}
                            </TableCell>
                          )}
                          {visibleCols.completeness && (
                            <TableCell>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {row.completenessStatus === '账单齐全' ? (
                                    <Badge
                                      variant='outline'
                                      className='cursor-default border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                                    >
                                      <CheckCircle2 className='mr-1 h-3 w-3' />
                                      账单齐全
                                    </Badge>
                                  ) : isWaiting ? (
                                    <Badge
                                      variant='outline'
                                      className='cursor-default border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300'
                                    >
                                      <AlertTriangle className='mr-1 h-3 w-3' />
                                      待取数
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant='outline'
                                      className='cursor-default border-rose-500/40 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-300'
                                    >
                                      <ShieldAlert className='mr-1 h-3 w-3' />
                                      校验阻断
                                    </Badge>
                                  )}
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm space-y-1 p-2.5 text-xs'
                                >
                                  <p className='leading-relaxed'>
                                    {row.completenessDetail}
                                  </p>
                                  {row.missingBillFile && (
                                    <p className='font-mono text-[11px] text-amber-300'>
                                      关联文件：{row.missingBillFile}
                                    </p>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}
                          {visibleCols.business && (
                            <TableCell className='font-mono text-xs tabular-nums'>
                              {isWaiting ? (
                                <span className='text-muted-foreground'>
                                  待取数
                                </span>
                              ) : (
                                <div className='flex items-center gap-1.5'>
                                  <span className='text-emerald-700 dark:text-emerald-400'>
                                    平 {row.bizMatchedCount} 笔
                                  </span>
                                  <span className='text-muted-foreground'>/</span>
                                  {row.bizDiffCount > 0 ? (
                                    <button
                                      type='button'
                                      onClick={() =>
                                        handleJumpToLayer(
                                          'business',
                                          row.channel,
                                          true
                                        )
                                      }
                                      className='font-semibold text-amber-600 hover:underline dark:text-amber-400'
                                    >
                                      差 {row.bizDiffCount} 笔
                                    </button>
                                  ) : (
                                    <span className='text-muted-foreground'>
                                      差 0
                                    </span>
                                  )}
                                </div>
                              )}
                            </TableCell>
                          )}
                          {visibleCols.settlement && (
                            <TableCell className='font-mono text-xs tabular-nums'>
                              {isWaiting ? (
                                <span className='text-muted-foreground'>
                                  待取数
                                </span>
                              ) : (
                                <div className='flex items-center gap-1.5'>
                                  <span className='text-emerald-700 dark:text-emerald-400'>
                                    平 {row.settleMatchedCount} 批
                                  </span>
                                  <span className='text-muted-foreground'>/</span>
                                  {row.settleDiffCount > 0 ? (
                                    <button
                                      type='button'
                                      onClick={() =>
                                        row.channel === 'Amazon US'
                                          ? handleJumpToLayer(
                                              'settlement',
                                              row.channel,
                                              true
                                            )
                                          : toast.info(
                                              `${row.channel} 结算差异请前往「差异处理中心」查看`
                                            )
                                      }
                                      className='font-semibold text-rose-600 hover:underline dark:text-rose-400'
                                    >
                                      差 {row.settleDiffCount} 批
                                    </button>
                                  ) : (
                                    <span className='text-muted-foreground'>
                                      差 0
                                    </span>
                                  )}
                                </div>
                              )}
                            </TableCell>
                          )}
                          {visibleCols.funding && (
                            <TableCell className='font-mono text-xs tabular-nums'>
                              {isWaiting ? (
                                <span className='text-muted-foreground'>
                                  待取数
                                </span>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className='flex items-center gap-1.5'>
                                      <span className='text-emerald-700 dark:text-emerald-400'>
                                        平 {row.fundingMatchedCount} 笔
                                      </span>
                                      <span className='text-muted-foreground'>
                                        /
                                      </span>
                                      {row.fundingPendingOrDiffCount > 0 ? (
                                        <button
                                          type='button'
                                          onClick={() =>
                                            handleJumpToLayer(
                                              'funding',
                                              row.channel,
                                              true
                                            )
                                          }
                                          className='font-semibold text-amber-600 hover:underline dark:text-amber-400'
                                        >
                                          待核/差 {row.fundingPendingOrDiffCount}{' '}
                                          笔
                                        </button>
                                      ) : (
                                        <span className='text-muted-foreground'>
                                          未达 0
                                        </span>
                                      )}
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent side='top' className='p-2 text-xs'>
                                    {row.fundingStatusLabel}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </TableCell>
                          )}
                          {visibleCols.aging && (
                            <TableCell className='text-right font-mono text-xs tabular-nums'>
                              {row.agingOver7Count > 0 ? (
                                <span className='font-semibold text-amber-600 dark:text-amber-400'>
                                  {row.agingOver7Count} 笔
                                </span>
                              ) : (
                                <span className='text-muted-foreground'>0</span>
                              )}
                            </TableCell>
                          )}
                          {visibleCols.note && (
                            <TableCell className='max-w-[200px]'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className={`block truncate text-xs ${
                                      isBlocked
                                        ? 'text-rose-700 dark:text-rose-400'
                                        : 'text-muted-foreground'
                                    }`}
                                  >
                                    {row.note}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm p-2.5 text-xs'
                                >
                                  {row.note}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}
                          <TableCell className='sticky right-0 bg-card text-right shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='icon'
                                  className='h-8 w-8'
                                  aria-label='操作'
                                >
                                  {runningRowIds[row.id] ? (
                                    <Loader2 className='h-4 w-4 animate-spin text-primary' />
                                  ) : (
                                    <MoreHorizontal className='h-4 w-4' />
                                  )}
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align='end' className='w-52'>
                                <DropdownMenuItem
                                  disabled={Boolean(runningRowIds[row.id])}
                                  onClick={() => handleRerunChannel(row)}
                                >
                                  {isWaiting ? (
                                    <>
                                      <CloudDownload className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                      拉取缺失账单并重跑
                                    </>
                                  ) : isBlocked ? (
                                    <>
                                      <RefreshCw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                      重新校验并重跑（门禁）
                                    </>
                                  ) : (
                                    <>
                                      <RefreshCw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                      重新对账
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {row.channel === 'Amazon US' && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleOpenFullChain('AMZ-001', 'settlement')
                                    }
                                  >
                                    <GitBranch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    全链路穿透 (AMZ-001)
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem asChild>
                                  <Link
                                    to='/reconciliation/exceptions'
                                    className='flex items-center'
                                  >
                                    <FileSearch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    前往差异处理中心
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link
                                    to='/reconciliation/bills'
                                    className='flex items-center'
                                  >
                                    <FileSpreadsheet className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    溯源原始账单
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    toast.success(
                                      `已导出 ${row.channel}（${periodLabel}）对账结果`
                                    )
                                  }
                                >
                                  <Download className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  导出对账结果
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </TooltipProvider>
          </TabsContent>

          {/* TAB 2: 业务对账 */}
          <TabsContent value='business'>
            <BusinessReconTable
              key={`biz-${layerFilterKey}`}
              records={snapshot.businessRecords}
              initialChannelFilter={handoffChannel}
              initialDiffOnly={handoffDiffOnly}
              onOpenFullChain={handleOpenFullChain}
            />
          </TabsContent>

          {/* TAB 3: 结算对账 */}
          <TabsContent value='settlement'>
            <SettlementReconTable
              key={`set-${layerFilterKey}`}
              records={snapshot.settlementRecords}
              initialChannelFilter={handoffChannel}
              initialDiffOnly={handoffDiffOnly}
              onOpenFullChain={handleOpenFullChain}
              onAppealSettlement={handleAppealSettlement}
            />
          </TabsContent>

          {/* TAB 4: 资金对账 */}
          <TabsContent value='funding'>
            <FundingReconTable
              key={`fnd-${layerFilterKey}`}
              records={snapshot.fundingRecords}
              initialChannelFilter={handoffChannel}
              initialDiffOnly={handoffDiffOnly}
              onOpenFullChain={handleOpenFullChain}
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* Shared 75% Wide Full-Chain Penetration Drawer */}
      <FullChainDrawer
        open={fullChainOpen}
        onOpenChange={setFullChainOpen}
        target={fullChainTarget}
        snapshot={snapshot}
        onAppealSettlement={handleAppealSettlement}
      />
    </>
  )
}
