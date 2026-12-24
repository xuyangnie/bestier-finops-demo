import { useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  History,
  Link2,
  MoreHorizontal,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { Switch } from '@/components/ui/switch'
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  type AllocationVersionRecord,
  type Currency,
  OTHER_PUBLISHED_BATCHES,
  type PublishedAllocationBatchSummary,
  RENT_BLOCKER_META,
  type RentBlockerScenario,
  UNMAPPED_EXPENSE_DEMO,
  WAREHOUSE_RENT_BATCH,
  formatMoney,
} from './data'

interface AllocationWorkbenchProps {
  currency: Currency
  rentPublished: boolean
  versionHistory: AllocationVersionRecord[]
  unmappedDemoEnabled: boolean
  unmappedResolved: boolean
  rentDrawerOpen: boolean
  onRentDrawerOpenChange: (open: boolean) => void
  onPublishRent: () => void
  onReturnToProfitTable: (highlightRowId: string) => void
  onToggleUnmappedDemo: (enabled: boolean) => void
  onResolveUnmapped: () => void
}

export function AllocationWorkbench({
  currency,
  rentPublished,
  versionHistory,
  unmappedDemoEnabled,
  unmappedResolved,
  rentDrawerOpen,
  onRentDrawerOpenChange,
  onPublishRent,
  onReturnToProfitTable,
  onToggleUnmappedDemo,
  onResolveUnmapped,
}: AllocationWorkbenchProps) {
  const [onlyDeskFilter, setOnlyDeskFilter] = useState(false)
  const [expandedBasisSku, setExpandedBasisSku] = useState<string | null>(
    'BS-DESK-001'
  )
  const [blockerScenario, setBlockerScenario] =
    useState<RentBlockerScenario>('none')
  const [selectedOtherBatch, setSelectedOtherBatch] =
    useState<PublishedAllocationBatchSummary | null>(null)
  const [unmappedDrawerOpen, setUnmappedDrawerOpen] = useState(false)

  // 列设置
  const [visibleCols, setVisibleCols] = useState({
    ruleCode: true,
    benefitScope: true,
    period: true,
  })

  const visibleRentLines = useMemo(() => {
    if (!onlyDeskFilter) return WAREHOUSE_RENT_BATCH.lines
    return WAREHOUSE_RENT_BATCH.lines.filter((l) => l.sku === 'BS-DESK-001')
  }, [onlyDeskFilter])

  const blockerMeta = RENT_BLOCKER_META[blockerScenario]
  const isBlocked = blockerScenario !== 'none'

  const handleConfirmPublish = () => {
    if (rentPublished) {
      toast.info('该仓租批次已发布，禁止重复扣费', {
        description: '当前版本已生效，如需重新计算请先重置演示状态或发起版本修订。',
      })
      return
    }
    if (isBlocked) {
      toast.error(`发布已阻断：${blockerMeta.reason}`, {
        description: `责任人：${blockerMeta.owner}`,
      })
      return
    }
    onPublishRent()
    toast.success('2 月海外仓月租分摊已发布（版本 v2）', {
      description: `BS-DESK-001 计入 ${formatMoney(1512, currency)}，BS-CAB-002 计入 ${formatMoney(792, currency)}，Walmart DI 不受影响。`,
    })
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className='flex flex-1 flex-col gap-5'>
        {/* 顶部精简工具条 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className={
                rentPublished
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              }
            >
              {rentPublished ? '待分摊批次 0' : '待分摊批次 1（WH-US-202602-01）'}
            </Badge>
            {unmappedDemoEnabled && !unmappedResolved && (
              <Badge
                variant='outline'
                className='border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              >
                未归属异常 1 笔（{formatMoney(UNMAPPED_EXPENSE_DEMO.amountUsd, currency)}）
              </Badge>
            )}
            <span className='text-xs text-muted-foreground'>
              费用分摊发布属管理分析口径，不自动生成 ERP 总账凭证
            </span>
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              size='sm'
              variant={unmappedDemoEnabled ? 'secondary' : 'outline'}
              className='h-8 gap-1.5 text-xs'
              onClick={() => {
                if (unmappedDemoEnabled) {
                  onToggleUnmappedDemo(false)
                  toast.info('已关闭未映射异常模拟')
                } else {
                  onToggleUnmappedDemo(true)
                  toast.warning('已注入 1 笔未映射商品推广费异常（USD 480）', {
                    description: '已进入未归属清单，未静默丢弃，也未转嫁给其他 SKU。',
                  })
                }
              }}
            >
              <AlertTriangle className='h-3.5 w-3.5' />
              {unmappedDemoEnabled ? '关闭未映射异常模拟' : '模拟未映射商品费用'}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='outline' size='sm' className='h-8 gap-1.5 text-xs'>
                  <MixerHorizontalIcon className='h-3.5 w-3.5' />
                  列设置
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-40'>
                <DropdownMenuLabel className='text-xs'>显示列</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={visibleCols.period}
                  onCheckedChange={(v) =>
                    setVisibleCols((p) => ({ ...p, period: Boolean(v) }))
                  }
                >
                  服务期
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={visibleCols.benefitScope}
                  onCheckedChange={(v) =>
                    setVisibleCols((p) => ({ ...p, benefitScope: Boolean(v) }))
                  }
                >
                  受益范围
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={visibleCols.ruleCode}
                  onCheckedChange={(v) =>
                    setVisibleCols((p) => ({ ...p, ruleCode: Boolean(v) }))
                  }
                >
                  分摊规则
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 分摊批次主表（原子单行） */}
        <div className='overflow-hidden rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='pl-4 text-xs'>账单号</TableHead>
                <TableHead className='text-xs'>费用类型</TableHead>
                {visibleCols.period && (
                  <TableHead className='text-xs'>服务期</TableHead>
                )}
                {visibleCols.benefitScope && (
                  <TableHead className='text-xs'>受益范围</TableHead>
                )}
                {visibleCols.ruleCode && (
                  <TableHead className='text-xs'>分摊规则</TableHead>
                )}
                <TableHead className='text-right text-xs'>账单金额</TableHead>
                <TableHead className='text-xs'>当前状态</TableHead>
                <TableHead className='w-[64px] pr-4 text-right text-xs'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* 核心演示行：WH-US-202602-01 */}
              <TableRow
                className={`cursor-pointer ${
                  !rentPublished
                    ? 'bg-amber-500/[0.04] hover:bg-amber-500/[0.08]'
                    : 'hover:bg-muted/40'
                }`}
                onClick={() => onRentDrawerOpenChange(true)}
              >
                <TableCell className='pl-4 font-mono text-xs font-semibold'>
                  {WAREHOUSE_RENT_BATCH.billNo}
                </TableCell>
                <TableCell className='text-xs font-medium'>
                  {WAREHOUSE_RENT_BATCH.feeType}
                </TableCell>
                {visibleCols.period && (
                  <TableCell className='text-xs tabular-nums text-muted-foreground'>
                    {WAREHOUSE_RENT_BATCH.period}
                  </TableCell>
                )}
                {visibleCols.benefitScope && (
                  <TableCell className='max-w-[260px] text-xs text-muted-foreground'>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className='block truncate'>
                          {WAREHOUSE_RENT_BATCH.benefitScope}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side='top' className='max-w-xs text-xs'>
                        {WAREHOUSE_RENT_BATCH.benefitScope}
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                )}
                {visibleCols.ruleCode && (
                  <TableCell className='font-mono text-xs text-muted-foreground'>
                    {WAREHOUSE_RENT_BATCH.ruleCode}
                  </TableCell>
                )}
                <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                  {formatMoney(WAREHOUSE_RENT_BATCH.billAmountUsd, currency)}
                </TableCell>
                <TableCell>
                  {rentPublished ? (
                    <Badge
                      variant='outline'
                      className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                    >
                      已发布 v2
                    </Badge>
                  ) : (
                    <Badge
                      variant='outline'
                      className='border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300'
                    >
                      待分摊
                    </Badge>
                  )}
                </TableCell>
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
                    <DropdownMenuContent align='end' className='w-44'>
                      <DropdownMenuItem
                        onClick={() => onRentDrawerOpenChange(true)}
                      >
                        {rentPublished ? (
                          <>
                            <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                            查看分摊结果
                          </>
                        ) : (
                          <>
                            <Calculator className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                            查看并试算
                          </>
                        )}
                      </DropdownMenuItem>
                      {rentPublished && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => onReturnToProfitTable('row-desk-3p')}
                          >
                            <ArrowRight className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                            返回利润表定位桌子
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>

              {/* 已发布的头程与品牌广告分摊批次 */}
              {OTHER_PUBLISHED_BATCHES.map((batch) => (
                <TableRow
                  key={batch.batchId}
                  className='cursor-pointer hover:bg-muted/40'
                  onClick={() => setSelectedOtherBatch(batch)}
                >
                  <TableCell className='pl-4 font-mono text-xs font-medium'>
                    {batch.billNo}
                  </TableCell>
                  <TableCell className='text-xs'>{batch.feeType}</TableCell>
                  {visibleCols.period && (
                    <TableCell className='text-xs tabular-nums text-muted-foreground'>
                      {batch.period}
                    </TableCell>
                  )}
                  {visibleCols.benefitScope && (
                    <TableCell className='max-w-[260px] text-xs text-muted-foreground'>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className='block truncate'>
                            {batch.benefitScope}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side='top' className='max-w-xs text-xs'>
                          {batch.benefitScope}
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                  )}
                  {visibleCols.ruleCode && (
                    <TableCell className='font-mono text-xs text-muted-foreground'>
                      {batch.ruleCode}
                    </TableCell>
                  )}
                  <TableCell className='text-right font-mono text-xs tabular-nums'>
                    {formatMoney(batch.billAmountUsd, currency)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant='outline'
                      className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                    >
                      已发布 v1
                    </Badge>
                  </TableCell>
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
                      <DropdownMenuContent align='end' className='w-44'>
                        <DropdownMenuItem
                          onClick={() => setSelectedOtherBatch(batch)}
                        >
                          <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          查看规则与来源
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* 未归属异常清单（模拟未映射商品费用闭环） */}
        {unmappedDemoEnabled && (
          <div
            className={`rounded-lg border p-4 ${
              unmappedResolved
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-rose-500/40 bg-rose-500/5'
            }`}
          >
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2'>
                {unmappedResolved ? (
                  <CheckCircle2 className='h-4 w-4 text-emerald-600' />
                ) : (
                  <ShieldAlert className='h-4 w-4 text-rose-600' />
                )}
                <span className='text-sm font-semibold'>
                  未归属异常清单（{unmappedResolved ? '已修复回补 · 未分配 $0' : '1 笔待修复映射'}）
                </span>
                <Badge variant='outline' className='font-mono text-xs'>
                  {UNMAPPED_EXPENSE_DEMO.billNo}
                </Badge>
              </div>
              <Button
                type='button'
                size='sm'
                variant={unmappedResolved ? 'outline' : 'default'}
                className='h-8 gap-1.5 text-xs'
                onClick={() => setUnmappedDrawerOpen(true)}
              >
                <Wrench className='h-3.5 w-3.5' />
                {unmappedResolved ? '查看回补记录' : '修正映射并回补'}
              </Button>
            </div>
            <div className='mt-3 overflow-hidden rounded-md border bg-background'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/40'>
                    <TableHead className='pl-3 text-xs'>原始店铺 SKU</TableHead>
                    <TableHead className='text-xs'>费用类型</TableHead>
                    <TableHead className='text-xs'>责任人</TableHead>
                    <TableHead className='text-right text-xs'>账单金额</TableHead>
                    <TableHead className='text-right text-xs'>已归属</TableHead>
                    <TableHead className='text-right text-xs'>未分配余额</TableHead>
                    <TableHead className='pr-3 text-xs'>状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className='pl-3 font-mono text-xs font-semibold'>
                      {UNMAPPED_EXPENSE_DEMO.rawChannelSku}
                    </TableCell>
                    <TableCell className='text-xs'>
                      {UNMAPPED_EXPENSE_DEMO.feeType}
                    </TableCell>
                    <TableCell className='text-xs text-muted-foreground'>
                      {UNMAPPED_EXPENSE_DEMO.owner}
                    </TableCell>
                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                      {formatMoney(UNMAPPED_EXPENSE_DEMO.amountUsd, currency)}
                    </TableCell>
                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                      {formatMoney(
                        unmappedResolved ? UNMAPPED_EXPENSE_DEMO.amountUsd : 0,
                        currency
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-semibold tabular-nums ${
                        unmappedResolved
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                      }`}
                    >
                      {formatMoney(
                        unmappedResolved ? 0 : UNMAPPED_EXPENSE_DEMO.amountUsd,
                        currency
                      )}
                    </TableCell>
                    <TableCell className='pr-3'>
                      {unmappedResolved ? (
                        <Badge
                          variant='outline'
                          className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                        >
                          已映射至 BS-DESK-001 · 守恒通过
                        </Badge>
                      ) : (
                        <Badge
                          variant='outline'
                          className='border-rose-500/30 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-300'
                        >
                          挂未归属 · 禁静默丢弃
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* 版本发布留痕（只读快照） */}
        <div className='rounded-lg border bg-card p-4'>
          <div className='flex items-center gap-2 text-xs font-semibold text-foreground'>
            <History className='h-3.5 w-3.5 text-muted-foreground' />
            <span>口径发布版本留痕（2026-02）</span>
          </div>
          <div className='mt-3 overflow-hidden rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/40'>
                  <TableHead className='pl-3 text-xs'>版本</TableHead>
                  <TableHead className='text-xs'>发布时间</TableHead>
                  <TableHead className='text-xs'>操作人</TableHead>
                  <TableHead className='text-xs'>规则</TableHead>
                  <TableHead className='text-right text-xs'>
                    桌子 3P 贡献
                  </TableHead>
                  <TableHead className='text-right text-xs'>
                    边柜 3P 贡献
                  </TableHead>
                  <TableHead className='text-right text-xs'>
                    桌子 DI 贡献
                  </TableHead>
                  <TableHead className='pr-3 text-xs'>变更摘要</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {versionHistory.map((v) => (
                  <TableRow key={v.version}>
                    <TableCell className='pl-3 font-mono text-xs font-semibold'>
                      {v.version}
                    </TableCell>
                    <TableCell className='text-xs tabular-nums text-muted-foreground'>
                      {v.publishedAt}
                    </TableCell>
                    <TableCell className='text-xs'>{v.publisher}</TableCell>
                    <TableCell className='font-mono text-xs text-muted-foreground'>
                      {v.ruleCode}
                    </TableCell>
                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                      {formatMoney(v.deskProfitUsd, currency)}（
                      {formatMoney(v.deskUnitContribution, currency, {
                        decimals: 2,
                      })}
                      /件）
                    </TableCell>
                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                      {formatMoney(v.cabProfitUsd, currency)}（
                      {formatMoney(v.cabUnitContribution, currency, {
                        decimals: 2,
                      })}
                      /件）
                    </TableCell>
                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                      {formatMoney(v.diProfitUsd, currency)}
                    </TableCell>
                    <TableCell className='max-w-[220px] pr-3 text-xs text-muted-foreground'>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className='block truncate'>{v.summary}</span>
                        </TooltipTrigger>
                        <TooltipContent side='top' className='max-w-xs text-xs'>
                          {v.summary}
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* 75% 宽右侧抽屉：WH-US-202602-01 海外仓月租分摊试算与发布 */}
      <Sheet open={rentDrawerOpen} onOpenChange={onRentDrawerOpenChange}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex flex-wrap items-center gap-2'>
              <Badge variant='outline' className='font-mono text-xs'>
                {WAREHOUSE_RENT_BATCH.billNo}
              </Badge>
              <Badge
                variant='outline'
                className={
                  rentPublished
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300'
                }
              >
                {rentPublished ? '已发布 v2（防重复扣费锁定）' : '待分摊 · 试算模式'}
              </Badge>
              <Badge variant='secondary' className='font-mono text-xs'>
                {WAREHOUSE_RENT_BATCH.ruleCode}
              </Badge>
            </div>
            <SheetTitle className='mt-1 text-lg'>
              {WAREHOUSE_RENT_BATCH.feeType} · 分摊试算与复核发布
            </SheetTitle>
            <SheetDescription className='text-xs'>
              {WAREHOUSE_RENT_BATCH.benefitScope} · 服务期{' '}
              {WAREHOUSE_RENT_BATCH.period} · 账单金额{' '}
              {formatMoney(WAREHOUSE_RENT_BATCH.billAmountUsd, currency)}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-5'>
              {/* 1. 原始账单与适用范围 */}
              <div className='grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-3'>
                <div>
                  <div className='text-[11px] text-muted-foreground'>
                    仓库与受益范围
                  </div>
                  <div className='mt-1 text-xs font-medium'>
                    {WAREHOUSE_RENT_BATCH.warehouse} · Amazon US 专属区
                  </div>
                  <div className='mt-0.5 text-[11px] text-muted-foreground'>
                    {WAREHOUSE_RENT_BATCH.excludedNote}
                  </div>
                </div>
                <div>
                  <div className='text-[11px] text-muted-foreground'>
                    分摊依据与公式
                  </div>
                  <div className='mt-1 text-xs font-medium'>
                    {WAREHOUSE_RENT_BATCH.ruleName}
                  </div>
                  <div className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                    分配额 = 待分金额 × SKU 占用(m³·天) ÷ 1,152 m³·天
                  </div>
                </div>
                <div>
                  <div className='text-[11px] text-muted-foreground'>
                    成本归属与防重检查
                  </div>
                  <div className='mt-1 text-xs font-medium'>
                    未计入 ERP 存货成本（否）
                  </div>
                  <div className='mt-0.5 text-[11px] text-muted-foreground'>
                    {WAREHOUSE_RENT_BATCH.accountingTreatment}
                  </div>
                </div>
              </div>

              {/* 2. 金额守恒核对 + 异常阻断模拟 */}
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3'>
                <div className='flex flex-wrap items-center gap-4 text-xs'>
                  <span className='flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400'>
                    <ShieldCheck className='h-4 w-4' />
                    守恒校验通过
                  </span>
                  <span className='tabular-nums'>
                    账单金额{' '}
                    <strong>
                      {formatMoney(WAREHOUSE_RENT_BATCH.billAmountUsd, currency)}
                    </strong>
                  </span>
                  <span className='tabular-nums'>
                    已分摊{' '}
                    <strong>
                      {formatMoney(
                        isBlocked ? 0 : WAREHOUSE_RENT_BATCH.billAmountUsd,
                        currency
                      )}
                    </strong>
                  </span>
                  <span className='tabular-nums'>
                    未分配{' '}
                    <strong
                      className={
                        isBlocked
                          ? 'text-rose-600'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }
                    >
                      {formatMoney(
                        isBlocked ? WAREHOUSE_RENT_BATCH.billAmountUsd : 0,
                        currency
                      )}
                    </strong>
                  </span>
                </div>

                {!rentPublished && (
                  <div className='flex items-center gap-2'>
                    <span className='text-xs text-muted-foreground'>
                      数据校验模拟：
                    </span>
                    <Select
                      value={blockerScenario}
                      onValueChange={(v) =>
                        setBlockerScenario(v as RentBlockerScenario)
                      }
                    >
                      <SelectTrigger className='h-7 w-[200px] text-xs'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='none'>正常校验通过</SelectItem>
                        <SelectItem value='zero_denominator'>
                          阻断：分母为零
                        </SelectItem>
                        <SelectItem value='duplicate_bill'>
                          阻断：账单重复导入
                        </SelectItem>
                        <SelectItem value='already_in_cost'>
                          阻断：费用已含在存货成本
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {isBlocked && !rentPublished && (
                <Alert variant='destructive'>
                  <ShieldAlert className='h-4 w-4' />
                  <AlertTitle className='text-sm'>
                    发布已拦截：{blockerMeta.reason}
                  </AlertTitle>
                  <AlertDescription className='mt-1 space-y-1 text-xs'>
                    <p>{blockerMeta.detail}</p>
                    <p className='font-medium'>
                      整改责任人：{blockerMeta.owner}（请修正后重算，已禁止发布本批次）
                    </p>
                  </AlertDescription>
                </Alert>
              )}

              {/* 3. 试算明细表 + 仅筛桌子分母不变开关 */}
              <div className='space-y-2.5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <span className='text-sm font-semibold'>
                      分摊试算与利润影响预览
                    </span>
                    {!rentPublished && (
                      <Badge variant='outline' className='text-[11px]'>
                        试算阶段不修改已发布利润表
                      </Badge>
                    )}
                  </div>
                  <label className='flex cursor-pointer items-center gap-2 text-xs'>
                    <Switch
                      checked={onlyDeskFilter}
                      onCheckedChange={setOnlyDeskFilter}
                    />
                    <span>仅筛选 BS-DESK-001（验证分母仍为 1,152 m³·天）</span>
                  </label>
                </div>

                {onlyDeskFilter && (
                  <div className='rounded-md border border-blue-500/30 bg-blue-500/5 px-3 py-2 text-xs text-blue-700 dark:text-blue-300'>
                    当前仅展示 BS-DESK-001，但分摊分母仍锁定受益范围全量{' '}
                    <strong className='tabular-nums'>1,152 m³·天</strong>
                    （桌子 756 + 边柜 396），桌子占比仍为{' '}
                    <strong className='tabular-nums'>65.625%</strong>、分得仓租{' '}
                    <strong className='tabular-nums'>
                      {formatMoney(1512, currency)}
                    </strong>
                    ，绝不因界面筛选改变分摊结果。
                  </div>
                )}

                <div className='overflow-hidden rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow className='bg-muted/40'>
                        <TableHead className='pl-3 text-xs'>标准 SKU</TableHead>
                        <TableHead className='text-xs'>商品名称</TableHead>
                        <TableHead className='text-right text-xs'>
                          占用量 (m³·天)
                        </TableHead>
                        <TableHead className='text-right text-xs'>占比</TableHead>
                        <TableHead className='text-right text-xs'>
                          分得仓租
                        </TableHead>
                        <TableHead className='text-right text-xs'>
                          贡献利润变化
                        </TableHead>
                        <TableHead className='pr-3 text-right text-xs'>
                          单件贡献变化
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleRentLines.map((line) => {
                        const isExpanded = expandedBasisSku === line.sku
                        return (
                          <TableRow
                            key={line.rowId}
                            className='cursor-pointer hover:bg-muted/40'
                            onClick={() =>
                              setExpandedBasisSku(isExpanded ? null : line.sku)
                            }
                          >
                            <TableCell className='pl-3 font-mono text-xs font-semibold'>
                              <span className='inline-flex items-center gap-1'>
                                {isExpanded ? (
                                  <ChevronDown className='h-3.5 w-3.5 text-muted-foreground' />
                                ) : (
                                  <ChevronRight className='h-3.5 w-3.5 text-muted-foreground' />
                                )}
                                {line.sku}
                              </span>
                            </TableCell>
                            <TableCell className='text-xs'>
                              {line.productName}
                            </TableCell>
                            <TableCell className='text-right font-mono text-xs tabular-nums'>
                              <span className='underline decoration-dashed underline-offset-4'>
                                {line.cbmDays}
                              </span>
                            </TableCell>
                            <TableCell className='text-right font-mono text-xs tabular-nums'>
                              {(line.shareRatio * 100).toFixed(3)}%
                            </TableCell>
                            <TableCell className='text-right font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400'>
                              {formatMoney(-line.allocatedUsd, currency)}
                            </TableCell>
                            <TableCell className='text-right font-mono text-xs tabular-nums'>
                              <span className='text-muted-foreground'>
                                {formatMoney(line.beforeProfitUsd, currency)}
                              </span>
                              <span className='mx-1 text-muted-foreground'>
                                →
                              </span>
                              <span className='font-semibold'>
                                {formatMoney(line.afterProfitUsd, currency)}
                              </span>
                            </TableCell>
                            <TableCell className='pr-3 text-right font-mono text-xs tabular-nums'>
                              <span className='text-muted-foreground'>
                                {formatMoney(
                                  line.beforeUnitContribution,
                                  currency,
                                  { decimals: 2 }
                                )}
                              </span>
                              <span className='mx-1 text-muted-foreground'>
                                →
                              </span>
                              <span className='font-semibold'>
                                {formatMoney(
                                  line.afterUnitContribution,
                                  currency,
                                  { decimals: 2 }
                                )}
                              </span>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                    <TableFooter>
                      <TableRow className='bg-muted/40'>
                        <TableCell colSpan={2} className='pl-3 text-xs font-semibold'>
                          受益范围全量合计（固定分母）
                        </TableCell>
                        <TableCell className='text-right font-mono text-xs font-bold tabular-nums'>
                          {WAREHOUSE_RENT_BATCH.totalCbmDays}
                        </TableCell>
                        <TableCell className='text-right font-mono text-xs font-bold tabular-nums'>
                          100.000%
                        </TableCell>
                        <TableCell className='text-right font-mono text-xs font-bold text-rose-600 tabular-nums dark:text-rose-400'>
                          {formatMoney(
                            -WAREHOUSE_RENT_BATCH.billAmountUsd,
                            currency
                          )}
                        </TableCell>
                        <TableCell className='text-right font-mono text-xs tabular-nums'>
                          {formatMoney(16596, currency)} →{' '}
                          <strong>{formatMoney(14292, currency)}</strong>
                        </TableCell>
                        <TableCell className='pr-3 text-right text-xs text-muted-foreground'>
                          —
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>

                {/* 展开的 WMS 每日库存体积依据复算 */}
                {expandedBasisSku && (
                  <div className='rounded-lg border bg-muted/20 p-4'>
                    {(() => {
                      const target = WAREHOUSE_RENT_BATCH.lines.find(
                        (l) => l.sku === expandedBasisSku
                      )
                      if (!target) return null
                      return (
                        <div className='space-y-2.5'>
                          <div className='flex flex-wrap items-center justify-between gap-2'>
                            <span className='text-xs font-semibold'>
                              WMS 每日库存体积累计依据 · {target.sku}（单件{' '}
                              {target.unitCbm} m³，合计 {target.cbmDays} m³·天）
                            </span>
                            <Badge variant='outline' className='font-mono text-[11px]'>
                              {WAREHOUSE_RENT_BATCH.basisSource}
                            </Badge>
                          </div>
                          <div className='overflow-hidden rounded-md border bg-background'>
                            <Table>
                              <TableHeader>
                                <TableRow className='bg-muted/30'>
                                  <TableHead className='pl-3 text-xs'>
                                    库位日期区间
                                  </TableHead>
                                  <TableHead className='text-right text-xs'>
                                    天数
                                  </TableHead>
                                  <TableHead className='text-right text-xs'>
                                    日均在库件数
                                  </TableHead>
                                  <TableHead className='text-right text-xs'>
                                    单件体积 (m³)
                                  </TableHead>
                                  <TableHead className='text-right text-xs'>
                                    体积天数 (m³·天)
                                  </TableHead>
                                  <TableHead className='pr-3 text-xs'>
                                    复算公式说明
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {target.dailySegments.map((seg) => (
                                  <TableRow key={seg.dateRange}>
                                    <TableCell className='pl-3 font-mono text-xs'>
                                      {seg.dateRange}
                                    </TableCell>
                                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                                      {seg.days}
                                    </TableCell>
                                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                                      {seg.dailyQty}
                                    </TableCell>
                                    <TableCell className='text-right font-mono text-xs tabular-nums'>
                                      {seg.unitCbm.toFixed(2)}
                                    </TableCell>
                                    <TableCell className='text-right font-mono text-xs font-semibold tabular-nums'>
                                      {seg.cbmDays.toFixed(2)}
                                    </TableCell>
                                    <TableCell className='pr-3 text-xs text-muted-foreground'>
                                      {seg.note}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>
            </div>
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full flex-wrap items-center justify-between gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onRentDrawerOpenChange(false)}
              >
                关闭
              </Button>
              <div className='flex flex-wrap items-center gap-2'>
                {rentPublished ? (
                  <Button
                    type='button'
                    onClick={() => {
                      onRentDrawerOpenChange(false)
                      onReturnToProfitTable('row-desk-3p')
                    }}
                    className='gap-1.5'
                  >
                    <ArrowRight className='h-4 w-4' />
                    返回利润表查看 BS-DESK-001 变化
                  </Button>
                ) : (
                  <Button
                    type='button'
                    disabled={isBlocked}
                    onClick={handleConfirmPublish}
                    className='gap-1.5'
                  >
                    <Sparkles className='h-4 w-4' />
                    {isBlocked ? '存在校验阻断，禁止发布' : '复核并发布（生成 v2）'}
                  </Button>
                )}
              </div>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* 75% 宽右侧抽屉：其他已发布批次只读查验 */}
      <Sheet
        open={Boolean(selectedOtherBatch)}
        onOpenChange={(open) => {
          if (!open) setSelectedOtherBatch(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          {selectedOtherBatch && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex items-center gap-2'>
                  <Badge variant='outline' className='font-mono text-xs'>
                    {selectedOtherBatch.billNo}
                  </Badge>
                  <Badge
                    variant='outline'
                    className='border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300'
                  >
                    已发布 v1
                  </Badge>
                </div>
                <SheetTitle className='mt-1 text-lg'>
                  {selectedOtherBatch.feeType}
                </SheetTitle>
                <SheetDescription className='text-xs'>
                  规则 {selectedOtherBatch.ruleCode} · 发布于{' '}
                  {selectedOtherBatch.publishedAt}（{selectedOtherBatch.publisher}）
                </SheetDescription>
              </SheetHeader>
              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <div className='space-y-4'>
                  <div className='grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2'>
                    <div>
                      <div className='text-[11px] text-muted-foreground'>
                        账单金额
                      </div>
                      <div className='mt-1 font-mono text-base font-bold tabular-nums'>
                        {formatMoney(selectedOtherBatch.billAmountUsd, currency)}
                      </div>
                    </div>
                    <div>
                      <div className='text-[11px] text-muted-foreground'>
                        受益范围
                      </div>
                      <div className='mt-1 text-xs font-medium'>
                        {selectedOtherBatch.benefitScope}
                      </div>
                    </div>
                  </div>
                  <div className='rounded-lg border p-4'>
                    <div className='text-xs font-semibold'>分摊逻辑</div>
                    <p className='mt-1.5 text-xs leading-relaxed text-muted-foreground'>
                      {selectedOtherBatch.ruleDesc}
                    </p>
                    <Separator className='my-3' />
                    <div className='text-xs font-semibold'>防重复计费校验</div>
                    <p className='mt-1.5 text-xs leading-relaxed text-muted-foreground'>
                      {selectedOtherBatch.antiDupNote}
                    </p>
                  </div>
                </div>
              </div>
              <SheetFooter className='border-t px-6 py-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setSelectedOtherBatch(null)}
                >
                  关闭
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* 75% 宽右侧抽屉：未映射商品费用修正与回补 */}
      <Sheet open={unmappedDrawerOpen} onOpenChange={setUnmappedDrawerOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex items-center gap-2'>
              <Badge variant='outline' className='font-mono text-xs'>
                {UNMAPPED_EXPENSE_DEMO.billNo}
              </Badge>
              <Badge
                variant='outline'
                className={
                  unmappedResolved
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700'
                    : 'border-rose-500/30 bg-rose-500/10 text-xs text-rose-700'
                }
              >
                {unmappedResolved ? '已修复并回补' : '未归属待修复'}
              </Badge>
            </div>
            <SheetTitle className='mt-1 text-lg'>
              未映射商品费用修复与历史回补
            </SheetTitle>
            <SheetDescription className='text-xs'>
              原始店铺 SKU：{UNMAPPED_EXPENSE_DEMO.rawChannelSku} · 金额{' '}
              {formatMoney(UNMAPPED_EXPENSE_DEMO.amountUsd, currency)} · 责任人{' '}
              {UNMAPPED_EXPENSE_DEMO.owner}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-4'>
              <Alert>
                <Link2 className='h-4 w-4' />
                <AlertTitle className='text-sm'>异常处理红线</AlertTitle>
                <AlertDescription className='mt-1 text-xs'>
                  {UNMAPPED_EXPENSE_DEMO.reason}
                </AlertDescription>
              </Alert>

              <div className='rounded-lg border p-4 space-y-3'>
                <div className='text-xs font-semibold'>
                  映射修复方案与金额守恒比对
                </div>
                <div className='grid gap-3 sm:grid-cols-3 text-xs'>
                  <div className='rounded-md bg-muted/40 p-3'>
                    <div className='text-muted-foreground'>待修复店铺 SKU</div>
                    <div className='mt-1 font-mono font-semibold'>
                      {UNMAPPED_EXPENSE_DEMO.rawChannelSku}
                    </div>
                  </div>
                  <div className='rounded-md bg-muted/40 p-3'>
                    <div className='text-muted-foreground'>映射目标标准 SKU</div>
                    <div className='mt-1 font-mono font-semibold text-primary'>
                      {UNMAPPED_EXPENSE_DEMO.suggestedSku}（
                      {UNMAPPED_EXPENSE_DEMO.suggestedProductName}）
                    </div>
                  </div>
                  <div className='rounded-md bg-muted/40 p-3'>
                    <div className='text-muted-foreground'>守恒核对</div>
                    <div className='mt-1 font-mono font-semibold text-emerald-600 tabular-nums'>
                      总 {formatMoney(480, currency)} = 回补{' '}
                      {formatMoney(480, currency)} + 未分 {formatMoney(0, currency)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-between'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setUnmappedDrawerOpen(false)}
              >
                关闭
              </Button>
              {unmappedResolved ? (
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => {
                    setUnmappedDrawerOpen(false)
                    onReturnToProfitTable('row-desk-3p')
                  }}
                >
                  <ArrowRight className='mr-1.5 h-4 w-4' />
                  返回利润表查看回补结果
                </Button>
              ) : (
                <Button
                  type='button'
                  onClick={() => {
                    onResolveUnmapped()
                    toast.success('已完成映射修复并回补至 BS-DESK-001', {
                      description: `未归属余额已清零，合计守恒 ${formatMoney(480, currency)}。`,
                    })
                  }}
                >
                  <RotateCcw className='mr-1.5 h-4 w-4' />
                  确认映射并回补利润表
                </Button>
              )}
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  )
}
