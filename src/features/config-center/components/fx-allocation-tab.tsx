import { useState } from 'react'
import {
  ArrowRightLeft,
  Coins,
  Globe,
  History,
  MoreHorizontal,
  Pencil,
  SlidersHorizontal,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import type {
  AllocationRuleItem,
  ExchangeRateItem,
  RuleVersionRecord,
} from '../data'

interface FxAllocationTabProps {
  exchangeRates: ExchangeRateItem[]
  allocationRules: AllocationRuleItem[]
  ruleVersions: RuleVersionRecord[]
  onUpdateRate: (id: string, rateToRmb: number, rateToUsd: number) => void
  onUpdateAllocationRule: (
    ruleId: string,
    newBasis: string,
    newFormulaDesc: string,
    changeNote: string
  ) => void
}

export function FxAllocationTab({
  exchangeRates,
  allocationRules,
  ruleVersions,
  onUpdateRate,
  onUpdateAllocationRule,
}: FxAllocationTabProps) {
  const [rateFilter, setRateFilter] = useState<string>('全部口径')
  const [historyOpen, setHistoryOpen] = useState(false)

  // Edit FX dialog
  const [editingRate, setEditingRate] = useState<ExchangeRateItem | null>(null)
  const [formRateRmb, setFormRateRmb] = useState('')
  const [formRateUsd, setFormRateUsd] = useState('')

  // Edit Allocation rule dialog
  const [editingRule, setEditingRule] = useState<AllocationRuleItem | null>(null)
  const [formBasis, setFormBasis] = useState('')
  const [formFormula, setFormFormula] = useState('')
  const [formChangeNote, setFormChangeNote] = useState('')

  const currentVersion =
    ruleVersions.find((v) => v.isCurrent) ?? ruleVersions[0]

  const filteredRates = exchangeRates.filter(
    (item) => rateFilter === '全部口径' || item.rateType === rateFilter
  )

  const handleOpenEditRate = (item: ExchangeRateItem) => {
    setEditingRate(item)
    setFormRateRmb(item.rateToRmb.toFixed(4))
    setFormRateUsd(item.rateToUsd.toFixed(4))
  }

  const handleSaveRate = () => {
    if (!editingRate) return
    const nextRmb = Number(formRateRmb)
    const nextUsd = Number(formRateUsd)
    if (!Number.isFinite(nextRmb) || nextRmb <= 0 || !Number.isFinite(nextUsd) || nextUsd <= 0) {
      toast.error('请输入有效的正数汇率')
      return
    }
    onUpdateRate(editingRate.id, nextRmb, nextUsd)
    toast.success(
      `已更新 ${editingRate.currency}（${editingRate.rateType}）为 1 ${editingRate.currency} = ${nextRmb.toFixed(4)} RMB`
    )
    setEditingRate(null)
  }

  const handleOpenEditRule = (rule: AllocationRuleItem) => {
    setEditingRule(rule)
    setFormBasis(rule.basis)
    setFormFormula(rule.formulaDesc)
    setFormChangeNote(`调整「${rule.name}」分摊参数`)
  }

  const handleSaveRule = () => {
    if (!editingRule) return
    onUpdateAllocationRule(
      editingRule.id,
      formBasis.trim() || editingRule.basis,
      formFormula.trim() || editingRule.formulaDesc,
      formChangeNote.trim() || `调整「${editingRule.name}」分摊口径`
    )
    toast.success('分摊规则已保存并生成新版本留痕，可用于后续账期核算与回溯重算')
    setEditingRule(null)
  }

  return (
    <div className='flex flex-col gap-6'>
      {/* Multi-currency Exchange Rates */}
      <Card>
        <CardHeader className='pb-4'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <div>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Coins className='h-4 w-4 text-primary' />
                多币种汇率维表（账期 2026-02）
              </CardTitle>
              <CardDescription className='mt-1'>
                区分「月度统一记账汇率」（月度利润表折算，基准{' '}
                <span className='font-medium text-foreground tabular-nums'>
                  1 USD = 7.2000 RMB
                </span>
                ）与「交易日汇率」（银行结汇与汇兑损益核销）
              </CardDescription>
            </div>
            <div className='flex items-center gap-2'>
              <Select value={rateFilter} onValueChange={setRateFilter}>
                <SelectTrigger className='w-44'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='全部口径'>全部汇率口径</SelectItem>
                  <SelectItem value='月度统一记账汇率'>
                    仅月度统一记账汇率
                  </SelectItem>
                  <SelectItem value='交易日汇率'>仅交易日汇率</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className='rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>币种</TableHead>
                  <TableHead>汇率口径</TableHead>
                  <TableHead className='text-right'>兑 RMB 汇率</TableHead>
                  <TableHead className='text-right'>兑 USD 汇率</TableHead>
                  <TableHead>生效周期与来源</TableHead>
                  <TableHead className='text-right'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRates.map((rate) => (
                  <TableRow key={rate.id}>
                    <TableCell>
                      <div className='flex items-center gap-2'>
                        <span className='font-mono text-sm font-semibold'>
                          {rate.currency}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {rate.currencyName}
                        </span>
                        {rate.isBase && (
                          <Badge
                            variant='outline'
                            className='border-emerald-500/40 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                          >
                            默认记账基准
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          rate.rateType === '月度统一记账汇率'
                            ? 'secondary'
                            : 'outline'
                        }
                        className='font-normal'
                      >
                        {rate.rateType}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-right font-mono text-sm font-medium tabular-nums'>
                      {rate.rateToRmb.toFixed(4)}
                    </TableCell>
                    <TableCell className='text-right font-mono text-sm tabular-nums'>
                      {rate.rateToUsd.toFixed(4)}
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-col gap-0.5 text-xs'>
                        <span className='tabular-nums'>
                          {rate.effectivePeriod}
                        </span>
                        <span className='text-muted-foreground'>
                          {rate.source}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className='text-right'>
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
                            onClick={() => handleOpenEditRate(rate)}
                          >
                            <Pencil className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                            维护汇率参数
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Allocation Rules & Versioning */}
      <Card>
        <CardHeader className='pb-4'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <CardTitle className='flex items-center gap-2 text-base'>
                  <SlidersHorizontal className='h-4 w-4 text-primary' />
                  费用分摊与账期口径规则
                </CardTitle>
                <Badge className='bg-emerald-600/15 font-mono text-xs text-emerald-700 hover:bg-emerald-600/20 dark:text-emerald-300'>
                  {currentVersion.version} · 生效账期 {currentVersion.effectiveFrom}{' '}
                  起
                </Badge>
              </div>
              <CardDescription className='mt-1'>
                定义头程海运、海外仓月租、店铺公共广告及跨平台时区的统一核算规则；所有变更自动版本化留痕，支持按历史版本回溯重算
              </CardDescription>
            </div>
            <Button
              size='sm'
              variant='outline'
              className='h-8 gap-1.5 text-xs'
              onClick={() => setHistoryOpen(true)}
            >
              <History className='h-3.5 w-3.5' />
              历史版本（
              <span className='tabular-nums'>{ruleVersions.length}</span>）
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className='grid gap-4 md:grid-cols-2'>
            {allocationRules.map((rule) => (
              <div
                key={rule.id}
                className='flex flex-col justify-between rounded-lg border bg-card p-4'
              >
                <div className='space-y-2'>
                  <div className='flex items-start justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      {rule.category === '账期口径' ? (
                        <Globe className='h-4 w-4 text-sky-600 dark:text-sky-400' />
                      ) : (
                        <ArrowRightLeft className='h-4 w-4 text-primary' />
                      )}
                      <span className='font-medium'>{rule.name}</span>
                    </div>
                    <Badge variant='secondary' className='shrink-0 text-xs'>
                      {rule.basis}
                    </Badge>
                  </div>
                  <p className='text-xs leading-relaxed text-muted-foreground'>
                    {rule.formulaDesc}
                  </p>
                </div>

                <div className='mt-4 flex items-center justify-between border-t pt-3'>
                  <span className='text-[11px] text-muted-foreground'>
                    {rule.scope}
                  </span>
                  <Button
                    size='sm'
                    variant='outline'
                    className='h-7 gap-1 px-2.5 text-xs'
                    onClick={() => handleOpenEditRule(rule)}
                  >
                    <Pencil className='h-3 w-3' />
                    调整参数
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rule Version History Sheet */}
      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <History className='h-4 w-4 text-primary' />
              规则版本变更历史
            </SheetTitle>
            <SheetDescription>
              共 {ruleVersions.length} 个版本留痕，支持按历史账期回溯重算利润与费用分摊
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='flex flex-col gap-3'>
              {ruleVersions.map((ver) => (
                <div
                  key={ver.version}
                  className='flex flex-col gap-2 rounded-lg border bg-card p-3.5 text-xs'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <span className='font-mono text-sm font-semibold'>
                        {ver.version}
                      </span>
                      <Badge
                        variant={ver.isCurrent ? 'default' : 'outline'}
                        className='text-[10px]'
                      >
                        生效账期 {ver.effectiveFrom} ~ {ver.effectiveTo}
                      </Badge>
                    </div>
                    {ver.isCurrent && (
                      <Badge
                        variant='outline'
                        className='border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300'
                      >
                        当前生效
                      </Badge>
                    )}
                  </div>
                  <p className='leading-relaxed text-muted-foreground'>
                    {ver.summary}
                  </p>
                  <div className='flex items-center justify-between border-t pt-2 text-[11px] text-muted-foreground tabular-nums'>
                    <span>操作人：{ver.operator}</span>
                    <span>{ver.updatedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Exchange Rate Sheet */}
      <Sheet
        open={Boolean(editingRate)}
        onOpenChange={(open) => {
          if (!open) setEditingRate(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Coins className='h-4 w-4 text-primary' />
              维护汇率参数
            </SheetTitle>
            <SheetDescription>
              {editingRate?.currency}（{editingRate?.currencyName}）·{' '}
              {editingRate?.rateType}
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='fx-rmb'>兑 RMB 汇率</Label>
                <Input
                  id='fx-rmb'
                  type='number'
                  step='0.0001'
                  value={formRateRmb}
                  onChange={(e) => setFormRateRmb(e.target.value)}
                  className='font-mono tabular-nums'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='fx-usd'>兑 USD 汇率</Label>
                <Input
                  id='fx-usd'
                  type='number'
                  step='0.0001'
                  value={formRateUsd}
                  onChange={(e) => setFormRateUsd(e.target.value)}
                  className='font-mono tabular-nums'
                />
              </div>
            </div>
          </div>
          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setEditingRate(null)}>
                取消
              </Button>
              <Button onClick={handleSaveRate}>保存汇率</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Edit Allocation Rule Sheet */}
      <Sheet
        open={Boolean(editingRule)}
        onOpenChange={(open) => {
          if (!open) setEditingRule(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <SlidersHorizontal className='h-4 w-4 text-primary' />
              调整分摊规则并生成新版本
            </SheetTitle>
            <SheetDescription>
              当前生效版本 {currentVersion.version} · 修改「{editingRule?.name}
              」后将自动留痕新版本号
            </SheetDescription>
          </SheetHeader>
          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='flex flex-col gap-4'>
              <div className='space-y-2'>
                <Label htmlFor='rule-basis'>分摊基准 / 口径</Label>
                <Input
                  id='rule-basis'
                  value={formBasis}
                  onChange={(e) => setFormBasis(e.target.value)}
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='rule-formula'>计算口径说明</Label>
                <Textarea
                  id='rule-formula'
                  rows={3}
                  value={formFormula}
                  onChange={(e) => setFormFormula(e.target.value)}
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='rule-note'>版本变更摘要</Label>
                <Input
                  id='rule-note'
                  value={formChangeNote}
                  onChange={(e) => setFormChangeNote(e.target.value)}
                />
              </div>
            </div>
          </div>
          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setEditingRule(null)}>
                取消
              </Button>
              <Button onClick={handleSaveRule}>保存并发布新版本</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
