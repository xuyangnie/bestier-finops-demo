import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Calculator,
  Eye,
  HelpCircle,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusDot } from '@/components/ui/status-dot'
import {
  Table,
  TableBody,
  TableCell,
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
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  type ComputedSkuProfitRow,
  DEFAULT_ENTITY,
  DEFAULT_PERIOD,
  formatMoney,
} from '@/features/sku-profit/data'
import { DrilldownSheet } from '@/features/sku-profit/drilldown-sheet'
import { ProfitDetailSheet } from '@/features/sku-profit/profit-detail-sheet'
import { useSkuProfit } from '@/features/sku-profit/sku-profit-context'

export const Route = createFileRoute('/_authenticated/sku-profit/compare')({
  component: SameSkuComparePage,
})

const COMPARABLE_SKUS = [
  {
    sku: 'BS-DESK-001',
    label: 'BS-DESK-001 · Bestier 63" L 型电竞桌（Amazon 3P vs Walmart DI）',
  },
  {
    sku: 'BS-CAB-002',
    label: 'BS-CAB-002 · Bestier 工业风储物边柜（Amazon 3P vs Home Depot DSV）',
  },
  {
    sku: 'BS-TV-003',
    label: 'BS-TV-003 · Bestier 70" LED 电视柜（Amazon 3P vs Wayfair DSV）',
  },
]

