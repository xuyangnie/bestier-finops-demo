import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  Landmark,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import {
  CAD_SETTLEMENT_EXAMPLE,
  CASHFLOW_KPI_CARDS,
  CASHFLOW_PERIOD,
  CHANNEL_SETTLEMENTS,
  PAYOUT_WATERFALL_STEPS,
  formatRmb,
  formatUsd,
  type ChannelMode,
  type DiffCategory,
  type PayoutWaterfallStep,
} from '@/features/analytics/cashflow-data'

export const Route = createFileRoute('/_authenticated/analytics/cashflow')({
  component: CashflowPage,
})

type DiffFilter = 'ALL' | DiffCategory

interface WaterfallTooltipProps {
  active?: boolean
  payload?: Array<{ payload: PayoutWaterfallStep }>
}

function PayoutWaterfallTooltip({ active, payload }: WaterfallTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const step = payload[0].payload
  const isDeduction = step.type === 'deduction'
  return (
    <div className='w-64 rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-semibold'>{step.name}</span>
        <span className='text-[11px] text-muted-foreground tabular-nums'>
          占销售额 {step.ratioOfSales.toFixed(1)}%
        </span>
      </div>
      <div
        className={`mt-1.5 text-sm font-bold tabular-nums ${
          isDeduction
            ? 'text-rose-600 dark:text-rose-400'
            : step.type === 'end'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-foreground'
        }`}
      >
        {formatUsd(step.rawAmount, { signed: isDeduction })}
      </div>
      <p className='mt-1.5 text-[11px] leading-relaxed text-muted-foreground'>
        {step.note}
      </p>
    </div>
  )
}

function modeBadgeClass(mode: ChannelMode): string {
  switch (mode) {
    case '3P':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400'
    case 'DSV':
      return 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400'
    case 'DI':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
    case 'DTC':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
  }
}

function diffBadgeClass(category: DiffCategory): string {
  switch (category) {
    case '无差异':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
    case '时间差':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
    case '争议款':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
    case '数据缺失':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
  }
}

