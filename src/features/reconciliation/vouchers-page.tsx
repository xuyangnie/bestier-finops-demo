import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  MoreHorizontal,
  Search as SearchIcon,
  Send,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Textarea } from '@/components/ui/textarea'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { INITIAL_VOUCHERS, type VoucherDraft } from './data'
import { ReconDatePicker, formatYmd } from './components/recon-date-picker'
import {
  formatRmb,
  formatUsd,
  getChannelBadgeClass,
  getVoucherStatusMeta,
} from './utils'

export function VouchersPage() {
  const [vouchers, setVouchers] = useState<VoucherDraft[]>(INITIAL_VOUCHERS)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [voucherFilter, setVoucherFilter] = useState<
    'all' | 'pending' | 'posted'
  >('all')
  const [voucherSearch, setVoucherSearch] = useState('')
  const [selectedVoucherId, setSelectedVoucherId] = useState<string | null>(
    null
  )
  const [adjustNote, setAdjustNote] = useState('')

  const selectedVoucher = useMemo(
    () => vouchers.find((item) => item.id === selectedVoucherId) ?? null,
    [vouchers, selectedVoucherId]
  )

  const dateScopedVouchers = useMemo(() => {
    if (!selectedDate) return vouchers
    const ymd = formatYmd(selectedDate)
    return vouchers.filter((v) => v.postingDate === ymd)
  }, [vouchers, selectedDate])

  const pendingVoucherCount = useMemo(
    () => dateScopedVouchers.filter((v) => v.status !== 'posted').length,
    [dateScopedVouchers]
  )

  const highConfidencePendingCount = useMemo(
    () =>
      dateScopedVouchers.filter(
        (v) =>
          v.status === 'pending_review' &&
          v.aiConfidence >= 95 &&
          !v.hasUnresolvedException
      ).length,
    [dateScopedVouchers]
  )

  const blockedHighConfidenceVouchers = useMemo(
    () =>
      dateScopedVouchers.filter(
        (v) =>
          v.status === 'pending_review' &&
          v.aiConfidence >= 95 &&
          Boolean(v.hasUnresolvedException)
      ),
    [dateScopedVouchers]
  )

  const filteredVouchers = useMemo(() => {
    return dateScopedVouchers.filter((item) => {
      if (voucherFilter === 'posted' && item.status !== 'posted') return false
      if (voucherFilter === 'pending' && item.status === 'posted') return false
      if (voucherSearch.trim()) {
        const q = voucherSearch.toLowerCase()
        return (
          item.voucherNo.toLowerCase().includes(q) ||
          item.sourceDocNo.toLowerCase().includes(q) ||
          item.channelName.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [dateScopedVouchers, voucherFilter, voucherSearch])

  const handlePostVoucher = (voucher: VoucherDraft) => {
    if (voucher.hasUnresolvedException) {
      toast.error(`凭证 ${voucher.voucherNo} 存在未闭环关联差异，禁止过账`, {
        description: `请先在「对账差异」页闭环 ${voucher.relatedExceptionNo ?? voucher.sourceDocNo} 后，再执行审核过账。`,
      })
      return
    }
    setVouchers((prev) =>
      prev.map((v) => (v.id === voucher.id ? { ...v, status: 'posted' } : v))
    )
    toast.success(`凭证 ${voucher.voucherNo} 已审核过账`, {
      description: `关联单据 ${voucher.sourceDocNo}，借贷平衡 ${formatUsd(voucher.totalDebitUsd)}（${formatRmb(voucher.totalDebitUsd)}）`,
    })
  }

  const handleMarkManualAdjust = (voucher: VoucherDraft) => {
    const reason =
      adjustNote.trim() || '财务复核标记：需核对原始附件并人工调整分录科目'
    setVouchers((prev) =>
      prev.map((v) =>
        v.id === voucher.id
          ? { ...v, status: 'manual_adjust', adjustReason: reason }
          : v
      )
    )
    setAdjustNote('')
    toast.info(`凭证 ${voucher.voucherNo} 已标记为待人工调整`, {
      description: reason,
    })
  }

  const handleBatchPostHighConfidence = () => {
    const eligibleVouchers = vouchers.filter(
      (v) =>
        v.status === 'pending_review' &&
        v.aiConfidence >= 95 &&
        !v.hasUnresolvedException
    )
    const skippedVouchers = vouchers.filter(
      (v) =>
        v.status === 'pending_review' &&
        v.aiConfidence >= 95 &&
        Boolean(v.hasUnresolvedException)
    )

    if (eligibleVouchers.length === 0) {
      if (skippedVouchers.length > 0) {
        toast.warning('无可批量过账的高置信度凭证', {
          description: `已跳过 ${skippedVouchers.length} 笔存在未闭环关联差异的凭证（${skippedVouchers.map((v) => v.voucherNo).join('、')}），请先闭环差异。`,
        })
      }
      return
    }

    const eligibleIds = new Set(eligibleVouchers.map((v) => v.id))
    setVouchers((prev) =>
      prev.map((v) => (eligibleIds.has(v.id) ? { ...v, status: 'posted' } : v))
    )

    const skippedTip =
      skippedVouchers.length > 0
        ? `；已自动跳过 ${skippedVouchers.length} 笔存在未闭环差异的凭证（${skippedVouchers.map((v) => v.voucherNo).join('、')}），仅保留复核草稿。`
        : '。'

    toast.success(
      `已批量过账 ${eligibleVouchers.length} 笔无未闭环差异的高置信度凭证`,
      {
        description: `过账单据：${eligibleVouchers.map((v) => v.sourceDocNo).join('、')}，均通过借贷平衡与账期汇率校验（1 USD = 7.20 RMB）${skippedTip}`,
      }
    )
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
              <h1 className='text-2xl font-bold tracking-tight'>
                AI 自动凭证
              </h1>
              <ReconDatePicker
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                allLabel='2026-02 整月'
              />
              <Badge variant='outline' className='gap-1 font-normal tabular-nums'>
                <Sparkles className='h-3 w-3 text-primary' />
                自动匹配率 94.2%
              </Badge>
              <Badge
                variant='outline'
                className={
                  pendingVoucherCount > 0
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 tabular-nums dark:text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 tabular-nums dark:text-emerald-300'
                }
              >
                {pendingVoucherCount > 0
                  ? `${pendingVoucherCount} 笔待复核`
                  : '全部已过账'}
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              AI 基于已对账结算单与渠道会计政策自动生成借贷平衡凭证草案；点击任意凭证查看分录明细并审核过账（记账汇率
              1 USD = 7.20 RMB）。
            </p>
          </div>

          <div className='flex flex-col items-end gap-1'>
            <Button
              size='sm'
              disabled={highConfidencePendingCount === 0}
              onClick={handleBatchPostHighConfidence}
            >
              <ClipboardCheck className='mr-1.5 h-4 w-4' />
              批量过账无差异高置信度 ({highConfidencePendingCount})
            </Button>
            {blockedHighConfidenceVouchers.length > 0 && (
              <span className='text-xs text-amber-700 dark:text-amber-300'>
                风控拦截：自动跳过 {blockedHighConfidenceVouchers.length}{' '}
                笔含未闭环差异凭证
              </span>
            )}
          </div>
        </div>

        {/* Single-Focus Vouchers Table Section */}
        <div className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='relative w-full sm:w-72'>
              <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder='搜索凭证号 / 关联单据 / 渠道...'
                value={voucherSearch}
                onChange={(e) => setVoucherSearch(e.target.value)}
                className='h-9 pl-8 text-sm'
              />
            </div>
            <div className='flex items-center rounded-md border p-0.5'>
              {(
                [
                  { key: 'all', label: '全部凭证' },
                  { key: 'pending', label: '待复核' },
                  { key: 'posted', label: '已过账' },
                ] as const
              ).map((tab) => (
                <Button
                  key={tab.key}
                  size='sm'
                  variant={voucherFilter === tab.key ? 'secondary' : 'ghost'}
                  className='h-7 px-3 text-xs'
                  onClick={() => setVoucherFilter(tab.key)}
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
                  <TableHead>凭证号 / 日期</TableHead>
                  <TableHead>关联单据</TableHead>
                  <TableHead>渠道模式</TableHead>
                  <TableHead>AI 匹配置信度</TableHead>
                  <TableHead className='text-right'>借方总额 (USD)</TableHead>
                  <TableHead className='text-right'>贷方总额 (USD)</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className='text-right'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVouchers.map((voucher) => {
                  const statusMeta = getVoucherStatusMeta(voucher.status)
                  const isLowConfidence = voucher.aiConfidence < 90
                  return (
                    <TableRow
                      key={voucher.id}
                      className='cursor-pointer hover:bg-muted/50'
                      onClick={() => {
                        setSelectedVoucherId(voucher.id)
                        setAdjustNote(voucher.adjustReason ?? '')
                      }}
                    >
                      <TableCell>
                        <div className='font-mono text-sm font-medium'>
                          {voucher.voucherNo}
                        </div>
                        <div className='text-xs text-muted-foreground tabular-nums'>
                          {voucher.postingDate}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <span className='font-mono text-sm'>
                            {voucher.sourceDocNo}
                          </span>
                          {voucher.hasUnresolvedException && (
                            <Badge
                              variant='outline'
                              className='border-rose-500/30 bg-rose-500/10 text-[10px] text-rose-700 dark:text-rose-300'
                            >
                              未闭环差异 · 禁批量过账
                            </Badge>
                          )}
                          {voucher.bankReceiptStatus && (
                            <Badge
                              variant='outline'
                              className='border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300'
                            >
                              {voucher.bankReceiptStatus}
                            </Badge>
                          )}
                        </div>
                        <div className='max-w-[260px] truncate text-xs text-muted-foreground'>
                          {voucher.summary}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-sm'>{voucher.channelName}</span>
                          <Badge
                            variant='outline'
                            className={`text-[11px] ${getChannelBadgeClass(voucher.channelMode)}`}
                          >
                            {voucher.channelMode}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex items-center gap-2'>
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums ${
                              isLowConfidence
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {voucher.aiConfidence}%
                          </span>
                          {isLowConfidence && (
                            <Badge
                              variant='outline'
                              className='border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300'
                            >
                              需人工复核
                            </Badge>
                          )}
                        </div>
                        <div className='mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-muted'>
                          <div
                            className={`h-full rounded-full ${
                              isLowConfidence
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${voucher.aiConfidence}%` }}
                          />
                        </div>
                      </TableCell>
                      <TableCell className='text-right font-mono text-sm tabular-nums'>
                        {formatUsd(voucher.totalDebitUsd)}
                      </TableCell>
                      <TableCell className='text-right font-mono text-sm tabular-nums'>
                        {formatUsd(voucher.totalCreditUsd)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant='outline'
                          className={statusMeta.className}
                        >
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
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
                              className='h-8 w-8'
                              onClick={(e) => e.stopPropagation()}
                              aria-label='操作'
                            >
                              <MoreHorizontal className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-44'>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedVoucherId(voucher.id)
                                setAdjustNote(voucher.adjustReason ?? '')
                              }}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              预览分录明细
                            </DropdownMenuItem>
                            {voucher.status !== 'posted' && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  disabled={Boolean(
                                    voucher.hasUnresolvedException
                                  )}
                                  onClick={() => handlePostVoucher(voucher)}
                                >
                                  {voucher.hasUnresolvedException ? (
                                    <>
                                      <ShieldAlert className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                      单笔推送 ERP（差异阻断）
                                    </>
                                  ) : (
                                    <>
                                      <Send className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                      单笔推送 ERP
                                    </>
                                  )}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {filteredVouchers.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className='h-24 text-center text-sm text-muted-foreground'
                    >
                      <div className='flex flex-col items-center justify-center gap-2'>
                        <span>
                          {selectedDate
                            ? `${formatYmd(selectedDate)} 暂无 AI 凭证草案`
                            : '当前筛选条件下暂无 AI 凭证草案'}
                        </span>
                        {selectedDate && (
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='h-7 text-xs'
                            onClick={() => setSelectedDate(undefined)}
                          >
                            查看 2026-02 整月
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Main>

      {/* AI Voucher Entry Detail Sheet */}
      <Sheet
        open={Boolean(selectedVoucher)}
        onOpenChange={(open) => {
          if (!open) setSelectedVoucherId(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          {selectedVoucher && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant='outline' className='font-mono'>
                    {selectedVoucher.voucherNo}
                  </Badge>
                  <Badge
                    variant='outline'
                    className={getChannelBadgeClass(
                      selectedVoucher.channelMode
                    )}
                  >
                    {selectedVoucher.channelName} ·{' '}
                    {selectedVoucher.channelMode}
                  </Badge>
                  <Badge
                    variant='outline'
                    className={
                      getVoucherStatusMeta(selectedVoucher.status).className
                    }
                  >
                    {getVoucherStatusMeta(selectedVoucher.status).label}
                  </Badge>
                  {selectedVoucher.bankReceiptStatus && (
                    <Badge
                      variant='outline'
                      className='border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    >
                      {selectedVoucher.bankReceiptStatus}
                    </Badge>
                  )}
                </div>
                <SheetTitle className='mt-1 text-lg'>
                  会计凭证借贷分录明细
                </SheetTitle>
                <SheetDescription>
                  关联业务单据：{selectedVoucher.sourceDocNo} · 记账日期{' '}
                  {selectedVoucher.postingDate} · 汇率 1 USD ={' '}
                  {selectedVoucher.exchangeRate.toFixed(2)} RMB
                </SheetDescription>
              </SheetHeader>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <div className='space-y-4'>
                {selectedVoucher.hasUnresolvedException && (
                  <div className='flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300'>
                    <ShieldAlert className='mt-0.5 h-4 w-4 shrink-0' />
                    <div>
                      <div className='font-semibold'>
                        风控拦截：关联对账差异未闭环（
                        {selectedVoucher.relatedExceptionNo ??
                          selectedVoucher.sourceDocNo}
                        ）
                      </div>
                      <p className='mt-0.5 opacity-90'>
                        当前仅保留复核草稿，严禁批量过账或直接过账；请先在「对账差异」页完成核查闭环后再解锁过账。
                      </p>
                    </div>
                  </div>
                )}

                {/* AI Matching Explanation */}
                <div
                  className={`rounded-lg border p-3.5 text-sm ${
                    selectedVoucher.aiConfidence < 90
                      ? 'border-amber-500/30 bg-amber-500/5'
                      : 'border-primary/20 bg-primary/5'
                  }`}
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='flex items-center gap-1.5 font-semibold'>
                      <Bot className='h-4 w-4 text-primary' />
                      AI 科目匹配依据
                    </span>
                    <Badge
                      variant='outline'
                      className='bg-background font-mono text-xs tabular-nums'
                    >
                      置信度 {selectedVoucher.aiConfidence}%
                    </Badge>
                  </div>
                  <p className='mt-1.5 text-xs leading-relaxed text-muted-foreground'>
                    {selectedVoucher.aiNote}
                  </p>
                </div>

                {/* Accounting Entries Table */}
                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className='w-24'>科目编码</TableHead>
                        <TableHead>会计科目</TableHead>
                        <TableHead className='hidden sm:table-cell'>
                          分录摘要
                        </TableHead>
                        <TableHead className='text-right'>借方 (USD)</TableHead>
                        <TableHead className='text-right'>贷方 (USD)</TableHead>
                        <TableHead className='hidden text-right md:table-cell'>
                          折合本位币 (RMB)
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedVoucher.entries.map((entry) => {
                        const rmbBase =
                          entry.debitUsd > 0 ? entry.debitUsd : entry.creditUsd
                        return (
                          <TableRow key={entry.id}>
                            <TableCell className='font-mono text-xs text-muted-foreground'>
                              {entry.accountCode}
                            </TableCell>
                            <TableCell className='text-sm font-medium'>
                              {entry.accountName}
                            </TableCell>
                            <TableCell className='hidden max-w-[200px] truncate text-xs text-muted-foreground sm:table-cell'>
                              {entry.summary}
                            </TableCell>
                            <TableCell className='text-right font-mono text-sm tabular-nums'>
                              {entry.debitUsd > 0
                                ? formatUsd(entry.debitUsd)
                                : '-'}
                            </TableCell>
                            <TableCell className='text-right font-mono text-sm tabular-nums'>
                              {entry.creditUsd > 0
                                ? formatUsd(entry.creditUsd)
                                : '-'}
                            </TableCell>
                            <TableCell className='hidden text-right font-mono text-xs text-muted-foreground tabular-nums md:table-cell'>
                              {formatRmb(rmbBase)}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={3} className='font-semibold'>
                          <div className='flex items-center gap-2'>
                            <span>合计</span>
                            <Badge
                              variant='outline'
                              className='border-emerald-500/30 bg-emerald-500/10 text-[11px] font-normal text-emerald-700 dark:text-emerald-300'
                            >
                              借贷平衡校验通过（差额 $0.00）
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className='text-right font-mono font-bold tabular-nums'>
                          {formatUsd(selectedVoucher.totalDebitUsd)}
                        </TableCell>
                        <TableCell className='text-right font-mono font-bold tabular-nums'>
                          {formatUsd(selectedVoucher.totalCreditUsd)}
                        </TableCell>
                        <TableCell className='hidden text-right font-mono text-xs font-semibold tabular-nums md:table-cell'>
                          {formatRmb(selectedVoucher.totalDebitUsd)}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>

                {/* Optional Manual Adjustment Note */}
                {selectedVoucher.status !== 'posted' && (
                  <div className='space-y-1.5'>
                    <Label htmlFor='voucher-adjust-note' className='text-xs'>
                      复核 / 调整备注（标记人工调整时可选填）
                    </Label>
                    <Textarea
                      id='voucher-adjust-note'
                      rows={2}
                      placeholder='例如：核对 Wayfair 破损索赔照片后再确认是否计入售后费用...'
                      value={adjustNote}
                      onChange={(e) => setAdjustNote(e.target.value)}
                    />
                  </div>
                )}

                {selectedVoucher.status === 'manual_adjust' &&
                  selectedVoucher.adjustReason && (
                    <div className='rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300'>
                      当前调整备注：{selectedVoucher.adjustReason}
                    </div>
                  )}
                </div>
              </div>

              <SheetFooter className='border-t px-6 py-4'>
                <div className='flex w-full flex-wrap items-center justify-between gap-2'>
                  <Button
                    variant='outline'
                    onClick={() => setSelectedVoucherId(null)}
                  >
                    关闭
                  </Button>
                  {selectedVoucher.status !== 'posted' ? (
                    <div className='flex flex-wrap gap-2'>
                      <Button
                        variant='outline'
                        onClick={() => handleMarkManualAdjust(selectedVoucher)}
                      >
                        <Wrench className='mr-1.5 h-4 w-4' />
                        标记人工调整
                      </Button>
                      <Button
                        disabled={Boolean(
                          selectedVoucher.hasUnresolvedException
                        )}
                        title={
                          selectedVoucher.hasUnresolvedException
                            ? '存在未闭环关联差异，禁止过账'
                            : '一键审核过账'
                        }
                        onClick={() => handlePostVoucher(selectedVoucher)}
                      >
                        {selectedVoucher.hasUnresolvedException ? (
                          <>
                            <AlertTriangle className='mr-1.5 h-4 w-4' />
                            未闭环差异禁止过账
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className='mr-1.5 h-4 w-4' />
                            一键审核过账
                          </>
                        )}
                      </Button>
                    </div>
                  ) : (
                    <Badge
                      variant='outline'
                      className='border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-700 dark:text-emerald-300'
                    >
                      <CheckCircle2 className='mr-1.5 h-3.5 w-3.5' />
                      该凭证已审核过账至总账
                    </Badge>
                  )}
                </div>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
