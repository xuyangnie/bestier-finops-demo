import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Coins,
  Download,
  HelpCircle,
  Layers,
  Percent,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  FX_DISPLAY_NOTE,
  FX_RATE_USD_TO_RMB,
  MODE_ORDER,
  PERIOD_DATASETS,
  aggregateMetrics,
  buildWaterfallSteps,
  calcMoMPercent,
  computeModeMetrics,
  formatConvertedMoney,
  formatMoney,
  type ChannelMode,
  type ConcreteMode,
  type Currency,
  type PeriodKey,
  type WaterfallStep,
} from './data/overview-data'

interface ModeChartRow {
  mode: ConcreteMode
  label: string
  channels: string
  highlight: string
  netSales: number
  netProfit: number
  grossMargin: number
  netMargin: number
  commissionRatio: number
  lastMileRatio: number
  adsRatio: number
}

interface ModeTooltipProps {
  active?: boolean
  payload?: Array<{ payload: ModeChartRow }>
  currency: Currency
}

function ModeComparisonTooltip({
  active,
  payload,
  currency,
}: ModeTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0].payload
  return (
    <div className='w-64 rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-semibold'>
          {row.mode} · {row.label}
        </span>
        <Badge
          variant='outline'
          className='border-emerald-500/40 bg-emerald-500/10 text-[11px] font-medium text-emerald-600 tabular-nums dark:text-emerald-400'
        >
          净利率 {row.netMargin.toFixed(1)}%
        </Badge>
      </div>
      <p className='mt-1 text-[11px] text-muted-foreground'>{row.channels}</p>
      <Separator className='my-2' />
      <div className='space-y-1.5'>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>净销售额</span>
          <span className='font-medium tabular-nums'>
            {formatConvertedMoney(row.netSales, currency)}
          </span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>最终净利润</span>
          <span className='font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
            {formatConvertedMoney(row.netProfit, currency)}
          </span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>综合毛利率</span>
          <span className='tabular-nums'>{row.grossMargin.toFixed(1)}%</span>
        </div>
        <div className='flex items-center justify-between text-[11px] text-muted-foreground'>
          <span>佣金 / 尾程 / 广告占比</span>
          <span className='tabular-nums'>
            {row.commissionRatio.toFixed(0)}% / {row.lastMileRatio.toFixed(0)}%
            / {row.adsRatio.toFixed(0)}%
          </span>
        </div>
      </div>
      <p className='mt-2 rounded bg-muted/60 px-2 py-1 text-[11px] text-muted-foreground'>
        {row.highlight}
      </p>
    </div>
  )
}

interface WaterfallTooltipProps {
  active?: boolean
  payload?: Array<{ payload: WaterfallStep }>
  currency: Currency
}

function WaterfallTooltip({
  active,
  payload,
  currency,
}: WaterfallTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const step = payload[0].payload
  const isCost = step.type === 'cost'
  return (
    <div className='w-60 rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-semibold'>{step.name}</span>
        <span className='text-[11px] text-muted-foreground tabular-nums'>
          占净销售 {step.ratioOfSales.toFixed(1)}%
        </span>
      </div>
      <div
        className={`mt-1.5 text-sm font-bold tabular-nums ${
          isCost
            ? 'text-rose-600 dark:text-rose-400'
            : step.type === 'end'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-foreground'
        }`}
      >
        {formatConvertedMoney(step.rawAmount, currency, { signed: isCost })}
      </div>
      <p className='mt-1.5 text-[11px] leading-relaxed text-muted-foreground'>
        {step.note}
      </p>
    </div>
  )
}

function MoMBadge({
  value,
  invert = false,
  suffix = '%',
}: {
  value: number
  invert?: boolean
  suffix?: string
}) {
  const isPositive = value >= 0
  const isGood = invert ? !isPositive : isPositive
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
        isGood
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-rose-600 dark:text-rose-400'
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className='h-3.5 w-3.5' />
      ) : (
        <ArrowDownRight className='h-3.5 w-3.5' />
      )}
      {isPositive ? '+' : ''}
      {value.toFixed(1)}
      {suffix}
    </span>
  )
}

