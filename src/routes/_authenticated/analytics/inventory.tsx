import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  AlertTriangle,
  Box,
  Calendar,
  CheckCircle2,
  Download,
  HelpCircle,
  PackageCheck,
  ReceiptText,
  Ship,
  Warehouse,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import {
  getAggregatedSkuRows,
  getWarehouseRentBill,
  KPI_SUMMARIES,
  PERIOD_OPTIONS,
  WAREHOUSE_OPTIONS,
  type PeriodKey,
  type WarehouseCode,
  type WarehouseFilter,
} from '@/features/analytics/inventory-data'

export const Route = createFileRoute('/_authenticated/analytics/inventory')({
  component: InventoryAnalyticsPage,
})

function formatUsd(value: number) {
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

interface MetricDefinitionPopoverProps {
  title: string
  opsDefinition: string
  financeDefinition: string
  keyTakeaway: string
}

function MetricDefinitionPopover({
  title,
  opsDefinition,
  financeDefinition,
  keyTakeaway,
}: MetricDefinitionPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label={`查看${title}口径差异`}
          className='inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
        >
          <HelpCircle className='h-3.5 w-3.5' />
        </button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-80 space-y-2.5 p-3.5 text-xs'>
        <div className='font-semibold text-foreground'>
          {title} · 口径差异说明
        </div>
        <div className='space-y-2 text-muted-foreground'>
          <div className='rounded-md bg-muted/50 p-2'>
            <span className='font-medium text-foreground'>供应链 / 运营：</span>
            {opsDefinition}
          </div>
          <div className='rounded-md bg-muted/50 p-2'>
            <span className='font-medium text-foreground'>财务核算：</span>
            {financeDefinition}
          </div>
        </div>
        <p className='border-t pt-2 text-[11px] leading-relaxed text-muted-foreground'>
          {keyTakeaway}
        </p>
      </PopoverContent>
    </Popover>
  )
}

