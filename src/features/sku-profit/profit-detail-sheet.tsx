import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronRight,
  FileSearch,
  GitCompareArrows,
  Info,
  Layers,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  type ChannelMode,
  type ComputedSkuProfitRow,
  type Currency,
  DEFAULT_PERIOD,
  buildProfitBreakdown,
  formatMoney,
} from './data'

const CHANNEL_BADGE_CLASS: Record<ChannelMode, string> = {
  '3P': 'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-400',
  DSV: 'bg-purple-500/10 text-purple-700 border-purple-500/20 dark:text-purple-400',
  DI: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400',
  DTC: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400',
}

interface ProfitDetailSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: ComputedSkuProfitRow | null
  currency: Currency
  rentPublished: boolean
  onOpenOrderDrilldown: (caseId: string, focusSku: string) => void
  onGoToRentAllocation: () => void
  onOpenSameSkuCompare: (sku: string) => void
}

export function ProfitDetailSheet({
  open,
  onOpenChange,
  row,
  currency,
  rentPublished,
  onOpenOrderDrilldown,
  onGoToRentAllocation,
  onOpenSameSkuCompare,
}: ProfitDetailSheetProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>('warehouseRent')

  const components = useMemo(() => {
    if (!row) return []
    return buildProfitBreakdown(row, rentPublished)
  }, [row, rentPublished])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        {row && (
          <>
            <SheetHeader className='border-b px-6 py-4 pe-12'>
              <div className='flex flex-wrap items-center gap-2'>
                <Badge variant='outline' className='font-mono text-xs'>
                  {row.sku}
                </Badge>
                <Badge
                  variant='outline'
                  className={CHANNEL_BADGE_CLASS[row.channelMode]}
                >
                  {row.channelSite} · {row.channelMode}
                </Badge>
                <Badge variant='secondary' className='font-mono text-xs'>
                  {DEFAULT_PERIOD} · 当前已发布口径 ({row.versionTag})
                </Badge>
              </div>
              <SheetTitle className='mt-1 text-lg'>
                {row.productName} · 贡献利润构成与来源复算
              </SheetTitle>
              <SheetDescription className='text-xs'>
                销量 {row.unitsSold} 件 · {row.bomDetail} · 单件 {row.cbm} CBM ·
                点击任意构成行展开“真实样例行 + 模拟汇总行”或分摊依据
              </SheetDescription>
            </SheetHeader>

            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <div className='space-y-5'>
                {/* 顶部关键结论 */}
                <div className='grid gap-3 sm:grid-cols-4'>
                  <div className='rounded-lg border bg-muted/20 p-3.5'>
                    <div className='text-[11px] text-muted-foreground'>
                      净销售额
                    </div>
                    <div className='mt-1 font-mono text-base font-bold tabular-nums'>
                      {formatMoney(row.netSales, currency)}
                    </div>
                    <div className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                      单件{' '}
                      {formatMoney(row.netSales / row.unitsSold, currency, {
                        decimals: 2,
                      })}
                    </div>
                  </div>
                  <div className='rounded-lg border bg-muted/20 p-3.5'>
                    <div className='text-[11px] text-muted-foreground'>
                      贡献利润
                    </div>
                    <div
                      className={`mt-1 font-mono text-base font-bold tabular-nums ${
                        row.contributionProfit < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatMoney(row.contributionProfit, currency, {
                        signed: true,
                      })}
                    </div>
                    <div className='mt-0.5 text-[11px] text-muted-foreground'>
                      不含总部管理/融资/所得税
                    </div>
                  </div>
                  <div className='rounded-lg border bg-muted/20 p-3.5'>
                    <div className='text-[11px] text-muted-foreground'>
                      单件贡献
                    </div>
                    <div className='mt-1 font-mono text-base font-bold tabular-nums'>
                      {row.unitContribution !== null
                        ? formatMoney(row.unitContribution, currency, {
                            decimals: 2,
                          })
                        : '—'}
                    </div>
                    <div className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                      按 {row.unitsSold} 件净销量折算
                    </div>
                  </div>
                  <div className='rounded-lg border bg-muted/20 p-3.5'>
                    <div className='text-[11px] text-muted-foreground'>
                      贡献率
                    </div>
                    <div className='mt-1 font-mono text-base font-bold tabular-nums'>
                      {row.contributionMargin !== null
                        ? `${row.contributionMargin.toFixed(2)}%`
                        : '—'}
                    </div>
                    <div className='mt-0.5 text-[11px] text-muted-foreground'>
                      {row.statusLabel}
                    </div>
                  </div>
                </div>

                {/* 待分摊仓租提示条 */}
                {row.inRentBatchScope && !rentPublished && (
                  <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs'>
                    <div className='flex items-center gap-2 text-amber-800 dark:text-amber-200'>
                      <AlertTriangle className='h-4 w-4 shrink-0' />
                      <span>
                        该 SKU 尚有 2 月海外仓月租{' '}
                        <strong className='font-mono'>WH-US-202602-01</strong>{' '}
                        待分摊，当前海外仓租暂计 {formatMoney(0, currency)}。
                      </span>
                    </div>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-7 gap-1.5 border-amber-500/40 bg-background text-xs'
                      onClick={() => {
                        onOpenChange(false)
                        onGoToRentAllocation()
                      }}
                    >
                      <Calculator className='h-3.5 w-3.5' />
                      前往试算并发布
                    </Button>
                  </div>
                )}

                {/* 利润构成主表（金额、单件值、来源；点击展开明细） */}
                <div className='overflow-hidden rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow className='bg-muted/40'>
                        <TableHead className='pl-3 text-xs'>构成项目</TableHead>
                        <TableHead className='text-right text-xs'>
                          当期金额 ({currency})
                        </TableHead>
                        <TableHead className='text-right text-xs'>
                          单件值 ({currency})
                        </TableHead>
                        <TableHead className='pr-3 text-xs'>
                          来源与复算入口
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {components.map((comp) => {
                        const isExpanded = expandedKey === comp.key
                        return (
                          <>
                            <TableRow
                              key={comp.key}
                              className='cursor-pointer hover:bg-muted/40'
                              onClick={() =>
                                setExpandedKey(isExpanded ? null : comp.key)
                              }
                            >
                              <TableCell className='pl-3 text-xs font-medium'>
                                <span className='inline-flex items-center gap-1.5'>
                                  {isExpanded ? (
                                    <ChevronDown className='h-3.5 w-3.5 text-muted-foreground' />
                                  ) : (
                                    <ChevronRight className='h-3.5 w-3.5 text-muted-foreground' />
                                  )}
                                  {comp.label}
                                </span>
                              </TableCell>
                              <TableCell
                                className={`text-right font-mono text-xs font-semibold tabular-nums ${
                                  comp.signedAmountUsd > 0
                                    ? 'text-foreground'
                                    : comp.signedAmountUsd < 0
                                      ? 'text-muted-foreground'
                                      : 'text-muted-foreground/70'
                                }`}
                              >
                                {formatMoney(comp.signedAmountUsd, currency)}
                              </TableCell>
                              <TableCell className='text-right font-mono text-xs text-muted-foreground tabular-nums'>
                                {comp.unitValueUsd !== null
                                  ? formatMoney(comp.unitValueUsd, currency, {
                                      decimals: 2,
                                    })
                                  : '—'}
                              </TableCell>
                              <TableCell className='pr-3 text-xs text-muted-foreground'>
                                <div className='flex flex-wrap items-center justify-between gap-2'>
                                  <span>{comp.sourceSummary}</span>
                                  {comp.key === 'warehouseRent' &&
                                    row.inRentBatchScope && (
                                      <Button
                                        type='button'
                                        size='sm'
                                        variant='ghost'
                                        className='h-6 px-2 text-[11px] text-primary'
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          onOpenChange(false)
                                          onGoToRentAllocation()
                                        }}
                                      >
                                        {rentPublished ? '点击复算' : '前往分摊'}
                                        <ArrowRight className='ml-1 h-3 w-3' />
                                      </Button>
                                    )}
                                </div>
                              </TableCell>
                            </TableRow>

                            {/* 展开的明细行（严守真实样例行 + 模拟汇总行规则） */}
                            {isExpanded && (
                              <TableRow
                                key={`${comp.key}-detail`}
                                className='bg-muted/20 hover:bg-muted/20'
                              >
                                <TableCell colSpan={4} className='px-6 py-3'>
                                  <div className='space-y-2'>
                                    {comp.breakdownRows.map((sub, idx) => (
                                      <div
                                        key={`${comp.key}-sub-${idx}`}
                                        className='flex flex-wrap items-start justify-between gap-3 rounded-md border bg-background px-3 py-2 text-xs'
                                      >
                                        <div className='space-y-1'>
                                          <div className='flex flex-wrap items-center gap-1.5'>
                                            <Badge
                                              variant='outline'
                                              className={
                                                sub.tag === '真实样例行'
                                                  ? 'border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-300'
                                                  : sub.tag === '分摊结果'
                                                    ? 'border-purple-500/30 bg-purple-500/10 text-[10px] text-purple-700 dark:text-purple-300'
                                                    : 'text-[10px] text-muted-foreground'
                                              }
                                            >
                                              {sub.tag}
                                            </Badge>
                                            <span className='font-medium'>
                                              {sub.label}
                                            </span>
                                            {sub.refId &&
                                              comp.relatedCaseId &&
                                              sub.tag === '真实样例行' && (
                                                <Button
                                                  type='button'
                                                  size='sm'
                                                  variant='link'
                                                  className='h-auto p-0 font-mono text-xs'
                                                  onClick={() =>
                                                    onOpenOrderDrilldown(
                                                      comp.relatedCaseId!,
                                                      row.sku
                                                    )
                                                  }
                                                >
                                                  查看原单 {sub.refId}
                                                </Button>
                                              )}
                                          </div>
                                          <p className='text-[11px] text-muted-foreground'>
                                            {sub.note}
                                          </p>
                                        </div>
                                        <div className='font-mono font-semibold tabular-nums'>
                                          {formatMoney(sub.amountUsd, currency)}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </>
                        )
                      })}
                    </TableBody>
                    <TableFooter>
                      <TableRow className='bg-muted/40'>
                        <TableCell className='pl-3 text-xs font-bold'>
                          贡献利润合计
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono text-xs font-bold tabular-nums ${
                            row.contributionProfit < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {formatMoney(row.contributionProfit, currency, {
                            signed: true,
                          })}
                        </TableCell>
                        <TableCell className='text-right font-mono text-xs font-bold tabular-nums'>
                          {row.unitContribution !== null
                            ? formatMoney(row.unitContribution, currency, {
                                decimals: 2,
                              })
                            : '—'}
                        </TableCell>
                        <TableCell className='pr-3 text-xs text-muted-foreground tabular-nums'>
                          贡献率{' '}
                          <strong>
                            {row.contributionMargin !== null
                              ? `${row.contributionMargin.toFixed(2)}%`
                              : '—'}
                          </strong>{' '}
                          （由上述明细实时聚合）
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>

                {/* 未提供明细说明 */}
                {!row.drilldownCaseId && (
                  <div className='flex items-start gap-2 rounded-md border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground'>
                    <Info className='mt-0.5 h-4 w-4 shrink-0' />
                    <span>
                      本行属于月度聚合样本（样例仅有汇总，未展开逐笔订单原件）。如需演示订单级拆箱/补发/跨月退款复算，可查看{' '}
                      <strong className='font-mono text-foreground'>
                        BS-DESK-001 · Amazon US
                      </strong>
                      、
                      <strong className='font-mono text-foreground'>
                        BS-TV-003 · Wayfair US
                      </strong>{' '}
                      或{' '}
                      <strong className='font-mono text-foreground'>
                        BS-SHELF-004 · Walmart DI
                      </strong>
                      。
                    </span>
                  </div>
                )}
              </div>
            </div>

            <SheetFooter className='border-t px-6 py-4'>
              <div className='flex w-full flex-wrap items-center justify-between gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => onOpenChange(false)}
                >
                  关闭
                </Button>
                <div className='flex flex-wrap items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    className='gap-1.5'
                    onClick={() => {
                      onOpenChange(false)
                      onOpenSameSkuCompare(row.sku)
                    }}
                  >
                    <GitCompareArrows className='h-4 w-4' />
                    同款渠道对比
                  </Button>
                  {row.drilldownCaseId && (
                    <Button
                      type='button'
                      className='gap-1.5'
                      onClick={() =>
                        onOpenOrderDrilldown(row.drilldownCaseId!, row.sku)
                      }
                    >
                      <FileSearch className='h-4 w-4' />
                      穿透典型订单 ({row.drilldownCaseId})
                    </Button>
                  )}
                </div>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

// ==================== 同款多渠道对比 75% 宽抽屉 ====================

interface SameSkuCompareSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sku: string
  onSkuChange: (sku: string) => void
  allRows: ComputedSkuProfitRow[]
  currency: Currency
  rentPublished: boolean
  onGoToRentAllocation: () => void
}

const COMPARABLE_SKUS = [
  { sku: 'BS-DESK-001', label: 'BS-DESK-001 · Bestier 63" L 型电竞桌（3P vs DI）' },
  { sku: 'BS-CAB-002', label: 'BS-CAB-002 · Bestier 工业风储物边柜（3P vs DSV）' },
  { sku: 'BS-TV-003', label: 'BS-TV-003 · Bestier 70" LED 电视柜（3P vs DSV）' },
]

export function SameSkuCompareSheet({
  open,
  onOpenChange,
  sku,
  onSkuChange,
  allRows,
  currency,
  rentPublished,
  onGoToRentAllocation,
}: SameSkuCompareSheetProps) {
  const matchedRows = useMemo(
    () => allRows.filter((r) => r.sku === sku),
    [allRows, sku]
  )

  const desk3p = matchedRows.find((r) => r.id === 'row-desk-3p')
  const deskDi = matchedRows.find((r) => r.id === 'row-desk-di')
  const isDeskPair = Boolean(desk3p && deskDi)

  const unitDiffUsd =
    desk3p && deskDi && desk3p.unitContribution !== null && deskDi.unitContribution !== null
      ? deskDi.unitContribution - desk3p.unitContribution
      : null

  const metrics: {
    label: string
    getValue: (r: ComputedSkuProfitRow) => string
    highlight?: boolean
  }[] = [
    { label: '当期销量（件）', getValue: (r) => `${r.unitsSold}` },
    {
      label: '单件净销售',
      getValue: (r) =>
        formatMoney(r.netSales / r.unitsSold, currency, { decimals: 2 }),
    },
    {
      label: '单件采购成本',
      getValue: (r) =>
        formatMoney(-r.procurementCost / r.unitsSold, currency, { decimals: 2 }),
    },
    {
      label: '单件头程',
      getValue: (r) =>
        formatMoney(-r.firstMileFreight / r.unitsSold, currency, {
          decimals: 2,
        }),
    },
    {
      label: '单件平台费用/折让',
      getValue: (r) =>
        formatMoney(-r.commissionOrAllowance / r.unitsSold, currency, {
          decimals: 2,
        }),
    },
    {
      label: '单件海外仓租',
      getValue: (r) =>
        r.inRentBatchScope
          ? rentPublished
            ? formatMoney(-r.warehouseRent / r.unitsSold, currency, {
                decimals: 2,
              })
            : '待分摊'
          : '不适用 ($0.00)',
    },
    {
      label: '单件尾程',
      getValue: (r) =>
        r.channelMode === 'DI'
          ? '不适用 ($0.00)'
          : formatMoney(-r.lastMileFreight / r.unitsSold, currency, {
              decimals: 2,
            }),
    },
    {
      label: '单件广告',
      getValue: (r) =>
        r.channelMode === 'DI'
          ? '不适用 ($0.00)'
          : formatMoney(
              -(r.adAllocation + r.unmappedFixAllocation) / r.unitsSold,
              currency,
              { decimals: 2 }
            ),
    },
    {
      label: '单件售后',
      getValue: (r) =>
        formatMoney(-r.afterSalesCost / r.unitsSold, currency, { decimals: 2 }),
    },
    {
      label: '单件贡献利润',
      getValue: (r) =>
        r.unitContribution !== null
          ? formatMoney(r.unitContribution, currency, { decimals: 2 })
          : '—',
      highlight: true,
    },
    {
      label: '贡献率',
      getValue: (r) =>
        r.contributionMargin !== null
          ? `${r.contributionMargin.toFixed(2)}%`
          : '—',
      highlight: true,
    },
    {
      label: '总贡献利润',
      getValue: (r) => formatMoney(r.contributionProfit, currency, { signed: true }),
    },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant='secondary' className='text-xs'>
              同款多渠道横向对比
            </Badge>
            <Badge variant='outline' className='font-mono text-xs'>
              {DEFAULT_PERIOD} · {currency}
            </Badge>
          </div>
          <SheetTitle className='mt-1 text-lg'>
            同款商品跨渠道单件贡献对比
          </SheetTitle>
          <SheetDescription className='text-xs'>
            同款、同期间、同币种、同采购成本口径下的商品对外经营贡献对比（只改变查看范围，不改变分摊分母）
          </SheetDescription>

          <div className='mt-2 flex flex-wrap items-center gap-2 pt-1'>
            <span className='text-xs text-muted-foreground'>切换对比商品：</span>
            <Select value={sku} onValueChange={onSkuChange}>
              <SelectTrigger className='h-8 w-[340px] text-xs'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMPARABLE_SKUS.map((item) => (
                  <SelectItem key={item.sku} value={item.sku}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          <div className='space-y-4'>
            {/* 核心结论高亮卡（针对 BS-DESK-001 3P vs DI） */}
            {isDeskPair && unitDiffUsd !== null && (
              <div
                className={`rounded-lg border p-4 ${
                  rentPublished
                    ? 'border-blue-500/30 bg-blue-500/5'
                    : 'border-amber-500/40 bg-amber-500/10'
                }`}
              >
                <div className='flex flex-wrap items-start justify-between gap-3'>
                  <div className='space-y-1'>
                    <div className='flex items-center gap-2 text-sm font-semibold'>
                      <Layers className='h-4 w-4 text-primary' />
                      {rentPublished ? (
                        <span>
                          仓租计入后：Walmart DI 每件多贡献{' '}
                          <span className='font-mono text-base text-primary tabular-nums'>
                            {formatMoney(unitDiffUsd, currency, { decimals: 2 })}
                          </span>
                        </span>
                      ) : (
                        <span>
                          当前已计费用下：Walmart DI 每件多贡献{' '}
                          <span className='font-mono text-base text-amber-700 tabular-nums dark:text-amber-300'>
                            {formatMoney(unitDiffUsd, currency, { decimals: 2 })}
                          </span>
                          ，Amazon US 仍有仓租待计入
                        </span>
                      )}
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      {rentPublished
                        ? `Amazon US 单件贡献已由 ${formatMoney(26.4, currency, { decimals: 2 })} 降至 ${formatMoney(desk3p!.unitContribution!, currency, { decimals: 2 })}（含仓租 ${formatMoney(-1512, currency)}），Walmart DI 保持 ${formatMoney(28.65, currency, { decimals: 2 })}。`
                        : '2 月美国仓 A 专属区月租（WH-US-202602-01）尚未发布分摊；发布后 Amazon US 单件贡献将进一步下降，DI 整柜直发不受影响。'}
                    </p>
                    <p className='text-[11px] text-muted-foreground'>
                      决策边界提示：以上仅比较当期单件经营贡献，未纳入供货量上限、DI Net 60 账期资金占用及库存周转风险，不可据此直接将全部销量切至 DI。
                    </p>
                  </div>
                  {!rentPublished && (
                    <Button
                      type='button'
                      size='sm'
                      onClick={() => {
                        onOpenChange(false)
                        onGoToRentAllocation()
                      }}
                      className='shrink-0 gap-1.5 text-xs'
                    >
                      <Calculator className='h-3.5 w-3.5' />
                      去分摊仓租
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* 并排指标对比表 */}
            <div className='overflow-hidden rounded-md border'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/40'>
                    <TableHead className='pl-4 text-xs'>指标维度</TableHead>
                    {matchedRows.map((r) => (
                      <TableHead key={r.id} className='text-right text-xs'>
                        <div className='inline-flex items-center gap-1.5'>
                          <span>{r.channelSite}</span>
                          <Badge
                            variant='outline'
                            className={`h-5 px-1.5 text-[10px] ${CHANNEL_BADGE_CLASS[r.channelMode]}`}
                          >
                            {r.channelMode}
                          </Badge>
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {metrics.map((m) => (
                    <TableRow
                      key={m.label}
                      className={m.highlight ? 'bg-primary/5 font-semibold' : ''}
                    >
                      <TableCell className='pl-4 text-xs'>{m.label}</TableCell>
                      {matchedRows.map((r) => (
                        <TableCell
                          key={`${m.label}-${r.id}`}
                          className='text-right font-mono text-xs tabular-nums'
                        >
                          {m.getValue(r)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <SheetFooter className='border-t px-6 py-4'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