export function Dashboard() {
  const [period, setPeriod] = useState<PeriodKey>('2026-02')
  const [mode, setMode] = useState<ChannelMode>('ALL')
  const [currency, setCurrency] = useState<Currency>('USD')

  const dataset = PERIOD_DATASETS[period]
  const fxRate = currency === 'RMB' ? FX_RATE_USD_TO_RMB : 1

  const current = useMemo(
    () => aggregateMetrics(dataset, mode),
    [dataset, mode]
  )
  const prev = dataset.prevTotals[mode]

  const netSalesMoM = calcMoMPercent(current.netSales, prev.netSales)
  const grossProfitMoM = calcMoMPercent(current.grossProfit, prev.grossProfit)
  const netProfitMoM = calcMoMPercent(current.netProfit, prev.netProfit)
  const arMoM = calcMoMPercent(current.ar, prev.ar)

  const prevGrossMargin =
    prev.netSales > 0 ? (prev.grossProfit / prev.netSales) * 100 : 0
  const prevNetMargin =
    prev.netSales > 0 ? (prev.netProfit / prev.netSales) * 100 : 0
  const grossMarginDiff = current.grossMargin - prevGrossMargin
  const netMarginDiff = current.netMargin - prevNetMargin

  const modeComparisonData: ModeChartRow[] = useMemo(() => {
    return MODE_ORDER.map((mKey) => {
      const raw = dataset.modes[mKey]
      const agg = computeModeMetrics(raw)
      return {
        mode: mKey,
        label: raw.label,
        channels: raw.channels,
        highlight: raw.highlight,
        netSales: Math.round(agg.netSales * fxRate),
        netProfit: Math.round(agg.netProfit * fxRate),
        grossMargin: agg.grossMargin,
        netMargin: agg.netMargin,
        commissionRatio: (raw.commission / raw.netSales) * 100,
        lastMileRatio: (raw.lastMile / raw.netSales) * 100,
        adsRatio: (raw.ads / raw.netSales) * 100,
      }
    })
  }, [dataset, fxRate])

  const waterfallData = useMemo(
    () => buildWaterfallSteps(current, fxRate),
    [current, fxRate]
  )

  const diArShare = useMemo(() => {
    if (mode !== 'ALL') return null
    const diAr = dataset.modes.DI.ar
    return current.ar > 0 ? (diAr / current.ar) * 100 : 0
  }, [dataset, mode, current.ar])

  const isProvisional = dataset.releaseStatus === 'provisional'

  const handleExportBrief = () => {
    const channelLabel = mode === 'ALL' ? '全部模式' : mode
    if (isProvisional) {
      toast.warning('已导出 2026-02 暂估经营简报（非正式）', {
        description: `账期 ${period} · 渠道 ${channelLabel} · 展示币种 ${currency}（折算汇率 1 USD = ${FX_RATE_USD_TO_RMB.toFixed(2)} RMB）。注：Wayfair DSV 同步任务阻断，暂沿用 02-23 快照，正式发布门禁尚未放行。`,
      })
      return
    }
    toast.success(`已导出 ${period} 正式经营简报`, {
      description: `账期 ${period}（已关账正式版）· 渠道 ${channelLabel} · 展示币种 ${currency}（折算汇率 1 USD = ${FX_RATE_USD_TO_RMB.toFixed(2)} RMB）`,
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
        {/* 页面标题与顶部操作 */}
        <div className='flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between'>
          <div className='space-y-1.5'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>
                Overview 经营总览
              </h1>
              <Badge
                variant='outline'
                className={
                  isProvisional
                    ? 'gap-1.5 border-amber-500/50 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300'
                    : 'gap-1.5 border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400'
                }
              >
                {isProvisional ? (
                  <ShieldAlert className='h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400' />
                ) : (
                  <CheckCircle2 className='h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400' />
                )}
                {dataset.statusBadgeText}
              </Badge>
            </div>
            <p className='text-sm text-muted-foreground'>
              3P / DSV / DI / DTC 全渠道统一口径净销售与利润结构大盘
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='h-8 gap-1.5 px-2.5 text-xs font-normal text-muted-foreground tabular-nums'
            >
              <Coins className='h-3.5 w-3.5 text-amber-500' />
              展示折算 1 USD = {FX_RATE_USD_TO_RMB.toFixed(2)} RMB
            </Badge>
            <Button
              variant='outline'
              size='sm'
              className={
                isProvisional
                  ? 'h-8 gap-1.5 border-amber-500/50 bg-amber-500/5 text-xs text-amber-800 hover:bg-amber-500/15 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200'
                  : 'h-8 gap-1.5 text-xs'
              }
              onClick={handleExportBrief}
            >
              <Download className='h-3.5 w-3.5' />
              {dataset.exportButtonLabel}
            </Button>
          </div>
        </div>

        {/* 顶部紧凑控制栏：账期 + 模式筛选 + 币种切换 */}
        <div className='flex flex-col gap-3 rounded-lg border bg-card px-4 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex items-center gap-2'>
              <Calendar className='h-4 w-4 text-muted-foreground' />
              <Select
                value={period}
                onValueChange={(v) => setPeriod(v as PeriodKey)}
              >
                <SelectTrigger className='h-8 w-[196px] text-xs'>
                  <SelectValue placeholder='选择账期' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='2026-02'>
                    {PERIOD_DATASETS['2026-02'].label}
                  </SelectItem>
                  <SelectItem value='2026-01'>
                    {PERIOD_DATASETS['2026-01'].label}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator
              orientation='vertical'
              className='hidden h-5 sm:block'
            />

            <div className='flex flex-wrap items-center gap-2'>
              <Layers className='h-4 w-4 text-muted-foreground' />
              <Tabs
                value={mode}
                onValueChange={(v) => setMode(v as ChannelMode)}
              >
                <TabsList className='h-8'>
                  <TabsTrigger value='ALL' className='px-2.5 text-xs'>
                    全部
                  </TabsTrigger>
                  <TabsTrigger value='3P' className='px-2.5 text-xs'>
                    3P
                  </TabsTrigger>
                  <TabsTrigger value='DSV' className='px-2.5 text-xs'>
                    DSV
                  </TabsTrigger>
                  <TabsTrigger value='DI' className='px-2.5 text-xs'>
                    DI
                  </TabsTrigger>
                  <TabsTrigger value='DTC' className='px-2.5 text-xs'>
                    DTC
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='inline-flex items-center rounded-md border bg-muted/40 p-0.5'>
              <Button
                type='button'
                variant={currency === 'USD' ? 'default' : 'ghost'}
                size='sm'
                className='h-7 px-3 text-xs tabular-nums'
                onClick={() => setCurrency('USD')}
              >
                USD ($)
              </Button>
              <Button
                type='button'
                variant={currency === 'RMB' ? 'default' : 'ghost'}
                size='sm'
                className='h-7 px-3 text-xs tabular-nums'
                onClick={() => setCurrency('RMB')}
              >
                RMB (¥)
              </Button>
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground'
                  aria-label='查看汇率折算口径说明'
                >
                  <HelpCircle className='h-3.5 w-3.5' />
                  <span className='hidden sm:inline'>展示折算说明</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align='end' className='w-80 text-xs'>
                <div className='font-semibold text-foreground'>
                  币种切换与汇率折算口径
                </div>
                <Separator className='my-2' />
                <p className='leading-relaxed text-muted-foreground'>
                  {FX_DISPLAY_NOTE}。
                </p>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* 账期状态与异常联动横幅 */}
        <Alert
          className={
            isProvisional
              ? 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-amber-500/40 bg-amber-500/5 px-4 py-2.5'
              : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-emerald-500/35 bg-emerald-500/5 px-4 py-2.5'
          }
        >
          <div className='flex items-start gap-2 text-xs sm:items-center sm:text-sm'>
            {isProvisional ? (
              <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-amber-500 sm:mt-0' />
            ) : (
              <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 sm:mt-0' />
            )}
            <div className='flex flex-wrap items-center gap-x-2 gap-y-0.5'>
              <span className='font-medium text-foreground'>
                {dataset.alertTitle}：
              </span>
              <span className='text-muted-foreground'>
                {dataset.alertDescription}
              </span>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-3 text-xs font-medium'>
            {dataset.reconExceptionCount > 0 && (
              <Link
                to={'/reconciliation/exceptions' as '/reconciliation'}
                className={
                  isProvisional
                    ? 'inline-flex items-center gap-1 text-amber-700 hover:underline dark:text-amber-400'
                    : 'inline-flex items-center gap-1 text-emerald-700 hover:underline dark:text-emerald-400'
                }
              >
                {dataset.reconActionLabel}
                <ArrowRight className='h-3.5 w-3.5' />
              </Link>
            )}
            {dataset.reconExceptionCount > 0 && dataset.failedJobCount > 0 && (
              <Separator orientation='vertical' className='h-3.5' />
            )}
            {dataset.failedJobCount > 0 && (
              <Link
                to='/pipeline-monitor'
                className='inline-flex items-center gap-1 text-rose-600 hover:underline dark:text-rose-400'
              >
                排查 {dataset.failedJobCount} 个失败 Job
                <ArrowRight className='h-3.5 w-3.5' />
              </Link>
            )}
          </div>
        </Alert>

        {/* 四张核心 KPI 指标卡 */}
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {/* KPI 1: 净销售额 / GMV */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <div className='flex items-center gap-1.5'>
                <CardTitle className='text-sm font-medium text-muted-foreground'>
                  净销售额 / GMV
                </CardTitle>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type='button'
                      aria-label='GMV 与净销售额口径差异'
                      className='text-muted-foreground transition-colors hover:text-foreground'
                    >
                      <HelpCircle className='h-3.5 w-3.5' />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align='start' className='w-80 text-xs'>
                    <div className='font-semibold text-foreground'>
                      前台 GMV vs 财务净销售额口径说明
                    </div>
                    <Separator className='my-2' />
                    <p className='leading-relaxed text-muted-foreground'>
                      公司对外及运营常看前台 GMV（含价外税、取消单、促销折扣及退款前总额），本期为{' '}
                      <span className='font-medium text-foreground tabular-nums'>
                        {formatMoney(current.gmv, currency)}
                      </span>
                      ；财务核算与利润瀑布以剔除价外税（
                      {formatMoney(current.excludedTax, currency)}
                      ）、取消与退款后的净销售额{' '}
                      <span className='font-medium text-foreground tabular-nums'>
                        {formatMoney(current.netSales, currency)}
                      </span>{' '}
                      为准（与「销售与广告」子页严格钩稽）。
                    </p>
                  </PopoverContent>
                </Popover>
              </div>
              <Badge
                variant='outline'
                className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-normal text-emerald-700 dark:text-emerald-400'
              >
                <ShieldCheck className='h-3 w-3' />
                已剔除价外税
              </Badge>
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold tracking-tight tabular-nums'>
                {formatMoney(current.netSales, currency)}
              </div>
              <div className='mt-1.5 flex items-center justify-between gap-2 text-xs'>
                <span className='text-muted-foreground tabular-nums'>
                  前台 GMV {formatMoney(current.gmv, currency)}
                </span>
                <span className='text-muted-foreground tabular-nums'>
                  税/退差额 -{formatMoney(current.gmv - current.netSales, currency)}
                </span>
              </div>
              <div className='mt-1.5 flex items-center justify-between gap-2 text-xs'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-muted-foreground'>
                    较 {dataset.prevPeriod}
                  </span>
                  <MoMBadge value={netSalesMoM} />
                </div>
                <span className='text-muted-foreground tabular-nums'>
                  含剔税 {formatMoney(current.excludedTax, currency)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* KPI 2: 综合毛利与毛利率 */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                综合毛利与毛利率
              </CardTitle>
              <Percent className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='flex items-baseline gap-2.5'>
                <span className='text-2xl font-bold tracking-tight tabular-nums'>
                  {formatMoney(current.grossProfit, currency)}
                </span>
                <Badge
                  variant='secondary'
                  className='text-xs font-semibold tabular-nums'
                >
                  {current.grossMargin.toFixed(1)}%
                </Badge>
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-muted-foreground'>
                    较 {dataset.prevPeriod}
                  </span>
                  <MoMBadge value={grossProfitMoM} />
                </div>
                <span className='text-muted-foreground tabular-nums'>
                  毛利率 {grossMarginDiff >= 0 ? '+' : ''}
                  {grossMarginDiff.toFixed(1)} pct
                </span>
              </div>
            </CardContent>
          </Card>

          {/* KPI 3: 净利润与净利率 */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                净利润与净利率
              </CardTitle>
              <TrendingUp className='h-4 w-4 text-emerald-500' />
            </CardHeader>
            <CardContent>
              <div className='flex items-baseline gap-2.5'>
                <span className='text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400'>
                  {formatMoney(current.netProfit, currency)}
                </span>
                <Badge className='bg-emerald-600/15 text-xs font-semibold text-emerald-700 hover:bg-emerald-600/20 tabular-nums dark:text-emerald-400'>
                  {current.netMargin.toFixed(1)}%
                </Badge>
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-muted-foreground'>
                    较 {dataset.prevPeriod}
                  </span>
                  <MoMBadge value={netProfitMoM} />
                </div>
                <span className='text-muted-foreground tabular-nums'>
                  净利率 {netMarginDiff >= 0 ? '+' : ''}
                  {netMarginDiff.toFixed(1)} pct
                </span>
              </div>
            </CardContent>
          </Card>

          {/* KPI 4: 期末未结应收账款 */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                期末未结应收账款
              </CardTitle>
              <Wallet className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold tracking-tight tabular-nums'>
                {formatMoney(current.ar, currency)}
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-muted-foreground'>
                    较 {dataset.prevPeriod}
                  </span>
                  <MoMBadge value={arMoM} invert />
                </div>
                <span className='text-muted-foreground tabular-nums'>
                  {diArShare !== null
                    ? `含 DI Net 60 占 ${diArShare.toFixed(0)}%`
                    : dataset.modes[mode as ConcreteMode].settlementTerm}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 核心双图表区：四大模式对比柱状图 + 利润结构瀑布图 */}
        <div className='grid gap-4 lg:grid-cols-12'>
          {/* 图表 1：四大模式营收与净利润对比柱状图 */}
          <Card className='flex flex-col lg:col-span-6'>
            <CardHeader className='pb-2'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <div className='flex items-center gap-1.5'>
                    <CardTitle className='text-base'>
                      四大模式营收与净利润对比
                    </CardTitle>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-6 w-6 text-muted-foreground hover:text-foreground'
                          aria-label='查看四大模式口径说明'
                        >
                          <HelpCircle className='h-3.5 w-3.5' />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align='start' className='w-80 text-xs'>
                        <div className='font-semibold text-foreground'>
                          四大渠道模式口径说明
                        </div>
                        <Separator className='my-2' />
                        <div className='space-y-2 leading-relaxed text-muted-foreground'>
                          {modeComparisonData.map((item) => (
                            <div key={item.mode}>
                              <div className='flex items-center justify-between'>
                                <span className='font-medium text-foreground'>
                                  {item.mode} · {item.label}
                                </span>
                                <span className='font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                                  净利率 {item.netMargin.toFixed(1)}%
                                </span>
                              </div>
                              <p className='text-[11px]'>{item.channels}</p>
                              <p className='text-[11px] text-muted-foreground/90'>
                                {item.highlight}
                              </p>
                            </div>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <CardDescription className='mt-0.5'>
                    {period} · 3P / DSV / DI / DTC 净销售额与最终净利润横向对比
                    {isProvisional ? '（DSV 暂沿用 02-23 快照）' : ''}
                  </CardDescription>
                </div>
                <Badge variant='outline' className='text-xs font-normal'>
                  单位：{currency}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className='flex-1 pt-2'>
              <div className='h-[320px] w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart
                    data={modeComparisonData}
                    margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
                    barGap={6}
                  >
                    <CartesianGrid
                      strokeDasharray='3 3'
                      vertical={false}
                      className='stroke-border/60'
                    />
                    <XAxis
                      dataKey='mode'
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={62}
                      tickFormatter={(v: number) =>
                        formatConvertedMoney(v, currency, { compact: true })
                      }
                    />
                    <RechartsTooltip
                      cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                      content={<ModeComparisonTooltip currency={currency} />}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Bar
                      dataKey='netSales'
                      name='净销售额'
                      radius={[4, 4, 0, 0]}
                      maxBarSize={38}
                    >
                      {modeComparisonData.map((entry) => {
                        const active = mode === 'ALL' || mode === entry.mode
                        return (
                          <Cell
                            key={`sales-${entry.mode}`}
                            fill='#3b82f6'
                            fillOpacity={active ? 0.9 : 0.25}
                          />
                        )
                      })}
                    </Bar>
                    <Bar
                      dataKey='netProfit'
                      name='净利润'
                      radius={[4, 4, 0, 0]}
                      maxBarSize={38}
                    >
                      {modeComparisonData.map((entry) => {
                        const active = mode === 'ALL' || mode === entry.mode
                        return (
                          <Cell
                            key={`profit-${entry.mode}`}
                            fill='#10b981'
                            fillOpacity={active ? 0.95 : 0.25}
                          />
                        )
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* 图表 2：利润结构瀑布图 */}
          <Card className='flex flex-col lg:col-span-6'>
            <CardHeader className='pb-2'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <div className='flex items-center gap-1.5'>
                    <CardTitle className='text-base'>
                      利润结构瀑布拆解（
                      {mode === 'ALL' ? '全渠道汇总' : `${mode} 模式`}）
                    </CardTitle>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-6 w-6 text-muted-foreground hover:text-foreground'
                          aria-label='查看利润瀑布口径说明'
                        >
                          <HelpCircle className='h-3.5 w-3.5' />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align='start' className='w-80 text-xs'>
                        <div className='font-semibold text-foreground'>
                          利润瀑布计算口径与费用占比
                        </div>
                        <p className='mt-1 leading-relaxed text-muted-foreground'>
                          净销售额已剔除 Sales Tax / VAT
                          价外税；头程海运按单件体积 CBM
                          分摊；售后含破损免费补发配件箱及跨月部分退款。
                        </p>
                        <Separator className='my-2' />
                        <div className='space-y-1.5'>
                          {waterfallData
                            .filter((s) => s.type === 'cost')
                            .map((step) => (
                              <div
                                key={step.shortName}
                                className='flex items-center justify-between'
                              >
                                <span className='text-muted-foreground'>
                                  {step.name}
                                </span>
                                <span className='font-medium text-rose-600 tabular-nums dark:text-rose-400'>
                                  -{step.ratioOfSales.toFixed(1)}%
                                </span>
                              </div>
                            ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <CardDescription className='mt-0.5'>
                    {period} · 净销售额逐级扣减采购、头程与全链路费用至最终净利润
                  </CardDescription>
                </div>
                <Badge
                  variant='outline'
                  className='border-emerald-500/40 bg-emerald-500/10 text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400'
                >
                  净利率 {current.netMargin.toFixed(1)}%
                </Badge>
              </div>
            </CardHeader>
            <CardContent className='flex-1 pt-2'>
              <div className='h-[320px] w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart
                    data={waterfallData}
                    margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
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
                      fontSize={11}
                      interval={0}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={62}
                      tickFormatter={(v: number) =>
                        formatConvertedMoney(v, currency, { compact: true })
                      }
                    />
                    <RechartsTooltip
                      cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                      content={<WaterfallTooltip currency={currency} />}
                    />
                    <Bar
                      dataKey='base'
                      stackId='waterfall'
                      fill='transparent'
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey='delta'
                      stackId='waterfall'
                      radius={[4, 4, 4, 4]}
                      maxBarSize={38}
                    >
                      {waterfallData.map((step) => {
                        const color =
                          step.type === 'start'
                            ? '#3b82f6'
                            : step.type === 'end'
                              ? '#10b981'
                              : '#f43f5e'
                        return (
                          <Cell
                            key={`wf-${step.shortName}`}
                            fill={color}
                            fillOpacity={step.delta === 0 ? 0.2 : 0.88}
                          />
                        )
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}