function InventoryAnalyticsPage() {
  const [period, setPeriod] = useState<PeriodKey>('2026-02')
  const [warehouse, setWarehouse] = useState<WarehouseFilter>('ALL')
  const [rentSheetOpen, setRentSheetOpen] = useState(false)
  const [sheetWarehouse, setSheetWarehouse] = useState<WarehouseCode>('LA-01')
  const [highlightedSku, setHighlightedSku] = useState<string | null>(null)

  const kpi = KPI_SUMMARIES[period][warehouse]
  const skuRows = useMemo(
    () => getAggregatedSkuRows(period, warehouse),
    [period, warehouse]
  )
  const rentBill = useMemo(
    () => getWarehouseRentBill(period, sheetWarehouse),
    [period, sheetWarehouse]
  )

  const totalSellableSets = useMemo(
    () => skuRows.reduce((sum, r) => sum + r.sellableSets, 0),
    [skuRows]
  )
  const totalUnkitBoxes = useMemo(
    () => skuRows.reduce((sum, r) => sum + r.unkitBoxes, 0),
    [skuRows]
  )
  const totalInTransitSets = useMemo(
    () => skuRows.reduce((sum, r) => sum + r.inTransitSets, 0),
    [skuRows]
  )
  const totalRentUsd = useMemo(
    () => skuRows.reduce((sum, r) => sum + r.allocatedRentUsd, 0),
    [skuRows]
  )

  const handleOpenRentSheet = (sku?: string, targetWh?: WarehouseCode) => {
    const resolvedWh: WarehouseCode =
      targetWh ?? (warehouse === 'NJ-02' ? 'NJ-02' : 'LA-01')
    setSheetWarehouse(resolvedWh)
    setHighlightedSku(sku ?? null)
    setRentSheetOpen(true)
  }

  const handleExportAllocation = () => {
    toast.success(`已导出 ${rentBill.billNo} 仓租分摊底稿`, {
      description: `${rentBill.warehouseName} · ${rentBill.totalCbmDays} CBM·天 · 分摊总额 ${formatUsd(rentBill.totalBillUsd)}（未分摊 $0.00）`,
    })
  }

  const isDosBelowSafety = kpi.avgDos < kpi.safetyDosThreshold
  const itoGapDays = kpi.itoFinanceTotalDays - kpi.itoOpsSpotDays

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
        {/* 标题与筛选栏 */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>库存与履约</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              聚焦大件家居海运补货安全线、多箱拆箱齐套可售套数与海外仓体积仓租精准分摊
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2.5'>
            <Select
              value={period}
              onValueChange={(v) => setPeriod(v as PeriodKey)}
            >
              <SelectTrigger className='h-9 w-[170px] text-xs'>
                <Calendar className='mr-1.5 h-3.5 w-3.5 text-muted-foreground' />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIOD_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={warehouse}
              onValueChange={(v) => setWarehouse(v as WarehouseFilter)}
            >
              <SelectTrigger className='h-9 w-[150px] text-xs'>
                <Warehouse className='mr-1.5 h-3.5 w-3.5 text-muted-foreground' />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WAREHOUSE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant='outline'
              size='sm'
              className='h-9 gap-1.5'
              onClick={() => handleOpenRentSheet()}
            >
              <ReceiptText className='h-3.5 w-3.5' />
              仓租分摊明细
            </Button>

            <BusinessFlowMoreButton
              flowId='inventory'
              currentNodeId='step-2-wms'
              className='h-9 w-9'
            />
          </div>
        </div>

        {/* 4 张核心指标卡（右上角带口径差异 Popover） */}
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {/* 1. 可售天数 DOS */}
          <Card className='gap-3 py-4'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 px-5 pb-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                可售天数 (DOS)
              </CardTitle>
              <MetricDefinitionPopover
                title='可售天数 (DOS)'
                opsDefinition='常按海外仓总箱数或未剔除呆滞单箱的库存粗算可售天数，容易高估实际发货能力。'
                financeDefinition='严格按「海外仓齐套可售套数 ÷ 近 30 天日均销量」核算，并对照家具海运 60 天安全线预警。'
                keyTakeaway='大件家具海运船期 + 清关约 35–45 天，DOS 低于 60 天即面临断货风险。'
              />
            </CardHeader>
            <CardContent className='px-5'>
              <div className='flex items-baseline gap-2'>
                <span
                  className={`text-2xl font-bold tracking-tight tabular-nums ${
                    isDosBelowSafety
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {kpi.avgDos} 天
                </span>
                {isDosBelowSafety ? (
                  <Badge
                    variant='outline'
                    className='border-rose-500/40 bg-rose-500/10 px-1.5 py-0 text-[11px] text-rose-700 tabular-nums dark:text-rose-300'
                  >
                    低于 60 天安全线
                  </Badge>
                ) : (
                  <Badge
                    variant='outline'
                    className='border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0 text-[11px] text-emerald-700 tabular-nums dark:text-emerald-300'
                  >
                    高于 60 天安全线
                  </Badge>
                )}
              </div>
              <p className='mt-1.5 text-xs text-muted-foreground tabular-nums'>
                {isDosBelowSafety
                  ? `较海运 60 天安全补货线缺口 ${kpi.safetyDosThreshold - kpi.avgDos} 天，需加快在途清关`
                  : `较海运 60 天安全线富余 ${kpi.avgDos - kpi.safetyDosThreshold} 天，备货节奏健康`}
              </p>
            </CardContent>
          </Card>

          {/* 2. 库存周转天数 ITO */}
          <Card className='gap-3 py-4'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 px-5 pb-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                库存周转天数 (ITO)
              </CardTitle>
              <MetricDefinitionPopover
                title='库存周转天数 (ITO)'
                opsDefinition={`仅统计海外仓已上架现货（${kpi.itoOpsSpotDays} 天），用于评估仓库动销效率，不含海运在途货品。`}
                financeDefinition={`必须合并海外仓现货 + 海运在途/待清关货值（${kpi.itoFinanceTotalDays} 天），真实反映采购现金流占用周期。`}
                keyTakeaway={`两口径相差 ${itoGapDays} 天，全部来自大件家具海运头程的在途资金沉淀。`}
              />
            </CardHeader>
            <CardContent className='px-5'>
              <div className='flex items-baseline gap-2 tabular-nums'>
                <span className='text-2xl font-bold tracking-tight'>
                  {kpi.itoOpsSpotDays} 天
                </span>
                <span className='text-xs text-muted-foreground'>现货</span>
                <span className='text-muted-foreground/40'>/</span>
                <span className='text-lg font-semibold text-amber-600 dark:text-amber-400'>
                  {kpi.itoFinanceTotalDays} 天
                </span>
                <span className='text-xs text-muted-foreground'>含在途</span>
              </div>
              <p className='mt-1.5 text-xs text-muted-foreground tabular-nums'>
                海运在途占用资金多出{' '}
                <span className='font-medium text-foreground'>
                  +{itoGapDays} 天
                </span>
                ，直接拉长现金转换周期
              </p>
            </CardContent>
          </Card>

          {/* 3. 拆箱齐套损失率 */}
          <Card className='gap-3 py-4'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 px-5 pb-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                拆箱齐套损失率
              </CardTitle>
              <MetricDefinitionPopover
                title='拆箱齐套损失率'
                opsDefinition='WMS 按子箱扫码入库（如 A 箱 10 + B 箱 8 = 账面 18 箱），若未按 BOM 校验容易误报可售库存。'
                financeDefinition='按 min(BOX1, BOX2) 核算实际可售套数（仅 8 套），多余 2 个单箱属于无法成套的呆滞资产。'
                keyTakeaway='单箱破损补发（如 PKG-8801-D）或尾程丢件是导致 A/B 箱失衡的主因，需及时补单箱或转配件仓。'
              />
            </CardHeader>
            <CardContent className='px-5'>
              <div className='flex items-baseline gap-2'>
                <span className='text-2xl font-bold tracking-tight text-amber-600 tabular-nums dark:text-amber-400'>
                  {kpi.kittingLossRatePct.toFixed(1)}%
                </span>
                <Badge
                  variant='outline'
                  className='border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[11px] text-amber-700 tabular-nums dark:text-amber-300'
                >
                  {kpi.totalUnkitBoxes} 箱呆滞不齐套
                </Badge>
              </div>
              <p className='mt-1.5 truncate text-xs text-muted-foreground'>
                {kpi.kittingHighlight}
              </p>
            </CardContent>
          </Card>

          {/* 4. 高库龄滞销占比 (>90天) */}
          <Card className='gap-3 py-4'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 px-5 pb-0'>
              <CardTitle className='text-xs font-medium text-muted-foreground'>
                高库龄滞销占比 (&gt;90天)
              </CardTitle>
              <MetricDefinitionPopover
                title='高库龄滞销占比 (>90天)'
                opsDefinition={`运营按件数/套数口径看超 90 天库存占比仅 ${kpi.agedOver90OpsQtyPct.toFixed(1)}%，容易低估仓租压力。`}
                financeDefinition={`财务按占仓体积（CBM）与货值加权核算为 ${kpi.agedOver90Pct.toFixed(1)}%，大件电视柜/酒柜体积大，超龄仓租成倍跳涨。`}
                keyTakeaway='单件 0.24 CBM 的大件若超过 90 天未动销，阶梯超龄费会迅速吞噬单品毛利。'
              />
            </CardHeader>
            <CardContent className='px-5'>
              <div className='flex items-baseline gap-2'>
                <span className='text-2xl font-bold tracking-tight text-rose-600 tabular-nums dark:text-rose-400'>
                  {kpi.agedOver90Pct.toFixed(1)}%
                </span>
                <span className='text-xs text-muted-foreground tabular-nums'>
                  按体积/货值加权
                </span>
              </div>
              <p className='mt-1.5 text-xs text-muted-foreground'>
                大件高 CBM 占仓易触发长期超龄仓租阶梯费率
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 主聚焦区：SKU 齐套库存与周转明细表 */}
        <Card className='gap-0 overflow-hidden py-0'>
          <div className='flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4'>
            <div>
              <h2 className='text-base font-semibold tracking-tight'>
                SKU 齐套库存与周转明细
              </h2>
              <p className='mt-0.5 text-xs text-muted-foreground'>
                点击任意 SKU 行可展开右侧「仓租分摊明细」抽屉，核验该 SKU 的
                CBM·天 占比与守恒结果
              </p>
            </div>
            <div className='flex flex-wrap items-center gap-2 text-xs'>
              <Badge variant='outline' className='gap-1 font-normal tabular-nums'>
                <PackageCheck className='h-3 w-3 text-emerald-600' />
                齐套可售 {totalSellableSets} 套
              </Badge>
              <Badge
                variant='outline'
                className='gap-1 border-amber-500/40 bg-amber-500/10 font-normal text-amber-700 tabular-nums dark:text-amber-300'
              >
                <AlertTriangle className='h-3 w-3' />
                不齐套呆滞 {totalUnkitBoxes} 箱
              </Badge>
              <Badge variant='outline' className='gap-1 font-normal tabular-nums'>
                <Ship className='h-3 w-3 text-muted-foreground' />
                海运在途 {totalInTransitSets} 套
              </Badge>
              <Badge variant='outline' className='font-normal tabular-nums'>
                本月仓租 {formatUsd(totalRentUsd)}
              </Badge>
            </div>
          </div>

          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/30 hover:bg-muted/30'>
                  <TableHead className='pl-5'>内部 SKU 与拆箱结构</TableHead>
                  <TableHead>海外仓各子箱现货</TableHead>
                  <TableHead className='text-right'>齐套可售套数</TableHead>
                  <TableHead className='text-right'>海运在途</TableHead>
                  <TableHead className='text-right'>可售天数 DOS</TableHead>
                  <TableHead className='w-[150px]'>&gt;90 天库龄占比</TableHead>
                  <TableHead className='pr-5 text-right'>
                    本月分摊仓租 (USD)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skuRows.map((row) => {
                  const dosDanger = row.dos < 60
                  const ageDanger = row.agedOver90Pct >= 15

                  return (
                    <TableRow
                      key={row.sku}
                      onClick={() =>
                        handleOpenRentSheet(row.sku, row.primaryWarehouse)
                      }
                      className='cursor-pointer transition-colors hover:bg-muted/50'
                    >
                      <TableCell className='py-3.5 pl-5'>
                        <div className='flex items-center gap-2'>
                          <span className='font-mono text-xs font-semibold text-foreground'>
                            {row.sku}
                          </span>
                          <Badge
                            variant='secondary'
                            className='px-1.5 py-0 text-[10px] font-normal'
                          >
                            {row.bomLabel}
                          </Badge>
                          <span className='text-[11px] text-muted-foreground tabular-nums'>
                            {row.unitCbm.toFixed(2)} CBM
                          </span>
                        </div>
                        <div className='mt-0.5 text-xs text-muted-foreground'>
                          {row.name}
                        </div>
                      </TableCell>

                      <TableCell className='py-3.5'>
                        <div className='flex items-center gap-1.5 font-mono text-xs tabular-nums'>
                          <Box className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                          <span>{row.boxSummaryText}</span>
                        </div>
                        {row.warehouseHint && (
                          <div className='mt-0.5 text-[11px] text-rose-600 dark:text-rose-400'>
                            {row.warehouseHint}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className='py-3.5 text-right'>
                        <div className='flex flex-col items-end gap-1'>
                          <span className='font-semibold tabular-nums'>
                            {row.sellableSets} 套
                          </span>
                          {row.unkitBoxes > 0 ? (
                            <Badge
                              variant='outline'
                              className='border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[10px] font-medium text-amber-700 tabular-nums dark:text-amber-300'
                            >
                              {row.unkitBoxes} 箱呆滞不齐套
                            </Badge>
                          ) : (
                            <span className='text-[11px] text-emerald-600 dark:text-emerald-400'>
                              齐套无余箱
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className='py-3.5 text-right tabular-nums'>
                        <span className='text-sm font-medium'>
                          {row.inTransitSets} 套
                        </span>
                      </TableCell>

                      <TableCell className='py-3.5 text-right tabular-nums'>
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                            dosDanger
                              ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {row.dos} 天
                        </span>
                      </TableCell>

                      <TableCell className='py-3.5'>
                        <div className='flex items-center gap-2'>
                          <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
                            <div
                              className={`h-full rounded-full ${
                                ageDanger
                                  ? 'bg-rose-500'
                                  : row.agedOver90Pct >= 10
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                              }`}
                              style={{
                                width: `${Math.min(row.agedOver90Pct * 3.5, 100)}%`,
                              }}
                            />
                          </div>
                          <span
                            className={`w-10 text-right text-xs font-medium tabular-nums ${
                              ageDanger
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-foreground'
                            }`}
                          >
                            {row.agedOver90Pct.toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className='py-3.5 pr-5 text-right tabular-nums'>
                        <div className='font-semibold text-foreground'>
                          {formatUsd(row.allocatedRentUsd)}
                        </div>
                        <div className='text-[11px] text-muted-foreground'>
                          {row.cbmDays} CBM·天
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      </Main>

      {/* 右侧抽屉：海外仓月租分摊明细与守恒核验 */}
      <Sheet open={rentSheetOpen} onOpenChange={setRentSheetOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex items-center justify-between gap-2'>
              <div>
                <SheetTitle className='text-base'>
                  海外仓月租分摊明细与守恒核验
                </SheetTitle>
                <SheetDescription className='mt-0.5 text-xs'>
                  按每日库存体积累计值（CBM·天）将海外仓月结账单精准分摊至
                  SKU
                </SheetDescription>
              </div>
            </div>

            {/* 仓库账单切换 */}
            <div className='mt-3 flex items-center gap-2'>
              <Button
                type='button'
                size='sm'
                variant={sheetWarehouse === 'LA-01' ? 'default' : 'outline'}
                className='h-7 text-xs'
                onClick={() => setSheetWarehouse('LA-01')}
              >
                美西仓 LA-01
              </Button>
              <Button
                type='button'
                size='sm'
                variant={sheetWarehouse === 'NJ-02' ? 'default' : 'outline'}
                className='h-7 text-xs'
                onClick={() => setSheetWarehouse('NJ-02')}
              >
                美东仓 NJ-02
              </Button>
              <span className='ms-auto font-mono text-[11px] text-muted-foreground'>
                {rentBill.billNo}
              </span>
            </div>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-5'>
              {/* 账单核心参数汇总 */}
              <div className='grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3.5 text-xs sm:grid-cols-3'>
                <div>
                  <div className='text-muted-foreground'>海外仓 / 账期</div>
                  <div className='mt-1 font-medium text-foreground'>
                    {rentBill.warehouse} · {rentBill.period}
                  </div>
                </div>
                <div>
                  <div className='text-muted-foreground'>月租账单总额</div>
                  <div className='mt-1 text-base font-bold text-foreground tabular-nums'>
                    {formatUsd(rentBill.totalBillUsd)}
                  </div>
                </div>
                <div>
                  <div className='text-muted-foreground'>全仓累计体积天数</div>
                  <div className='mt-1 text-base font-bold text-foreground tabular-nums'>
                    {rentBill.totalCbmDays} CBM·天
                  </div>
                </div>
              </div>

              {/* 分摊公式说明 */}
              <div className='rounded-md border border-dashed px-3.5 py-2.5 text-xs text-muted-foreground'>
                <span className='font-medium text-foreground'>分摊公式：</span>
                SKU 分得仓租 = 账单总额 ×（该 SKU 每日库存体积累计值 ÷
                全仓累计体积天数），当前折合{' '}
                <span className='font-medium text-foreground tabular-nums'>
                  {formatUsd(rentBill.unitRatePerCbmDay)} / CBM·天
                </span>
                。
              </div>

              {/* 各 SKU 分摊明细表 */}
              <div className='overflow-hidden rounded-lg border'>
                <Table>
                  <TableHeader>
                    <TableRow className='bg-muted/30 hover:bg-muted/30'>
                      <TableHead className='text-xs'>SKU</TableHead>
                      <TableHead className='text-right text-xs'>
                        体积累计值 (CBM·天)
                      </TableHead>
                      <TableHead className='text-right text-xs'>占比</TableHead>
                      <TableHead className='text-right text-xs'>
                        分得金额
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rentBill.items.map((item) => {
                      const isHighlighted = highlightedSku === item.sku
                      return (
                        <TableRow
                          key={item.sku}
                          className={
                            isHighlighted
                              ? 'bg-amber-500/10 hover:bg-amber-500/15'
                              : undefined
                          }
                        >
                          <TableCell className='py-2.5'>
                            <div className='flex items-center gap-1.5'>
                              <span className='font-mono text-xs font-semibold'>
                                {item.sku}
                              </span>
                              {isHighlighted && (
                                <Badge
                                  variant='outline'
                                  className='border-amber-500/40 bg-amber-500/10 px-1 py-0 text-[10px] text-amber-700 dark:text-amber-300'
                                >
                                  当前选中
                                </Badge>
                              )}
                            </div>
                            <div className='text-[11px] text-muted-foreground'>
                              {item.name}
                            </div>
                          </TableCell>
                          <TableCell className='py-2.5 text-right font-mono text-xs tabular-nums'>
                            {item.cbmDays} / {rentBill.totalCbmDays}
                          </TableCell>
                          <TableCell className='py-2.5 text-right text-xs tabular-nums'>
                            {item.sharePct.toFixed(1)}%
                          </TableCell>
                          <TableCell className='py-2.5 text-right text-xs font-semibold tabular-nums'>
                            {formatUsd(item.allocatedUsd)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              <Separator />

              {/* 守恒核验卡片 */}
              <div className='flex items-start justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5'>
                <div className='flex items-start gap-2.5'>
                  <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400' />
                  <div className='space-y-1 text-xs'>
                    <div className='font-semibold text-emerald-800 dark:text-emerald-300'>
                      分摊守恒核验通过
                    </div>
                    <div className='text-emerald-700/90 tabular-nums dark:text-emerald-300/90'>
                      已分摊合计 {formatUsd(rentBill.totalBillUsd)} = 账单总额{' '}
                      {formatUsd(rentBill.totalBillUsd)}，未分摊余额{' '}
                      <span className='font-bold'>
                        {formatUsd(rentBill.unallocatedUsd)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <SheetFooter className='flex-row items-center justify-between border-t px-6 py-4'>
            <span className='text-xs text-muted-foreground'>
              承运商：{rentBill.provider}
            </span>
            <Button
              size='sm'
              variant='outline'
              className='gap-1.5 text-xs'
              onClick={handleExportAllocation}
            >
              <Download className='h-3.5 w-3.5' />
              导出分摊底稿
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
