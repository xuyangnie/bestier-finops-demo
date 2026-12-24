import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Box,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Layers,
  Package,
  Receipt,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  type ChannelMode,
  type Currency,
  DRILLDOWN_CASES,
  type SkuProfitRow,
  formatMoney,
} from './data'

interface DrilldownSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedRow: SkuProfitRow | null
  initialCaseId: string
  currency: Currency
}

const CHANNEL_BADGE_STYLE: Record<ChannelMode, string> = {
  '3P': 'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-400',
  DSV: 'bg-purple-500/10 text-purple-700 border-purple-500/20 dark:text-purple-400',
  DI: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400',
  DTC: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400',
}

const CASE_SWITCHER_LIST = [
  { id: 'AMZ-202601-8801', label: '3P 拆箱补发', shortId: 'AMZ-202601-8801' },
  { id: 'WFR-202602-3319', label: 'DSV 破损索赔', shortId: 'WFR-202602-3319' },
  { id: 'WMT-DI-202602-007', label: 'DI 整柜直采', shortId: 'WMT-DI-202602-007' },
]

export function DrilldownSheet({
  open,
  onOpenChange,
  selectedRow,
  initialCaseId,
  currency,
}: DrilldownSheetProps) {
  const [activeCaseId, setActiveCaseId] = useState<string>(initialCaseId)
  const [activeTab, setActiveTab] = useState<string>('order')

  useEffect(() => {
    if (open) {
      setActiveCaseId(initialCaseId)
      setActiveTab('order')
    }
  }, [open, initialCaseId])

  const auditCase =
    DRILLDOWN_CASES[activeCaseId] ?? DRILLDOWN_CASES['AMZ-202601-8801']
  const moneyDecimals = auditCase.channelMode === 'DSV' ? 2 : 0

  const handleCopyId = (id: string) => {
    navigator.clipboard?.writeText(id)
    toast.success(`已复制单据编号：${id}`)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl lg:max-w-3xl'
      >
        {/* 抽屉顶部标题区 */}
        <SheetHeader className='border-b bg-muted/30 px-6 py-4'>
          <div className='flex flex-wrap items-center gap-2 pr-8'>
            <Badge
              variant='outline'
              className={CHANNEL_BADGE_STYLE[auditCase.channelMode]}
            >
              {auditCase.channelMode}
            </Badge>
            <SheetTitle className='text-lg font-semibold tracking-tight'>
              单据穿透查账 · {auditCase.caseId}
            </SheetTitle>
            <Button
              variant='ghost'
              size='sm'
              className='h-6 px-2 text-xs text-muted-foreground'
              onClick={() => handleCopyId(auditCase.caseId)}
            >
              <Copy className='mr-1 h-3 w-3' />
              复制单号
            </Button>
          </div>
          <SheetDescription className='text-xs'>
            {auditCase.title} · {auditCase.channelSite} · 下单日{' '}
            <span className='tabular-nums'>{auditCase.orderDate}</span>
            {selectedRow && (
              <span className='ml-2 text-foreground/80'>
                （入口行：{selectedRow.sku} / {selectedRow.channelSite}）
              </span>
            )}
          </SheetDescription>

          {/* 快捷切换三大典型渠道穿透案例 */}
          <div className='mt-2 flex flex-wrap items-center gap-1.5 pt-1'>
            <span className='mr-1 text-xs text-muted-foreground'>
              切换穿透案例：
            </span>
            {CASE_SWITCHER_LIST.map((item) => {
              const isActive = item.id === auditCase.caseId
              return (
                <Button
                  key={item.id}
                  type='button'
                  size='sm'
                  variant={isActive ? 'default' : 'outline'}
                  className='h-7 px-2.5 text-xs'
                  onClick={() => setActiveCaseId(item.id)}
                >
                  {item.label}
                  <span className='ml-1.5 font-mono text-[11px] opacity-80'>
                    {item.shortId}
                  </span>
                </Button>
              )
            })}
          </div>
        </SheetHeader>

        {/* 中部可滚动正文 */}
        <ScrollArea className='flex-1 px-6 py-5'>
          <div className='space-y-5 pb-6'>
            {/* 显眼提示卡片：防重复计数校验通过 */}
            <Alert className='border-emerald-500/40 bg-emerald-500/5'>
              <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <AlertTitle className='flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400'>
                  防重复计数校验通过（Anti-Duplication PASS）
                  <Badge
                    variant='outline'
                    className='border-emerald-500/40 bg-emerald-500/10 font-mono text-[11px] text-emerald-700 dark:text-emerald-400'
                  >
                    聚合粒度 {auditCase.dedupCheck.grain}
                  </Badge>
                </AlertTitle>
              </div>
              <AlertDescription className='mt-1.5 space-y-2 text-xs text-foreground/85'>
                <p>{auditCase.dedupCheck.explanation}</p>
                {auditCase.dedupCheck.packageMultiplier > 1 && (
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-emerald-500/20 bg-background/80 px-3 py-2'>
                    <div className='flex items-center gap-1.5 text-rose-600 dark:text-rose-400'>
                      <span className='text-muted-foreground'>
                        仅按 order_id 关联 {auditCase.dedupCheck.packageMultiplier}{' '}
                        个正常箱：
                      </span>
                      <span className='font-semibold line-through tabular-nums'>
                        {formatMoney(
                          auditCase.dedupCheck.naiveJoinSales,
                          currency,
                          { decimals: moneyDecimals }
                        )}
                      </span>
                    </div>
                    {auditCase.dedupCheck.skuJoinNaiveSales !== undefined && (
                      <>
                        <ArrowRight className='h-3.5 w-3.5 text-muted-foreground' />
                        <div className='flex items-center gap-1.5 text-amber-600 dark:text-amber-400'>
                          <span className='text-muted-foreground'>
                            按 (order_id, sku) 直接关联正常箱：
                          </span>
                          <span className='font-semibold line-through tabular-nums'>
                            {formatMoney(
                              auditCase.dedupCheck.skuJoinNaiveSales,
                              currency,
                              { decimals: moneyDecimals }
                            )}
                          </span>
                        </div>
                      </>
                    )}
                    <ArrowRight className='h-3.5 w-3.5 text-muted-foreground' />
                    <div className='flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400'>
                      <span className='text-muted-foreground'>
                        先按 (order_id, sku) 预聚合锁定：
                      </span>
                      <span className='font-bold tabular-nums'>
                        {formatMoney(
                          auditCase.dedupCheck.accurateSales,
                          currency,
                          { decimals: moneyDecimals }
                        )}
                      </span>
                      {auditCase.packages.some(
                        (p) => p.packageType === 'replacement'
                      ) && (
                        <span className='text-[11px] text-emerald-700/80 dark:text-emerald-400/80'>
                          （补发箱加入后收入不变）
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </AlertDescription>
            </Alert>

            {/* 4 层单据链路可视化摘要 */}
            <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
              <button
                type='button'
                onClick={() => setActiveTab('order')}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  activeTab === 'order'
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
              >
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>1. 订单明细</span>
                  <FileSpreadsheet className='h-3.5 w-3.5' />
                </div>
                <div className='mt-1 font-mono text-[11px] text-muted-foreground'>
                  dwd_order_item
                </div>
                <div className='mt-1.5 text-sm font-semibold tabular-nums'>
                  {formatMoney(
                    auditCase.reconciliationSummary.orderNetSales,
                    currency,
                    { decimals: moneyDecimals }
                  )}
                </div>
                {auditCase.reconciliationSummary.cumulativeNetSales !==
                  undefined && (
                  <div className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                    累计净销{' '}
                    {formatMoney(
                      auditCase.reconciliationSummary.cumulativeNetSales,
                      currency,
                      { decimals: moneyDecimals }
                    )}
                  </div>
                )}
              </button>

              <button
                type='button'
                onClick={() => setActiveTab('package')}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  activeTab === 'package'
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
              >
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>2. 拆箱/补发</span>
                  <Package className='h-3.5 w-3.5' />
                </div>
                <div className='mt-1 font-mono text-[11px] text-muted-foreground'>
                  dwd_shipment_package
                </div>
                <div className='mt-1.5 text-sm font-semibold tabular-nums'>
                  {auditCase.packages.length} 个包裹
                </div>
              </button>

              <button
                type='button'
                onClick={() => setActiveTab('refund')}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  activeTab === 'refund'
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
              >
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>3. 部分退款</span>
                  <RotateCcw className='h-3.5 w-3.5' />
                </div>
                <div className='mt-1 font-mono text-[11px] text-muted-foreground'>
                  dwd_refund
                </div>
                <div
                  className={`mt-1.5 text-sm font-semibold tabular-nums ${
                    auditCase.reconciliationSummary.totalRefunds < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {auditCase.reconciliationSummary.totalRefunds === 0
                    ? '无退款'
                    : formatMoney(
                        auditCase.reconciliationSummary.totalRefunds,
                        currency,
                        { decimals: moneyDecimals }
                      )}
                </div>
              </button>

              <button
                type='button'
                onClick={() => setActiveTab('settlement')}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  activeTab === 'settlement'
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
              >
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>4. 跨月结算</span>
                  <Receipt className='h-3.5 w-3.5' />
                </div>
                <div className='mt-1 font-mono text-[11px] text-muted-foreground'>
                  dwd_settlement_line
                </div>
                <div className='mt-1.5 text-sm font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                  {formatMoney(
                    auditCase.reconciliationSummary.netCashSettled,
                    currency,
                    { decimals: moneyDecimals }
                  )}
                </div>
                {auditCase.reconciliationSummary.expectedReceivable !==
                  undefined && (
                  <div className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                    预期应收{' '}
                    {formatMoney(
                      auditCase.reconciliationSummary.expectedReceivable,
                      currency,
                      { decimals: moneyDecimals }
                    )}
                  </div>
                )}
              </button>
            </div>

            {/* 4 层 DWD 单据明细 Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className='grid w-full grid-cols-4'>
                <TabsTrigger value='order' className='text-xs'>
                  订单明细 ({auditCase.orderItems.length})
                </TabsTrigger>
                <TabsTrigger value='package' className='text-xs'>
                  拆箱与补发 ({auditCase.packages.length})
                </TabsTrigger>
                <TabsTrigger value='refund' className='text-xs'>
                  退款/索赔 ({auditCase.refunds.length})
                </TabsTrigger>
                <TabsTrigger value='settlement' className='text-xs'>
                  结算流水 ({auditCase.settlements.length})
                </TabsTrigger>
              </TabsList>

              {/* Tab 1: dwd_order_item */}
              <TabsContent value='order' className='mt-4 space-y-3'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2 text-sm font-medium'>
                    <Layers className='h-4 w-4 text-primary' />
                    <span>订单商品明细表（dwd_order_item）</span>
                  </div>
                  {auditCase.orderItems.reduce(
                    (sum, i) => sum + i.salesTaxExcluded,
                    0
                  ) > 0 && (
                    <Badge
                      variant='outline'
                      className='border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-400'
                    >
                      已剔除价外销售税{' '}
                      <span className='ml-1 font-semibold tabular-nums'>
                        {formatMoney(
                          auditCase.orderItems.reduce(
                            (sum, i) => sum + i.salesTaxExcluded,
                            0
                          ),
                          currency
                        )}
                      </span>
                    </Badge>
                  )}
                </div>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>内部 SKU</TableHead>
                        <TableHead>商品与拆箱属性</TableHead>
                        <TableHead className='text-right'>数量</TableHead>
                        <TableHead className='text-right'>净销售额</TableHead>
                        <TableHead className='text-right'>价外税(剔除)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditCase.orderItems.map((item) => (
                        <TableRow key={item.lineId}>
                          <TableCell className='font-mono text-xs font-medium'>
                            {item.sku}
                          </TableCell>
                          <TableCell>
                            <div className='text-xs font-medium'>
                              {item.productName}
                            </div>
                            <div className='text-[11px] text-muted-foreground'>
                              {item.bomNote}
                            </div>
                          </TableCell>
                          <TableCell className='text-right text-xs tabular-nums'>
                            {item.qty}
                          </TableCell>
                          <TableCell className='text-right text-xs font-semibold tabular-nums'>
                            {formatMoney(item.netSales, currency, {
                              decimals: moneyDecimals,
                            })}
                          </TableCell>
                          <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                            {item.salesTaxExcluded > 0 ? (
                              <span className='line-through'>
                                {formatMoney(item.salesTaxExcluded, currency)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {auditCase.reconciliationSummary.cumulativeNetSalesNote && (
                  <div className='rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground'>
                    <span className='font-medium text-foreground'>
                      跨月销售调整口径：
                    </span>
                    {auditCase.reconciliationSummary.cumulativeNetSalesNote}
                  </div>
                )}
              </TabsContent>

              {/* Tab 2: dwd_shipment_package */}
              <TabsContent value='package' className='mt-4 space-y-3'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2 text-sm font-medium'>
                    <Box className='h-4 w-4 text-primary' />
                    <span>拆箱与补发包裹表（dwd_shipment_package）</span>
                  </div>
                  <span className='text-xs text-muted-foreground'>
                    一对多拆箱履约明细
                  </span>
                </div>

                <div className='space-y-2.5'>
                  {auditCase.packages.map((pkg) => {
                    const isReplacement = pkg.packageType === 'replacement'
                    const isFob = pkg.packageType === 'fob_container'
                    return (
                      <Card
                        key={pkg.packageId}
                        className={
                          isReplacement
                            ? 'border-rose-500/50 bg-rose-500/5'
                            : 'border-border'
                        }
                      >
                        <CardContent className='p-3.5'>
                          <div className='flex flex-wrap items-start justify-between gap-2'>
                            <div className='space-y-1'>
                              <div className='flex flex-wrap items-center gap-2'>
                                <span className='font-mono text-xs font-semibold'>
                                  {pkg.packageId}
                                </span>
                                <Badge variant='secondary' className='text-[11px]'>
                                  {pkg.boxCode}
                                </Badge>
                                {isReplacement ? (
                                  <Badge className='bg-rose-600 text-[11px] text-white hover:bg-rose-600'>
                                    售后免费补发 · 0 收入但计入售后成本
                                  </Badge>
                                ) : isFob ? (
                                  <Badge
                                    variant='outline'
                                    className='border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-400'
                                  >
                                    FOB 整柜提单 · 尾程 $0 / B2B直采
                                  </Badge>
                                ) : (
                                  <Badge variant='outline' className='text-[11px]'>
                                    正常拆箱履约
                                  </Badge>
                                )}
                              </div>
                              <p className='text-xs text-muted-foreground'>
                                归属 SKU：
                                <span className='font-mono text-foreground'>
                                  {pkg.sku}
                                </span>{' '}
                                · 发货日{' '}
                                <span className='tabular-nums'>
                                  {pkg.shipDate}
                                </span>{' '}
                                · {pkg.carrier}
                              </p>
                              <p
                                className={`text-xs ${
                                  isReplacement
                                    ? 'font-medium text-rose-700 dark:text-rose-400'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {pkg.note}
                              </p>
                            </div>

                            <div className='text-right'>
                              <div className='text-[11px] text-muted-foreground'>
                                尾程运费
                              </div>
                              <div
                                className={`text-sm font-semibold tabular-nums ${
                                  isReplacement
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : ''
                                }`}
                              >
                                {isFob
                                  ? '$0 / B2B直采'
                                  : formatMoney(pkg.shippingCost, currency)}
                              </div>
                              {pkg.partsCost > 0 && (
                                <div className='mt-0.5 text-xs font-medium text-rose-600 tabular-nums dark:text-rose-400'>
                                  + 配件成本 {formatMoney(pkg.partsCost, currency)}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </TabsContent>

              {/* Tab 3: dwd_refund */}
              <TabsContent value='refund' className='mt-4 space-y-3'>
                <div className='flex items-center gap-2 text-sm font-medium'>
                  <RotateCcw className='h-4 w-4 text-primary' />
                  <span>退款与索赔明细表（dwd_refund）</span>
                </div>

                {auditCase.refunds.length === 0 ? (
                  <Card>
                    <CardContent className='flex items-center gap-3 p-4 text-sm text-muted-foreground'>
                      <CheckCircle2 className='h-5 w-5 text-emerald-600' />
                      <div>
                        <div className='font-medium text-foreground'>
                          本单无零散退款记录
                        </div>
                        <div className='text-xs'>
                          DI 整柜直采采用年度固定质量备品折让（1%），无 C 端退货与单笔部分退款。
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className='space-y-2.5'>
                    {auditCase.refunds.map((ref) => (
                      <Card
                        key={ref.refundId}
                        className={
                          ref.status === 'pending_dispute'
                            ? 'border-amber-500/50 bg-amber-500/5'
                            : 'border-rose-500/40 bg-rose-500/5'
                        }
                      >
                        <CardContent className='p-4'>
                          <div className='flex flex-wrap items-start justify-between gap-3'>
                            <div className='space-y-1.5'>
                              <div className='flex flex-wrap items-center gap-2'>
                                <span className='font-mono text-xs font-semibold'>
                                  {ref.refundId}
                                </span>
                                <Badge
                                  variant='outline'
                                  className={
                                    ref.status === 'pending_dispute'
                                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                      : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                  }
                                >
                                  {ref.refundType}
                                </Badge>
                                <Badge variant='secondary' className='text-[11px]'>
                                  退货入库数量：{ref.returnQty}
                                </Badge>
                              </div>
                              <p className='text-xs text-muted-foreground'>
                                关联 SKU：
                                <span className='font-mono text-foreground'>
                                  {ref.sku}
                                </span>{' '}
                                · 发生日期{' '}
                                <span className='tabular-nums'>
                                  {ref.refundDate}
                                </span>
                              </p>
                              <p className='text-xs text-foreground/90'>
                                {ref.reason}
                              </p>
                            </div>
                            <div className='text-right'>
                              <div className='text-[11px] text-muted-foreground'>
                                退款/扣款金额
                              </div>
                              <div className='text-base font-bold text-rose-600 tabular-nums dark:text-rose-400'>
                                {formatMoney(ref.refundAmount, currency, {
                                  decimals: moneyDecimals,
                                })}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Tab 4: dwd_settlement_line */}
              <TabsContent value='settlement' className='mt-4 space-y-3'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2 text-sm font-medium'>
                    <Receipt className='h-4 w-4 text-primary' />
                    <span>平台跨月结算单（dwd_settlement_line）</span>
                  </div>
                  <Badge variant='outline' className='font-mono text-xs'>
                    {auditCase.settlements[0]?.settlementId}
                  </Badge>
                </div>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>结算科目</TableHead>
                        <TableHead>账期 / 跨月说明</TableHead>
                        <TableHead>打款日</TableHead>
                        <TableHead className='text-right'>结算金额</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditCase.settlements.map((line, idx) => (
                        <TableRow key={`${line.settlementId}-${idx}`}>
                          <TableCell>
                            <div className='text-xs font-medium'>
                              {line.entryType}
                            </div>
                            <div className='text-[11px] text-muted-foreground'>
                              {line.timingNote}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant='outline'
                              className='text-[11px] font-normal'
                            >
                              {line.accountingPeriod}
                            </Badge>
                          </TableCell>
                          <TableCell className='text-xs text-muted-foreground tabular-nums'>
                            {line.payoutDate}
                          </TableCell>
                          <TableCell
                            className={`text-right text-xs font-semibold tabular-nums ${
                              line.amount >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatMoney(line.amount, currency, {
                              signed: true,
                              decimals:
                                moneyDecimals > 0
                                  ? moneyDecimals
                                  : Number.isInteger(line.amount)
                                    ? 0
                                    : 2,
                            })}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            </Tabs>

            <Separator />

            {/* 底部单据口径核对总结 */}
            <div className='rounded-lg border bg-muted/40 p-4'>
              <div className='flex items-center gap-2 text-xs font-semibold text-foreground'>
                <AlertTriangle className='h-3.5 w-3.5 text-amber-600' />
                <span>业财对账闭环摘要</span>
              </div>
              <p className='mt-1.5 text-xs leading-relaxed text-muted-foreground'>
                {auditCase.reconciliationSummary.note}
              </p>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
