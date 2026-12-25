import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { HelpCircle, Layers, ShieldAlert, Store } from 'lucide-react'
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
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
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
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='h-6 gap-1 px-1.5 text-[11px] font-normal text-muted-foreground hover:text-foreground'
          aria-label={`查看${title}口径差异`}
        >
          <HelpCircle className='h-3.5 w-3.5' />
          <span>口径差异</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-80 text-xs'>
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
        <Badge variant='outline' className='text-[10px] font-normal'>
          {row.mode}
        </Badge>
      </div>
      <Separator className='my-2' />
      <div className='space-y-1.5 tabular-nums'>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>运营前台 GMV</span>
          <span className='font-medium'>{formatUsd(row.gmv)}</span>
        </div>
        <div className='flex items-center justify-between'>
          <span className='text-muted-foreground'>财务净销售额</span>
          <span className='font-semibold text-emerald-600 dark:text-emerald-400'>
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

function SalesAdsPage() {
  const [mode, setMode] = useState<SalesChannelMode>('ALL')
  const [channelId, setChannelId] = useState<string>('ALL')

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
        {/* 标题行与渠道模式筛选 */}
        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
          <div className='space-y-1'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>销售与广告</h1>
              <Badge
                variant='outline'
                className='gap-1.5 border-amber-500/50 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300'
              >
                <ShieldAlert className='h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400' />
                {SALES_ADS_PROVISIONAL_BADGE}
              </Badge>
            </div>
            <p className='text-sm text-muted-foreground'>
              {SALES_ADS_PERIOD} 账期 ·
              拉齐运营后台与财务入账口径，拆解各渠道销售转化、售后退款与广告投放效率
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2 self-start lg:self-auto'>
            <Layers className='h-4 w-4 text-muted-foreground' />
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

        {/* 4 张核心口径对比指标卡 */}
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {/* 卡片 1：GMV vs 净销售额 */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                GMV vs 净销售额
              </CardTitle>
              <MetricCaliberPopover
                title='GMV vs 净销售额'
                opsLabel='运营怎么算（前台 GMV）'
                opsText='买家下单就统计：把代收的美国消费税（Sales Tax）、未付款取消单、前台 Coupon 折扣以及后续退款全都算在成交额里。'
                finLabel='财务怎么算（净销售额）'
                finText='按实际发货妥投确认收入：剔除价外税（$65,600）、取消单与促销折让（$75,360）及售后退款（$71,040），合计剔除 $212,000。'
                takeaway='税钱是替美国税局代收的，取消单根本没收钱，净销售额才是真正落进公司口袋的钱。'
              />
            </CardHeader>
            <CardContent>
              <div className='flex items-baseline gap-2'>
                <span className='text-2xl font-bold tracking-tight tabular-nums'>
                  {formatUsd(summary.netSales)}
                </span>
                <span className='text-xs text-muted-foreground tabular-nums'>
                  净额
                </span>
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs tabular-nums'>
                <span className='text-muted-foreground'>
                  前台 GMV {formatUsd(summary.gmv)}
                </span>
                <span className='font-medium text-rose-600 dark:text-rose-400'>
                  差额 -{formatUsd(summary.gapAmount)}
                </span>
              </div>
              <p className='mt-1.5 text-[11px] text-muted-foreground tabular-nums'>
                税 {formatUsd(summary.excludedTax, { compact: true })} ·
                取消/促销{' '}
                {formatUsd(summary.canceledAndPromo, { compact: true })} · 退款{' '}
                {formatUsd(summary.refundAmount, { compact: true })}
              </p>
            </CardContent>
          </Card>

          {/* 卡片 2：金额退款率 vs 件数退货率 */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                金额退款率 vs 件数退货率
              </CardTitle>
              <MetricCaliberPopover
                title='金额退款率 vs 件数退货率'
                opsLabel='仓储 / 品控怎么算（件数退货率 1.9%）'
                opsText='只统计实际退回海外仓的实物包裹件数（151 / 7,957 件），容易误以为大件家具售后损耗很低。'
                finLabel='财务怎么算（金额退款率 4.8%）'
                finText='统计实际退给买家和商超的全部钱（含部分退款、破损折让与索赔），占净销售额的 4.8%。'
                takeaway='大件家具退回运费比货还贵，常协商“仅部分退款不退货”。例如订单 AMZ-202601-8801 桌板微损退 $30（REF-202602-104），但实物退货件数是 0，所以金额退款率高出一倍多。'
              />
            </CardHeader>
            <CardContent>
              <div className='flex items-baseline gap-2.5 tabular-nums'>
                <span className='text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400'>
                  {summary.refundRatePct.toFixed(1)}%
                </span>
                <span className='text-xs text-muted-foreground'>vs</span>
                <span className='text-lg font-semibold text-foreground'>
                  {summary.physicalReturnRatePct.toFixed(1)}%
                </span>
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs tabular-nums'>
                <span className='text-muted-foreground'>
                  金额退款 {formatUsd(summary.refundAmount)}
                </span>
                <span className='text-muted-foreground'>
                  实物退回 {summary.physicalReturnUnits} 件
                </span>
              </div>
              <p className='mt-1.5 text-[11px] text-muted-foreground'>
                大件“仅部分退款不退货”推高金额退款率
              </p>
            </CardContent>
          </Card>

          {/* 卡片 3：ACOS vs TACOS */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                ACOS vs TACOS
              </CardTitle>
              <MetricCaliberPopover
                title='ACOS vs TACOS'
                opsLabel='运营怎么算（ACOS 18.6%）'
                opsText='广告费 ÷ 广告直接带来的订单销售额（Amazon 3P 为 $68,000 ÷ $365,591 = 18.6%），用来盯单条广告计划有没有烧亏。'
                finLabel='老板与财务怎么算（TACOS 10.0%）'
                finText='广告费 ÷ 渠道全部净销售额（3P 为 10.0%，Amazon US 主站 9.8%），衡量整体自然流量健康度与真实利润承压。'
                takeaway='运营看 ACOS 盯投放效率，老板看 TACOS 看自然流量健不健康；如果 ACOS 好看但 TACOS 居高不下，说明没把自然排名带起来，全靠砸钱买量。'
              />
            </CardHeader>
            <CardContent>
              {isDiOnly ? (
                <>
                  <div className='flex items-baseline gap-2'>
                    <span className='text-2xl font-bold tracking-tight text-muted-foreground'>
                      无站内广告
                    </span>
                  </div>
                  <div className='mt-2 text-xs text-muted-foreground'>
                    Walmart DI 为 FOB 整柜 B2B 供货，广告投入为 $0
                  </div>
                  <p className='mt-1.5 text-[11px] text-emerald-600 dark:text-emerald-400'>
                    不参与站内竞价，费率结构最轻
                  </p>
                </>
              ) : (
                <>
                  <div className='flex items-baseline gap-2.5 tabular-nums'>
                    <span className='text-2xl font-bold tracking-tight'>
                      {displayAcos !== null ? `${displayAcos.toFixed(1)}%` : '—'}
                    </span>
                    <span className='text-xs text-muted-foreground'>ACOS</span>
                    <span className='text-xs text-muted-foreground'>/</span>
                    <span className='text-lg font-semibold text-emerald-600 dark:text-emerald-400'>
                      {displayTacos !== null
                        ? `${displayTacos.toFixed(1)}%`
                        : '—'}
                    </span>
                    <span className='text-xs text-muted-foreground'>TACOS</span>
                  </div>
                  <div className='mt-2 flex items-center justify-between gap-2 text-xs tabular-nums'>
                    <span className='text-muted-foreground'>
                      {showAmazonFocusInAcos
                        ? '3P 合计广告 $68,000（AMZ US $46k）'
                        : `当前广告投入 ${formatUsd(summary.adSpend)}`}
                    </span>
                    <span className='text-muted-foreground'>
                      {showAmazonFocusInAcos
                        ? '全盘广告占比 7.2%'
                        : `占比 ${summary.tacosPct?.toFixed(1) ?? '0.0'}%`}
                    </span>
                  </div>
                  <p className='mt-1.5 text-[11px] text-muted-foreground'>
                    {showAmazonFocusInAcos
                      ? '聚焦 3P 投放效率；全渠道广告费 $107,200'
                      : '运营盯投放转化，财务盯全店费比'}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* 卡片 4：独立站 ROAS & ASP */}
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                独立站 ROAS & ASP
              </CardTitle>
              <MetricCaliberPopover
                title='独立站 ROAS & ASP'
                opsLabel='运营后台怎么算（含税 ROAS 3.4x / 含 0 元单）'
                opsText='Shopify 与 Google Ads 后台直接用含税、未扣退款的订单金额算 ROAS（$108,800 ÷ $32,000 = 3.4x）；若算客单价不剔 0 元补发单，ASP 会被虚降。'
                finLabel='财务怎么算（净额 ROAS 2.9x / 剔 0 元单 ASP）'
                finText='剔除消费税与退款后，Shopify 真实归因净额 ROAS 为 2.9x（$92,800 ÷ $32,000）；ASP 严格剔除 81 笔 0 元补发配件箱（如 PKG-8801-D）及测评单。'
                takeaway='后台 3.4x 看着很美，扣掉税和退款后实际只回本 2.9x；剔掉 0 元补发单后，$186 才是真实客单价。'
              />
            </CardHeader>
            <CardContent>
              <div className='flex items-baseline gap-2.5 tabular-nums'>
                <span className='text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400'>
                  {shopifyRow.financeRoasNet?.toFixed(1)}x
                </span>
                <span className='text-xs text-muted-foreground'>净 ROAS</span>
                <span className='text-xs text-muted-foreground'>·</span>
                <span className='text-xl font-bold tracking-tight'>
                  {formatUsd(summary.asp)}
                </span>
                <span className='text-xs text-muted-foreground'>ASP</span>
              </div>
              <div className='mt-2 flex items-center justify-between gap-2 text-xs tabular-nums'>
                <span className='text-muted-foreground'>
                  后台含税 ROAS {shopifyRow.platformRoasGross?.toFixed(1)}x
                </span>
                <span className='text-muted-foreground'>
                  有效 {summary.validUnits.toLocaleString('en-US')} 件
                </span>
              </div>
              <p className='mt-1.5 text-[11px] text-muted-foreground tabular-nums'>
                ASP 已剔除 {summary.excludedZeroOrders} 笔 0 元补发与测评单
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 主聚焦区：1 张干净的渠道对比表 + 1 张精简 Recharts 柱状图 */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <CardTitle className='text-base'>
                  各渠道销售口径与投流效率对比
                </CardTitle>
                <CardDescription className='mt-0.5'>
                  横向对照四大核心渠道的前台 GMV、财务净销售额、差额拆解、广告投放及退款/退货差异
                </CardDescription>
              </div>
              <Badge
                variant='outline'
                className='text-xs font-normal text-muted-foreground tabular-nums'
              >
                单位：USD · 账期 {SALES_ADS_PERIOD}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='pt-0'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>渠道与模式</TableHead>
                  <TableHead className='text-right'>前台 GMV</TableHead>
                  <TableHead className='text-right'>财务净销售额</TableHead>
                  <TableHead className='text-right'>税/折/退差额</TableHead>
                  <TableHead className='text-right'>广告费</TableHead>
                  <TableHead className='text-right'>
                    ACOS / TACOS / ROAS
                  </TableHead>
                  <TableHead className='text-right'>
                    金额退款率 / 件数退货率
                  </TableHead>
                  <TableHead className='text-right'>ASP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((row) => {
                  const m = calcRowMetrics(row)
                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          <span className='font-medium'>{row.channelName}</span>
                          {row.isProvisional && (
                            <Badge
                              variant='outline'
                              className='border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[10px] font-normal text-amber-700 dark:text-amber-300'
                            >
                              暂估
                            </Badge>
                          )}
                        </div>
                        <div className='mt-0.5 text-[11px] text-muted-foreground'>
                          {row.note}
                        </div>
                      </TableCell>
                      <TableCell className='text-right text-muted-foreground tabular-nums'>
                        {formatUsd(row.gmv)}
                      </TableCell>
                      <TableCell className='text-right font-semibold tabular-nums'>
                        {formatUsd(row.netSales)}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        <div className='font-medium text-rose-600 dark:text-rose-400'>
                          -{formatUsd(m.gapAmount)}
                        </div>
                        <div className='text-[11px] text-muted-foreground'>
                          税 {formatUsd(row.excludedTax, { compact: true })} · 退{' '}
                          {formatUsd(row.refundAmount, { compact: true })}
                        </div>
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {row.hasPlatformAds ? (
                          <span className='font-medium'>
                            {formatUsd(row.adSpend)}
                          </span>
                        ) : (
                          <Badge
                            variant='secondary'
                            className='text-[11px] font-normal text-muted-foreground'
                          >
                            无站内广告
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {!row.hasPlatformAds ? (
                          <span className='text-xs text-muted-foreground'>—</span>
                        ) : row.mode === 'DTC' ? (
                          <div>
                            <div className='font-medium text-emerald-600 dark:text-emerald-400'>
                              净 ROAS {row.financeRoasNet?.toFixed(1)}x
                            </div>
                            <div className='text-[11px] text-muted-foreground'>
                              含税 {row.platformRoasGross?.toFixed(1)}x · TACOS{' '}
                              {m.tacosPct?.toFixed(1)}%
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className='font-medium'>
                              ACOS {m.acosPct?.toFixed(1)}%
                            </div>
                            <div className='text-[11px] text-muted-foreground'>
                              TACOS {m.tacosPct?.toFixed(1)}%
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        <span className='font-medium text-rose-600 dark:text-rose-400'>
                          {m.refundRatePct.toFixed(1)}%
                        </span>
                        <span className='mx-1 text-muted-foreground'>/</span>
                        <span>{m.physicalReturnRatePct.toFixed(1)}%</span>
                      </TableCell>
                      <TableCell className='text-right font-medium tabular-nums'>
                        {formatUsd(m.asp)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
              {mode === 'ALL' && (
                <TableFooter>
                  <TableRow>
                    <TableCell className='font-semibold'>全渠道合计</TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatUsd(summary.gmv)}
                    </TableCell>
                    <TableCell className='text-right font-semibold tabular-nums'>
                      {formatUsd(summary.netSales)}
                    </TableCell>
                    <TableCell className='text-right text-rose-600 tabular-nums dark:text-rose-400'>
                      -{formatUsd(summary.gapAmount)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatUsd(summary.adSpend)}
                    </TableCell>
                    <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                      综合广告费比 {summary.tacosPct?.toFixed(1)}%
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      <span className='text-rose-600 dark:text-rose-400'>
                        {summary.refundRatePct.toFixed(1)}%
                      </span>
                      <span className='mx-1 text-muted-foreground'>/</span>
                      <span>{summary.physicalReturnRatePct.toFixed(1)}%</span>
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatUsd(summary.asp)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </CardContent>
        </Card>

        {/* 精简 Recharts 柱状图：GMV vs 财务净销售额 vs 广告投入 */}
        <Card>
          <CardHeader className='pb-2'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <CardTitle className='text-base'>
                  各渠道前台 GMV、财务净销售额与广告投入对比
                </CardTitle>
                <CardDescription className='mt-0.5'>
                  直观展示价外税/折扣退款造成的前台与财务收入落差，以及各渠道广告依赖度（Walmart
                  DI 广告投入为 $0）
                </CardDescription>
              </div>
              <Badge variant='outline' className='text-xs font-normal'>
                USD
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='pt-2'>
            <div className='h-[280px] w-full'>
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
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
