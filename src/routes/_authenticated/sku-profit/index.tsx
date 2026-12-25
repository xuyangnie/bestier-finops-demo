import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Eye,
  FileSearch,
  GitCompareArrows,
  HelpCircle,
  MoreHorizontal,
  RotateCcw,
  Search as SearchIcon,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusDot } from '@/components/ui/status-dot'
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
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
import { MetricInfoBadge } from '@/features/data-governance/components/metric-info-popover'
import {
  ALLOCATION_RULES,
  type ChannelMode,
  type ComputedSkuProfitRow,
  DEFAULT_ENTITY,
  DEFAULT_PERIOD,
  EXCHANGE_RATE_USD_TO_RMB,
  formatMoney,
} from '@/features/sku-profit/data'
import { DrilldownSheet } from '@/features/sku-profit/drilldown-sheet'
import { ProfitDetailSheet } from '@/features/sku-profit/profit-detail-sheet'
import { useSkuProfit } from '@/features/sku-profit/sku-profit-context'

export const Route = createFileRoute('/_authenticated/sku-profit/')({
  component: SkuProfitLedgerPage,
})

const CHANNEL_CALIBER_MATRIX: {
  mode: ChannelMode
  commission: string
  lastMile: string
  ads: string
  settlement: string
}[] = [
  {
    mode: '3P',
    commission: '平台零售佣金（如 15%）',
    lastMile: '海外仓实际包裹派送 + 操作费',
    ads: 'SP 直归 + SB 品牌广告按正净销售额分摊',
    settlement: '双周平台结算单（跨月退款直接抵扣）',
  },
  {
    mode: 'DSV',
    commission: '商超协议折让 + 破损索赔争议挂账',
    lastMile: '商超账号打单回传尾程',
    ads: '站内推广按净销售额占比分摊',
    settlement: '按 PO 供货价结算，终端零售价不替代收入',
  },
  {
    mode: 'DI',
    commission: '年度商超返利 / Co-op（如 6%）',
    lastMile: '不适用（FOB 买方承担）',
    ads: '不适用（B2B 直采无站内广告）',
    settlement: '提单确认应收，Net 60 账期回款',
  },
  {
    mode: 'DTC',
    commission: '支付网关手续费（如 2.9%）',
    lastMile: '海外仓一件代发尾程运费',
    ads: '站外引流广告按净销售额占比分摊',
    settlement: 'T+2 支付网关清分结算',
  },
]

