import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  BookOpen,
  Box,
  FileSearch,
  Info,
  MoreHorizontal,
  Search as SearchIcon,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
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
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  ALLOCATION_RULES,
  type ChannelMode,
  type Currency,
  DEFAULT_PERIOD,
  EXCHANGE_RATE_USD_TO_RMB,
  SKU_PROFIT_ROWS,
  type SkuProfitRow,
  formatMoney,
} from '@/features/sku-profit/data'
import { DrilldownSheet } from '@/features/sku-profit/drilldown-sheet'

export const Route = createFileRoute('/_authenticated/sku-profit/')({
  component: SkuProfitPage,
})

const CHANNEL_BADGE_CLASS: Record<ChannelMode, string> = {
  '3P': 'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-400',
  DSV: 'bg-purple-500/10 text-purple-700 border-purple-500/20 dark:text-purple-400',
  DI: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400',
  DTC: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400',
}

const CHANNEL_CALIBER_MATRIX: {
  mode: ChannelMode
  channels: string
  commission: string
  lastMile: string
  ads: string
  settlement: string
}[] = [
  {
    mode: '3P',
    channels: 'Amazon US / EU、Walmart US',
    commission: '平台零售佣金（如 15%）',
    lastMile: '海外仓实际包裹派送 + 操作费',
    ads: 'SP 直归 + SB/品牌广告按净销售额分摊',
    settlement: '双周平台结算单（跨月退款直接抵扣）',
  },
  {
    mode: 'DSV',
    channels: 'Wayfair US、Home Depot DSV',
    commission: '商超固定折让 + 破损索赔扣款',
    lastMile: '商超账号打单回传尾程',
    ads: '站内推广按净销售额占比分摊',
    settlement: '按 PO 批发价结算，争议索赔挂账复核',
  },
  {
    mode: 'DI',
    channels: 'Walmart DI Vendor、Office Depot',
    commission: '年度商超返利 / Co-op（如 6%）',
    lastMile: '$0 / B2B直采（FOB 买方承担）',
    ads: '$0 / B2B直采（无零售站内广告）',
    settlement: '提单确认应收，Net 60 账期回款',
  },
  {
    mode: 'DTC',
    channels: 'Shopify + Google Ads',
    commission: '支付网关手续费（如 2.9%）',
    lastMile: '海外仓一件代发尾程运费',
    ads: '站外引流广告按净销售额占比分摊',
    settlement: 'T+2 支付网关清分结算',
  },
]