function CashflowPage() {
  const [cadDialogOpen, setCadDialogOpen] = useState(false)
  const [diffFilter, setDiffFilter] = useState<DiffFilter>('ALL')

  const filteredSettlements = useMemo(() => {
    if (diffFilter === 'ALL') return CHANNEL_SETTLEMENTS
    return CHANNEL_SETTLEMENTS.filter((row) => row.diffCategory === diffFilter)
  }, [diffFilter])

  const tableTotals = useMemo(() => {
    return filteredSettlements.reduce(
      (acc, row) => {
        acc.expected += row.expectedUsd
        acc.statement += row.statementNetUsd
        if (row.bankReceivedUsd !== null) {
          acc.bankReceived += row.bankReceivedUsd
        } else {
          acc.pendingBank += row.statementNetUsd
        }
        return acc
      },
      { expected: 0, statement: 0, bankReceived: 0, pendingBank: 0 }
    )
  }, [filteredSettlements])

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

      <Main className='flex flex-1 flex-col gap-6'>
        {/* 标题行 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='space-y-1'>
            <div className='flex items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>资金与回款</h1>
              <Badge
                variant='secondary'
                className='gap-1 font-mono text-xs tabular-nums'
              >
                <Calendar className='h-3 w-3' />
                {CASHFLOW_PERIOD}
              </Badge>
            </div>
            <p className='text-sm text-muted-foreground'>
              追踪各跨境模式回款账期 (DSO)、平台净回款拆解及银行水单三列对账。
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='gap-1.5'
              onClick={() => setCadDialogOpen(true)}
            >
              <ArrowRightLeft className='h-3.5 w-3.5' />
              CAD 外币清算示例
            </Button>
            <BusinessFlowMoreButton
              flowId='cashflow'
              currentNodeId='step-5-settlement'
            />
          </div>
        </div>

        {/* 4 张核心资金指标卡（右上角带「口径差异」Popover） */}
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {CASHFLOW_KPI_CARDS.map((kpi) => {
            const valueTone =
              kpi.tone === 'emerald'
                ? 'text-emerald-600 dark:text-emerald-400'
                : kpi.tone === 'rose'
                  ? 'text-rose-600 dark:text-rose-400'
                  : kpi.tone === 'amber'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-foreground'

            return (
              <Card key={kpi.id} className='gap-2 py-4 shadow-xs'>
                <CardHeader className='flex flex-row items-start justify-between space-y-0 px-5 pb-1'>
                  <CardTitle className='text-xs font-medium text-muted-foreground'>
                    {kpi.title}
                  </CardTitle>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type='button'
                        aria-label={`${kpi.title}口径差异说明`}
                        className='inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                      >
                        <HelpCircle className='h-3.5 w-3.5' />
                        <span>口径差异</span>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align='end' className='w-80 space-y-3 p-4'>
                      <div className='text-xs font-semibold'>
                        {kpi.title} · 口径差异说明
                      </div>
                      <div className='space-y-2 text-xs leading-relaxed'>
                        <div className='rounded-md bg-muted/60 p-2.5'>
                          <div className='font-medium text-foreground'>
                            老板 / 运营视角
                          </div>
                          <p className='mt-1 text-muted-foreground'>
                            {kpi.businessView}
                          </p>
                        </div>
                        <div className='rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2.5'>
                          <div className='font-medium text-emerald-700 dark:text-emerald-400'>
                            财务资金视角
                          </div>
                          <p className='mt-1 text-muted-foreground'>
                            {kpi.financeView}
                          </p>
                        </div>
                      </div>
                      {kpi.formula && (
                        <div className='border-t pt-2 font-mono text-[11px] text-muted-foreground'>
                          {kpi.formula}
                        </div>
                      )}
                    </PopoverContent>
                  </Popover>
                </CardHeader>
                <CardContent className='px-5 pt-0'>
                  <div
                    className={`text-2xl font-bold tracking-tight tabular-nums ${valueTone}`}
                  >
                    {kpi.value}
                  </div>
                  <p className='mt-1.5 text-xs text-muted-foreground tabular-nums'>
                    {kpi.subtext}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* 主聚焦区 1：平台回款拆解图 */}
        <Card className='shadow-xs'>
          <CardHeader className='flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between'>
            <div className='min-w-0'>
              <CardTitle className='text-base font-semibold'>
                平台回款拆解（总销售 → 实际净回款）
              </CardTitle>
              <CardDescription className='mt-0.5 text-xs'>
                解释“卖了 $1,480,000 为何实际净回款只有 $864,320（58.4%）”：平台在放款前已直接扣除佣金、广告、尾程、退款与预留金。
              </CardDescription>
            </div>
            <div className='flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
              <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
                <span className='h-2.5 w-2.5 rounded-xs bg-slate-700 dark:bg-slate-300' />
                总销售额
              </span>
              <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
                <span className='h-2.5 w-2.5 rounded-xs bg-rose-500/85' />
                平台扣减项 (-41.6%)
              </span>
              <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
                <span className='h-2.5 w-2.5 rounded-xs bg-emerald-500' />
                实际净回款 (58.4%)
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className='h-[300px] w-full'>
              <ResponsiveContainer width='100%' height='100%'>
                <BarChart
                  data={PAYOUT_WATERFALL_STEPS}
                  margin={{ top: 26, right: 16, left: 8, bottom: 4 }}
                  barCategoryGap='24%'
                >
                  <CartesianGrid
                    strokeDasharray='3 3'
                    vertical={false}
                    className='stroke-border/60'
                  />
                  <XAxis
                    dataKey='shortName'
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    className='fill-muted-foreground'
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    tickFormatter={(v: number) =>
                      v === 0 ? '$0' : `$${(v / 1000).toFixed(0)}k`
                    }
                    className='fill-muted-foreground'
                  />
                  <RechartsTooltip
                    cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                    content={<PayoutWaterfallTooltip />}
                  />
                  <Bar
                    dataKey='base'
                    stackId='waterfall'
                    fill='transparent'
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey='value'
                    stackId='waterfall'
                    radius={[4, 4, 4, 4]}
                    maxBarSize={54}
                  >
                    <LabelList
                      dataKey='rawAmount'
                      position='top'
                      offset={8}
                      formatter={(val: unknown) => {
                        const n = Number(val)
                        if (Number.isNaN(n)) return ''
                        const sign = n < 0 ? '-' : ''
                        const abs = Math.abs(n)
                        return abs >= 1000000
                          ? `${sign}$${(abs / 1000000).toFixed(2)}M`
                          : `${sign}$${Math.round(abs / 1000)}k`
                      }}
                      className='fill-foreground text-[11px] font-medium tabular-nums'
                    />
                    {PAYOUT_WATERFALL_STEPS.map((step) => (
                      <Cell
                        key={step.name}
                        fill={
                          step.type === 'start'
                            ? '#334155'
                            : step.type === 'end'
                              ? '#10b981'
                              : '#f43f5e'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 主聚焦区 2：四大渠道模式三列对账表 */}
        <Card className='shadow-xs'>
          <CardHeader className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <CardTitle className='text-base font-semibold'>
                四大渠道模式批次三列对账表
              </CardTitle>
              <CardDescription className='mt-0.5 text-xs'>
                按结算批次核对「应结金额 / 平台账单净额 / 银行实际到账」，定位时间差、争议款与数据缺失。
              </CardDescription>
            </div>
            <Tabs
              value={diffFilter}
              onValueChange={(v) => setDiffFilter(v as DiffFilter)}
            >
              <TabsList className='h-8'>
                <TabsTrigger value='ALL' className='px-2.5 text-xs'>
                  全部 ({CHANNEL_SETTLEMENTS.length})
                </TabsTrigger>
                <TabsTrigger value='时间差' className='px-2.5 text-xs'>
                  时间差
                </TabsTrigger>
                <TabsTrigger value='争议款' className='px-2.5 text-xs'>
                  争议款
                </TabsTrigger>
                <TabsTrigger value='数据缺失' className='px-2.5 text-xs'>
                  数据缺失
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          <CardContent>
            <div className='overflow-x-auto rounded-md border'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/40 hover:bg-muted/40'>
                    <TableHead className='min-w-[190px]'>
                      渠道 / 结算批次
                    </TableHead>
                    <TableHead className='text-right'>应结金额</TableHead>
                    <TableHead className='text-right'>平台账单净额</TableHead>
                    <TableHead className='min-w-[160px] text-right'>
                      银行实际到账
                    </TableHead>
                    <TableHead className='text-right'>回款账期 DSO</TableHead>
                    <TableHead className='text-right'>净回款率</TableHead>
                    <TableHead className='min-w-[220px]'>差异分类</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSettlements.map((row) => {
                    const hasDiff = row.diffAmountUsd !== 0

                    return (
                      <TableRow key={row.id}>
                        <TableCell>
                          <div className='flex items-center gap-2'>
                            <span className='font-medium'>{row.channel}</span>
                            <Badge
                              variant='outline'
                              className={`px-1.5 py-0 text-[10px] font-medium ${modeBadgeClass(row.mode)}`}
                            >
                              {row.mode}
                            </Badge>
                            {row.currency === 'CAD' && (
                              <button
                                type='button'
                                onClick={() => setCadDialogOpen(true)}
                                className='rounded border border-border bg-muted/60 px-1.5 py-0 text-[10px] font-mono text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                              >
                                CAD 明细
                              </button>
                            )}
                          </div>
                          <div className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                            {row.batchNo}
                          </div>
                        </TableCell>

                        <TableCell className='text-right font-medium tabular-nums'>
                          {formatUsd(row.expectedUsd)}
                        </TableCell>

                        <TableCell className='text-right tabular-nums'>
                          <div className='font-medium'>
                            {formatUsd(row.statementNetUsd)}
                          </div>
                          {hasDiff && (
                            <div className='text-[11px] text-rose-600 dark:text-rose-400'>
                              {formatUsd(row.diffAmountUsd, { signed: true })}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className='text-right tabular-nums'>
                          {row.bankReceivedUsd === null ? (
                            <div className='inline-flex flex-col items-end'>
                              <Badge
                                variant='outline'
                                className='gap-1 border-amber-500/40 bg-amber-500/10 text-xs font-medium text-amber-700 dark:text-amber-400'
                              >
                                <Clock className='h-3 w-3' />
                                待核到账
                              </Badge>
                              <span className='mt-0.5 text-[11px] text-muted-foreground'>
                                {row.bankStatusNote}
                              </span>
                            </div>
                          ) : (
                            <div className='inline-flex flex-col items-end'>
                              <span className='inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400'>
                                <CheckCircle2 className='h-3.5 w-3.5' />
                                {formatUsd(row.bankReceivedUsd)}
                              </span>
                              <span className='mt-0.5 text-[11px] text-muted-foreground'>
                                {row.bankStatusNote}
                              </span>
                            </div>
                          )}
                        </TableCell>

                        <TableCell className='text-right tabular-nums'>
                          <span
                            className={`font-medium ${
                              row.dsoDays >= 45
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-foreground'
                            }`}
                          >
                            {row.dsoDays} 天
                          </span>
                        </TableCell>

                        <TableCell className='text-right font-medium tabular-nums'>
                          {row.netPayoutRate.toFixed(1)}%
                        </TableCell>

                        <TableCell>
                          <div className='flex items-start gap-2'>
                            <Badge
                              variant='outline'
                              className={`shrink-0 text-[11px] font-medium ${diffBadgeClass(row.diffCategory)}`}
                            >
                              {row.diffCategory}
                            </Badge>
                            <span className='text-xs leading-snug text-muted-foreground'>
                              {row.diffNote}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}

                  {/* 合计行 */}
                  <TableRow className='bg-muted/30 font-semibold hover:bg-muted/30'>
                    <TableCell>当前筛选合计</TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatUsd(tableTotals.expected)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatUsd(tableTotals.statement)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      <div className='text-emerald-600 dark:text-emerald-400'>
                        {formatUsd(tableTotals.bankReceived)}
                      </div>
                      {tableTotals.pendingBank > 0 && (
                        <div className='text-[11px] font-normal text-amber-600 dark:text-amber-400'>
                          待核到账 {formatUsd(tableTotals.pendingBank)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className='text-right text-xs font-normal text-muted-foreground'>
                      加权 34.2 天
                    </TableCell>
                    <TableCell className='text-right text-xs font-normal text-muted-foreground'>
                      综合 58.4%
                    </TableCell>
                    <TableCell className='text-xs font-normal text-muted-foreground'>
                      已剔除价外销售税，按 1 USD = 7.20 RMB 统一折算
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </Main>

      {/* CAD 外币清算示例 Sheet */}
      <Sheet open={cadDialogOpen} onOpenChange={setCadDialogOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex items-center gap-2'>
              <div className='flex h-8 w-8 items-center justify-center rounded-md bg-muted'>
                <Landmark className='h-4 w-4 text-foreground' />
              </div>
              <div>
                <SheetTitle className='text-base'>
                  CAD 外币清算与汇兑损益明细
                </SheetTitle>
                <SheetDescription className='font-mono text-xs'>
                  {CAD_SETTLEMENT_EXAMPLE.batchNo} ·{' '}
                  {CAD_SETTLEMENT_EXAMPLE.channel}
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-5 text-sm'>
              {/* 基本清算信息 */}
              <div className='grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-xs'>
                <div>
                  <div className='text-muted-foreground'>平台结算周期</div>
                  <div className='mt-0.5 font-medium tabular-nums'>
                    {CAD_SETTLEMENT_EXAMPLE.settlementPeriod}
                  </div>
                </div>
                <div>
                  <div className='text-muted-foreground'>实际结汇日期</div>
                  <div className='mt-0.5 font-medium tabular-nums'>
                    {CAD_SETTLEMENT_EXAMPLE.settlementDate}
                  </div>
                </div>
                <div className='col-span-2'>
                  <div className='text-muted-foreground'>清算与结汇通道</div>
                  <div className='mt-0.5 font-medium'>
                    {CAD_SETTLEMENT_EXAMPLE.bankChannel}
                  </div>
                </div>
              </div>

              {/* 核算明细 */}
              <div className='space-y-2.5 text-xs'>
                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    原币回款金额（Amazon CA 净结余）
                  </span>
                  <span className='font-mono font-semibold tabular-nums'>
                    CAD{' '}
                    {CAD_SETTLEMENT_EXAMPLE.grossPayoutCad.toLocaleString(
                      'en-US',
                      {
                        minimumFractionDigits: 2,
                      }
                    )}
                  </span>
                </div>

                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    记账汇率（{CAD_SETTLEMENT_EXAMPLE.bookingDate}）
                  </span>
                  <span className='font-mono tabular-nums'>
                    1 CAD = {CAD_SETTLEMENT_EXAMPLE.bookingRate.toFixed(4)} RMB
                  </span>
                </div>

                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    账面应收折算 RMB
                  </span>
                  <span className='font-medium tabular-nums'>
                    {formatRmb(CAD_SETTLEMENT_EXAMPLE.bookedRmb)}
                  </span>
                </div>

                <Separator />

                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    银行及第三方清算手续费（
                    {CAD_SETTLEMENT_EXAMPLE.clearingFeeRate}）
                  </span>
                  <span className='font-mono text-rose-600 tabular-nums dark:text-rose-400'>
                    -CAD {CAD_SETTLEMENT_EXAMPLE.clearingFeeCad.toFixed(2)}（
                    {formatRmb(-CAD_SETTLEMENT_EXAMPLE.clearingFeeRmb)}）
                  </span>
                </div>

                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    实际结汇牌价（银行买入价）
                  </span>
                  <span className='font-mono tabular-nums'>
                    1 CAD = {CAD_SETTLEMENT_EXAMPLE.actualBankRate.toFixed(4)} RMB
                    <span className='ml-1.5 text-rose-600 dark:text-rose-400'>
                      ({CAD_SETTLEMENT_EXAMPLE.rateSpread.toFixed(4)})
                    </span>
                  </span>
                </div>

                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    实际到账 RMB（CAD{' '}
                    {CAD_SETTLEMENT_EXAMPLE.netConvertibleCad.toLocaleString(
                      'en-US',
                      { minimumFractionDigits: 2 }
                    )}{' '}
                    × {CAD_SETTLEMENT_EXAMPLE.actualBankRate.toFixed(4)}）
                  </span>
                  <span className='text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-400'>
                    {formatRmb(CAD_SETTLEMENT_EXAMPLE.actualReceivedRmb)}
                  </span>
                </div>

                <Separator />

                <div className='flex items-center justify-between rounded-md border border-rose-500/20 bg-rose-500/5 px-3 py-2'>
                  <div>
                    <div className='font-medium text-rose-700 dark:text-rose-400'>
                      本笔最终汇兑损益 (FX)
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      含清算手续费总差额{' '}
                      {formatRmb(CAD_SETTLEMENT_EXAMPLE.totalVarianceRmb)}
                    </div>
                  </div>
                  <div className='text-right tabular-nums'>
                    <div className='text-sm font-bold text-rose-600 dark:text-rose-400'>
                      {formatRmb(CAD_SETTLEMENT_EXAMPLE.fxGainLossRmb)}
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      ≈ -${Math.abs(CAD_SETTLEMENT_EXAMPLE.fxGainLossUsd).toFixed(2)}{' '}
                      USD
                    </div>
                  </div>
                </div>

                <p className='rounded-md bg-muted/50 p-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground'>
                  {CAD_SETTLEMENT_EXAMPLE.accountingNote}
                </p>
              </div>
            </div>
          </div>

          <SheetFooter className='flex-row justify-end gap-2 border-t px-6 py-4'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => {
                toast.success('已复制 CAD 清算核算分录至剪贴板')
              }}
            >
              复制核算分录
            </Button>
            <Button size='sm' onClick={() => setCadDialogOpen(false)}>
              关闭
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
