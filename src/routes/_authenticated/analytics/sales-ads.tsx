import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Columns3,
  HelpCircle,
  Layers,
  MoreHorizontal,
  Store,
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
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { KpiStatCard } from '@/components/ui/kpi-stat-card'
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
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusDot } from '@/components/ui/status-dot'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import {
  CHANNEL_SALES_ADS_DATA,
  SALES_ADS_PERIOD,
  SALES_ADS_PROVISIONAL_BADGE,
  aggregateSalesAds,
  calcRowMetrics,
  formatUsd,
  type ChannelSalesAdsRow,
  type SalesChannelMode,
} from '@/features/analytics/sales-ads-data'

export const Route = createFileRoute('/_authenticated/analytics/sales-ads')({
  component: SalesAdsPage,
})

interface MetricCaliberPopoverProps {
  title: string
  opsLabel: string
  opsText: string
  finLabel: string
  finText: string
  takeaway: string
}

function MetricCaliberPopover({
  title,
  opsLabel,
  opsText,
  finLabel,
  finText,
  takeaway,
}: MetricCaliberPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label={`查看${title}口径差异`}
          className='inline-flex shrink-0 items-center text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none'
        >
          <HelpCircle className='size-3.5' />
        </button>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80 text-xs'>
        <div className='font-semibold text-foreground'>{title} · 口径对照</div>
        <Separator className='my-2' />
        <div className='space-y-2.5 leading-relaxed'>
          <div>
            <div className='font-medium text-foreground'>{opsLabel}</div>
            <p className='mt-0.5 text-muted-foreground'>{opsText}</p>
          </div>
          <div>
            <div className='font-medium text-emerald-700 dark:text-emerald-400'>
              {finLabel}
            </div>
            <p className='mt-0.5 text-muted-foreground'>{finText}</p>
          </div>
          <div className='rounded-md bg-muted/60 px-2.5 py-2 text-[11px] text-muted-foreground'>
            <span className='font-medium text-foreground'>大白话结论：</span>
            {takeaway}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

interface SalesChartTooltipProps {
  active?: boolean
  payload?: Array<{ payload: ChannelSalesAdsRow }>
}

function SalesChartTooltip({ active, payload }: SalesChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0].payload
  const m = calcRowMetrics(row)
  return (
    <div className='w-64 rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-semibold'>{row.channelName}</span>
        <span className='rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground'>
          {row.mode}
        </span>
      </div>
      <Separator className='my-2' />
      <div className='space-y-1.5 tabular-nums'>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>运营前台 GMV</span>
          <span className='font-medium'>{formatUsd(row.gmv)}</span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>财务净销售额</span>
          <span className='font-semibold text-foreground'>
            {formatUsd(row.netSales)}
          </span>
        </div>
        <div className='flex items-center justify-between text-[11px] text-rose-600 dark:text-rose-400'>
          <span>口径差额（税/折/退）</span>
          <span>-{formatUsd(m.gapAmount)}</span>
        </div>
        <Separator className='my-1.5' />
        <div className='flex items-center justify-between text-[11px] text-muted-foreground'>
          <span>价外税 / 取消促销 / 退款</span>
          <span>
            {formatUsd(row.excludedTax, { compact: true })} /{' '}
            {formatUsd(row.canceledAndPromo, { compact: true })} /{' '}
            {formatUsd(row.refundAmount, { compact: true })}
          </span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>广告投入</span>
          <span className='font-medium'>
            {row.hasPlatformAds ? formatUsd(row.adSpend) : '无站内广告'}
          </span>
        </div>
      </div>
    </div>
  )
}

interface OptionalColumnsState {
  gmv: boolean
  gap: boolean
  refundRate: boolean
  asp: boolean
}

const DEFAULT_OPTIONAL_COLUMNS: OptionalColumnsState = {
  gmv: false,
  gap: false,
  refundRate: false,
  asp: false,
}

function calcAdRoi(row: ChannelSalesAdsRow): number | null {
  if (!row.hasPlatformAds || row.adSpend <= 0) return null
  if (row.financeRoasNet !== null) return row.financeRoasNet
  if (row.adAttributedSales && row.adAttributedSales > 0) {
    return row.adAttributedSales / row.adSpend
  }
  return null
}

