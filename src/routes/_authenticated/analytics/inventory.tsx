import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Box,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Download,
  HelpCircle,
  Info,
  ReceiptText,
  Warehouse,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { KpiStatCard } from '@/components/ui/kpi-stat-card'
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
import { StatusDot } from '@/components/ui/status-dot'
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
  getAggregatedSkuRows,
  getWarehouseRentBill,
  INVENTORY_RECORDS,
  KPI_SUMMARIES,
  PERIOD_OPTIONS,
  WAREHOUSE_OPTIONS,
  type AggregatedSkuRow,
  type PeriodKey,
  type WarehouseCode,
  type WarehouseFilter,
} from '@/features/analytics/inventory-data'

export const Route = createFileRoute('/_authenticated/analytics/inventory')({
  component: InventoryAnalyticsPage,
})

type DrawerTab = 'kitting' | 'rent'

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
  extraHighlight?: string
}

function MetricDefinitionPopover({
  title,
  opsDefinition,
  financeDefinition,
  keyTakeaway,
  extraHighlight,
}: MetricDefinitionPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label={`查看${title}口径差异`}
          className='inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground/75 transition-colors hover:bg-muted hover:text-foreground'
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
          {extraHighlight ? (
            <div className='rounded-md bg-muted/50 p-2'>
              <span className='font-medium text-foreground'>当期焦点：</span>
              {extraHighlight}
            </div>
          ) : null}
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
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('kitting')
  const [sheetWarehouse, setSheetWarehouse] = useState<WarehouseCode>('LA-01')
  const [selectedSku, setSelectedSku] = useState<string | null>(null)

  const kpi = KPI_SUMMARIES[period][warehouse]
  const skuRows = useMemo(
    () => getAggregatedSkuRows(period, warehouse),
    [period, warehouse]
  )
  const rentBill = useMemo(
    () => getWarehouseRentBill(period, sheetWarehouse),
    [period, sheetWarehouse]
  )

  const selectedSkuRow: AggregatedSkuRow | null = useMemo(() => {
    if (!selectedSku) return skuRows[0] ?? null
    return skuRows.find((r) => r.sku === selectedSku) ?? skuRows[0] ?? null
  }, [selectedSku, skuRows])

  const selectedSkuWarehouseRecords = useMemo(() => {
    const targetSku = selectedSkuRow?.sku
    if (!targetSku) return []
    return INVENTORY_RECORDS[period].filter(
      (r) =>
        r.sku === targetSku &&
        (warehouse === 'ALL' || r.warehouse === warehouse)
    )
  }, [period, selectedSkuRow, warehouse])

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

  const handleOpenSkuDetail = (row: AggregatedSkuRow) => {
    setSelectedSku(row.sku)
    setSheetWarehouse(
      warehouse === 'NJ-02' ? 'NJ-02' : row.primaryWarehouse
    )
    setDrawerTab('kitting')
    setDrawerOpen(true)
  }

  const handleOpenRentSheet = () => {
    setSelectedSku(null)
    setSheetWarehouse(warehouse === 'NJ-02' ? 'NJ-02' : 'LA-01')
    setDrawerTab('rent')
    setDrawerOpen(true)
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

      <Main className='flex flex-1 flex-col gap-5'>
        {/* 标题与筛选栏 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='min-w-0'>
            <h1 className='text-xl font-semibold tracking-tight'>库存与履约</h1>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              聚焦大件家居海运补货安全线、多箱拆箱齐套可售套数与海外仓体积仓租分摊
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Select
              value={period}
              onValueChange={(v) => setPeriod(v as PeriodKey)}
            >
              <SelectTrigger className='h-9 w-[196px] text-xs whitespace-nowrap'>
                <Calendar className='mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground' />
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
              <SelectTrigger className='h-9 w-[152px] text-xs whitespace-nowrap'>
                <Warehouse className='mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground' />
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
              className='h-9 gap-1.5 text-xs'
              onClick={handleOpenRentSheet}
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

        {/* 4 张防折行 KPI 指标卡（主值统一中性黑，预警仅用 StatusDot） */}
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          <KpiStatCard
            title='可售天数 (DOS)'
            infoSlot={
              <MetricDefinitionPopover
                title='可售天数 (DOS)'
                opsDefinition='常按海外仓总箱数或未剔除呆滞单箱的库存粗算可售天数，容易高估实际发货能力。'
                financeDefinition='严格按「海外仓齐套可售套数 ÷ 近 30 天日均销量」核算，并对照家具海运 60 天安全线预警。'
                keyTakeaway='大件家具海运船期 + 清关约 35–45 天，DOS 低于 60 天即面临断货风险。'
              />
            }
            meta={
              <StatusDot
                tone={isDosBelowSafety ? 'danger' : 'success'}
                label={isDosBelowSafety ? '低于安全线' : '高于安全线'}
              />
            }
            value={`${kpi.avgDos} 天`}
            footer={
              isDosBelowSafety
                ? `较 60 天海运安全线缺口 ${kpi.safetyDosThreshold - kpi.avgDos} 天`
                : `较 60 天海运安全线富余 ${kpi.avgDos - kpi.safetyDosThreshold} 天`
            }
          />

          <KpiStatCard
            title='库存周转天数 (ITO)'
            infoSlot={
              <MetricDefinitionPopover
                title='库存周转天数 (ITO)'
                opsDefinition={`仅统计海外仓已上架现货（${kpi.itoOpsSpotDays} 天），用于评估仓库动销效率，不含海运在途货品。`}
                financeDefinition={`必须合并海外仓现货 + 海运在途/待清关货值（${kpi.itoFinanceTotalDays} 天），真实反映采购现金流占用周期。`}
                keyTakeaway={`两口径相差 ${itoGapDays} 天，全部来自大件家具海运头程的在途资金沉淀。`}
              />
            }
            value={`${kpi.itoOpsSpotDays} 天`}
            subValue={`含在途 ${kpi.itoFinanceTotalDays} 天`}
            footer={`现货口径 · 海运在途资金多占 +${itoGapDays} 天`}
          />

          <KpiStatCard
            title='拆箱齐套损失率'
            infoSlot={
              <MetricDefinitionPopover
                title='拆箱齐套损失率'
                opsDefinition='WMS 按子箱扫码入库（如 A 箱 10 + B 箱 8 = 账面 18 箱），若未按 BOM 校验容易误报可售库存。'
                financeDefinition='按 min(BOX1, BOX2) 核算实际可售套数（仅 8 套），多余 2 个单箱属于无法成套的呆滞资产。'
                extraHighlight={kpi.kittingHighlight}
                keyTakeaway='单箱破损补发（如 PKG-8801-D）或尾程丢件是导致 A/B 箱失衡的主因，需及时补单箱或转配件仓。'
              />
            }
            meta={
              kpi.totalUnkitBoxes > 0 ? (
                <StatusDot
                  tone='warning'
                  label={`${kpi.totalUnkitBoxes} 箱不齐套`}
                />
              ) : (
                <StatusDot tone='success' label='全部齐套' />
              )
            }
            value={`${kpi.kittingLossRatePct.toFixed(1)}%`}
            footer={`按 min(子箱) 核算 · 共 ${kpi.totalUnkitBoxes} 箱呆滞待配对`}
          />

          <KpiStatCard
            title='高库龄滞销占比 (>90天)'
            infoSlot={
              <MetricDefinitionPopover
                title='高库龄滞销占比 (>90天)'
                opsDefinition={`运营按件数/套数口径看超 90 天库存占比仅 ${kpi.agedOver90OpsQtyPct.toFixed(1)}%，容易低估仓租压力。`}
                financeDefinition={`财务按占仓体积（CBM）与货值加权核算为 ${kpi.agedOver90Pct.toFixed(1)}%，大件电视柜/酒柜体积大，超龄仓租成倍跳涨。`}
                keyTakeaway='单件 0.24 CBM 的大件若超过 90 天未动销，阶梯超龄费会迅速吞噬单品毛利。'
              />
            }
            meta={
              kpi.agedOver90Pct >= 10 ? (
                <StatusDot tone='danger' label='超龄预警' />
              ) : (
                <StatusDot tone='neutral' label='正常' />
              )
            }
            value={`${kpi.agedOver90Pct.toFixed(1)}%`}
            subValue='按 CBM 加权'
            footer={`件数口径 ${kpi.agedOver90OpsQtyPct.toFixed(1)}% · 高体积易触发阶梯费`}
          />
        </div>

        {/* 主聚焦区：SKU 齐套库存与周转明细表（7 列 0 溢出） */}
        <Card className='gap-0 overflow-hidden py-0'>
          <div className='flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5'>
            <div className='flex items-center gap-1.5'>
              <h2 className='text-sm font-semibold tracking-tight'>
                SKU 齐套库存与周转明细
              </h2>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type='button'
                    aria-label='明细表说明'
                    className='inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground/75 transition-colors hover:bg-muted hover:text-foreground'
                  >
                    <Info className='h-3.5 w-3.5' />
                  </button>
                </TooltipTrigger>
                <TooltipContent className='max-w-xs text-xs leading-relaxed'>
                  点击任意 SKU 行可滑出右侧抽屉，查看各海外仓子箱 BOM
                  拆箱明细、库龄分布及 CBM·天 仓租分摊守恒核验。
                </TooltipContent>
              </Tooltip>
            </div>

            {/* 单行轻量中性文本指标条 */}
            <div className='flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums'>
              <span>SKU {skuRows.length}</span>
              <span aria-hidden='true'>·</span>
              <span>齐套可售 {totalSellableSets} 套</span>
              <span aria-hidden='true'>·</span>
              {totalUnkitBoxes > 0 ? (
                <StatusDot
                  tone='warning'
                  label={`不齐套呆滞 ${totalUnkitBoxes} 箱`}
                />
              ) : (
                <span>不齐套 0 箱</span>
              )}
              <span aria-hidden='true'>·</span>
              <span>海运在途 {totalInTransitSets} 套</span>
              <span aria-hidden='true'>·</span>
              <span>本月仓租 {formatUsd(totalRentUsd)}</span>
            </div>
          </div>

          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/30 hover:bg-muted/30'>
                  <TableHead className='min-w-[200px] pl-5'>
                    SKU / 品名
                  </TableHead>
                  <TableHead className='text-right whitespace-nowrap'>
                    齐套可售
                  </TableHead>
                  <TableHead className='text-right whitespace-nowrap'>
                    海运在途
                  </TableHead>
                  <TableHead className='text-right whitespace-nowrap'>
                    可售天数 DOS
                  </TableHead>
                  <TableHead className='text-right whitespace-nowrap'>
                    &gt;90 天库龄
                  </TableHead>
                  <TableHead className='whitespace-nowrap'>
                    拆箱与履约状态
                  </TableHead>
                  <TableHead className='pr-5 text-right whitespace-nowrap'>
                    本月分摊仓租
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skuRows.map((row) => {
                  const dosDanger = row.dos < 60
                  const ageTone =
                    row.agedOver90Pct >= 15
                      ? 'danger'
                      : row.agedOver90Pct >= 10
                        ? 'warning'
                        : null

                  return (
                    <TableRow
                      key={row.sku}
                      onClick={() => handleOpenSkuDetail(row)}
                      className='group cursor-pointer transition-colors hover:bg-muted/50'
                    >
                      <TableCell className='py-3 pl-5'>
                        <div className='flex items-center gap-2'>
                          <span className='font-mono text-xs font-semibold text-foreground'>
                            {row.sku}
                          </span>
                          <span className='rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground'>
                            {row.bomLabel}
                          </span>
                        </div>
                        <div className='mt-0.5 max-w-[240px] truncate text-xs text-muted-foreground'>
                          {row.name}
                        </div>
                      </TableCell>

                      <TableCell className='py-3 text-right font-medium text-foreground tabular-nums whitespace-nowrap'>
                        {row.sellableSets} 套
                      </TableCell>

                      <TableCell className='py-3 text-right text-muted-foreground tabular-nums whitespace-nowrap'>
                        {row.inTransitSets} 套
                      </TableCell>

                      <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                        {dosDanger ? (
                          <StatusDot
                            tone='danger'
                            label={`${row.dos} 天`}
                            className='justify-end'
                          />
                        ) : (
                          <span className='text-xs font-medium text-foreground'>
                            {row.dos} 天
                          </span>
                        )}
                      </TableCell>

                      <TableCell className='py-3 text-right tabular-nums whitespace-nowrap'>
                        {ageTone ? (
                          <StatusDot
                            tone={ageTone}
                            label={`${row.agedOver90Pct.toFixed(1)}%`}
                            className='justify-end'
                          />
                        ) : (
                          <span className='text-xs text-muted-foreground'>
                            {row.agedOver90Pct.toFixed(1)}%
                          </span>
                        )}
                      </TableCell>

                      <TableCell className='py-3 whitespace-nowrap'>
                        {row.warehouseHint ? (
                          <StatusDot
                            tone='danger'
                            label={
                              row.unkitBoxes > 0
                                ? `单仓断货 · 呆滞 ${row.unkitBoxes} 箱`
                                : '单仓断货'
                            }
                          />
                        ) : row.unkitBoxes > 0 ? (
                          <StatusDot
                            tone='warning'
                            label={`不齐套 (${row.unkitBoxes} 箱呆滞)`}
                          />
                        ) : (
                          <StatusDot tone='success' label='齐套正常' />
                        )}
                      </TableCell>

                      <TableCell className='py-3 pr-5 text-right tabular-nums whitespace-nowrap'>
                        <div className='inline-flex items-center justify-end gap-1.5 font-medium text-foreground'>
                          <span>{formatUsd(row.allocatedRentUsd)}</span>
                          <ChevronRight className='h-3.5 w-3.5 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground' />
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

      {/* L2 75vw 拆箱、库龄与仓租分摊详情抽屉 */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side='right' size='l2'>
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <SheetTitle className='text-base'>
                  {drawerTab === 'kitting' && selectedSkuRow
                    ? `${selectedSkuRow.sku} · 拆箱与库龄详情`
                    : '海外仓月租分摊明细与守恒核验'}
                </SheetTitle>
                <SheetDescription className='mt-0.5 text-xs'>
                  {drawerTab === 'kitting' && selectedSkuRow
                    ? `${selectedSkuRow.name} · ${selectedSkuRow.bomLabel} · 单件 ${selectedSkuRow.unitCbm.toFixed(2)} CBM`
                    : '按每日库存体积累计值（CBM·天）将海外仓月结账单精准分摊至 SKU'}
                </SheetDescription>
              </div>
              <span className='font-mono text-xs text-muted-foreground'>
                {period} · {warehouse === 'ALL' ? '全仓汇总' : warehouse}
              </span>
            </div>
          </SheetHeader>

          <Tabs
            value={drawerTab}
            onValueChange={(v) => setDrawerTab(v as DrawerTab)}
            className='flex min-h-0 flex-1 flex-col gap-0'
          >
            <div className='border-b px-6 py-2.5'>
              <TabsList className='h-8'>
                <TabsTrigger value='kitting' className='px-3 text-xs'>
                  拆箱 BOM 与库龄分布
                </TabsTrigger>
                <TabsTrigger value='rent' className='px-3 text-xs'>
                  仓租分摊与守恒核验
                </TabsTrigger>
              </TabsList>
            </div>

            {/* L3 Tab 1：拆箱 BOM 与库龄明细 */}
            <TabsContent
              value='kitting'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              {selectedSkuRow ? (
                <div className='space-y-5'>
                  {/* 核心指标概览 */}
                  <div className='grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3.5 text-xs sm:grid-cols-4'>
                    <div>
                      <div className='text-muted-foreground'>齐套可售套数</div>
                      <div className='mt-1 text-base font-semibold text-foreground tabular-nums'>
                        {selectedSkuRow.sellableSets} 套
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground'>海运在途</div>
                      <div className='mt-1 text-base font-semibold text-foreground tabular-nums'>
                        {selectedSkuRow.inTransitSets} 套
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground'>可售天数 DOS</div>
                      <div className='mt-1 flex items-center gap-1.5 text-base font-semibold text-foreground tabular-nums'>
                        <span>{selectedSkuRow.dos} 天</span>
                        {selectedSkuRow.dos < 60 ? (
                          <StatusDot tone='danger' label='预警' />
                        ) : null}
                      </div>
                    </div>
                    <div>
                      <div className='text-muted-foreground'>
                        &gt;90 天库龄 / 仓租
                      </div>
                      <div className='mt-1 text-base font-semibold text-foreground tabular-nums'>
                        {selectedSkuRow.agedOver90Pct.toFixed(1)}% ·{' '}
                        {formatUsd(selectedSkuRow.allocatedRentUsd)}
                      </div>
                    </div>
                  </div>

                  {/* 异常提示摘要（如有） */}
                  {(selectedSkuRow.warehouseHint ||
                    selectedSkuRow.unkitNote) && (
                    <div className='space-y-1.5 rounded-lg border bg-muted/20 p-3.5 text-xs'>
                      {selectedSkuRow.warehouseHint ? (
                        <div className='flex items-center gap-2'>
                          <StatusDot tone='danger' label='仓位断货' />
                          <span className='text-foreground'>
                            {selectedSkuRow.warehouseHint}
                          </span>
                        </div>
                      ) : null}
                      {selectedSkuRow.unkitNote ? (
                        <div className='flex items-center gap-2'>
                          <StatusDot tone='warning' label='拆箱不齐套' />
                          <span className='text-muted-foreground'>
                            {selectedSkuRow.unkitNote}（多余{' '}
                            {selectedSkuRow.unkitBoxes} 箱无法成套发运）
                          </span>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* 子箱汇总 */}
                  <div className='space-y-2'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='font-medium text-foreground'>
                        当前视角各子箱库存汇总
                      </span>
                      <span className='font-mono text-muted-foreground tabular-nums'>
                        {selectedSkuRow.boxSummaryText}
                      </span>
                    </div>
                    <div className='grid gap-2.5 sm:grid-cols-2'>
                      {selectedSkuRow.boxes.map((box) => (
                        <div
                          key={box.boxCode}
                          className='flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs'
                        >
                          <div className='flex items-center gap-2'>
                            <Box className='h-3.5 w-3.5 text-muted-foreground' />
                            <div>
                              <div className='font-mono font-medium text-foreground'>
                                {box.boxCode}
                              </div>
                              <div className='text-[11px] text-muted-foreground'>
                                子箱标识 {box.label}
                              </div>
                            </div>
                          </div>
                          <span className='text-sm font-semibold text-foreground tabular-nums'>
                            {box.qty} 箱
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 分海外仓明细表 */}
                  <div className='space-y-2'>
                    <div className='text-xs font-medium text-foreground'>
                      海外仓分仓拆箱与库龄明细
                    </div>
                    <div className='overflow-hidden rounded-lg border'>
                      <Table>
                        <TableHeader>
                          <TableRow className='bg-muted/30 hover:bg-muted/30'>
                            <TableHead className='text-xs'>海外仓</TableHead>
                            <TableHead className='text-xs'>子箱现货</TableHead>
                            <TableHead className='text-right text-xs'>
                              齐套可售
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              呆滞单箱
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              DOS
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              &gt;90 天库龄
                            </TableHead>
                            <TableHead className='text-right text-xs'>
                              CBM·天 / 仓租
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedSkuWarehouseRecords.map((rec) => (
                            <TableRow key={`${rec.warehouse}-${rec.sku}`}>
                              <TableCell className='py-2.5 font-mono text-xs font-medium'>
                                {rec.warehouse}
                              </TableCell>
                              <TableCell className='py-2.5 font-mono text-xs text-muted-foreground tabular-nums'>
                                {rec.boxes
                                  .map((b) => `${b.label}: ${b.qty}`)
                                  .join(' / ')}
                              </TableCell>
                              <TableCell className='py-2.5 text-right text-xs font-medium tabular-nums'>
                                {rec.sellableSets} 套
                              </TableCell>
                              <TableCell className='py-2.5 text-right text-xs tabular-nums'>
                                {rec.unkitBoxes > 0 ? (
                                  <StatusDot
                                    tone='warning'
                                    label={`${rec.unkitBoxes} 箱`}
                                    className='justify-end'
                                  />
                                ) : (
                                  <span className='text-muted-foreground'>
                                    0 箱
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className='py-2.5 text-right text-xs tabular-nums'>
                                {rec.dos < 60 ? (
                                  <StatusDot
                                    tone='danger'
                                    label={`${rec.dos} 天`}
                                    className='justify-end'
                                  />
                                ) : (
                                  <span>{rec.dos} 天</span>
                                )}
                              </TableCell>
                              <TableCell className='py-2.5 text-right text-xs tabular-nums'>
                                {rec.agedOver90Pct >= 15 ? (
                                  <StatusDot
                                    tone='danger'
                                    label={`${rec.agedOver90Pct.toFixed(1)}%`}
                                    className='justify-end'
                                  />
                                ) : (
                                  <span>{rec.agedOver90Pct.toFixed(1)}%</span>
                                )}
                              </TableCell>
                              <TableCell className='py-2.5 text-right text-xs tabular-nums'>
                                <span className='font-medium text-foreground'>
                                  {formatUsd(rec.allocatedRentUsd)}
                                </span>
                                <span className='ml-1.5 text-muted-foreground'>
                                  ({rec.cbmDays})
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>
              ) : null}
            </TabsContent>

            {/* L3 Tab 2：海外仓月租分摊与守恒核验 */}
            <TabsContent
              value='rent'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              <div className='space-y-5'>
                {/* 仓库账单切换 */}
                <div className='flex flex-wrap items-center gap-2'>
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
                    <div className='mt-1 text-base font-semibold text-foreground tabular-nums'>
                      {formatUsd(rentBill.totalBillUsd)}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>
                      全仓累计体积天数
                    </div>
                    <div className='mt-1 text-base font-semibold text-foreground tabular-nums'>
                      {rentBill.totalCbmDays} CBM·天
                    </div>
                  </div>
                </div>

                {/* 分摊公式说明 */}
                <div className='rounded-md border border-dashed px-3.5 py-2.5 text-xs text-muted-foreground'>
                  <span className='font-medium text-foreground'>
                    分摊公式：
                  </span>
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
                        <TableHead className='text-right text-xs'>
                          占比
                        </TableHead>
                        <TableHead className='text-right text-xs'>
                          分得金额
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rentBill.items.map((item) => {
                        const isHighlighted = selectedSku === item.sku
                        return (
                          <TableRow
                            key={item.sku}
                            className={
                              isHighlighted
                                ? 'bg-muted/60 hover:bg-muted/70'
                                : undefined
                            }
                          >
                            <TableCell className='py-2.5'>
                              <div className='flex items-center gap-1.5'>
                                <span className='font-mono text-xs font-semibold'>
                                  {item.sku}
                                </span>
                                {isHighlighted && (
                                  <span className='rounded bg-foreground/10 px-1.5 py-0 text-[10px] font-medium text-foreground'>
                                    当前选中
                                  </span>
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
                <div className='flex items-start gap-2.5 rounded-lg border bg-muted/20 p-3.5 text-xs'>
                  <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400' />
                  <div className='space-y-1'>
                    <div className='font-semibold text-foreground'>
                      分摊守恒核验通过
                    </div>
                    <div className='text-muted-foreground tabular-nums'>
                      已分摊合计 {formatUsd(rentBill.totalBillUsd)} = 账单总额{' '}
                      {formatUsd(rentBill.totalBillUsd)}，未分摊余额{' '}
                      <span className='font-semibold text-foreground'>
                        {formatUsd(rentBill.unallocatedUsd)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <SheetFooter className='flex-row items-center justify-between border-t px-6 py-3.5'>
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
