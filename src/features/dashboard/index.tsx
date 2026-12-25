import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { type DateRange } from 'react-day-picker'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  Coins,
  Download,
  HelpCircle,
  Layers,
  Percent,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { MetricInfoBadge } from '@/features/data-governance/components/metric-info-popover'
import {
  CHANNEL_DEFINITIONS,
  DATE_RANGE_PRESETS,
  FX_DISPLAY_NOTE,
  FX_RATE_USD_TO_RMB,
  MODE_ORDER,
  PERIOD_DATASETS,
  aggregateMetrics,
  buildDateRangeAnalytics,
  buildWaterfallSteps,
  calcDaysInclusive,
  calcMoMPercent,
  computeChannelMetrics,
  computeModeMetrics,
  formatConvertedMoney,
  formatDateYMD,
  formatMoney,
  getChannelDefinition,
  getChannelsByMode,
  getPrevTotalsForFilter,
  type ChannelFilterId,
  type ChannelMode,
  type ConcreteMode,
  type Currency,
  type TrendPoint,
  type WaterfallStep,
} from './data/overview-data'

interface ModeChartRow {
  key: string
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

interface TrendTooltipProps {
  active?: boolean
  payload?: Array<{ payload: TrendPoint }>
  currency: Currency
}

function TrendTooltip({ active, payload, currency }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const pt = payload[0].payload
  const gap = pt.gmv - pt.netSales
  const netMargin = pt.netSales > 0 ? (pt.netProfit / pt.netSales) * 100 : 0
  return (
    <div className='w-64 rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-semibold'>{pt.label}</span>
        {pt.isProvisional && (
          <span className='rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300'>
            暂估快照
          </span>
        )}
      </div>
      <Separator className='my-2' />
      <div className='space-y-1.5'>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>前台 GMV</span>
          <span className='font-medium tabular-nums'>
            {formatConvertedMoney(pt.gmv, currency)}
          </span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>财务净销售额</span>
          <span className='font-semibold tabular-nums'>
            {formatConvertedMoney(pt.netSales, currency)}
          </span>
        </div>
        <div className='flex items-center justify-between text-[11px] text-muted-foreground'>
          <span>税 / 取消 / 退款差额</span>
          <span className='tabular-nums'>
            -{formatConvertedMoney(gap, currency)}
          </span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>净利润（净利率）</span>
          <span className='font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
            {formatConvertedMoney(pt.netProfit, currency)} ({netMargin.toFixed(1)}%)
          </span>
        </div>
      </div>
    </div>
  )
}

interface DashboardWidgetsConfig {
  kpis: {
    netSales: boolean
    grossProfit: boolean
    netProfit: boolean
    ar: boolean
    payoutRate: boolean
    tacos: boolean
  }
  charts: {
    trend: boolean
    modeComparison: boolean
    waterfall: boolean
  }
}

const DEFAULT_WIDGETS: DashboardWidgetsConfig = {
  kpis: {
    netSales: true,
    grossProfit: true,
    netProfit: true,
    ar: true,
    payoutRate: false,
    tacos: false,
  },
  charts: {
    trend: true,
    modeComparison: true,
    waterfall: true,
  },
}

const ROLE_PRESETS: Record<
  'exec' | 'ops' | 'cfo',
  { label: string; config: DashboardWidgetsConfig }
> = {
  exec: {
    label: '管理层全局',
    config: DEFAULT_WIDGETS,
  },
  ops: {
    label: '运营视角',
    config: {
      kpis: {
        netSales: true,
        grossProfit: true,
        netProfit: false,
        ar: false,
        payoutRate: false,
        tacos: true,
      },
      charts: {
        trend: true,
        modeComparison: true,
        waterfall: false,
      },
    },
  },
  cfo: {
    label: '财务总监',
    config: {
      kpis: {
        netSales: true,
        grossProfit: false,
        netProfit: true,
        ar: true,
        payoutRate: true,
        tacos: false,
      },
      charts: {
        trend: true,
        modeComparison: false,
        waterfall: true,
      },
    },
  },
}

export function Dashboard() {
  const defaultPreset = DATE_RANGE_PRESETS[DATE_RANGE_PRESETS.length - 1]
  const [dateRange, setDateRange] = useState<DateRange>({
    from: defaultPreset.from,
    to: defaultPreset.to,
  })
  const [activePresetId, setActivePresetId] = useState<string | null>(
    defaultPreset.id
  )
  const [datePickerOpen, setDatePickerOpen] = useState(false)
  const [mode, setMode] = useState<ChannelMode>('ALL')
  const [channelId, setChannelId] = useState<ChannelFilterId>('ALL')
  const [compareBy, setCompareBy] = useState<'mode' | 'channel'>('mode')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [widgets, setWidgets] =
    useState<DashboardWidgetsConfig>(DEFAULT_WIDGETS)

  const availableChannels = useMemo(() => getChannelsByMode(mode), [mode])
  const selectedChannel = useMemo(
    () => getChannelDefinition(channelId),
    [channelId]
  )

  const handleModeChange = (nextMode: ChannelMode) => {
    setMode(nextMode)
    if (channelId !== 'ALL' && nextMode !== 'ALL') {
      const def = getChannelDefinition(channelId)
      if (!def || def.mode !== nextMode) {
        setChannelId('ALL')
      }
    }
  }

  const activeScopeLabel = selectedChannel
    ? selectedChannel.name
    : mode === 'ALL'
      ? '全渠道'
      : `${mode} 模式`

  const effectiveFrom = dateRange.from ?? defaultPreset.from
  const effectiveTo = dateRange.to ?? dateRange.from ?? defaultPreset.to
  const selectedDays = calcDaysInclusive(effectiveFrom, effectiveTo)
  const fxRate = currency === 'RMB' ? FX_RATE_USD_TO_RMB : 1

  const rangeAnalytics = useMemo(
    () =>
      buildDateRangeAnalytics(
        effectiveFrom,
        effectiveTo,
        mode,
        fxRate,
        channelId
      ),
    [effectiveFrom, effectiveTo, mode, fxRate, channelId]
  )

  const basePeriod = rangeAnalytics.basePeriod
  const dataset = PERIOD_DATASETS[basePeriod]
  const rangeMultiplier = rangeAnalytics.rangeMultiplier
  const trendData = rangeAnalytics.points
  const rangeText = `${formatDateYMD(effectiveFrom)} ~ ${formatDateYMD(effectiveTo)}`
  const activePresetLabel =
    DATE_RANGE_PRESETS.find((p) => p.id === activePresetId)?.label ??
    `自定义 ${selectedDays} 天`
  const rangeOption = {
    label: `${rangeText}（${activePresetLabel} · ${rangeAnalytics.granularityLabel}）`,
    shortLabel: activePresetLabel,
  }

  const baseMetrics = useMemo(
    () => aggregateMetrics(dataset, mode, channelId),
    [dataset, mode, channelId]
  )

  const current = useMemo(() => {
    if (rangeMultiplier === 1) return baseMetrics
    const gmv = Math.round(baseMetrics.gmv * rangeMultiplier)
    const netSales = Math.round(baseMetrics.netSales * rangeMultiplier)
    const excludedTax = Math.round(baseMetrics.excludedTax * rangeMultiplier)
    const procurement = Math.round(baseMetrics.procurement * rangeMultiplier)
    const firstLeg = Math.round(baseMetrics.firstLeg * rangeMultiplier)
    const commission = Math.round(baseMetrics.commission * rangeMultiplier)
    const lastMile = Math.round(baseMetrics.lastMile * rangeMultiplier)
    const ads = Math.round(baseMetrics.ads * rangeMultiplier)
    const afterSales = Math.round(baseMetrics.afterSales * rangeMultiplier)
    const grossProfit = netSales - procurement - firstLeg
    const netProfit = grossProfit - commission - lastMile - ads - afterSales
    return {
      ...baseMetrics,
      gmv,
      netSales,
      excludedTax,
      procurement,
      firstLeg,
      grossProfit,
      grossMargin: netSales > 0 ? (grossProfit / netSales) * 100 : 0,
      commission,
      lastMile,
      ads,
      afterSales,
      netProfit,
      netMargin: netSales > 0 ? (netProfit / netSales) * 100 : 0,
    }
  }, [baseMetrics, rangeMultiplier])

  const prev = getPrevTotalsForFilter(dataset, mode, channelId)

  const netSalesMoM = calcMoMPercent(baseMetrics.netSales, prev.netSales)
  const grossProfitMoM = calcMoMPercent(
    baseMetrics.grossProfit,
    prev.grossProfit
  )
  const netProfitMoM = calcMoMPercent(baseMetrics.netProfit, prev.netProfit)
  const arMoM = calcMoMPercent(baseMetrics.ar, prev.ar)

  const prevGrossMargin =
    prev.netSales > 0 ? (prev.grossProfit / prev.netSales) * 100 : 0
  const prevNetMargin =
    prev.netSales > 0 ? (prev.netProfit / prev.netSales) * 100 : 0
  const grossMarginDiff = baseMetrics.grossMargin - prevGrossMargin
  const netMarginDiff = baseMetrics.netMargin - prevNetMargin

  const modeComparisonData: ModeChartRow[] = useMemo(() => {
    return MODE_ORDER.map((mKey) => {
      const raw = dataset.modes[mKey]
      const agg = computeModeMetrics(raw)
      return {
        key: mKey,
        mode: mKey,
        label: raw.label,
        channels: raw.channels,
        highlight: raw.highlight,
        netSales: Math.round(agg.netSales * rangeMultiplier * fxRate),
        netProfit: Math.round(agg.netProfit * rangeMultiplier * fxRate),
        grossMargin: agg.grossMargin,
        netMargin: agg.netMargin,
        commissionRatio: (raw.commission / raw.netSales) * 100,
        lastMileRatio: (raw.lastMile / raw.netSales) * 100,
        adsRatio: (raw.ads / raw.netSales) * 100,
      }
    })
  }, [dataset, fxRate, rangeMultiplier])

  const channelComparisonData: ModeChartRow[] = useMemo(() => {
    const list = mode === 'ALL' ? CHANNEL_DEFINITIONS : availableChannels
    return list
      .map((ch) => {
        const agg = computeChannelMetrics(dataset, ch.id)
        return {
          key: ch.id,
          mode: ch.mode,
          label: ch.shortName,
          channels: `${ch.name} · ${ch.settlementTerm}`,
          highlight: ch.highlight,
          netSales: Math.round(agg.netSales * rangeMultiplier * fxRate),
          netProfit: Math.round(agg.netProfit * rangeMultiplier * fxRate),
          grossMargin: agg.grossMargin,
          netMargin: agg.netMargin,
          commissionRatio:
            agg.netSales > 0 ? (agg.commission / agg.netSales) * 100 : 0,
          lastMileRatio:
            agg.netSales > 0 ? (agg.lastMile / agg.netSales) * 100 : 0,
          adsRatio: agg.netSales > 0 ? (agg.ads / agg.netSales) * 100 : 0,
        }
      })
      .sort((a, b) => b.netSales - a.netSales)
  }, [availableChannels, dataset, fxRate, mode, rangeMultiplier])

  const activeComparisonData =
    compareBy === 'mode' ? modeComparisonData : channelComparisonData

  const waterfallData = useMemo(
    () => buildWaterfallSteps(current, fxRate),
    [current, fxRate]
  )

  const diArShare = useMemo(() => {
    if (mode !== 'ALL' || channelId !== 'ALL') return null
    const diAr = dataset.modes.DI.ar
    return current.ar > 0 ? (diAr / current.ar) * 100 : 0
  }, [dataset, mode, channelId, current.ar])

  const tacosPct =
    current.netSales > 0 ? (current.ads / current.netSales) * 100 : 0
  const effectiveModeForRate = selectedChannel?.mode ?? mode
  const payoutRatePct =
    effectiveModeForRate === 'DI'
      ? 97.0
      : effectiveModeForRate === 'DTC'
        ? 92.1
        : effectiveModeForRate === 'DSV'
          ? 76.5
          : 58.4

  const isProvisional = dataset.releaseStatus === 'provisional'

  const toggleKpi = (key: keyof DashboardWidgetsConfig['kpis']) => {
    setWidgets((prevCfg) => ({
      ...prevCfg,
      kpis: { ...prevCfg.kpis, [key]: !prevCfg.kpis[key] },
    }))
  }

  const toggleChart = (key: keyof DashboardWidgetsConfig['charts']) => {
    setWidgets((prevCfg) => ({
      ...prevCfg,
      charts: { ...prevCfg.charts, [key]: !prevCfg.charts[key] },
    }))
  }

  const handleExportBrief = () => {
    const channelLabel = activeScopeLabel
    if (isProvisional) {
      toast.warning(`已导出 ${rangeOption.shortLabel} 暂估经营简报（非正式）`, {
        description: `区间 ${rangeOption.label} · 渠道 ${channelLabel} · 展示币种 ${currency}（折算汇率 1 USD = ${FX_RATE_USD_TO_RMB.toFixed(2)} RMB）。注：2026-02 Wayfair DSV 同步阻断，暂沿用 02-23 快照。`,
      })
      return
    }
    toast.success(`已导出 ${rangeOption.shortLabel} 正式经营简报`, {
      description: `区间 ${rangeOption.label} · 渠道 ${channelLabel} · 展示币种 ${currency}（折算汇率 1 USD = ${FX_RATE_USD_TO_RMB.toFixed(2)} RMB）`,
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
        {/* 页面标题与极简右上角浮层操作 */}
        <div className='flex items-center justify-between gap-4'>
          <div className='space-y-1'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>Overview</h1>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type='button'
                    className={
                      isProvisional
                        ? 'inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-500/20 dark:text-amber-300'
                        : 'inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400'
                    }
                  >
                    <span
                      className={
                        isProvisional
                          ? 'h-1.5 w-1.5 rounded-full bg-amber-500'
                          : 'h-1.5 w-1.5 rounded-full bg-emerald-500'
                      }
                    />
                    {isProvisional ? '2026-02 暂估版' : '2026-01 已关账'}
                  </button>
                </PopoverTrigger>
                <PopoverContent align='start' className='w-80 space-y-2.5 text-xs'>
                  <div className='flex items-center gap-1.5 font-semibold text-foreground'>
                    {isProvisional ? (
                      <span className='h-2 w-2 rounded-full bg-amber-500' />
                    ) : (
                      <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                    )}
                    {dataset.alertTitle}
                  </div>
                  <p className='leading-relaxed text-muted-foreground'>
                    {dataset.alertDescription}
                  </p>
                  {(dataset.reconExceptionCount > 0 || dataset.failedJobCount > 0) && (
                    <>
                      <Separator />
                      <div className='flex flex-wrap items-center gap-3 font-medium'>
                        {dataset.reconExceptionCount > 0 && (
                          <Link
                            to={'/reconciliation/exceptions' as '/reconciliation'}
                            className='inline-flex items-center gap-1 text-amber-700 hover:underline dark:text-amber-400'
                          >
                            {dataset.reconActionLabel}
                            <ArrowRight className='h-3.5 w-3.5' />
                          </Link>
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
                    </>
                  )}
                </PopoverContent>
              </Popover>
            </div>
            <p className='text-sm text-muted-foreground'>
              3P / DSV / DI / DTC 全渠道统一口径经营与利润大盘
            </p>
          </div>

          {/* 右上角统一收拢为单个浮层操作图标 */}
          <div className='flex items-center gap-2'>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant='outline'
                  size='icon'
                  className='h-9 w-9 shrink-0'
                  aria-label='看板设置与导出'
                  title='看板设置与导出'
                >
                  <SlidersHorizontal className='h-4 w-4' />
                </Button>
              </PopoverTrigger>
            <PopoverContent align='end' className='w-80 space-y-3 text-xs'>
              <div className='flex items-center justify-between'>
                <span className='font-semibold text-foreground'>
                  看板设置与操作
                </span>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-6 gap-1 px-2 text-[11px] text-muted-foreground'
                  onClick={() => {
                    setWidgets(DEFAULT_WIDGETS)
                    toast.success('已恢复默认管理层看板配置')
                  }}
                >
                  <RotateCcw className='h-3 w-3' />
                  恢复默认
                </Button>
              </div>

              <Button
                variant='outline'
                size='sm'
                className='h-8 w-full justify-start gap-2 text-xs'
                onClick={handleExportBrief}
              >
                <Download className='h-3.5 w-3.5 text-muted-foreground' />
                {dataset.exportButtonLabel}
              </Button>

              <Separator />

              <div className='space-y-1.5'>
                <div className='text-[11px] font-medium text-muted-foreground'>
                  角色一键预设
                </div>
                <div className='grid grid-cols-3 gap-1.5'>
                  {(
                    Object.entries(ROLE_PRESETS) as Array<
                      ['exec' | 'ops' | 'cfo', { label: string; config: DashboardWidgetsConfig }]
                    >
                  ).map(([key, preset]) => (
                    <Button
                      key={key}
                      type='button'
                      variant='outline'
                      size='sm'
                      className='h-7 text-[11px]'
                      onClick={() => {
                        setWidgets(preset.config)
                        toast.success(`已切换至「${preset.label}」看板预设`)
                      }}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              <div className='space-y-2'>
                <div className='text-[11px] font-medium text-muted-foreground'>
                  显示指标卡片
                </div>
                <div className='grid grid-cols-2 gap-2'>
                  {(
                    [
                      ['netSales', '净销售额 / GMV'],
                      ['grossProfit', '综合毛利与毛利率'],
                      ['netProfit', '净利润与净利率'],
                      ['ar', '期末未结应收 AR'],
                      ['payoutRate', '平台净回款率'],
                      ['tacos', '全店 TACOS'],
                    ] as const
                  ).map(([k, label]) => (
                    <div key={k} className='flex items-center space-x-2'>
                      <Checkbox
                        id={`kpi-${k}`}
                        checked={widgets.kpis[k]}
                        onCheckedChange={() => toggleKpi(k)}
                      />
                      <Label htmlFor={`kpi-${k}`} className='cursor-pointer text-xs font-normal'>
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className='space-y-2'>
                <div className='text-[11px] font-medium text-muted-foreground'>
                  显示图表模块
                </div>
                <div className='space-y-1.5'>
                  {(
                    [
                      ['trend', 'GMV 与净利趋势折线图'],
                      ['modeComparison', '四大模式营收与净利对比'],
                      ['waterfall', '利润结构瀑布图'],
                    ] as const
                  ).map(([k, label]) => (
                    <div key={k} className='flex items-center space-x-2'>
                      <Checkbox
                        id={`chart-${k}`}
                        checked={widgets.charts[k]}
                        onCheckedChange={() => toggleChart(k)}
                      />
                      <Label htmlFor={`chart-${k}`} className='cursor-pointer text-xs font-normal'>
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <p className='text-[11px] leading-relaxed text-muted-foreground'>
                {FX_DISPLAY_NOTE}。
              </p>
            </PopoverContent>
          </Popover>
          <BusinessFlowMoreButton
            flowId='overview'
            currentNodeId='step-6-analytics'
          />
          </div>
        </div>

        {/* 顶部紧凑控制栏：大厂二合一 DateRangePicker + 模式筛选 + 币种切换 */}
        <div className='flex flex-col gap-3 rounded-lg border bg-card px-4 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'>
          <div className='flex flex-wrap items-center gap-3'>
            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-8 gap-2 px-3 text-xs font-normal'
                >
                  <CalendarIcon className='h-3.5 w-3.5 text-muted-foreground' />
                  <span className='font-medium text-foreground'>
                    {activePresetLabel}
                  </span>
                  <span className='text-muted-foreground tabular-nums'>
                    {rangeText}
                  </span>
                  <ChevronDown className='h-3.5 w-3.5 text-muted-foreground' />
                </Button>
              </PopoverTrigger>
              <PopoverContent align='start' className='w-auto p-0'>
                <div className='flex flex-col sm:flex-row'>
                  {/* 左侧快捷预设 */}
                  <div className='flex flex-row flex-wrap gap-1 border-b p-2.5 sm:w-40 sm:flex-col sm:border-e sm:border-b-0'>
                    <div className='hidden px-2 py-1 text-[11px] font-medium text-muted-foreground sm:block'>
                      快捷时间区间
                    </div>
                    {DATE_RANGE_PRESETS.map((preset) => (
                      <Button
                        key={preset.id}
                        type='button'
                        variant={
                          activePresetId === preset.id ? 'secondary' : 'ghost'
                        }
                        size='sm'
                        className='h-7 justify-start px-2 text-xs font-normal'
                        onClick={() => {
                          setDateRange({ from: preset.from, to: preset.to })
                          setActivePresetId(preset.id)
                          setDatePickerOpen(false)
                        }}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                  {/* 右侧双月起止日历（可精确选到天） */}
                  <div className='flex flex-col'>
                    <Calendar
                      mode='range'
                      numberOfMonths={2}
                      defaultMonth={new Date(2026, 0, 1)}
                      selected={dateRange}
                      onSelect={(range) => {
                        if (range) {
                          setDateRange(range)
                          setActivePresetId(null)
                        }
                      }}
                    />
                    <div className='flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground'>
                      <span>
                        经营趋势支持按天筛选（≤14 天自动切按天曲线）；正式关账仍按自然月锁定
                      </span>
                      <Button
                        type='button'
                        size='sm'
                        className='ms-3 h-6 px-2.5 text-xs'
                        onClick={() => setDatePickerOpen(false)}
                      >
                        确定
                      </Button>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            <Separator
              orientation='vertical'
              className='hidden h-5 sm:block'
            />

            <div className='flex flex-wrap items-center gap-2'>
              <Layers className='h-4 w-4 text-muted-foreground' />
              <Tabs
                value={mode}
                onValueChange={(v) => handleModeChange(v as ChannelMode)}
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

              <Select
                value={channelId}
                onValueChange={(v) => setChannelId(v as ChannelFilterId)}
              >
                <SelectTrigger
                  size='sm'
                  className='h-8 w-[176px] text-xs font-normal'
                  aria-label='按渠道平台筛选'
                >
                  <Store className='me-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                  <SelectValue placeholder='全部渠道' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL' className='text-xs'>
                    {mode === 'ALL' ? '全部渠道（8 个）' : `全部 ${mode} 渠道`}
                  </SelectItem>
                  {availableChannels.map((ch) => (
                    <SelectItem key={ch.id} value={ch.id} className='text-xs'>
                      {ch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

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
        </div>

        {/* 可配置的核心 KPI 指标卡 */}
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {/* KPI 1: 净销售额 / GMV */}
          {widgets.kpis.netSales && (
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <div className='flex items-center gap-1.5'>
                <CardTitle className='text-sm font-medium text-muted-foreground'>
                  净销售额 / GMV
                </CardTitle>
                <MetricInfoBadge
                  metricId='metric_net_sales'
                  currentValueDisplay={formatMoney(current.netSales, currency)}
                  contextNote={`当前页面筛选：${rangeOption.shortLabel} · ${activeScopeLabel} · 币种 ${currency}（例单 AMZ-202601-8801 的 -30 为本订单对 2 月当期的影响，非当前汇总值）`}
                />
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
          )}

          {/* KPI 2: 综合毛利与毛利率 */}
          {widgets.kpis.grossProfit && (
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
          )}

          {/* KPI 3: 净利润与净利率 */}
          {widgets.kpis.netProfit && (
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <div className='flex items-center gap-1.5'>
                <CardTitle className='text-sm font-medium text-muted-foreground'>
                  净利润与净利率
                </CardTitle>
                <MetricInfoBadge
                  metricId='metric_sku_net_profit'
                  currentValueDisplay={`${formatMoney(current.netProfit, currency)} (${current.netMargin.toFixed(1)}%)`}
                  contextNote={`当前页面筛选：${rangeOption.shortLabel} · ${activeScopeLabel} · 币种 ${currency}（经营口径，不含总部管理/融资/所得税）`}
                />
              </div>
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
          )}

          {/* KPI 4: 期末未结应收账款 */}
          {widgets.kpis.ar && (
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <div className='flex items-center gap-1.5'>
                <CardTitle className='text-sm font-medium text-muted-foreground'>
                  期末未结应收账款
                </CardTitle>
                <MetricInfoBadge
                  metricId='metric_di_fob'
                  currentValueDisplay={formatMoney(current.ar, currency)}
                  contextNote={`当前页面筛选：${rangeOption.shortLabel} · ${activeScopeLabel} · 币种 ${currency}（含 DI FOB 提单离港确认应收与 Net 60 账期）`}
                />
              </div>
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
                    : selectedChannel
                      ? selectedChannel.settlementTerm
                      : dataset.modes[mode as ConcreteMode].settlementTerm}
                </span>
              </div>
            </CardContent>
          </Card>
          )}

          {/* KPI 5 (可选): 平台综合净回款率 */}
          {widgets.kpis.payoutRate && (
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                平台综合净回款率
              </CardTitle>
              <Coins className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold tracking-tight tabular-nums'>
                {payoutRatePct.toFixed(1)}%
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground'>
                <span>扣除佣金/广告/尾程/预留金后</span>
                <Link
                  to={'/analytics/cashflow' as '/'}
                  className='font-medium text-primary hover:underline'
                >
                  看回款拆解
                </Link>
              </div>
            </CardContent>
          </Card>
          )}

          {/* KPI 6 (可选): 全店 TACOS */}
          {widgets.kpis.tacos && (
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                全店广告占比 (TACOS)
              </CardTitle>
              <TrendingUp className='h-4 w-4 text-muted-foreground' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold tracking-tight tabular-nums'>
                {tacosPct.toFixed(1)}%
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground'>
                <span className='tabular-nums'>
                  广告投入 {formatMoney(current.ads, currency)}
                </span>
                <Link
                  to={'/analytics/sales-ads' as '/'}
                  className='font-medium text-primary hover:underline'
                >
                  看投流明细
                </Link>
              </div>
            </CardContent>
          </Card>
          )}
        </div>

        {/* 趋势折线图：GMV / 净销售额 / 净利润 */}
        {widgets.charts.trend && (
          <Card>
            <CardHeader className='pb-2'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <div className='flex items-center gap-1.5'>
                    <CardTitle className='text-base'>
                      GMV、净销售额与净利润趋势（{activeScopeLabel}）
                    </CardTitle>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-6 w-6 text-muted-foreground hover:text-foreground'
                          aria-label='查看趋势图说明'
                        >
                          <HelpCircle className='h-3.5 w-3.5' />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align='start' className='w-80 text-xs'>
                        <div className='font-semibold text-foreground'>
                          经营趋势与季节性口径说明
                        </div>
                        <Separator className='my-2' />
                        <p className='leading-relaxed text-muted-foreground'>
                          选择「近 6 个月 / 近 3 个月」按月展示跨境家居季节性波动（含 11 月黑五与 12 月旺季峰值）；选择单月时自动下钻至按周（W1–W4）趋势。蓝色虚线为前台 GMV，实线为财务剔税净销售额，绿色为最终净利润。
                        </p>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <CardDescription className='mt-0.5'>
                    {rangeOption.label} · 直观对比前台 GMV 规模与财务净收入、净利走势
                  </CardDescription>
                </div>
                <Badge variant='outline' className='text-xs font-normal'>
                  单位：{currency}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className='pt-2'>
              <div className='h-[280px] w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <LineChart
                    data={trendData}
                    margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray='3 3'
                      vertical={false}
                      className='stroke-border/60'
                    />
                    <XAxis
                      dataKey='label'
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={64}
                      tickFormatter={(v: number) =>
                        formatConvertedMoney(v, currency, { compact: true })
                      }
                    />
                    <RechartsTooltip
                      content={<TrendTooltip currency={currency} />}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Line
                      type='monotone'
                      dataKey='gmv'
                      name='前台 GMV'
                      stroke='#94a3b8'
                      strokeWidth={2}
                      strokeDasharray='5 5'
                      dot={{ r: 3.5 }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type='monotone'
                      dataKey='netSales'
                      name='财务净销售额'
                      stroke='#3b82f6'
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    <Line
                      type='monotone'
                      dataKey='netProfit'
                      name='净利润'
                      stroke='#10b981'
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 核心双图表区：四大模式对比柱状图 + 利润结构瀑布图 */}
        {(widgets.charts.modeComparison || widgets.charts.waterfall) && (
        <div className='grid gap-4 lg:grid-cols-12'>
          {/* 图表 1：营收与净利润对比柱状图（支持切 按模式 / 按渠道） */}
          {widgets.charts.modeComparison && (
          <Card
            className={
              widgets.charts.waterfall
                ? 'flex flex-col lg:col-span-6'
                : 'flex flex-col lg:col-span-12'
            }
          >
            <CardHeader className='pb-2'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <div className='flex items-center gap-1.5'>
                    <CardTitle className='text-base'>
                      {compareBy === 'mode'
                        ? '四大模式营收与净利润对比'
                        : '各渠道平台营收与净利润对比'}
                    </CardTitle>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-6 w-6 text-muted-foreground hover:text-foreground'
                          aria-label='查看口径说明'
                        >
                          <HelpCircle className='h-3.5 w-3.5' />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align='start' className='w-80 text-xs'>
                        <div className='font-semibold text-foreground'>
                          {compareBy === 'mode'
                            ? '四大渠道模式口径说明'
                            : '各渠道平台归属与净利特征'}
                        </div>
                        <Separator className='my-2' />
                        <div className='max-h-64 space-y-2 overflow-y-auto leading-relaxed text-muted-foreground'>
                          {activeComparisonData.map((item) => (
                            <div key={item.key}>
                              <div className='flex items-center justify-between'>
                                <span className='font-medium text-foreground'>
                                  {compareBy === 'mode'
                                    ? `${item.mode} · ${item.label}`
                                    : `${item.label} (${item.mode})`}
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
                    {rangeOption.shortLabel} ·{' '}
                    {compareBy === 'mode'
                      ? '3P / DSV / DI / DTC 净销售额与最终净利润横向对比'
                      : '按平台站点横向对比净销售额与最终净利润（单位：' + currency + '）'}
                    {isProvisional ? '（2026-02 DSV 暂沿用 02-23 快照）' : ''}
                  </CardDescription>
                </div>
                <Tabs
                  value={compareBy}
                  onValueChange={(v) => setCompareBy(v as 'mode' | 'channel')}
                >
                  <TabsList className='h-7'>
                    <TabsTrigger value='mode' className='px-2 text-[11px]'>
                      按模式
                    </TabsTrigger>
                    <TabsTrigger value='channel' className='px-2 text-[11px]'>
                      按渠道
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardHeader>
            <CardContent className='flex-1 pt-2'>
              <div className='h-[320px] w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart
                    data={activeComparisonData}
                    margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
                    barGap={6}
                  >
                    <CartesianGrid
                      strokeDasharray='3 3'
                      vertical={false}
                      className='stroke-border/60'
                    />
                    <XAxis
                      dataKey={compareBy === 'mode' ? 'mode' : 'label'}
                      tickLine={false}
                      axisLine={false}
                      fontSize={compareBy === 'mode' ? 12 : 11}
                      interval={0}
                      angle={compareBy === 'channel' && activeComparisonData.length > 5 ? -18 : 0}
                      textAnchor={compareBy === 'channel' && activeComparisonData.length > 5 ? 'end' : 'middle'}
                      height={compareBy === 'channel' && activeComparisonData.length > 5 ? 44 : 28}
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
                      maxBarSize={compareBy === 'mode' ? 38 : 26}
                    >
                      {activeComparisonData.map((entry) => {
                        const active =
                          compareBy === 'mode'
                            ? mode === 'ALL' || mode === entry.mode
                            : channelId === 'ALL'
                              ? mode === 'ALL' || mode === entry.mode
                              : channelId === entry.key
                        return (
                          <Cell
                            key={`sales-${entry.key}`}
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
                      maxBarSize={compareBy === 'mode' ? 38 : 26}
                    >
                      {activeComparisonData.map((entry) => {
                        const active =
                          compareBy === 'mode'
                            ? mode === 'ALL' || mode === entry.mode
                            : channelId === 'ALL'
                              ? mode === 'ALL' || mode === entry.mode
                              : channelId === entry.key
                        return (
                          <Cell
                            key={`profit-${entry.key}`}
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
          )}

          {/* 图表 2：利润结构瀑布图 */}
          {widgets.charts.waterfall && (
          <Card
            className={
              widgets.charts.modeComparison
                ? 'flex flex-col lg:col-span-6'
                : 'flex flex-col lg:col-span-12'
            }
          >
            <CardHeader className='pb-2'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <div className='flex items-center gap-1.5'>
                    <CardTitle className='text-base'>
                      利润结构瀑布拆解（
                      {activeScopeLabel === '全渠道'
                        ? '全渠道汇总'
                        : activeScopeLabel}
                      ）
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
                    {rangeOption.shortLabel} · 净销售额逐级扣减采购、头程与全链路费用至最终净利润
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
          )}
        </div>
        )}
      </Main>
    </>
  )
}