function SalesAdsPage() {
  const [mode, setMode] = useState<SalesChannelMode>('ALL')
  const [channelId, setChannelId] = useState<string>('ALL')
  const [activeTab, setActiveTab] = useState<'table' | 'chart'>('table')
  const [optionalCols, setOptionalCols] = useState<OptionalColumnsState>(
    DEFAULT_OPTIONAL_COLUMNS
  )
  const [drawerRow, setDrawerRow] = useState<ChannelSalesAdsRow | null>(null)
  const [drawerTab, setDrawerTab] = useState<'caliber' | 'ads'>('caliber')

  const availableChannels = useMemo(() => {
    if (mode === 'ALL') return CHANNEL_SALES_ADS_DATA
    return CHANNEL_SALES_ADS_DATA.filter((row) => row.mode === mode)
  }, [mode])

  const handleModeChange = (nextMode: SalesChannelMode) => {
    setMode(nextMode)
    if (channelId !== 'ALL' && nextMode !== 'ALL') {
      const target = CHANNEL_SALES_ADS_DATA.find((r) => r.id === channelId)
      if (!target || target.mode !== nextMode) {
        setChannelId('ALL')
      }
    }
  }

  const filteredRows = useMemo(() => {
    if (channelId !== 'ALL') {
      return CHANNEL_SALES_ADS_DATA.filter((row) => row.id === channelId)
    }
    return availableChannels
  }, [availableChannels, channelId])

  const summary = useMemo(
    () => aggregateSalesAds(filteredRows),
    [filteredRows]
  )

  const summaryAdRoi = useMemo(() => {
    const totalAttributed = filteredRows.reduce(
      (sum, r) => sum + (r.adAttributedSales ?? 0),
      0
    )
    if (summary.adSpend <= 0 || totalAttributed <= 0) return null
    return totalAttributed / summary.adSpend
  }, [filteredRows, summary.adSpend])

  const amazonRow =
    CHANNEL_SALES_ADS_DATA.find((r) => r.id === 'amazon-us-3p') ??
    CHANNEL_SALES_ADS_DATA[0]
  const amazonMetrics = useMemo(() => calcRowMetrics(amazonRow), [amazonRow])
  const shopifyRow =
    CHANNEL_SALES_ADS_DATA.find((r) => r.id === 'shopify-dtc') ??
    CHANNEL_SALES_ADS_DATA[CHANNEL_SALES_ADS_DATA.length - 1]

  const isDiOnly =
    mode === 'DI' ||
    (channelId !== 'ALL' &&
      filteredRows.length > 0 &&
      filteredRows.every((r) => !r.hasPlatformAds))
  const showAmazonFocusInAcos = mode === 'ALL' && channelId === 'ALL'

  const displayAcos = showAmazonFocusInAcos
    ? amazonMetrics.acosPct
    : summary.acosPct
  const displayTacos = showAmazonFocusInAcos
    ? amazonMetrics.tacosPct
    : summary.tacosPct

  const activeOptionalCount =
    Object.values(optionalCols).filter(Boolean).length

  const toggleOptionalCol = (key: keyof OptionalColumnsState) => {
    setOptionalCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const openChannelDrawer = (
    row: ChannelSalesAdsRow,
    tab: 'caliber' | 'ads' = 'caliber'
  ) => {
    setDrawerRow(row)
    setDrawerTab(tab)
  }

  const drawerMetrics = useMemo(
    () => (drawerRow ? calcRowMetrics(drawerRow) : null),
    [drawerRow]
  )
  const drawerAdRoi = useMemo(
    () => (drawerRow ? calcAdRoi(drawerRow) : null),
    [drawerRow]
  )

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
        {/* 极简页头与单行渠道模式筛选 */}
        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
          <div className='space-y-1'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>销售与广告</h1>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type='button'
                    className='inline-flex items-center rounded-md bg-muted/60 px-2 py-0.5 transition-colors hover:bg-muted'
                  >
                    <StatusDot
                      tone='warning'
                      label={`${SALES_ADS_PERIOD} · 暂估`}
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent align='start' className='w-72 text-xs'>
                  <div className='font-semibold text-foreground'>
                    账期快照说明
                  </div>
                  <Separator className='my-2' />
                  <p className='leading-relaxed text-muted-foreground'>
                    {SALES_ADS_PROVISIONAL_BADGE}。其余 7 个渠道均已完成当期账单校验与财务口径对齐。
                  </p>
                </PopoverContent>
              </Popover>
            </div>
            <p className='text-sm text-muted-foreground'>
              {SALES_ADS_PERIOD} 账期 ·
              拉齐运营后台与财务入账口径，拆解各渠道销售转化、售后退款与广告投放效率
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2 self-start lg:self-auto'>
            <Layers className='hidden h-4 w-4 text-muted-foreground xl:block' />
            <Tabs
              value={mode}
              onValueChange={(v) => handleModeChange(v as SalesChannelMode)}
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

            <Select value={channelId} onValueChange={setChannelId}>
              <SelectTrigger
                size='sm'
                className='h-8 w-[168px] text-xs font-normal'
                aria-label='按渠道平台筛选'
              >
                <Store className='me-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                <SelectValue placeholder='全部渠道' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  {mode === 'ALL' ? '全部渠道（8 个）' : `全部 ${mode} 渠道`}
                </SelectItem>
                {availableChannels.map((row) => (
                  <SelectItem key={row.id} value={row.id} className='text-xs'>
                    {row.channelName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <BusinessFlowMoreButton
              flowId='sales-ads'
              currentNodeId='step-1-order'
              defaultMode={mode === 'ALL' ? '3P' : mode}
            />
          </div>
        </div>

        {/* 4 张防折行核心 KPI 卡片（KpiStatCard 3 层结构，主值统一中性黑） */}
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {/* KPI 1：财务净销售额 */}
          <KpiStatCard
            title='财务净销售额'
            infoSlot={
              <MetricCaliberPopover
                title='GMV vs 净销售额'
                opsLabel='运营怎么算（前台 GMV）'
                opsText='买家下单就统计：把代收的美国消费税（Sales Tax）、未付款取消单、前台 Coupon 折扣以及后续退款全都算在成交额里。'
                finLabel='财务怎么算（净销售额）'
                finText='按实际发货妥投确认收入：剔除价外税（$65,600）、取消单与促销折让（$75,360）及售后退款（$71,040），合计剔除 $212,000。'
                takeaway='税钱是替美国税局代收的，取消单根本没收钱，净销售额才是真正落进公司口袋的钱。'
              />
            }
            meta={`GMV ${formatUsd(summary.gmv, { compact: true })}`}
            value={formatUsd(summary.netSales)}
            footer={
              <span className='tabular-nums'>
                差额 -{formatUsd(summary.gapAmount, { compact: true })} · 剔税{' '}
                {formatUsd(summary.excludedTax, { compact: true })} · 退款{' '}
                {formatUsd(summary.refundAmount, { compact: true })}
              </span>
            }
          />

          {/* KPI 2：金额退款率 */}
          <KpiStatCard
            title='金额退款率'
            infoSlot={
              <MetricCaliberPopover
                title='金额退款率 vs 件数退货率'
                opsLabel='仓储 / 品控怎么算（件数退货率 1.9%）'
                opsText='只统计实际退回海外仓的实物包裹件数（151 / 7,957 件），容易误以为大件家具售后损耗很低。'
                finLabel='财务怎么算（金额退款率 4.8%）'
                finText='统计实际退给买家和商超的全部钱（含部分退款、破损折让与索赔），占净销售额的 4.8%。'
                takeaway='大件家具退回运费比货还贵，常协商“仅部分退款不退货”。例如订单 AMZ-202601-8801 桌板微损退 $30（REF-202602-104），但实物退货件数是 0，所以金额退款率高出一倍多。'
              />
            }
            meta={`件数退货 ${summary.physicalReturnRatePct.toFixed(1)}%`}
            value={`${summary.refundRatePct.toFixed(1)}%`}
            footer={
              <span className='tabular-nums'>
                金额退款 {formatUsd(summary.refundAmount)} · 实物退回{' '}
                {summary.physicalReturnUnits} 件
              </span>
            }
          />

          {/* KPI 3：广告 ACOS / TACOS（彻底消除 10.0% TACOS 截断） */}
          <KpiStatCard
            title='广告 ACOS'
            infoSlot={
              <MetricCaliberPopover
                title='ACOS vs TACOS'
                opsLabel='运营怎么算（ACOS 18.6%）'
                opsText='广告费 ÷ 广告直接带来的订单销售额（Amazon 3P 为 $68,000 ÷ $365,591 = 18.6%），用来盯单条广告计划有没有烧亏。'
                finLabel='老板与财务怎么算（TACOS 10.0%）'
                finText='广告费 ÷ 渠道全部净销售额（3P 为 10.0%，Amazon US 主站 9.8%），衡量整体自然流量健康度与真实利润承压。'
                takeaway='运营看 ACOS 盯投放效率，老板看 TACOS 看自然流量健不健康；如果 ACOS 好看但 TACOS 居高不下，说明没把自然排名带起来，全靠砸钱买量。'
              />
            }
            meta={
              isDiOnly
                ? 'DI 渠道'
                : displayTacos !== null
                  ? `TACOS ${displayTacos.toFixed(1)}%`
                  : undefined
            }
            value={
              isDiOnly
                ? '无站内广告'
                : displayAcos !== null
                  ? `${displayAcos.toFixed(1)}%`
                  : '—'
            }
            valueClassName={isDiOnly ? 'text-muted-foreground' : undefined}
            footer={
              isDiOnly ? (
                'FOB 整柜 B2B 供货，广告投入 $0'
              ) : (
                <span className='tabular-nums'>
                  {showAmazonFocusInAcos
                    ? '3P 广告 $68k · 全渠道 $107,200 (7.2%)'
                    : `当前广告 ${formatUsd(summary.adSpend)} · 费比 ${summary.tacosPct?.toFixed(1) ?? '0.0'}%`}
                </span>
              )
            }
          />

          {/* KPI 4：独立站净 ROAS */}
          <KpiStatCard
            title='独立站净 ROAS'
            infoSlot={
              <MetricCaliberPopover
                title='独立站 ROAS & ASP'
                opsLabel='运营后台怎么算（含税 ROAS 3.4x / 含 0 元单）'
                opsText='Shopify 与 Google Ads 后台直接用含税、未扣退款的订单金额算 ROAS（$108,800 ÷ $32,000 = 3.4x）；若算客单价不剔 0 元补发单，ASP 会被虚降。'
                finLabel='财务怎么算（净额 ROAS 2.9x / 剔 0 元单 ASP）'
                finText='剔除消费税与退款后，Shopify 真实归因净额 ROAS 为 2.9x（$92,800 ÷ $32,000）；ASP 严格剔除 81 笔 0 元补发配件箱（如 PKG-8801-D）及测评单。'
                takeaway='后台 3.4x 看着很美，扣掉税和退款后实际只回本 2.9x；剔掉 0 元补发单后，$186 才是真实客单价。'
              />
            }
            meta={`ASP ${formatUsd(summary.asp)}`}
            value={`${shopifyRow.financeRoasNet?.toFixed(1)}x`}
            footer={
              <span className='tabular-nums'>
                含税 {shopifyRow.platformRoasGross?.toFixed(1)}x · 已剔{' '}
                {summary.excludedZeroOrders} 笔 0 元补发单
              </span>
            }
          />
        </div>

        {/* 主聚焦区：L1 Tabs 收敛「渠道效率对比表」与「投流对比图表」 */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex flex-wrap items-center gap-3'>
                <Tabs
                  value={activeTab}
                  onValueChange={(v) => setActiveTab(v as 'table' | 'chart')}
                >
                  <TabsList className='h-8'>
                    <TabsTrigger value='table' className='px-3 text-xs'>
                      渠道效率对比表
                    </TabsTrigger>
                    <TabsTrigger value='chart' className='px-3 text-xs'>
                      GMV 与投流对比图
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <span className='hidden text-xs text-muted-foreground md:inline'>
                  {activeTab === 'table'
                    ? '点击任意渠道行可滑出 L2 投流与口径拆解抽屉'
                    : '对比各渠道前台 GMV、财务净销售额与广告投入'}
                </span>
              </div>

              <div className='flex items-center gap-2'>
                <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground tabular-nums'>
                  USD · {SALES_ADS_PERIOD}
                </span>

                {activeTab === 'table' && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='h-8 gap-1.5 px-2.5 text-xs font-normal'
                      >
                        <Columns3 className='h-3.5 w-3.5 text-muted-foreground' />
                        <span>列设置</span>
                        {activeOptionalCount > 0 && (
                          <span className='rounded bg-muted px-1 text-[10px] font-medium tabular-nums'>
                            +{activeOptionalCount}
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align='end' className='w-56 space-y-2.5 text-xs'>
                      <div className='flex items-center justify-between'>
                        <span className='font-semibold text-foreground'>
                          展开辅助列
                        </span>
                        {activeOptionalCount > 0 && (
                          <button
                            type='button'
                            className='text-[11px] text-primary hover:underline'
                            onClick={() =>
                              setOptionalCols(DEFAULT_OPTIONAL_COLUMNS)
                            }
                          >
                            恢复默认 6 列
                          </button>
                        )}
                      </div>
                      <Separator />
                      <div className='space-y-2'>
                        {(
                          [
                            ['gmv', '前台 GMV'],
                            ['gap', '税/折/退差额'],
                            ['refundRate', '退款率 / 退货率'],
                            ['asp', '有效 ASP'],
                          ] as const
                        ).map(([key, label]) => (
                          <div key={key} className='flex items-center space-x-2'>
                            <Checkbox
                              id={`sales-ads-col-${key}`}
                              checked={optionalCols[key]}
                              onCheckedChange={() => toggleOptionalCol(key)}
                            />
                            <Label
                              htmlFor={`sales-ads-col-${key}`}
                              className='cursor-pointer text-xs font-normal'
                            >
                              {label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className='pt-0'>
            {activeTab === 'table' ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className='min-w-[200px]'>渠道与模式</TableHead>
                    {optionalCols.gmv && (
                      <TableHead className='text-right whitespace-nowrap'>
                        前台 GMV
                      </TableHead>
                    )}
                    <TableHead className='text-right whitespace-nowrap'>
                      净销售额
                    </TableHead>
                    {optionalCols.gap && (
                      <TableHead className='text-right whitespace-nowrap'>
                        税/折/退差额
                      </TableHead>
                    )}
                    <TableHead className='text-right whitespace-nowrap'>
                      广告花费
                    </TableHead>
                    <TableHead className='text-right whitespace-nowrap'>
                      ACOS / TACOS
                    </TableHead>
                    <TableHead className='text-right whitespace-nowrap'>
                      广告 ROI
                    </TableHead>
                    {optionalCols.refundRate && (
                      <TableHead className='text-right whitespace-nowrap'>
                        退款率 / 退货率
                      </TableHead>
                    )}
                    {optionalCols.asp && (
                      <TableHead className='text-right whitespace-nowrap'>
                        ASP
                      </TableHead>
                    )}
                    <TableHead className='w-[64px] text-right whitespace-nowrap'>
                      操作
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row) => {
                    const m = calcRowMetrics(row)
                    const adRoi = calcAdRoi(row)
                    const isAcosWarning =
                      m.acosPct !== null && m.acosPct >= 18.5
                    const isTacosWarning =
                      m.tacosPct !== null && m.tacosPct >= 15
                    return (
                      <TableRow
                        key={row.id}
                        className='cursor-pointer'
                        onClick={() => openChannelDrawer(row, 'caliber')}
                      >
                        <TableCell>
                          <div className='flex items-center gap-2'>
                            <span className='font-medium whitespace-nowrap text-foreground'>
                              {row.shortName}
                            </span>
                            <span className='rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground whitespace-nowrap'>
                              {row.mode}
                            </span>
                            {row.isProvisional && (
                              <StatusDot tone='warning' label='暂估' />
                            )}
                          </div>
                        </TableCell>
                        {optionalCols.gmv && (
                          <TableCell className='text-right whitespace-nowrap text-muted-foreground tabular-nums'>
                            {formatUsd(row.gmv)}
                          </TableCell>
                        )}
                        <TableCell className='text-right font-semibold whitespace-nowrap tabular-nums'>
                          {formatUsd(row.netSales)}
                        </TableCell>
                        {optionalCols.gap && (
                          <TableCell className='text-right whitespace-nowrap text-muted-foreground tabular-nums'>
                            -{formatUsd(m.gapAmount)}
                          </TableCell>
                        )}
                        <TableCell className='text-right whitespace-nowrap tabular-nums'>
                          {row.hasPlatformAds ? (
                            <span className='font-medium'>
                              {formatUsd(row.adSpend)}
                            </span>
                          ) : (
                            <span className='text-xs text-muted-foreground'>
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell className='text-right whitespace-nowrap tabular-nums'>
                          {!row.hasPlatformAds ? (
                            <span className='text-xs text-muted-foreground'>
                              —
                            </span>
                          ) : (
                            <div className='inline-flex items-center justify-end gap-1.5'>
                              {(isAcosWarning || isTacosWarning) && (
                                <span
                                  aria-label='投流费比偏高提示'
                                  className='h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500'
                                />
                              )}
                              <span className='font-medium text-foreground'>
                                {m.acosPct !== null
                                  ? `${m.acosPct.toFixed(1)}%`
                                  : '—'}
                              </span>
                              <span className='text-muted-foreground/60'>/</span>
                              <span className='text-muted-foreground'>
                                {m.tacosPct !== null
                                  ? `${m.tacosPct.toFixed(1)}%`
                                  : '—'}
                              </span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className='text-right whitespace-nowrap tabular-nums'>
                          {adRoi === null ? (
                            <span className='text-xs text-muted-foreground'>
                              —
                            </span>
                          ) : (
                            <span className='font-medium text-foreground'>
                              {adRoi.toFixed(1)}x
                              {row.mode === 'DTC' && (
                                <span className='ms-1 text-[11px] font-normal text-muted-foreground'>
                                  净
                                </span>
                              )}
                            </span>
                          )}
                        </TableCell>
                        {optionalCols.refundRate && (
                          <TableCell className='text-right whitespace-nowrap tabular-nums'>
                            <span
                              className={
                                m.refundRatePct >= 5
                                  ? 'font-medium text-destructive'
                                  : 'font-medium text-foreground'
                              }
                            >
                              {m.refundRatePct.toFixed(1)}%
                            </span>
                            <span className='mx-1 text-muted-foreground/60'>
                              /
                            </span>
                            <span className='text-muted-foreground'>
                              {m.physicalReturnRatePct.toFixed(1)}%
                            </span>
                          </TableCell>
                        )}
                        {optionalCols.asp && (
                          <TableCell className='text-right whitespace-nowrap tabular-nums'>
                            {formatUsd(m.asp)}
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
                                className='h-7 w-7 text-muted-foreground hover:text-foreground'
                                aria-label={`操作 ${row.channelName}`}
                              >
                                <MoreHorizontal className='h-4 w-4' />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align='end' className='text-xs'>
                              <DropdownMenuItem
                                onClick={() => openChannelDrawer(row, 'caliber')}
                              >
                                查看口径与收入拆解
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openChannelDrawer(row, 'ads')}
                              >
                                查看投流与售后明细
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
                {mode === 'ALL' && channelId === 'ALL' && (
                  <TableFooter>
                    <TableRow>
                      <TableCell className='font-semibold'>全渠道合计</TableCell>
                      {optionalCols.gmv && (
                        <TableCell className='text-right whitespace-nowrap tabular-nums'>
                          {formatUsd(summary.gmv)}
                        </TableCell>
                      )}
                      <TableCell className='text-right font-semibold whitespace-nowrap tabular-nums'>
                        {formatUsd(summary.netSales)}
                      </TableCell>
                      {optionalCols.gap && (
                        <TableCell className='text-right whitespace-nowrap text-muted-foreground tabular-nums'>
                          -{formatUsd(summary.gapAmount)}
                        </TableCell>
                      )}
                      <TableCell className='text-right whitespace-nowrap tabular-nums'>
                        {formatUsd(summary.adSpend)}
                      </TableCell>
                      <TableCell className='text-right whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
                        综合 TACOS {summary.tacosPct?.toFixed(1)}%
                      </TableCell>
                      <TableCell className='text-right whitespace-nowrap tabular-nums'>
                        {summaryAdRoi !== null
                          ? `${summaryAdRoi.toFixed(1)}x`
                          : '—'}
                      </TableCell>
                      {optionalCols.refundRate && (
                        <TableCell className='text-right whitespace-nowrap tabular-nums'>
                          <span>{summary.refundRatePct.toFixed(1)}%</span>
                          <span className='mx-1 text-muted-foreground/60'>
                            /
                          </span>
                          <span className='text-muted-foreground'>
                            {summary.physicalReturnRatePct.toFixed(1)}%
                          </span>
                        </TableCell>
                      )}
                      {optionalCols.asp && (
                        <TableCell className='text-right whitespace-nowrap tabular-nums'>
                          {formatUsd(summary.asp)}
                        </TableCell>
                      )}
                      <TableCell />
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            ) : (
              <div className='pt-2'>
                <div className='h-[320px] w-full'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <BarChart
                      data={CHANNEL_SALES_ADS_DATA}
                      margin={{ top: 10, right: 16, left: 4, bottom: 4 }}
                      barGap={6}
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
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        width={56}
                        tickFormatter={(v: number) =>
                          formatUsd(v, { compact: true })
                        }
                      />
                      <RechartsTooltip
                        cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                        content={<SalesChartTooltip />}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      />
                      <Bar
                        dataKey='gmv'
                        name='前台 GMV'
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                      >
                        {CHANNEL_SALES_ADS_DATA.map((entry) => {
                          const active = mode === 'ALL' || mode === entry.mode
                          return (
                            <Cell
                              key={`gmv-${entry.id}`}
                              fill='#94a3b8'
                              fillOpacity={active ? 0.85 : 0.22}
                            />
                          )
                        })}
                      </Bar>
                      <Bar
                        dataKey='netSales'
                        name='财务净销售额'
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                      >
                        {CHANNEL_SALES_ADS_DATA.map((entry) => {
                          const active = mode === 'ALL' || mode === entry.mode
                          return (
                            <Cell
                              key={`net-${entry.id}`}
                              fill='#2563eb'
                              fillOpacity={active ? 0.92 : 0.22}
                            />
                          )
                        })}
                      </Bar>
                      <Bar
                        dataKey='adSpend'
                        name='广告投入'
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                      >
                        {CHANNEL_SALES_ADS_DATA.map((entry) => {
                          const active = mode === 'ALL' || mode === entry.mode
                          return (
                            <Cell
                              key={`ads-${entry.id}`}
                              fill='#f59e0b'
                              fillOpacity={active ? 0.9 : 0.22}
                            />
                          )
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </Main>

      {/* L2 75vw 渠道投流与口径明细抽屉 */}
      <Sheet
        open={drawerRow !== null}
        onOpenChange={(open) => {
          if (!open) setDrawerRow(null)
        }}
      >
        <SheetContent size='l2'>
          {drawerRow && drawerMetrics && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex flex-wrap items-center gap-2.5'>
                  <SheetTitle className='text-lg'>
                    {drawerRow.channelName}
                  </SheetTitle>
                  <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                    {drawerRow.modeLabel}
                  </span>
                  <StatusDot
                    tone={drawerRow.isProvisional ? 'warning' : 'success'}
                    label={drawerRow.isProvisional ? '暂估快照' : '口径已对齐'}
                  />
                </div>
                <SheetDescription className='text-xs'>
                  {SALES_ADS_PERIOD} 账期 · {drawerRow.note}
                  {drawerRow.provisionalNote
                    ? `（${drawerRow.provisionalNote}）`
                    : ''}
                </SheetDescription>
              </SheetHeader>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <Tabs
                  value={drawerTab}
                  onValueChange={(v) => setDrawerTab(v as 'caliber' | 'ads')}
                  className='space-y-5'
                >
                  <TabsList className='h-8'>
                    <TabsTrigger value='caliber' className='px-3 text-xs'>
                      口径与收入拆解
                    </TabsTrigger>
                    <TabsTrigger value='ads' className='px-3 text-xs'>
                      投流效率与售后转化
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value='caliber' className='space-y-5'>
                    <div className='grid gap-4 sm:grid-cols-3'>
                      <KpiStatCard
                        title='运营前台 GMV'
                        value={formatUsd(drawerRow.gmv)}
                        footer='含价外税、取消单、促销及退款前'
                      />
                      <KpiStatCard
                        title='财务净销售额'
                        value={formatUsd(drawerRow.netSales)}
                        footer={`占前台 GMV ${drawerRow.gmv > 0 ? ((drawerRow.netSales / drawerRow.gmv) * 100).toFixed(1) : '0.0'}%`}
                      />
                      <KpiStatCard
                        title='税/折/退总差额'
                        value={`-${formatUsd(drawerMetrics.gapAmount)}`}
                        valueClassName='text-destructive'
                        footer={`合计剔除率 ${drawerRow.gmv > 0 ? ((drawerMetrics.gapAmount / drawerRow.gmv) * 100).toFixed(1) : '0.0'}%`}
                      />
                    </div>

                    <Card>
                      <CardHeader className='pb-2'>
                        <CardTitle className='text-sm'>
                          前台 GMV → 财务净销售额逐项调节表
                        </CardTitle>
                        <CardDescription className='text-xs'>
                          清晰核对价外税、取消与促销折让、售后退款对入账收入的影响
                        </CardDescription>
                      </CardHeader>
                      <CardContent className='pt-0'>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>调节项目</TableHead>
                              <TableHead>财务处理口径</TableHead>
                              <TableHead className='text-right'>
                                金额 (USD)
                              </TableHead>
                              <TableHead className='text-right'>
                                占 GMV 比例
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell className='font-medium'>
                                运营前台 GMV
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                平台买家下单成交总额
                              </TableCell>
                              <TableCell className='text-right font-medium tabular-nums'>
                                {formatUsd(drawerRow.gmv)}
                              </TableCell>
                              <TableCell className='text-right text-muted-foreground tabular-nums'>
                                100.0%
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className='font-medium'>
                                减：价外税（Sales Tax / VAT）
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                代收代缴税费，不计入主营收入
                              </TableCell>
                              <TableCell className='text-right text-muted-foreground tabular-nums'>
                                {drawerRow.excludedTax > 0
                                  ? `-${formatUsd(drawerRow.excludedTax)}`
                                  : '$0'}
                              </TableCell>
                              <TableCell className='text-right text-muted-foreground tabular-nums'>
                                {drawerRow.gmv > 0
                                  ? `${((drawerRow.excludedTax / drawerRow.gmv) * 100).toFixed(1)}%`
                                  : '0.0%'}
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className='font-medium'>
                                减：取消单与促销折让
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                未履约取消单及 Coupon / 活动折扣
                              </TableCell>
                              <TableCell className='text-right text-muted-foreground tabular-nums'>
                                -{formatUsd(drawerRow.canceledAndPromo)}
                              </TableCell>
                              <TableCell className='text-right text-muted-foreground tabular-nums'>
                                {drawerRow.gmv > 0
                                  ? `${((drawerRow.canceledAndPromo / drawerRow.gmv) * 100).toFixed(1)}%`
                                  : '0.0%'}
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className='font-medium'>
                                减：售后退款与破损索赔
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                含跨月部分退款及“仅退款不退货”折让
                              </TableCell>
                              <TableCell className='text-right text-destructive tabular-nums'>
                                -{formatUsd(drawerRow.refundAmount)}
                              </TableCell>
                              <TableCell className='text-right text-muted-foreground tabular-nums'>
                                {drawerRow.gmv > 0
                                  ? `${((drawerRow.refundAmount / drawerRow.gmv) * 100).toFixed(1)}%`
                                  : '0.0%'}
                              </TableCell>
                            </TableRow>
                          </TableBody>
                          <TableFooter>
                            <TableRow>
                              <TableCell className='font-semibold'>
                                财务净销售额
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                利润核算与总账收入确认基数
                              </TableCell>
                              <TableCell className='text-right font-semibold tabular-nums'>
                                {formatUsd(drawerRow.netSales)}
                              </TableCell>
                              <TableCell className='text-right font-medium tabular-nums'>
                                {drawerRow.gmv > 0
                                  ? `${((drawerRow.netSales / drawerRow.gmv) * 100).toFixed(1)}%`
                                  : '0.0%'}
                              </TableCell>
                            </TableRow>
                          </TableFooter>
                        </Table>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value='ads' className='space-y-5'>
                    <div className='grid gap-4 sm:grid-cols-3'>
                      <KpiStatCard
                        title='广告投入'
                        value={
                          drawerRow.hasPlatformAds
                            ? formatUsd(drawerRow.adSpend)
                            : '无站内广告'
                        }
                        valueClassName={
                          !drawerRow.hasPlatformAds
                            ? 'text-muted-foreground'
                            : undefined
                        }
                        footer={
                          drawerRow.adAttributedSales
                            ? `广告归因销售 ${formatUsd(drawerRow.adAttributedSales)}`
                            : 'B2B 供货模式，无站内竞价投放'
                        }
                      />
                      <KpiStatCard
                        title='ACOS / TACOS'
                        value={
                          drawerMetrics.acosPct !== null
                            ? `${drawerMetrics.acosPct.toFixed(1)}%`
                            : '—'
                        }
                        meta={
                          drawerMetrics.tacosPct !== null
                            ? `TACOS ${drawerMetrics.tacosPct.toFixed(1)}%`
                            : undefined
                        }
                        footer={
                          drawerAdRoi !== null
                            ? `广告 ROI ${drawerAdRoi.toFixed(1)}x${drawerRow.platformRoasGross ? `（含税 ${drawerRow.platformRoasGross.toFixed(1)}x）` : ''}`
                            : '不适用站内广告效率指标'
                        }
                      />
                      <KpiStatCard
                        title='有效客单价 (ASP)'
                        value={formatUsd(drawerMetrics.asp)}
                        meta={`有效 ${drawerRow.validUnits.toLocaleString('en-US')} 件`}
                        footer={`已剔除 ${drawerRow.excludedZeroOrders} 笔 0 元补发/测评单`}
                      />
                    </div>

                    <Card>
                      <CardHeader className='pb-2'>
                        <CardTitle className='text-sm'>
                          售后退款与实物退货对照
                        </CardTitle>
                        <CardDescription className='text-xs'>
                          对比财务金额退款率与仓储实物退货率，识别大件破损折让影响
                        </CardDescription>
                      </CardHeader>
                      <CardContent className='pt-0'>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>指标维度</TableHead>
                              <TableHead>统计口径</TableHead>
                              <TableHead className='text-right'>数值</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell className='font-medium'>
                                金额退款率
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                售后退款与破损索赔额 ÷ 财务净销售额
                              </TableCell>
                              <TableCell className='text-right font-medium tabular-nums'>
                                {drawerMetrics.refundRatePct.toFixed(1)}%（
                                {formatUsd(drawerRow.refundAmount)}）
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className='font-medium'>
                                件数退货率
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                实物退回海外仓件数 ÷ 有效成交件数
                              </TableCell>
                              <TableCell className='text-right font-medium tabular-nums'>
                                {drawerMetrics.physicalReturnRatePct.toFixed(1)}
                                %（{drawerRow.physicalReturnUnits} /{' '}
                                {drawerRow.validUnits.toLocaleString('en-US')}{' '}
                                件）
                              </TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell className='font-medium'>
                                剔除 0 元单数量
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                配件补发箱与测评单不计入 ASP 分母
                              </TableCell>
                              <TableCell className='text-right font-medium tabular-nums'>
                                {drawerRow.excludedZeroOrders} 笔
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
