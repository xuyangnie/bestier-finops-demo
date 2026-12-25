import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  ArrowRightLeft,
  Calendar,
  HelpCircle,
  Landmark,
  MoreHorizontal,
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
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { KpiStatCard } from '@/components/ui/kpi-stat-card'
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
  CAD_SETTLEMENT_EXAMPLE,
  CASHFLOW_KPI_CARDS,
  CASHFLOW_PERIOD,
  CHANNEL_SETTLEMENTS,
  PAYOUT_WATERFALL_STEPS,
  formatRmb,
  formatUsd,
  type DiffCategory,
  type PayoutWaterfallStep,
} from '@/features/analytics/cashflow-data'

export const Route = createFileRoute('/_authenticated/analytics/cashflow')({
  component: CashflowPage,
})

type DiffFilter = 'ALL' | DiffCategory
type MainViewTab = 'settlements' | 'waterfall'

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

function getDiffTone(category: DiffCategory): StatusDotTone {
  switch (category) {
    case '无差异':
      return 'success'
    case '时间差':
      return 'warning'
    case '争议款':
    case '数据缺失':
      return 'danger'
  }
}

function CashflowPage() {
  const [cadSheetOpen, setCadSheetOpen] = useState(false)
  const [mainTab, setMainTab] = useState<MainViewTab>('settlements')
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

      <Main className='flex flex-1 flex-col gap-5'>
        {/* 标题行（去外露测试按钮，收进右上角 ··· 菜单） */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='min-w-0'>
            <div className='flex items-center gap-2.5'>
              <h1 className='text-xl font-semibold tracking-tight'>
                资金与回款
              </h1>
              <span className='inline-flex items-center gap-1 rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground tabular-nums'>
                <Calendar className='h-3 w-3' />
                {CASHFLOW_PERIOD}
              </span>
            </div>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              追踪各跨境模式回款账期 (DSO)、平台净回款拆解及银行水单三列对账
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant='outline'
                  size='icon'
                  className='h-9 w-9'
                  aria-label='更多资金工具'
                >
                  <MoreHorizontal className='h-4 w-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-52'>
                <DropdownMenuItem onSelect={() => setCadSheetOpen(true)}>
                  <ArrowRightLeft className='h-3.5 w-3.5' />
                  <span>CAD 外币清算明细</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <BusinessFlowMoreButton
              flowId='cashflow'
              currentNodeId='step-5-settlement'
              className='h-9 w-9'
            />
          </div>
        </div>

        {/* 4 张核心资金指标卡（统一中性黑主值 + 极简 ? 口径 Popover 图标） */}
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {CASHFLOW_KPI_CARDS.map((kpi) => (
            <KpiStatCard
              key={kpi.id}
              title={kpi.title}
              value={kpi.value}
              footer={kpi.subtext}
              infoSlot={
                <Popover>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <PopoverTrigger asChild>
                        <button
                          type='button'
                          aria-label={`查看${kpi.title}口径差异说明`}
                          className='inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground/75 transition-colors hover:bg-muted hover:text-foreground'
                        >
                          <HelpCircle className='h-3.5 w-3.5' />
                        </button>
                      </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent className='text-xs'>
                      点击查看口径差异说明
                    </TooltipContent>
                  </Tooltip>
                  <PopoverContent align='end' className='w-80 space-y-3 p-4'>
                    <div className='text-xs font-semibold text-foreground'>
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
                      <div className='rounded-md bg-muted/40 p-2.5'>
                        <div className='font-medium text-foreground'>
                          财务资金视角
                        </div>
                        <p className='mt-1 text-muted-foreground'>
                          {kpi.financeView}
                        </p>
                      </div>
                    </div>
                    {kpi.formula ? (
                      <div className='border-t pt-2 font-mono text-[11px] text-muted-foreground'>
                        {kpi.formula}
                      </div>
                    ) : null}
                  </PopoverContent>
                </Popover>
              }
            />
          ))}
        </div>

        {/* L1 2 Tabs：渠道回款明细 / 资金流转瀑布图 */}
        <Tabs
          value={mainTab}
          onValueChange={(v) => setMainTab(v as MainViewTab)}
          className='gap-4'
        >
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <TabsList className='h-9'>
              <TabsTrigger value='settlements' className='px-3.5 text-xs'>
                渠道回款明细 ({CHANNEL_SETTLEMENTS.length})
              </TabsTrigger>
              <TabsTrigger value='waterfall' className='px-3.5 text-xs'>
                资金流转瀑布图
              </TabsTrigger>
            </TabsList>

            {mainTab === 'settlements' ? (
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
            ) : null}
          </div>

          {/* Tab 1：7 列渠道回款对账表（1440px 零溢出） */}
          <TabsContent value='settlements' className='mt-0'>
            <Card className='gap-0 overflow-hidden py-0 shadow-xs'>
              <div className='border-b px-5 py-3.5'>
                <h2 className='text-sm font-semibold tracking-tight'>
                  四大渠道模式批次三列对账表
                </h2>
                <p className='mt-0.5 text-xs text-muted-foreground'>
                  按结算批次核对「应结金额 / 平台账单净额 /
                  银行实际到账」，定位时间差、争议款与数据缺失
                </p>
              </div>

              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader>
                    <TableRow className='bg-muted/30 hover:bg-muted/30'>
                      <TableHead className='min-w-[180px] pl-5'>
                        渠道 / 结算批次
                      </TableHead>
                      <TableHead className='text-right whitespace-nowrap'>
                        应结金额
                      </TableHead>
                      <TableHead className='text-right whitespace-nowrap'>
                        平台账单净额
                      </TableHead>
                      <TableHead className='min-w-[140px] text-right whitespace-nowrap'>
                        银行实际到账
                      </TableHead>
                      <TableHead className='text-right whitespace-nowrap'>
                        账期 DSO
                      </TableHead>
                      <TableHead className='text-right whitespace-nowrap'>
                        净回款率
                      </TableHead>
                      <TableHead className='min-w-[200px] pr-5'>
                        差异分类与说明
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSettlements.map((row) => {
                      const hasDiff = row.diffAmountUsd !== 0

                      return (
                        <TableRow key={row.id}>
                          <TableCell className='py-3 pl-5'>
                            <div className='flex items-center gap-1.5'>
                              <span className='font-medium text-foreground'>
                                {row.channel}
                              </span>
                              <span className='rounded bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground'>
                                {row.mode}
                              </span>
                              {row.currency === 'CAD' ? (
                                <button
                                  type='button'
                                  onClick={() => setCadSheetOpen(true)}
                                  className='rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground'
                                >
                                  CAD 明细
                                </button>
                              ) : null}
                            </div>
                            <div className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                              {row.batchNo}
                            </div>
                          </TableCell>

                          <TableCell className='py-3 text-right font-medium tabular-nums whitespace-nowrap'>
                            {formatUsd(row.expectedUsd)}
                          </TableCell>

                          <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                            <div className='font-medium text-foreground'>
                              {formatUsd(row.statementNetUsd)}
                            </div>
                            {hasDiff ? (
                              <div className='text-[11px] text-destructive'>
                                {formatUsd(row.diffAmountUsd, { signed: true })}
                              </div>
                            ) : null}
                          </TableCell>

                          <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                            {row.bankReceivedUsd === null ? (
                              <div className='inline-flex flex-col items-end'>
                                <StatusDot
                                  tone='warning'
                                  label='待核到账'
                                  className='justify-end'
                                />
                                <span className='mt-0.5 max-w-[160px] truncate text-[11px] text-muted-foreground'>
                                  {row.bankStatusNote}
                                </span>
                              </div>
                            ) : (
                              <div className='inline-flex flex-col items-end'>
                                <StatusDot
                                  tone='success'
                                  label={formatUsd(row.bankReceivedUsd)}
                                  className='justify-end font-medium'
                                />
                                <span className='mt-0.5 max-w-[160px] truncate text-[11px] text-muted-foreground'>
                                  {row.bankStatusNote}
                                </span>
                              </div>
                            )}
                          </TableCell>

                          <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                            {row.dsoDays >= 45 ? (
                              <StatusDot
                                tone='warning'
                                label={`${row.dsoDays} 天`}
                                className='justify-end'
                              />
                            ) : (
                              <span className='text-xs font-medium text-foreground'>
                                {row.dsoDays} 天
                              </span>
                            )}
                          </TableCell>

                          <TableCell className='py-3 text-right font-medium text-foreground tabular-nums whitespace-nowrap'>
                            {row.netPayoutRate.toFixed(1)}%
                          </TableCell>

                          <TableCell className='py-3 pr-5'>
                            <div className='flex flex-col gap-0.5'>
                              <StatusDot
                                tone={getDiffTone(row.diffCategory)}
                                label={row.diffCategory}
                              />
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='max-w-[220px] truncate text-[11px] text-muted-foreground'>
                                    {row.diffNote}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className='max-w-xs text-xs leading-relaxed'>
                                  {row.diffNote}
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}

                    {/* 合计行 */}
                    <TableRow className='bg-muted/30 font-semibold hover:bg-muted/30'>
                      <TableCell className='py-3 pl-5 text-xs'>
                        当前筛选合计
                      </TableCell>
                      <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                        {formatUsd(tableTotals.expected)}
                      </TableCell>
                      <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                        {formatUsd(tableTotals.statement)}
                      </TableCell>
                      <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                        <div className='text-foreground'>
                          {formatUsd(tableTotals.bankReceived)}
                        </div>
                        {tableTotals.pendingBank > 0 ? (
                          <div className='text-[11px] font-normal text-muted-foreground'>
                            待核 {formatUsd(tableTotals.pendingBank)}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className='py-3 text-right text-xs font-normal text-muted-foreground whitespace-nowrap'>
                        加权 34.2 天
                      </TableCell>
                      <TableCell className='py-3 text-right text-xs font-normal text-muted-foreground whitespace-nowrap'>
                        综合 58.4%
                      </TableCell>
                      <TableCell className='py-3 pr-5 text-[11px] font-normal text-muted-foreground'>
                        已剔除价外税 · 1 USD = 7.20 RMB
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>

          {/* Tab 2：资金流转瀑布图 */}
          <TabsContent value='waterfall' className='mt-0'>
            <Card className='shadow-xs'>
              <CardHeader className='flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between'>
                <div className='min-w-0'>
                  <CardTitle className='text-base font-semibold'>
                    平台回款拆解（总销售 → 实际净回款）
                  </CardTitle>
                  <CardDescription className='mt-0.5 text-xs'>
                    解释“卖了 $1,480,000 为何实际净回款只有
                    $864,320（58.4%）”：平台在放款前已直接扣除佣金、广告、尾程、退款与预留金。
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
                <div className='h-[340px] w-full'>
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
          </TabsContent>
        </Tabs>
      </Main>

      {/* L2 75vw CAD 外币清算与汇兑损益明细抽屉 */}
      <Sheet open={cadSheetOpen} onOpenChange={setCadSheetOpen}>
        <SheetContent side='right' size='l2'>
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex items-center gap-2.5'>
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
              <div className='grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3.5 text-xs'>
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
                  <span className='font-mono text-destructive tabular-nums'>
                    -CAD {CAD_SETTLEMENT_EXAMPLE.clearingFeeCad.toFixed(2)}（
                    {formatRmb(-CAD_SETTLEMENT_EXAMPLE.clearingFeeRmb)}）
                  </span>
                </div>

                <div className='flex items-center justify-between'>
                  <span className='text-muted-foreground'>
                    实际结汇牌价（银行买入价）
                  </span>
                  <span className='font-mono tabular-nums'>
                    1 CAD = {CAD_SETTLEMENT_EXAMPLE.actualBankRate.toFixed(4)}{' '}
                    RMB
                    <span className='ml-1.5 text-destructive'>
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
                  <span className='text-sm font-semibold text-foreground tabular-nums'>
                    {formatRmb(CAD_SETTLEMENT_EXAMPLE.actualReceivedRmb)}
                  </span>
                </div>

                <Separator />

                <div className='flex items-center justify-between rounded-md border bg-muted/20 px-3.5 py-2.5'>
                  <div>
                    <div className='font-medium text-foreground'>
                      本笔最终汇兑损益 (FX)
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      含清算手续费总差额{' '}
                      {formatRmb(CAD_SETTLEMENT_EXAMPLE.totalVarianceRmb)}
                    </div>
                  </div>
                  <div className='text-right tabular-nums'>
                    <div className='text-sm font-semibold text-destructive'>
                      {formatRmb(CAD_SETTLEMENT_EXAMPLE.fxGainLossRmb)}
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      ≈ -$
                      {Math.abs(CAD_SETTLEMENT_EXAMPLE.fxGainLossUsd).toFixed(
                        2
                      )}{' '}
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

          <SheetFooter className='flex-row justify-end border-t px-6 py-3.5'>
            <Button
              variant='outline'
              size='sm'
              className='text-xs'
              onClick={() => {
                toast.success('已复制 CAD 清算核算分录至剪贴板')
              }}
            >
              复制核算分录
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
