import { useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  CheckCircle2,
  Eye,
  FlaskConical,
  MoreHorizontal,
  Power,
  Search as SearchIcon,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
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
import { Input } from '@/components/ui/input'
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
import { Switch } from '@/components/ui/switch'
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
import {
  type VoucherOwnerSystem,
  type VoucherRuleItem,
} from '../voucher-rules-data'

interface VoucherRulesTabProps {
  rules: VoucherRuleItem[]
  onToggleRule: (id: string, enabled: boolean) => void
}

type ColKey =
  | 'bizScene'
  | 'channelScope'
  | 'ownerSystem'
  | 'summaryDimension'
  | 'ruleVersion'
  | 'enabled'

const COL_LABELS: Record<ColKey, string> = {
  bizScene: '业务场景',
  channelScope: '适用渠道',
  ownerSystem: '制证责任系统',
  summaryDimension: '汇总维度',
  ruleVersion: '规则版本',
  enabled: '启用状态',
}

export function VoucherRulesTab({ rules, onToggleRule }: VoucherRulesTabProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [ownerFilter, setOwnerFilter] = useState<'ALL' | VoucherOwnerSystem>(
    'ALL'
  )
  const [visibleCols, setVisibleCols] = useState<Record<ColKey, boolean>>({
    bizScene: true,
    channelScope: true,
    ownerSystem: true,
    summaryDimension: true,
    ruleVersion: true,
    enabled: true,
  })
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null)
  const [dryRunShown, setDryRunShown] = useState(false)

  const toggleCol = (key: ColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rules.filter((r) => {
      if (ownerFilter !== 'ALL' && r.ownerSystem !== ownerFilter) return false
      if (!q) return true
      return (
        r.name.toLowerCase().includes(q) ||
        r.ruleCode.toLowerCase().includes(q) ||
        r.bizScene.toLowerCase().includes(q) ||
        r.channelScope.toLowerCase().includes(q) ||
        r.ownerSystem.toLowerCase().includes(q)
      )
    })
  }, [rules, searchQuery, ownerFilter])

  const selectedRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId) ?? null,
    [rules, selectedRuleId]
  )

  const openRuleDetail = (rule: VoucherRuleItem, runDryRun = false) => {
    setSelectedRuleId(rule.id)
    setDryRunShown(runDryRun)
    if (runDryRun) {
      toast.success(`已完成 ${rule.ruleCode} 历史样例试算`, {
        duration: 2800,
        description: rule.dryRunSample.note,
      })
    }
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className='space-y-4'>
        {/* Filter Bar */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='relative w-64'>
              <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder='搜索规则名称 / 编码 / 场景...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='h-9 pl-8 text-sm'
              />
            </div>

            <Select
              value={ownerFilter}
              onValueChange={(v) =>
                setOwnerFilter(v as 'ALL' | VoucherOwnerSystem)
              }
            >
              <SelectTrigger className='h-9 w-40 text-xs'>
                <SelectValue placeholder='制证责任系统' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>全部责任系统</SelectItem>
                <SelectItem value='业财平台制证'>业财平台制证</SelectItem>
                <SelectItem value='财务 ERP 负责'>财务 ERP 负责</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-9 gap-1.5'>
                <MixerHorizontalIcon className='h-4 w-4' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel>显示列</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(COL_LABELS) as ColKey[]).map((key) => (
                <DropdownMenuCheckboxItem
                  key={key}
                  checked={visibleCols[key]}
                  onCheckedChange={() => toggleCol(key)}
                >
                  {COL_LABELS[key]}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Atomic Single-Line Table */}
        <div className='overflow-x-auto rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>规则名称</TableHead>
                {visibleCols.bizScene && <TableHead>业务场景</TableHead>}
                {visibleCols.channelScope && <TableHead>适用渠道</TableHead>}
                {visibleCols.ownerSystem && <TableHead>制证责任系统</TableHead>}
                {visibleCols.summaryDimension && (
                  <TableHead>汇总维度</TableHead>
                )}
                {visibleCols.ruleVersion && <TableHead>版本</TableHead>}
                {visibleCols.enabled && <TableHead>状态</TableHead>}
                <TableHead className='sticky right-0 bg-card text-right shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRules.map((rule) => (
                <TableRow
                  key={rule.id}
                  className='cursor-pointer hover:bg-muted/50'
                  onClick={() => openRuleDetail(rule, false)}
                >
                  <TableCell className='text-sm font-medium'>
                    {rule.name}
                  </TableCell>
                  {visibleCols.bizScene && (
                    <TableCell>
                      <Badge variant='outline' className='text-xs font-normal'>
                        {rule.bizScene}
                      </Badge>
                    </TableCell>
                  )}
                  {visibleCols.channelScope && (
                    <TableCell className='text-xs text-muted-foreground'>
                      {rule.channelScope}
                    </TableCell>
                  )}
                  {visibleCols.ownerSystem && (
                    <TableCell>
                      <Badge
                        variant='outline'
                        className={
                          rule.ownerSystem === '业财平台制证'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
                        }
                      >
                        {rule.ownerSystem}
                      </Badge>
                    </TableCell>
                  )}
                  {visibleCols.summaryDimension && (
                    <TableCell className='max-w-[240px]'>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className='block truncate text-xs text-muted-foreground'>
                            {rule.summaryDimension}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent className='max-w-sm text-xs'>
                          {rule.summaryDimension}
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                  )}
                  {visibleCols.ruleVersion && (
                    <TableCell className='font-mono text-xs text-muted-foreground'>
                      {rule.ruleVersion}
                    </TableCell>
                  )}
                  {visibleCols.enabled && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={(checked) => {
                          onToggleRule(rule.id, checked)
                          toast.info(
                            `${rule.name} 已${checked ? '启用' : '停用'}`,
                            {
                              duration: 2400,
                              description: '已记账凭证保留原规则版本不受影响。',
                            }
                          )
                        }}
                        aria-label={`切换 ${rule.name} 启用状态`}
                      />
                    </TableCell>
                  )}
                  <TableCell
                    className='sticky right-0 bg-card text-right shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'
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
                      <DropdownMenuContent align='end' className='w-48'>
                        <DropdownMenuItem
                          onClick={() => openRuleDetail(rule, false)}
                        >
                          <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          查看规则与科目映射
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => openRuleDetail(rule, true)}
                        >
                          <FlaskConical className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          历史样例试算
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            onToggleRule(rule.id, !rule.enabled)
                            toast.info(
                              `${rule.name} 已${!rule.enabled ? '启用' : '停用'}`,
                              { duration: 2400 }
                            )
                          }}
                        >
                          <Power className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          {rule.enabled ? '停用规则' : '启用规则'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* 75vw Right-Side Rule Detail & Dry-Run Sheet */}
        <Sheet
          open={Boolean(selectedRule)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedRuleId(null)
              setDryRunShown(false)
            }
          }}
        >
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
          >
            {selectedRule && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Badge variant='outline' className='font-mono'>
                      {selectedRule.ruleCode}
                    </Badge>
                    <Badge
                      variant='outline'
                      className={
                        selectedRule.ownerSystem === '业财平台制证'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
                      }
                    >
                      {selectedRule.ownerSystem}
                    </Badge>
                    <Badge variant='outline'>{selectedRule.bizScene}</Badge>
                  </div>
                  <SheetTitle className='mt-1 text-lg'>
                    {selectedRule.name}
                  </SheetTitle>
                  <SheetDescription>
                    {selectedRule.entity} · {selectedRule.ledgerBook} · 适用渠道{' '}
                    {selectedRule.channelScope} · 更新于{' '}
                    {selectedRule.updatedAt}
                  </SheetDescription>
                </SheetHeader>

                <div className='flex-1 overflow-y-auto px-6 py-5'>
                  <div className='space-y-5'>
                    {/* Key Policy Grid */}
                    <div className='grid gap-3 sm:grid-cols-2'>
                      <div className='rounded-lg border bg-muted/20 p-3.5 text-xs'>
                        <div className='font-semibold text-foreground'>
                          触发条件
                        </div>
                        <p className='mt-1 leading-relaxed text-muted-foreground'>
                          {selectedRule.triggerCondition}
                        </p>
                      </div>
                      <div className='rounded-lg border bg-muted/20 p-3.5 text-xs'>
                        <div className='font-semibold text-foreground'>
                          汇总维度与汇率政策
                        </div>
                        <p className='mt-1 leading-relaxed text-muted-foreground'>
                          维度：{selectedRule.summaryDimension}
                          <br />
                          汇率：{selectedRule.currencyPolicy}
                        </p>
                      </div>
                    </div>

                    {/* Required Evidences */}
                    <div className='space-y-2'>
                      <div className='text-sm font-semibold'>必备业务依据</div>
                      <div className='flex flex-wrap gap-2'>
                        {selectedRule.requiredEvidence.map((ev) => (
                          <Badge
                            key={ev}
                            variant='secondary'
                            className='gap-1 font-normal'
                          >
                            <ShieldCheck className='h-3 w-3 text-emerald-600' />
                            {ev}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Exception Policy */}
                    <div className='rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs'>
                      <div className='font-semibold text-amber-800 dark:text-amber-300'>
                        异常处理与边界策略
                      </div>
                      <p className='mt-1 leading-relaxed text-muted-foreground'>
                        {selectedRule.exceptionPolicy}
                      </p>
                    </div>

                    {/* Account Mapping Table */}
                    <div className='space-y-2'>
                      <div className='text-sm font-semibold'>
                        借贷科目与辅助核算映射
                      </div>
                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className='w-16'>方向</TableHead>
                              <TableHead className='w-28'>科目编码</TableHead>
                              <TableHead>会计科目</TableHead>
                              <TableHead>辅助核算</TableHead>
                              <TableHead>取数公式</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedRule.accountMappings.map((m, idx) => (
                              <TableRow key={idx}>
                                <TableCell>
                                  <Badge
                                    variant='outline'
                                    className={
                                      m.side === '借方'
                                        ? 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                    }
                                  >
                                    {m.side}
                                  </Badge>
                                </TableCell>
                                <TableCell className='font-mono text-xs text-muted-foreground'>
                                  {m.accountCode}
                                </TableCell>
                                <TableCell className='text-sm font-medium'>
                                  {m.accountName}
                                </TableCell>
                                <TableCell className='text-xs text-muted-foreground'>
                                  {m.auxiliary}
                                </TableCell>
                                <TableCell className='text-xs text-muted-foreground'>
                                  {m.formula}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    {/* Historical Sample Dry-Run Box */}
                    {dryRunShown && (
                      <div className='rounded-lg border border-primary/30 bg-primary/5 p-4 text-xs'>
                        <div className='flex items-center justify-between gap-2'>
                          <span className='flex items-center gap-1.5 font-semibold text-primary'>
                            <CheckCircle2 className='h-4 w-4' />
                            历史样例试算结果（样例日{' '}
                            {selectedRule.dryRunSample.sampleDate}）
                          </span>
                          <Badge variant='outline' className='bg-background'>
                            拟生成 {selectedRule.dryRunSample.generatedVoucherCount}{' '}
                            张草稿
                          </Badge>
                        </div>
                        <div className='mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4'>
                          <div className='rounded border bg-background p-2'>
                            <div className='text-muted-foreground'>
                              来源总笔数
                            </div>
                            <div className='mt-0.5 font-mono text-sm font-semibold tabular-nums'>
                              {selectedRule.dryRunSample.totalSourceCount} 笔
                            </div>
                          </div>
                          <div className='rounded border bg-background p-2'>
                            <div className='text-muted-foreground'>
                              正常制证
                            </div>
                            <div className='mt-0.5 font-mono text-sm font-semibold text-emerald-600 tabular-nums'>
                              {selectedRule.dryRunSample.normalCount} 笔
                            </div>
                          </div>
                          <div className='rounded border bg-background p-2'>
                            <div className='text-muted-foreground'>
                              差异制证
                            </div>
                            <div className='mt-0.5 font-mono text-sm font-semibold text-amber-600 tabular-nums'>
                              {selectedRule.dryRunSample.diffCount} 笔
                            </div>
                          </div>
                          <div className='rounded border bg-background p-2'>
                            <div className='text-muted-foreground'>
                              排除 / 待核实
                            </div>
                            <div className='mt-0.5 font-mono text-sm font-semibold text-rose-600 tabular-nums'>
                              {selectedRule.dryRunSample.excludedPendingCount} 笔
                            </div>
                          </div>
                        </div>
                        <p className='mt-2.5 leading-relaxed text-muted-foreground'>
                          {selectedRule.dryRunSample.note}
                        </p>
                        {selectedRule.dryRunSample.excludedReason && (
                          <p className='mt-1 text-rose-700 dark:text-rose-300'>
                            排除原因：{selectedRule.dryRunSample.excludedReason}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <SheetFooter className='border-t px-6 py-4'>
                  <div className='flex w-full flex-wrap items-center justify-between gap-2'>
                    <Button
                      variant='outline'
                      onClick={() => {
                        setSelectedRuleId(null)
                        setDryRunShown(false)
                      }}
                    >
                      关闭
                    </Button>
                    <Button
                      onClick={() => {
                        setDryRunShown(true)
                        toast.success(
                          `已完成 ${selectedRule.ruleCode} 历史样例试算`,
                          {
                            duration: 2800,
                            description: selectedRule.dryRunSample.note,
                          }
                        )
                      }}
                    >
                      <FlaskConical className='mr-1.5 h-4 w-4' />
                      用 02-18 历史样例试算
                    </Button>
                  </div>
                </SheetFooter>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}