function SkuProfitLedgerPage() {
  const navigate = useNavigate()
  const {
    currency,
    setCurrency,
    rentPublished,
    unmappedDemoEnabled,
    justPublishedNotice,
    setJustPublishedNotice,
    highlightedRowId,
    setHighlightedRowId,
    setCompareSku,
    setRentDrawerOpen,
    allRows,
    resetDemo,
  } = useSkuProfit()

  const [channelFilter, setChannelFilter] = useState<'ALL' | ChannelMode>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyLoss, setOnlyLoss] = useState(false)

  // 抽屉状态
  const [detailRowId, setDetailRowId] = useState<string | null>(null)
  const [drilldownOpen, setDrilldownOpen] = useState(false)
  const [drilldownCaseId, setDrilldownCaseId] = useState('AMZ-202601-8801')
  const [drilldownRowId, setDrilldownRowId] = useState<string | null>(null)

  // 主表列设置
  const [visibleCols, setVisibleCols] = useState({
    procurementCost: false,
    firstMileFreight: false,
    commissionOrAllowance: false,
    lastMileFreight: false,
    adAllocation: false,
    afterSalesCost: false,
    warehouseRent: false,
  })

  const detailRow = useMemo(
    () => allRows.find((r) => r.id === detailRowId) ?? null,
    [allRows, detailRowId]
  )

  const drilldownRow = useMemo(
    () => allRows.find((r) => r.id === drilldownRowId) ?? null,
    [allRows, drilldownRowId]
  )

  const lossCount = useMemo(
    () => allRows.filter((r) => r.contributionProfit < 0).length,
    [allRows]
  )

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allRows.filter((row) => {
      const matchChannel =
        channelFilter === 'ALL' || row.channelMode === channelFilter
      const matchLoss = !onlyLoss || row.contributionProfit < 0
      const matchQuery =
        !q ||
        row.sku.toLowerCase().includes(q) ||
        row.productName.toLowerCase().includes(q) ||
        row.channelSite.toLowerCase().includes(q)
      return matchChannel && matchLoss && matchQuery
    })
  }, [allRows, channelFilter, onlyLoss, searchQuery])

  const totals = useMemo(() => {
    const unitsSold = filteredRows.reduce((s, r) => s + r.unitsSold, 0)
    const netSales = filteredRows.reduce((s, r) => s + r.netSales, 0)
    const procurementCost = filteredRows.reduce(
      (s, r) => s + r.procurementCost,
      0
    )
    const firstMileFreight = filteredRows.reduce(
      (s, r) => s + r.firstMileFreight,
      0
    )
    const commissionOrAllowance = filteredRows.reduce(
      (s, r) => s + r.commissionOrAllowance,
      0
    )
    const lastMileFreight = filteredRows.reduce(
      (s, r) => s + r.lastMileFreight,
      0
    )
    const adAllocation = filteredRows.reduce(
      (s, r) => s + r.adAllocation + r.unmappedFixAllocation,
      0
    )
    const afterSalesCost = filteredRows.reduce(
      (s, r) => s + r.afterSalesCost,
      0
    )
    const warehouseRent = filteredRows.reduce((s, r) => s + r.warehouseRent, 0)
    const contributionProfit = filteredRows.reduce(
      (s, r) => s + r.contributionProfit,
      0
    )
    const unitContribution =
      unitsSold > 0 ? contributionProfit / unitsSold : null
    const contributionMargin =
      netSales > 0 ? (contributionProfit / netSales) * 100 : null

    return {
      unitsSold,
      netSales,
      procurementCost,
      firstMileFreight,
      commissionOrAllowance,
      lastMileFreight,
      adAllocation,
      afterSalesCost,
      warehouseRent,
      contributionProfit,
      unitContribution,
      contributionMargin,
    }
  }, [filteredRows])

  const goToRentAllocation = () => {
    setRentDrawerOpen(true)
    navigate({ to: '/sku-profit/allocation' })
  }

  const goToSameSkuCompare = (sku: string) => {
    setCompareSku(sku)
    navigate({ to: '/sku-profit/compare' })
  }

  const openOrderDrilldown = (caseId: string, rowId: string | null) => {
    setDetailRowId(null)
    setDrilldownCaseId(caseId)
    setDrilldownRowId(rowId)
    setDrilldownOpen(true)
  }

  const renderStatusBadge = (row: ComputedSkuProfitRow) => {
    if (row.statusCode === 'pending_rent') {
      return (
        <button
          type='button'
          className='inline-flex items-center rounded px-1.5 py-0.5 transition-colors hover:bg-amber-500/10'
          onClick={(e) => {
            e.stopPropagation()
            goToRentAllocation()
          }}
        >
          <StatusDot tone='warning' label={row.statusLabel} />
        </button>
      )
    }

    if (
      row.statusCode === 'published_v2' ||
      row.statusCode === 'loss_warning' ||
      row.statusCode === 'dispute_pending'
    ) {
      const tone =
        row.statusCode === 'published_v2'
          ? 'success'
          : row.statusCode === 'loss_warning'
            ? 'danger'
            : 'warning'

      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className='inline-flex cursor-default items-center'>
              <StatusDot tone={tone} label={row.statusLabel} />
            </span>
          </TooltipTrigger>
          {row.statusReason && (
            <TooltipContent side='top' className='max-w-xs text-xs'>
              {row.statusReason}
            </TooltipContent>
          )}
        </Tooltip>
      )
    }

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className='cursor-default text-xs text-muted-foreground whitespace-nowrap'>
            {row.statusLabel}
          </span>
        </TooltipTrigger>
        {row.statusReason && (
          <TooltipContent side='top' className='max-w-xs text-xs'>
            {row.statusReason}
          </TooltipContent>
        )}
      </Tooltip>
    )
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5'>
        {/* 顶层标题栏 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl font-bold tracking-tight'>SKU 利润表</h1>
            <span className='inline-flex items-center gap-1.5 rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
              <StatusDot
                tone={rentPublished ? 'success' : 'warning'}
                label={`${DEFAULT_PERIOD} · ${rentPublished ? '口径 v2' : '口径 v1 · 待分摊仓租'}`}
                className='font-mono'
              />
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  className='inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                  aria-label='账期与口径说明'
                >
                  <HelpCircle className='h-3.5 w-3.5' />
                </button>
              </TooltipTrigger>
              <TooltipContent side='bottom' className='max-w-xs space-y-1 text-xs'>
                <p>核算主体：{DEFAULT_ENTITY}</p>
                <p>
                  当前账期：{DEFAULT_PERIOD}（
                  {rentPublished
                    ? '口径 v2 · 已含 2 月美仓 A 仓租分摊'
                    : '口径 v1 · 尚有 2 月美仓 A 仓租待分摊'}
                  ）
                </p>
                <p className='text-muted-foreground'>
                  当前展示 8 条重点 SKU 样本（非集团全量），支持按渠道/亏损状态筛选。
                </p>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex items-center rounded-md border bg-muted/30 p-0.5'>
              <Button
                type='button'
                size='sm'
                variant={currency === 'USD' ? 'secondary' : 'ghost'}
                className='h-7 px-2.5 text-xs tabular-nums'
                onClick={() => setCurrency('USD')}
              >
                USD
              </Button>
              <Button
                type='button'
                size='sm'
                variant={currency === 'RMB' ? 'secondary' : 'ghost'}
                className='h-7 px-2.5 text-xs tabular-nums'
                onClick={() => setCurrency('RMB')}
              >
                RMB
              </Button>
            </div>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant='outline' size='sm' className='h-8 gap-1.5 text-xs'>
                  <BookOpen className='h-3.5 w-3.5' />
                  口径说明
                </Button>
              </SheetTrigger>
              <SheetContent side='right' size='l2'>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <SheetTitle>贡献利润口径与公共费用分摊规则</SheetTitle>
                  <SheetDescription className='text-xs'>
                    账期 {DEFAULT_PERIOD} · 展示汇率 1 USD ={' '}
                    {EXCHANGE_RATE_USD_TO_RMB.toFixed(2)} RMB · 仅扣已纳入商品与渠道成本（不含总部管理/融资/所得税）
                  </SheetDescription>
                </SheetHeader>
                <div className='flex-1 overflow-y-auto px-6 py-5'>
                  <Tabs defaultValue='allocation'>
                    <TabsList className='grid w-full grid-cols-2'>
                      <TabsTrigger value='allocation' className='text-xs'>
                        公共费用分摊规则
                      </TabsTrigger>
                      <TabsTrigger value='channels' className='text-xs'>
                        3P / DSV / DI / DTC 口径对照
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value='allocation' className='mt-4 space-y-3'>
                      <div className='grid gap-3 sm:grid-cols-2'>
                        {ALLOCATION_RULES.map((rule) => (
                          <div
                            key={rule.title}
                            className='rounded-lg border bg-muted/20 p-3.5'
                          >
                            <div className='text-sm font-semibold'>
                              {rule.title}
                            </div>
                            <div className='mt-0.5 text-xs font-medium text-primary'>
                              {rule.method}
                            </div>
                            <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                              {rule.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                      <Separator />
                      <div className='flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-2.5 text-xs'>
                        <ShieldCheck className='mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400' />
                        <div>
                          <span className='font-semibold text-emerald-700 dark:text-emerald-400'>
                            防重复计数校验（PASS）：
                          </span>
                          大件家具一对多拆箱发运统一按{' '}
                          <code className='rounded bg-muted px-1 py-0.5 font-mono text-[11px]'>
                            (order_id, sku)
                          </code>{' '}
                          预聚合后再关联包裹、退款与结算明细，彻底杜绝拆箱放大销售额。
                        </div>
                      </div>
                    </TabsContent>
                    <TabsContent value='channels' className='mt-4'>
                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40'>
                              <TableHead className='w-[72px] text-xs'>模式</TableHead>
                              <TableHead className='text-xs'>佣金 / 折让</TableHead>
                              <TableHead className='text-xs'>尾程履约</TableHead>
                              <TableHead className='text-xs'>广告分摊</TableHead>
                              <TableHead className='text-xs'>结算口径</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {CHANNEL_CALIBER_MATRIX.map((item) => (
                              <TableRow key={item.mode}>
                                <TableCell>
                                  <span className='inline-block rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground'>
                                    {item.mode}
                                  </span>
                                </TableCell>
                                <TableCell className='whitespace-normal text-xs'>
                                  {item.commission}
                                </TableCell>
                                <TableCell className='whitespace-normal text-xs'>
                                  {item.lastMile}
                                </TableCell>
                                <TableCell className='whitespace-normal text-xs'>
                                  {item.ads}
                                </TableCell>
                                <TableCell className='whitespace-normal text-xs text-muted-foreground'>
                                  {item.settlement}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
                <SheetFooter className='border-t px-6 py-4'>
                  <span className='text-xs text-muted-foreground'>
                    详细规则维护请前往「配置中心 → 汇率与分摊规则」
                  </span>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            {(rentPublished || unmappedDemoEnabled) && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-8 gap-1 text-xs text-muted-foreground'
                onClick={resetDemo}
              >
                <RotateCcw className='h-3.5 w-3.5' />
                重置演示
              </Button>
            )}
            <BusinessFlowMoreButton
              flowId='sku-profit'
              currentNodeId='sku-profit'
            />
          </div>
        </div>

        {/* 仓租发布后的变化提示条 */}
        {justPublishedNotice && rentPublished && (
          <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200'>
            <div className='flex items-center gap-2'>
              <CheckCircle2 className='h-4 w-4 shrink-0' />
              <span>
                <strong>BS-DESK-001（Amazon US）已更新：</strong>
                仓租计入 {formatMoney(1512, currency)}，单件贡献减少{' '}
                {formatMoney(3.6, currency, { decimals: 2 })}（
                {formatMoney(26.4, currency, { decimals: 2 })} →{' '}
                {formatMoney(22.8, currency, { decimals: 2 })}
                ），贡献率下降 1.80 个百分点；同款 Walmart DI 保持{' '}
                {formatMoney(28.65, currency, { decimals: 2 })}/件不变。
              </span>
            </div>
            <div className='flex items-center gap-2'>
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-7 border-emerald-500/40 bg-background text-xs'
                onClick={() => goToSameSkuCompare('BS-DESK-001')}
              >
                查看同款渠道对比
              </Button>
              <Button
                type='button'
                size='sm'
                variant='ghost'
                className='h-7 px-2 text-xs'
                onClick={() => setJustPublishedNotice(false)}
              >
                收起
              </Button>
            </div>
          </div>
        )}

        {/* 筛选工具条 + 列设置 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-1 flex-wrap items-center gap-2'>
            <div className='relative w-full sm:w-60'>
              <SearchIcon className='absolute top-2 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='搜索 SKU、商品名或站点...'
                className='h-8 pl-8 text-xs'
              />
            </div>

            <Tabs
              value={channelFilter}
              onValueChange={(val) =>
                setChannelFilter(val as 'ALL' | ChannelMode)
              }
            >
              <TabsList className='h-8'>
                <TabsTrigger value='ALL' className='h-6 px-2.5 text-xs'>
                  全部
                </TabsTrigger>
                <TabsTrigger value='3P' className='h-6 px-2.5 text-xs'>
                  3P
                </TabsTrigger>
                <TabsTrigger value='DSV' className='h-6 px-2.5 text-xs'>
                  DSV
                </TabsTrigger>
                <TabsTrigger value='DI' className='h-6 px-2.5 text-xs'>
                  DI
                </TabsTrigger>
                <TabsTrigger value='DTC' className='h-6 px-2.5 text-xs'>
                  DTC
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button
              type='button'
              size='sm'
              variant={onlyLoss ? 'destructive' : 'outline'}
              className='h-8 gap-1.5 px-2.5 text-xs'
              onClick={() => setOnlyLoss((p) => !p)}
            >
              <TrendingDown className='h-3.5 w-3.5' />
              仅看亏损 ({lossCount})
            </Button>
          </div>

          <div className='flex items-center gap-2'>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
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
                  展开成本明细列
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(
                  [
                    ['procurementCost', '采购成本'],
                    ['firstMileFreight', '头程'],
                    ['commissionOrAllowance', '佣金 / 折让'],
                    ['lastMileFreight', '尾程'],
                    ['adAllocation', '广告'],
                    ['afterSalesCost', '售后'],
                    ['warehouseRent', '海外仓租'],
                  ] as const
                ).map(([key, label]) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={(v) =>
                      setVisibleCols((p) => ({ ...p, [key]: Boolean(v) }))
                    }
                  >
                    {label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 原子单行 SKU 贡献利润表 */}
        <div className='overflow-x-auto rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='pl-4 text-xs'>标准 SKU</TableHead>
                <TableHead className='text-xs'>商品名称</TableHead>
                <TableHead className='text-xs'>模式</TableHead>
                <TableHead className='text-xs'>渠道站点</TableHead>
                <TableHead className='text-right text-xs'>销量</TableHead>
                <TableHead className='text-right text-xs'>
                  <span className='inline-flex items-center justify-end gap-1'>
                    净销售额
                    <MetricInfoBadge
                      metricId='metric_net_sales'
                      currentValueDisplay={formatMoney(totals.netSales, currency)}
                      contextNote={`当前为 ${DEFAULT_PERIOD} 账期 SKU 利润表筛选汇总（币种 ${currency}），下方例单 -30 仅代表单笔跨月退款对当期的影响`}
                    />
                  </span>
                </TableHead>
                {visibleCols.procurementCost && (
                  <TableHead className='text-right text-xs'>采购</TableHead>
                )}
                {visibleCols.firstMileFreight && (
                  <TableHead className='text-right text-xs'>
                    <span className='inline-flex items-center justify-end gap-1'>
                      头程
                      <MetricInfoBadge metricId='metric_cbm_freight' />
                    </span>
                  </TableHead>
                )}
                {visibleCols.commissionOrAllowance && (
                  <TableHead className='text-right text-xs'>佣金/折让</TableHead>
                )}
                {visibleCols.lastMileFreight && (
                  <TableHead className='text-right text-xs'>尾程</TableHead>
                )}
                {visibleCols.adAllocation && (
                  <TableHead className='text-right text-xs'>广告</TableHead>
                )}
                {visibleCols.afterSalesCost && (
                  <TableHead className='text-right text-xs'>
                    <span className='inline-flex items-center justify-end gap-1'>
                      售后
                      <MetricInfoBadge metricId='metric_reship_aftersale' />
                    </span>
                  </TableHead>
                )}
                {visibleCols.warehouseRent && (
                  <TableHead className='text-right text-xs'>海外仓租</TableHead>
                )}
                <TableHead className='text-right text-xs'>
                  <span className='inline-flex items-center justify-end gap-1'>
                    贡献利润
                    <MetricInfoBadge
                      metricId='metric_sku_net_profit'
                      currentValueDisplay={formatMoney(totals.contributionProfit, currency, { signed: true })}
                      contextNote={`当前为 ${DEFAULT_PERIOD} 账期经营口径 SKU 贡献利润筛选汇总（币种 ${currency}），未发布仓租与总部费用不含在内`}
                    />
                  </span>
                </TableHead>
                <TableHead className='text-right text-xs'>单件贡献</TableHead>
                <TableHead className='text-right text-xs'>贡献率</TableHead>
                <TableHead className='text-xs'>核算状态</TableHead>
                <TableHead className='w-[56px] pr-4 text-right text-xs'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={18}
                    className='h-24 text-center text-xs text-muted-foreground'
                  >
                    当前筛选条件下无匹配 SKU 记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((row) => {
                  const isLoss = row.contributionProfit < 0
                  const isHighlighted = highlightedRowId === row.id
                  return (
                    <TableRow
                      key={row.id}
                      className={`cursor-pointer ${
                        isHighlighted
                          ? 'bg-emerald-500/10 hover:bg-emerald-500/15'
                          : 'hover:bg-muted/40'
                      }`}
                      onClick={() => {
                        setHighlightedRowId(row.id)
                        setDetailRowId(row.id)
                      }}
                    >
                      <TableCell className='pl-4 font-mono text-xs font-semibold'>
                        {row.sku}
                      </TableCell>
                      <TableCell className='max-w-[180px] text-xs font-medium'>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className='block truncate'>
                              {row.productName}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side='top' className='text-xs'>
                            {row.productName} · {row.bomDetail} · {row.cbm} CBM
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <span className='inline-block rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground'>
                          {row.channelMode}
                        </span>
                      </TableCell>
                      <TableCell className='text-xs text-muted-foreground'>
                        {row.channelSite}
                      </TableCell>
                      <TableCell className='text-right font-mono text-xs tabular-nums'>
                        {row.unitsSold}
                      </TableCell>
                      <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                        {formatMoney(row.netSales, currency)}
                      </TableCell>
                      {visibleCols.procurementCost && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {formatMoney(-row.procurementCost, currency)}
                        </TableCell>
                      )}
                      {visibleCols.firstMileFreight && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {formatMoney(-row.firstMileFreight, currency)}
                        </TableCell>
                      )}
                      {visibleCols.commissionOrAllowance && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {formatMoney(-row.commissionOrAllowance, currency)}
                        </TableCell>
                      )}
                      {visibleCols.lastMileFreight && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {row.channelMode === 'DI'
                            ? '不适用'
                            : formatMoney(-row.lastMileFreight, currency)}
                        </TableCell>
                      )}
                      {visibleCols.adAllocation && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {row.channelMode === 'DI'
                            ? '不适用'
                            : formatMoney(
                                -(
                                  row.adAllocation +
                                  row.unmappedFixAllocation
                                ),
                                currency
                              )}
                        </TableCell>
                      )}
                      {visibleCols.afterSalesCost && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {formatMoney(-row.afterSalesCost, currency)}
                        </TableCell>
                      )}
                      {visibleCols.warehouseRent && (
                        <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                          {row.inRentBatchScope
                            ? rentPublished
                              ? formatMoney(-row.warehouseRent, currency)
                              : '待分摊'
                            : '不适用'}
                        </TableCell>
                      )}
                      <TableCell
                        className={`text-right font-mono text-xs font-semibold tabular-nums ${
                          isLoss
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatMoney(row.contributionProfit, currency, {
                          signed: true,
                        })}
                      </TableCell>
                      <TableCell className='text-right font-mono text-xs tabular-nums'>
                        {row.unitContribution !== null
                          ? formatMoney(row.unitContribution, currency, {
                              decimals: 2,
                            })
                          : '—'}
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono text-xs tabular-nums ${
                          isLoss
                            ? 'font-medium text-rose-600 dark:text-rose-400'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {row.contributionMargin !== null
                          ? `${row.contributionMargin.toFixed(2)}%`
                          : '—'}
                      </TableCell>
                      <TableCell>{renderStatusBadge(row)}</TableCell>
                      <TableCell
                        className='pr-4 text-right'
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-8 w-8'
                              aria-label='操作'
                            >
                              <MoreHorizontal className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-48'>
                            <DropdownMenuItem
                              onClick={() => {
                                setHighlightedRowId(row.id)
                                setDetailRowId(row.id)
                              }}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查利润构成
                            </DropdownMenuItem>
                            {(row.sku === 'BS-DESK-001' ||
                              row.sku === 'BS-CAB-002' ||
                              row.sku === 'BS-TV-003') && (
                              <DropdownMenuItem
                                onClick={() => goToSameSkuCompare(row.sku)}
                              >
                                <GitCompareArrows className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                同款渠道对比
                              </DropdownMenuItem>
                            )}
                            {row.inRentBatchScope && (
                              <DropdownMenuItem onClick={goToRentAllocation}>
                                <Calculator className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                {rentPublished
                                  ? '复算海外仓租分摊'
                                  : '去试算待分摊仓租'}
                              </DropdownMenuItem>
                            )}
                            {row.drilldownCaseId && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    openOrderDrilldown(
                                      row.drilldownCaseId!,
                                      row.id
                                    )
                                  }
                                >
                                  <FileSearch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  穿透典型订单 ({row.drilldownCaseId})
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
            {filteredRows.length > 0 && (
              <TableFooter>
                <TableRow className='bg-muted/40 hover:bg-muted/40'>
                  <TableCell
                    colSpan={4}
                    className='pl-4 text-xs font-medium text-muted-foreground'
                  >
                    当前筛选合计（{filteredRows.length} 条样本）
                  </TableCell>
                  <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                    {totals.unitsSold}
                  </TableCell>
                  <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                    {formatMoney(totals.netSales, currency)}
                  </TableCell>
                  {visibleCols.procurementCost && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.procurementCost, currency)}
                    </TableCell>
                  )}
                  {visibleCols.firstMileFreight && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.firstMileFreight, currency)}
                    </TableCell>
                  )}
                  {visibleCols.commissionOrAllowance && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.commissionOrAllowance, currency)}
                    </TableCell>
                  )}
                  {visibleCols.lastMileFreight && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.lastMileFreight, currency)}
                    </TableCell>
                  )}
                  {visibleCols.adAllocation && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.adAllocation, currency)}
                    </TableCell>
                  )}
                  {visibleCols.afterSalesCost && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.afterSalesCost, currency)}
                    </TableCell>
                  )}
                  {visibleCols.warehouseRent && (
                    <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(-totals.warehouseRent, currency)}
                    </TableCell>
                  )}
                  <TableCell
                    className={`text-right font-mono text-xs font-bold tabular-nums ${
                      totals.contributionProfit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatMoney(totals.contributionProfit, currency, {
                      signed: true,
                    })}
                  </TableCell>
                  <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                    {totals.unitContribution !== null
                      ? formatMoney(totals.unitContribution, currency, {
                          decimals: 2,
                        })
                      : '—'}
                  </TableCell>
                  <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                    {totals.contributionMargin !== null
                      ? `${totals.contributionMargin.toFixed(2)}%`
                      : '—'}
                  </TableCell>
                  <TableCell colSpan={2} />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      </Main>

      {/* 75% 宽右侧抽屉 1：SKU 贡献利润构成与来源复算 */}
      <ProfitDetailSheet
        open={Boolean(detailRow)}
        onOpenChange={(open) => {
          if (!open) setDetailRowId(null)
        }}
        row={detailRow}
        currency={currency}
        rentPublished={rentPublished}
        onOpenOrderDrilldown={(caseId) =>
          openOrderDrilldown(caseId, detailRow?.id ?? null)
        }
        onGoToRentAllocation={goToRentAllocation}
        onOpenSameSkuCompare={goToSameSkuCompare}
      />

      {/* 75% 宽右侧抽屉 2：跨期订单拆箱/补发/退款穿透复算 */}
      <DrilldownSheet
        open={drilldownOpen}
        onOpenChange={setDrilldownOpen}
        selectedRow={drilldownRow}
        initialCaseId={drilldownCaseId}
        currency={currency}
      />
    </TooltipProvider>
  )
}