function SameSkuComparePage() {
  const navigate = useNavigate()
  const {
    currency,
    setCurrency,
    rentPublished,
    unmappedDemoEnabled,
    compareSku,
    setCompareSku,
    setRentDrawerOpen,
    allRows,
    resetDemo,
  } = useSkuProfit()

  const [detailRowId, setDetailRowId] = useState<string | null>(null)
  const [drilldownOpen, setDrilldownOpen] = useState(false)
  const [drilldownCaseId, setDrilldownCaseId] = useState('AMZ-202601-8801')
  const [drilldownRowId, setDrilldownRowId] = useState<string | null>(null)

  const matchedRows = useMemo(
    () => allRows.filter((r) => r.sku === compareSku),
    [allRows, compareSku]
  )

  const detailRow = useMemo(
    () => allRows.find((r) => r.id === detailRowId) ?? null,
    [allRows, detailRowId]
  )
  const drilldownRow = useMemo(
    () => allRows.find((r) => r.id === drilldownRowId) ?? null,
    [allRows, drilldownRowId]
  )

  const desk3p = matchedRows.find((r) => r.id === 'row-desk-3p')
  const deskDi = matchedRows.find((r) => r.id === 'row-desk-di')
  const isDeskPair = Boolean(desk3p && deskDi)

  const unitDiffUsd =
    desk3p &&
    deskDi &&
    desk3p.unitContribution !== null &&
    deskDi.unitContribution !== null
      ? deskDi.unitContribution - desk3p.unitContribution
      : null

  const goToRentAllocation = () => {
    setRentDrawerOpen(true)
    navigate({ to: '/sku-profit/allocation' })
  }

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
      label: '单件平台费用 / 折让',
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
      getValue: (r) =>
        formatMoney(r.contributionProfit, currency, { signed: true }),
    },
  ]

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
            <h1 className='text-2xl font-bold tracking-tight'>同款渠道对比</h1>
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
                  aria-label='对比口径与假设说明'
                >
                  <HelpCircle className='h-3.5 w-3.5' />
                </button>
              </TooltipTrigger>
              <TooltipContent side='bottom' className='max-w-xs space-y-1 text-xs'>
                <p>核算主体：{DEFAULT_ENTITY}</p>
                <p>
                  同款、同期间、同币种、同采购成本口径对比（只改变查看范围，不改变分摊分母）。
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
          </div>
        </div>

        {/* 商品选择器 */}
        <div className='flex flex-wrap items-center gap-2.5'>
          <span className='text-xs font-medium text-muted-foreground'>
            锁定标准 SKU：
          </span>
          <Select value={compareSku} onValueChange={setCompareSku}>
            <SelectTrigger className='h-8 w-full max-w-[480px] sm:w-[480px] text-xs'>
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

        {/* 核心单件差额紧凑提示条 */}
        {isDeskPair && unitDiffUsd !== null && (
          <div className='flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 px-4 py-2.5'>
            <div className='flex min-w-0 flex-wrap items-center gap-2 text-xs'>
              <StatusDot
                tone={rentPublished ? 'info' : 'warning'}
                label={rentPublished ? '仓租已计入' : '仓租待分摊'}
              />
              <span className='font-medium text-foreground'>
                {rentPublished ? (
                  <>
                    Walmart DI 每件多贡献{' '}
                    <span className='font-mono text-sm font-semibold text-primary tabular-nums'>
                      {formatMoney(unitDiffUsd, currency, { decimals: 2 })}
                    </span>
                    <span className='ml-1.5 text-muted-foreground font-normal'>
                      （Amazon US {formatMoney(desk3p!.unitContribution!, currency, { decimals: 2 })} vs Walmart DI {formatMoney(deskDi!.unitContribution!, currency, { decimals: 2 })}）
                    </span>
                  </>
                ) : (
                  <>
                    当前已计费用下 Walmart DI 每件多贡献{' '}
                    <span className='font-mono text-sm font-semibold tabular-nums'>
                      {formatMoney(unitDiffUsd, currency, { decimals: 2 })}
                    </span>
                    <span className='ml-1.5 text-muted-foreground font-normal'>
                      （Amazon US 尚有 2 月美仓 A 仓租待计入）
                    </span>
                  </>
                )}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type='button'
                    className='inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                    aria-label='查看差异说明与决策边界'
                  >
                    <HelpCircle className='h-3.5 w-3.5' />
                  </button>
                </TooltipTrigger>
                <TooltipContent side='bottom' className='max-w-sm space-y-1.5 text-xs'>
                  <p>
                    {rentPublished
                      ? `Amazon US 单件贡献已由 ${formatMoney(26.4, currency, { decimals: 2 })} 降至 ${formatMoney(desk3p!.unitContribution!, currency, { decimals: 2 })}（含 2 月美仓 A 仓租 ${formatMoney(-1512, currency)}），Walmart DI 保持 ${formatMoney(28.65, currency, { decimals: 2 })}。`
                      : '2 月美国仓 A 专属区月租（WH-US-202602-01）尚未发布分摊；发布后 Amazon US 单件贡献将进一步下降，DI 整柜直发不受影响。'}
                  </p>
                  <p className='text-muted-foreground'>
                    决策边界提示：以上仅比较当期单件经营贡献，未纳入供货量上限、DI Net 60 账期资金占用及库存周转风险，不可据此直接将全部销量切至 DI。
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
            <Button
              type='button'
              size='sm'
              variant={rentPublished ? 'outline' : 'default'}
              onClick={goToRentAllocation}
              className='h-7 shrink-0 gap-1.5 text-xs'
            >
              <Calculator className='h-3.5 w-3.5' />
              {rentPublished ? '复算仓租分摊结果' : '去分摊仓租并重看差距'}
            </Button>
          </div>
        )}

        {/* 横向单件指标并排对比表 */}
        <div className='max-w-4xl overflow-x-auto rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='w-[220px] pl-4 text-xs'>
                  单件 / 总额指标维度
                </TableHead>
                {matchedRows.map((r) => (
                  <TableHead key={r.id} className='text-right text-xs'>
                    <div className='inline-flex items-center justify-end gap-1.5'>
                      <span>{r.channelSite}</span>
                      <span className='inline-block rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground'>
                        {r.channelMode}
                      </span>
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
              {/* 底部直达利润构成行 */}
              <TableRow className='bg-muted/20 hover:bg-muted/20'>
                <TableCell className='pl-4 text-xs text-muted-foreground'>
                  明细复算入口
                </TableCell>
                {matchedRows.map((r) => (
                  <TableCell key={`action-${r.id}`} className='text-right'>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-7 gap-1.5 text-xs'
                      onClick={() => setDetailRowId(r.id)}
                    >
                      <Eye className='h-3.5 w-3.5' />
                      查 {r.channelSite} 利润构成
                    </Button>
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Main>

      <ProfitDetailSheet
        open={Boolean(detailRow)}
        onOpenChange={(open) => {
          if (!open) setDetailRowId(null)
        }}
        row={detailRow}
        currency={currency}
        rentPublished={rentPublished}
        onOpenOrderDrilldown={(caseId) => {
          setDetailRowId(null)
          setDrilldownCaseId(caseId)
          setDrilldownRowId(detailRow?.id ?? null)
          setDrilldownOpen(true)
        }}
        onGoToRentAllocation={goToRentAllocation}
        onOpenSameSkuCompare={(sku) => setCompareSku(sku)}
      />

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