function SkuProfitPage() {
  const [channelFilter, setChannelFilter] = useState<'ALL' | ChannelMode>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyLoss, setOnlyLoss] = useState(false)
  const [currency, setCurrency] = useState<Currency>('USD')

  const [sheetOpen, setSheetOpen] = useState(false)
  const [selectedRow, setSelectedRow] = useState<SkuProfitRow | null>(null)
  const [activeCaseId, setActiveCaseId] = useState<string>('AMZ-202601-8801')

  const lossCount = useMemo(
    () => SKU_PROFIT_ROWS.filter((r) => r.netProfit < 0).length,
    []
  )

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return SKU_PROFIT_ROWS.filter((row) => {
      const matchChannel =
        channelFilter === 'ALL' || row.channelMode === channelFilter
      const matchLoss = !onlyLoss || row.netProfit < 0
      const matchQuery =
        !q ||
        row.sku.toLowerCase().includes(q) ||
        row.productName.toLowerCase().includes(q) ||
        row.channelSite.toLowerCase().includes(q)
      return matchChannel && matchLoss && matchQuery
    })
  }, [channelFilter, onlyLoss, searchQuery])

  const totals = useMemo(() => {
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
    const adAllocation = filteredRows.reduce((s, r) => s + r.adAllocation, 0)
    const afterSalesCost = filteredRows.reduce(
      (s, r) => s + r.afterSalesCost,
      0
    )
    const netProfit = filteredRows.reduce((s, r) => s + r.netProfit, 0)
    const netMargin = netSales > 0 ? (netProfit / netSales) * 100 : 0
    return {
      netSales,
      procurementCost,
      firstMileFreight,
      commissionOrAllowance,
      lastMileFreight,
      adAllocation,
      afterSalesCost,
      netProfit,
      netMargin,
    }
  }, [filteredRows])

  const openDrilldownForRow = (row: SkuProfitRow) => {
    if (!row.drilldownCaseId) return
    setSelectedRow(row)
    setActiveCaseId(row.drilldownCaseId)
    setSheetOpen(true)
  }

  const openClassicCase = (caseId: string) => {
    setSelectedRow(null)
    setActiveCaseId(caseId)
    setSheetOpen(true)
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

      <Main className='flex flex-1 flex-col gap-6'>
        {/* 标题行 */}
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>SKU 利润账本</h1>
              <Badge
                variant='secondary'
                className='font-normal text-xs tabular-nums'
              >
                账期 {DEFAULT_PERIOD}
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              大件家居全成本核算与多渠道口径对齐，点击带穿透单据的 SKU 行可查账至原始单据
            </p>
          </div>

          <div className='flex items-center gap-2'>
            {/* 次级层 1：分摊口径说明抽屉 */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant='outline' size='sm' className='gap-1.5'>
                  <BookOpen className='h-4 w-4' />
                  分摊口径
                </Button>
              </SheetTrigger>
              <SheetContent
                side='right'
                className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
              >
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <SheetTitle>费用分摊与多渠道核算口径</SheetTitle>
                  <SheetDescription>
                    账期 {DEFAULT_PERIOD} · 统一记账汇率 1 USD ={' '}
                    {EXCHANGE_RATE_USD_TO_RMB.toFixed(2)} RMB · 净销售额已剔除价外销售税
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
                        <div className='text-foreground/85'>
                          <span className='font-semibold text-emerald-700 dark:text-emerald-400'>
                            防重复计数校验（PASS）：
                          </span>
                          大件家具一对多拆箱发运统一按{' '}
                          <code className='rounded bg-muted px-1 py-0.5 font-mono text-[11px]'>
                            (order_id, sku)
                          </code>{' '}
                          预聚合后再与包裹/退款/结算表 Join，彻底杜绝拆箱放大销售额。
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value='channels' className='mt-4'>
                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40'>
                              <TableHead className='w-[72px] text-xs'>
                                模式
                              </TableHead>
                              <TableHead className='text-xs'>佣金 / 折让</TableHead>
                              <TableHead className='text-xs'>海外仓尾程</TableHead>
                              <TableHead className='text-xs'>广告分摊</TableHead>
                              <TableHead className='text-xs'>结算特点</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {CHANNEL_CALIBER_MATRIX.map((item) => (
                              <TableRow key={item.mode}>
                                <TableCell className='align-top'>
                                  <Badge
                                    variant='outline'
                                    className={CHANNEL_BADGE_CLASS[item.mode]}
                                  >
                                    {item.mode}
                                  </Badge>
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
              </SheetContent>
            </Sheet>

            <Button
              size='sm'
              onClick={() => openClassicCase('AMZ-202601-8801')}
              className='gap-1.5'
            >
              <FileSearch className='h-4 w-4' />
              查看 3 大典型案例
            </Button>
          </div>
        </div>

        {/* 单焦点主体：紧凑筛选工具栏 + 干净财务明细表 */}
        <div className='flex flex-1 flex-col gap-3'>
          {/* 紧凑筛选工具栏 */}
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-1 flex-wrap items-center gap-2.5'>
              <div className='relative w-full sm:w-64'>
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
                    全部 ({SKU_PROFIT_ROWS.length})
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
                aria-pressed={onlyLoss}
                className='h-8 gap-1.5 px-2.5 text-xs'
                onClick={() => setOnlyLoss((prev) => !prev)}
              >
                <TrendingDown className='h-3.5 w-3.5' />
                只看亏损 ({lossCount})
              </Button>
            </div>

            <div className='flex items-center gap-3'>
              <span className='hidden text-xs text-muted-foreground tabular-nums xl:inline'>
                汇率 1 USD = {EXCHANGE_RATE_USD_TO_RMB.toFixed(2)} RMB
              </span>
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
            </div>
          </div>

          <p className='text-xs text-muted-foreground'>
            当前展示 8 条重点样本 SKU（覆盖 2026-02 全盘营收 28.2%，非全盘汇总）· 汇率切换仅作展示折算，明细利润不含未归集海外仓月租
          </p>

          {/* SKU 利润明细主表 */}
          <div className='overflow-hidden rounded-md border bg-card'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/40 hover:bg-muted/40'>
                  <TableHead className='min-w-[124px] pl-4 text-xs text-muted-foreground'>
                    内部 SKU
                  </TableHead>
                  <TableHead className='min-w-[190px] text-xs text-muted-foreground'>
                    商品与拆箱属性
                  </TableHead>
                  <TableHead className='min-w-[110px] text-xs text-muted-foreground'>
                    渠道模式
                  </TableHead>
                  <TableHead className='min-w-[96px] text-right text-xs text-muted-foreground'>
                    净销售额
                  </TableHead>
                  <TableHead className='min-w-[90px] text-right text-xs text-muted-foreground'>
                    采购成本
                  </TableHead>
                  <TableHead className='min-w-[110px] text-right text-xs text-muted-foreground'>
                    头程 (CBM)
                  </TableHead>
                  <TableHead className='min-w-[115px] text-right text-xs text-muted-foreground'>
                    佣金 / 折让
                  </TableHead>
                  <TableHead className='min-w-[110px] text-right text-xs text-muted-foreground'>
                    海外仓尾程
                  </TableHead>
                  <TableHead className='min-w-[100px] text-right text-xs text-muted-foreground'>
                    广告分摊
                  </TableHead>
                  <TableHead className='min-w-[115px] text-right text-xs text-muted-foreground'>
                    售后补发/损耗
                  </TableHead>
                  <TableHead className='min-w-[120px] text-right text-xs text-muted-foreground'>
                    净利润 / 净利率
                  </TableHead>
                  <TableHead className='w-[68px] pr-4 text-right text-xs text-muted-foreground'>
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={12}
                      className='h-28 text-center text-sm text-muted-foreground'
                    >
                      未找到匹配的 SKU 利润记录，请调整筛选条件
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRows.map((row) => {
                    const isLoss = row.netProfit < 0
                    const isDi = row.channelMode === 'DI'
                    const hasDrilldown = Boolean(row.drilldownCaseId)
                    return (
                      <TableRow
                        key={row.id}
                        onClick={
                          hasDrilldown
                            ? () => openDrilldownForRow(row)
                            : undefined
                        }
                        className={`${
                          hasDrilldown ? 'group cursor-pointer' : ''
                        } ${isLoss ? 'bg-rose-500/[0.03]' : ''}`}
                      >
                        <TableCell className='py-3 pl-4 align-top'>
                          <div className='font-mono text-xs font-semibold'>
                            {row.sku}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                            销量 {row.unitsSold}
                          </div>
                        </TableCell>

                        <TableCell className='py-3 align-top'>
                          <div className='text-xs font-medium'>
                            {row.productName}
                          </div>
                          <div className='mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                            <span className='inline-flex items-center gap-0.5 tabular-nums'>
                              <Box className='h-3 w-3' />
                              {row.cbm} CBM
                            </span>
                            <span>·</span>
                            <span>
                              {row.boxCount > 1
                                ? `拆 ${row.boxCount} 箱`
                                : '单箱'}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className='py-3 align-top'>
                          <Badge
                            variant='outline'
                            className={`h-5 px-1.5 text-[11px] font-medium ${CHANNEL_BADGE_CLASS[row.channelMode]}`}
                          >
                            {row.channelMode}
                          </Badge>
                          <div className='mt-1 text-[11px] text-muted-foreground'>
                            {row.channelSite}
                          </div>
                        </TableCell>

                        <TableCell className='py-3 text-right align-top text-xs font-semibold tabular-nums'>
                          {formatMoney(row.netSales, currency)}
                        </TableCell>

                        <TableCell className='py-3 text-right align-top text-xs text-muted-foreground tabular-nums'>
                          {formatMoney(row.procurementCost, currency)}
                        </TableCell>

                        <TableCell className='py-3 text-right align-top'>
                          <div className='text-xs tabular-nums'>
                            {formatMoney(row.firstMileFreight, currency)}
                          </div>
                          <div className='mt-0.5 text-[10px] text-muted-foreground'>
                            {row.firstMileNote}
                          </div>
                        </TableCell>

                        <TableCell className='py-3 text-right align-top'>
                          <div className='text-xs tabular-nums'>
                            {formatMoney(row.commissionOrAllowance, currency)}
                          </div>
                          <div
                            className={`mt-0.5 text-[10px] ${
                              row.channelMode === 'DSV'
                                ? 'text-purple-600 dark:text-purple-400'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {row.commissionLabel}
                          </div>
                        </TableCell>

                        <TableCell className='py-3 text-right align-top'>
                          {isDi ? (
                            <span className='text-[11px] text-amber-700 tabular-nums dark:text-amber-400'>
                              $0 / B2B直采
                            </span>
                          ) : (
                            <>
                              <div className='text-xs tabular-nums'>
                                {formatMoney(row.lastMileFreight, currency)}
                              </div>
                              {row.lastMileNote && (
                                <div className='mt-0.5 text-[10px] text-muted-foreground'>
                                  {row.lastMileNote}
                                </div>
                              )}
                            </>
                          )}
                        </TableCell>

                        <TableCell className='py-3 text-right align-top'>
                          {isDi ? (
                            <span className='text-[11px] text-amber-700 tabular-nums dark:text-amber-400'>
                              $0 / B2B直采
                            </span>
                          ) : (
                            <div className='text-xs tabular-nums'>
                              {formatMoney(row.adAllocation, currency)}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className='py-3 text-right align-top'>
                          <div
                            className={`text-xs tabular-nums ${
                              row.afterSalesCost / row.netSales >= 0.05
                                ? 'font-medium text-rose-600 dark:text-rose-400'
                                : 'text-foreground'
                            }`}
                          >
                            {formatMoney(row.afterSalesCost, currency)}
                          </div>
                          <div className='mt-0.5 text-[10px] text-muted-foreground'>
                            {row.afterSalesNote}
                          </div>
                        </TableCell>

                        <TableCell className='py-3 text-right align-top'>
                          <div
                            className={`text-xs font-semibold tabular-nums ${
                              isLoss
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {formatMoney(row.netProfit, currency, {
                              signed: true,
                            })}
                          </div>
                          <div
                            className={`mt-0.5 text-[11px] tabular-nums ${
                              isLoss
                                ? 'font-medium text-rose-600 dark:text-rose-400'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {row.netMargin > 0 ? '+' : ''}
                            {row.netMargin.toFixed(1)}%
                          </div>
                        </TableCell>

                        <TableCell
                          className='py-3 pr-4 text-right align-top'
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
                              {hasDrilldown ? (
                                <DropdownMenuItem
                                  onClick={() => openDrilldownForRow(row)}
                                >
                                  <FileSearch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  穿透查账
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem disabled>
                                  <Info className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  仅汇总样本 · 无拆箱明细
                                </DropdownMenuItem>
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
                      colSpan={3}
                      className='py-2.5 pl-4 text-xs font-medium text-muted-foreground'
                    >
                      当前筛选合计（{filteredRows.length} 条明细）
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs font-semibold tabular-nums'>
                      {formatMoney(totals.netSales, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(totals.procurementCost, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(totals.firstMileFreight, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(totals.commissionOrAllowance, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(totals.lastMileFreight, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(totals.adAllocation, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right text-xs text-muted-foreground tabular-nums'>
                      {formatMoney(totals.afterSalesCost, currency)}
                    </TableCell>
                    <TableCell className='py-2.5 text-right'>
                      <div
                        className={`text-xs font-bold tabular-nums ${
                          totals.netProfit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(totals.netProfit, currency, {
                          signed: true,
                        })}
                      </div>
                      <div className='text-[11px] text-muted-foreground tabular-nums'>
                        {totals.netMargin.toFixed(1)}%
                      </div>
                    </TableCell>
                    <TableCell className='pr-4' />
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        </div>
      </Main>

      {/* 次级层 2：右侧滑出单据穿透抽屉 */}
      <DrilldownSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        selectedRow={selectedRow}
        initialCaseId={activeCaseId}
        currency={currency}
      />
    </>
  )
}
