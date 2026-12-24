import { useMemo, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Scale,
  Search as SearchIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import {
  INITIAL_EXCEPTIONS,
  type ReconciliationException,
  STANDARD_SKU_OPTIONS,
} from './data'
import { formatUsd, getChannelBadgeClass } from './utils'

export function ExceptionsPage() {
  const [exceptions, setExceptions] =
    useState<ReconciliationException[]>(INITIAL_EXCEPTIONS)
  const [excFilter, setExcFilter] = useState<'all' | 'pending' | 'resolved'>(
    'all'
  )
  const [excSearch, setExcSearch] = useState('')
  const [selectedExcId, setSelectedExcId] = useState<string | null>(null)
  const [selectedSku, setSelectedSku] = useState<string>('BS-SHELF-004')

  const selectedExc = useMemo(
    () => exceptions.find((item) => item.id === selectedExcId) ?? null,
    [exceptions, selectedExcId]
  )

  const pendingExcCount = useMemo(
    () => exceptions.filter((e) => e.status === 'pending').length,
    [exceptions]
  )

  const orphanBlockedCount = useMemo(
    () =>
      exceptions.filter(
        (e) => e.actionType === 'sku_mapping' && e.status === 'pending'
      ).length,
    [exceptions]
  )

  const skuMappingRate = orphanBlockedCount > 0 ? 99.4 : 100.0

  const filteredExceptions = useMemo(() => {
    return exceptions.filter((item) => {
      if (excFilter !== 'all' && item.status !== excFilter) return false
      if (excSearch.trim()) {
        const q = excSearch.toLowerCase()
        return (
          item.orderNo.toLowerCase().includes(q) ||
          item.relatedDocNo.toLowerCase().includes(q) ||
          item.channelName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [exceptions, excFilter, excSearch])

  const handleOpenException = (exc: ReconciliationException) => {
    setSelectedExcId(exc.id)
    if (exc.suggestedSku) {
      setSelectedSku(exc.suggestedSku)
    }
  }

  const handleResolveException = (
    exc: ReconciliationException,
    note: string,
    toastTitle: string,
    toastDesc: string
  ) => {
    setExceptions((prev) =>
      prev.map((item) =>
        item.id === exc.id
          ? {
              ...item,
              status: 'resolved',
              resolvedNote: note,
              resolvedAt: '2026-02-20 14:35 (刚刚)',
            }
          : item
      )
    )
    toast.success(toastTitle, { description: toastDesc })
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
        {/* Page Header */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>对账差异</h1>
              <Badge variant='secondary'>账期 2026-02</Badge>
              <Badge
                variant={pendingExcCount > 0 ? 'outline' : 'secondary'}
                className={
                  pendingExcCount > 0
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 tabular-nums dark:text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 tabular-nums dark:text-emerald-300'
                }
              >
                {pendingExcCount > 0
                  ? `${pendingExcCount} 笔待处理`
                  : '全部已闭环'}
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              聚焦全渠道业财对账异常；点击任意差异单滑出右侧抽屉比对原始单据、查看
              AI 归因并执行闭环处理。
            </p>
          </div>
          <Button
            variant='outline'
            size='sm'
            onClick={() =>
              toast.success('已完成 2026-02 全渠道质量校验扫描', {
                description:
                  'ODS vs ADS 总量守恒差额 $0.00，主键重复计数 0 异常。',
              })
            }
          >
            <RefreshCw className='mr-2 h-4 w-4' />
            重新执行校验
          </Button>
        </div>

        {/* 1-Line Minimal Quality Gate Summary Strip */}
        <div className='flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-sm'>
          <div className='flex items-center gap-1.5'>
            <Scale className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>总量守恒</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              $0.00
            </span>
          </div>

          <Separator
            orientation='vertical'
            className='hidden h-4 sm:block'
          />

          <div className='flex items-center gap-1.5'>
            <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>重复计数</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              0
            </span>
          </div>

          <Separator
            orientation='vertical'
            className='hidden h-4 sm:block'
          />

          <div className='flex items-center gap-1.5'>
            <Link2
              className={`h-4 w-4 ${
                orphanBlockedCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <span className='text-muted-foreground'>SKU 映射率</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                orphanBlockedCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {skuMappingRate.toFixed(1)}%
            </span>
            {orphanBlockedCount > 0 && (
              <span className='text-xs text-amber-700 dark:text-amber-300'>
                （{orphanBlockedCount} 个孤儿 ASIN 拦截）
              </span>
            )}
          </div>

          <span className='ms-auto hidden text-xs text-muted-foreground tabular-nums lg:inline'>
            记账汇率 1 USD = 7.20 RMB
          </span>
        </div>

        {/* Single-Focus Exceptions Table Section */}
        <div className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='relative w-full sm:w-72'>
              <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder='搜索单号 / 关联单据 / 渠道 / ASIN...'
                value={excSearch}
                onChange={(e) => setExcSearch(e.target.value)}
                className='h-9 pl-8 text-sm'
              />
            </div>
            <div className='flex items-center rounded-md border p-0.5'>
              {(
                [
                  { key: 'all', label: '全部' },
                  { key: 'pending', label: '待处理' },
                  { key: 'resolved', label: '已闭环' },
                ] as const
              ).map((tab) => (
                <Button
                  key={tab.key}
                  size='sm'
                  variant={excFilter === tab.key ? 'secondary' : 'ghost'}
                  className='h-7 px-3 text-xs'
                  onClick={() => setExcFilter(tab.key)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>

          <div className='rounded-md border bg-card'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>业务单号 / 关联单据</TableHead>
                  <TableHead>渠道模式</TableHead>
                  <TableHead>异常分类</TableHead>
                  <TableHead className='text-right'>差异金额 (USD)</TableHead>
                  <TableHead className='hidden md:table-cell'>
                    差异说明
                  </TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className='text-right'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExceptions.map((exc) => (
                  <TableRow
                    key={exc.id}
                    className='cursor-pointer hover:bg-muted/50'
                    onClick={() => handleOpenException(exc)}
                  >
                    <TableCell>
                      <div className='font-mono text-sm font-medium'>
                        {exc.orderNo}
                      </div>
                      <div className='text-xs text-muted-foreground'>
                        {exc.relatedDocNo}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1.5'>
                        <span className='text-sm'>{exc.channelName}</span>
                        <Badge
                          variant='outline'
                          className={`text-[11px] ${getChannelBadgeClass(exc.channelMode)}`}
                        >
                          {exc.channelMode}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant='secondary' className='font-normal'>
                        {exc.category}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-right font-mono font-semibold tabular-nums'>
                      <span
                        className={
                          exc.status === 'resolved'
                            ? 'text-muted-foreground'
                            : exc.diffAmountUsd < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {formatUsd(exc.diffAmountUsd, true)}
                      </span>
                    </TableCell>
                    <TableCell className='hidden max-w-xs truncate text-sm text-muted-foreground md:table-cell'>
                      {exc.summary}
                    </TableCell>
                    <TableCell>
                      {exc.status === 'pending' ? (
                        <Badge
                          variant='outline'
                          className='border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        >
                          待处理
                        </Badge>
                      ) : (
                        <Badge
                          variant='outline'
                          className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        >
                          已闭环
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className='text-right'>
                      <Button
                        size='sm'
                        variant={
                          exc.status === 'pending' ? 'default' : 'outline'
                        }
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenException(exc)
                        }}
                      >
                        {exc.status === 'pending' ? '核查处理' : '查看详情'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredExceptions.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className='h-24 text-center text-sm text-muted-foreground'
                    >
                      当前筛选条件下暂无对账差异记录
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Main>

      {/* Exception Detail Sheet */}
      <Sheet
        open={Boolean(selectedExc)}
        onOpenChange={(open) => {
          if (!open) setSelectedExcId(null)
        }}
      >
        <SheetContent className='flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-2xl lg:max-w-3xl'>
          {selectedExc && (
            <>
              <SheetHeader className='border-b px-6 py-5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge
                    variant='outline'
                    className={getChannelBadgeClass(selectedExc.channelMode)}
                  >
                    {selectedExc.channelName} · {selectedExc.channelMode}
                  </Badge>
                  <Badge variant='secondary'>{selectedExc.category}</Badge>
                  {selectedExc.status === 'pending' ? (
                    <Badge
                      variant='outline'
                      className='border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    >
                      待处理
                    </Badge>
                  ) : (
                    <Badge
                      variant='outline'
                      className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    >
                      已闭环
                    </Badge>
                  )}
                </div>
                <SheetTitle className='mt-2 font-mono text-lg'>
                  {selectedExc.orderNo}
                </SheetTitle>
                <SheetDescription>
                  关联单据：{selectedExc.relatedDocNo} · 账期{' '}
                  {selectedExc.period}
                </SheetDescription>
              </SheetHeader>

              <div className='flex flex-1 flex-col gap-6 px-6 py-5'>
                {/* Section 1: Raw Document Comparison */}
                <div className='space-y-2.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                      <FileSpreadsheet className='h-4 w-4 text-muted-foreground' />
                      原始单据比对（系统应收 vs 平台结算）
                    </h3>
                    <span className='shrink-0 font-mono text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400'>
                      净差异：{formatUsd(selectedExc.diffAmountUsd, true)}
                    </span>
                  </div>
                  <div className='overflow-x-auto rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='min-w-[180px] text-xs'>核算项目</TableHead>
                          <TableHead className='text-right text-xs'>
                            系统应收
                          </TableHead>
                          <TableHead className='text-right text-xs'>
                            平台结算
                          </TableHead>
                          <TableHead className='text-right text-xs'>
                            差额
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedExc.comparisonLines.map((line) => (
                          <TableRow
                            key={line.label}
                            className={
                              line.isHighlight
                                ? 'bg-amber-500/5 font-medium'
                                : ''
                            }
                          >
                            <TableCell className='whitespace-normal text-xs leading-relaxed'>
                              {line.label}
                            </TableCell>
                            <TableCell className='whitespace-normal text-right font-mono text-xs tabular-nums'>
                              {line.systemAmount}
                            </TableCell>
                            <TableCell className='whitespace-normal text-right font-mono text-xs tabular-nums'>
                              {line.platformAmount}
                            </TableCell>
                            <TableCell
                              className={`whitespace-normal text-right font-mono text-xs tabular-nums ${
                                line.isHighlight
                                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {line.diff}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Section 2: AI Attribution */}
                <div className='rounded-lg border border-primary/20 bg-primary/5 p-4'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-1.5 text-sm font-semibold'>
                      <Sparkles className='h-4 w-4 text-primary' />
                      AI 自动归因与处理建议
                    </div>
                    <Badge
                      variant='outline'
                      className='bg-background font-mono text-xs tabular-nums'
                    >
                      置信度 {selectedExc.aiAttribution.confidence}%
                    </Badge>
                  </div>
                  <p className='mt-2 text-sm leading-relaxed text-foreground/90'>
                    {selectedExc.aiAttribution.rootCause}
                  </p>
                  <ul className='mt-3 space-y-1.5 text-xs text-muted-foreground'>
                    {selectedExc.aiAttribution.evidence.map((ev) => (
                      <li key={ev} className='flex items-start gap-2'>
                        <ArrowRight className='mt-0.5 h-3.5 w-3.5 shrink-0 text-primary' />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                  <Separator className='my-3' />
                  <div className='text-xs font-medium text-foreground'>
                    建议动作：{selectedExc.aiAttribution.recommendedAction}
                  </div>
                </div>

                {/* Section 3: Action Panel */}
                {selectedExc.status === 'resolved' ? (
                  <div className='rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4'>
                    <div className='flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300'>
                      <CheckCircle2 className='h-4 w-4' />
                      该异常已完成业财闭环
                    </div>
                    <p className='mt-1.5 text-xs text-emerald-800/90 dark:text-emerald-200/90'>
                      处理结论：{selectedExc.resolvedNote}
                    </p>
                    {selectedExc.resolvedAt && (
                      <p className='mt-1 text-xs text-muted-foreground tabular-nums'>
                        闭环时间：{selectedExc.resolvedAt}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className='space-y-3 rounded-lg border p-4'>
                    <h4 className='text-sm font-semibold'>执行异常处理</h4>

                    {selectedExc.actionType === 'sku_mapping' && (
                      <div className='space-y-2'>
                        <Label htmlFor='sku-map-select' className='text-xs'>
                          外部 ASIN{' '}
                          <span className='font-mono font-semibold'>
                            {selectedExc.orphanAsin}
                          </span>{' '}
                          映射到内部标准 SKU
                        </Label>
                        <Select
                          value={selectedSku}
                          onValueChange={setSelectedSku}
                        >
                          <SelectTrigger id='sku-map-select'>
                            <SelectValue placeholder='选择内部标准 SKU' />
                          </SelectTrigger>
                          <SelectContent>
                            {STANDARD_SKU_OPTIONS.map((sku) => (
                              <SelectItem key={sku.code} value={sku.code}>
                                {sku.code} — {sku.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className='flex flex-wrap gap-2 pt-1'>
                      {selectedExc.actionType === 'backfill' && (
                        <Button
                          className='w-full sm:w-auto'
                          onClick={() =>
                            handleResolveException(
                              selectedExc,
                              '已确认勾稽 2026-02-04 已知部分退款 REF-202602-104（-$30.00，退货数 0），归入 2026-02 销售退回与折让且不重复生单，剩余未解释差异 $0.00',
                              '已完成跨月部分退款勾稽闭环',
                              `订单 ${selectedExc.orderNo} 预期净额 $225.00 与结算单一致，未重复生成第二笔退款。`
                            )
                          }
                        >
                          <RefreshCw className='mr-2 h-4 w-4' />
                          确认跨月退款勾稽闭环（不重复生单）
                        </Button>
                      )}

                      {selectedExc.actionType === 'claim_confirm' && (
                        <>
                          <Button
                            onClick={() =>
                              handleResolveException(
                                selectedExc,
                                '维持「待申诉争议款」暂挂其他应收款 $45.00，已转交客服向 Wayfair 发起破损索赔申诉',
                                '已标记发起平台申诉（暂挂争议款）',
                                `单据 ${selectedExc.orderNo} 预扣 $45.00 暂挂其他应收款跟踪，未确认计入损益。`
                              )
                            }
                          >
                            标记发起平台申诉（暂挂争议款）
                          </Button>
                          <Button
                            variant='outline'
                            onClick={() =>
                              handleResolveException(
                                selectedExc,
                                '财务已核验破损凭证并最终确认承担索赔 -$45.00，由待申诉争议款转入「销售费用-售后破损索赔」',
                                '已最终确认承担 DSV 破损索赔',
                                `单据 ${selectedExc.orderNo} 已确认承担索赔并同步更新凭证 VCH-202602-002。`
                              )
                            }
                          >
                            <CheckCircle2 className='mr-2 h-4 w-4' />
                            最终确认承担索赔（转入费用）
                          </Button>
                        </>
                      )}

                      {selectedExc.actionType === 'sku_mapping' && (
                        <Button
                          className='w-full sm:w-auto'
                          onClick={() =>
                            handleResolveException(
                              selectedExc,
                              `已补录映射 ${selectedExc.orphanAsin} → ${selectedSku}，完成 DWD→ADS 幂等重跑`,
                              '已补录 SKU 映射并完成重跑',
                              `孤儿 ASIN ${selectedExc.orphanAsin} 已关联至 ${selectedSku}，SKU 映射完整率恢复至 100.0%。`
                            )
                          }
                        >
                          <Link2 className='mr-2 h-4 w-4' />
                          补录 SKU 映射并重跑
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <SheetFooter className='border-t px-6 py-4'>
                <Button
                  variant='outline'
                  onClick={() => setSelectedExcId(null)}
                >
                  关闭
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
