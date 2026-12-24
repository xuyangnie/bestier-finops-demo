import { useState } from 'react'
import {
  ArrowLeftRight,
  Clock,
  KeyRound,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import type { ReconRuleItem, ReconScenarioCategory } from '../data'

interface ReconRulesTabProps {
  rules: ReconRuleItem[]
  onToggleRule: (id: string, enabled: boolean) => void
  onSaveRule: (rule: ReconRuleItem, isNew: boolean) => void
}

const SCENARIO_FILTERS: Array<'全部' | ReconScenarioCategory> = [
  '全部',
  '销售与退款',
  '结算与资金',
  '商超应收',
  '仓储与物流',
]

const CATEGORY_OPTIONS: ReconScenarioCategory[] = [
  '销售与退款',
  '结算与资金',
  '商超应收',
  '仓储与物流',
]

const AUTO_POLICY_PRESETS = [
  '容差内自动核销',
  '汇率尾差自动入汇兑损益',
  '破损索赔自动转异常单',
  '超期自动预警',
  '超阈值拦截入账',
  '差额分摊至 SKU',
]

export function ReconRulesTab({
  rules,
  onToggleRule,
  onSaveRule,
}: ReconRulesTabProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<
    '全部' | ReconScenarioCategory
  >('全部')

  // Sheet state
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<ReconRuleItem | null>(null)

  const [formName, setFormName] = useState('')
  const [formScenarioTag, setFormScenarioTag] = useState('')
  const [formCategory, setFormCategory] =
    useState<ReconScenarioCategory>('销售与退款')
  const [formLeftSource, setFormLeftSource] = useState('')
  const [formRightSource, setFormRightSource] = useState('')
  const [formMatchKeys, setFormMatchKeys] = useState('')
  const [formToleranceAmount, setFormToleranceAmount] = useState('')
  const [formToleranceNote, setFormToleranceNote] = useState('')
  const [formWindowDays, setFormWindowDays] = useState('7')
  const [formWindowLabel, setFormWindowLabel] = useState('')
  const [formAutoPolicy, setFormAutoPolicy] = useState('容差内自动核销')
  const [formAutoPolicyDetail, setFormAutoPolicyDetail] = useState('')

  const filteredRules = rules.filter((rule) => {
    const q = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !q ||
      rule.name.toLowerCase().includes(q) ||
      rule.leftSource.toLowerCase().includes(q) ||
      rule.rightSource.toLowerCase().includes(q) ||
      rule.matchKeys.toLowerCase().includes(q) ||
      rule.autoPolicy.toLowerCase().includes(q)
    const matchesCategory =
      categoryFilter === '全部' || rule.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const handleOpenEdit = (rule: ReconRuleItem) => {
    setEditingRule(rule)
    setFormName(rule.name)
    setFormScenarioTag(rule.scenarioTag)
    setFormCategory(rule.category)
    setFormLeftSource(rule.leftSource)
    setFormRightSource(rule.rightSource)
    setFormMatchKeys(rule.matchKeys)
    setFormToleranceAmount(rule.toleranceAmount)
    setFormToleranceNote(rule.toleranceNote ?? '')
    setFormWindowDays(String(rule.crossDayWindowDays))
    setFormWindowLabel(rule.crossDayWindowLabel)
    setFormAutoPolicy(rule.autoPolicy)
    setFormAutoPolicyDetail(rule.autoPolicyDetail ?? '')
    setSheetOpen(true)
  }

  const handleOpenCreate = () => {
    setEditingRule(null)
    setFormName('')
    setFormScenarioTag('3P')
    setFormCategory('销售与退款')
    setFormLeftSource('')
    setFormRightSource('')
    setFormMatchKeys('')
    setFormToleranceAmount('±$0.50')
    setFormToleranceNote('')
    setFormWindowDays('7')
    setFormWindowLabel('7 天')
    setFormAutoPolicy('容差内自动核销')
    setFormAutoPolicyDetail('')
    setSheetOpen(true)
  }

  const handleSave = () => {
    if (!formName.trim() || !formLeftSource.trim() || !formRightSource.trim()) {
      toast.error('请填写规则名称及对账双方数据源')
      return
    }
    if (!formMatchKeys.trim()) {
      toast.error('请填写匹配主键')
      return
    }

    const parsedDays = Math.max(1, Math.min(180, Number(formWindowDays) || 7))
    const resolvedLabel =
      formWindowLabel.trim() && formWindowLabel.includes(String(parsedDays))
        ? formWindowLabel.trim()
        : `${parsedDays} 天`

    const isNew = !editingRule
    const nextRule: ReconRuleItem = {
      id: editingRule?.id ?? `recon-custom-${Date.now()}`,
      name: formName.trim(),
      scenarioTag: formScenarioTag.trim() || '自定义',
      category: formCategory,
      leftSource: formLeftSource.trim(),
      rightSource: formRightSource.trim(),
      matchKeys: formMatchKeys.trim(),
      toleranceAmount: formToleranceAmount.trim() || '$0.00',
      toleranceNote: formToleranceNote.trim() || undefined,
      crossDayWindowDays: parsedDays,
      crossDayWindowLabel: resolvedLabel,
      autoPolicy: formAutoPolicy.trim() || '容差内自动核销',
      autoPolicyDetail: formAutoPolicyDetail.trim() || undefined,
      enabled: editingRule ? editingRule.enabled : true,
      updatedAt: '2026-02-28 15:30',
    }

    onSaveRule(nextRule, isNew)
    toast.success(
      isNew
        ? `已新建对账规则「${nextRule.name}」`
        : `已更新对账规则「${nextRule.name}」的匹配与核销策略`
    )
    setSheetOpen(false)
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <div className='relative w-full sm:w-64'>
            <Search className='absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder='搜索规则、数据源、匹配主键...'
              className='pl-8'
            />
          </div>
          <div className='flex flex-wrap items-center gap-1'>
            {SCENARIO_FILTERS.map((cat) => (
              <Button
                key={cat}
                size='sm'
                variant={categoryFilter === cat ? 'default' : 'outline'}
                onClick={() => setCategoryFilter(cat)}
                className='h-8 px-2.5 text-xs'
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <Button
          size='sm'
          className='h-8 gap-1.5 text-xs'
          onClick={handleOpenCreate}
        >
          <Plus className='h-3.5 w-3.5' />
          新建规则
        </Button>
      </div>

      <div className='rounded-lg border bg-card'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-[220px]'>对账场景与规则</TableHead>
              <TableHead className='w-[270px]'>对账双方数据源</TableHead>
              <TableHead>匹配主键</TableHead>
              <TableHead>容差阈值</TableHead>
              <TableHead>跨日窗口</TableHead>
              <TableHead>自动处理策略</TableHead>
              <TableHead className='text-center'>启用</TableHead>
              <TableHead className='text-right'>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRules.map((rule) => (
              <TableRow
                key={rule.id}
                className='cursor-pointer'
                onClick={() => handleOpenEdit(rule)}
              >
                <TableCell>
                  <div className='flex flex-col gap-1'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <span className='font-medium'>{rule.name}</span>
                      <Badge variant='secondary' className='text-[11px]'>
                        {rule.scenarioTag}
                      </Badge>
                    </div>
                    <span className='text-xs text-muted-foreground'>
                      {rule.category} · 更新于 {rule.updatedAt}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className='flex flex-col gap-1 text-xs'>
                    <div className='flex items-center gap-1.5'>
                      <Badge
                        variant='outline'
                        className='h-4 px-1 text-[10px] font-normal text-muted-foreground'
                      >
                        左
                      </Badge>
                      <span className='font-medium text-foreground'>
                        {rule.leftSource}
                      </span>
                    </div>
                    <div className='flex items-center gap-1.5'>
                      <Badge
                        variant='outline'
                        className='h-4 px-1 text-[10px] font-normal text-muted-foreground'
                      >
                        右
                      </Badge>
                      <span className='text-muted-foreground'>
                        {rule.rightSource}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className='flex items-center gap-1.5 font-mono text-xs'>
                    <KeyRound className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                    <code className='rounded bg-muted px-1.5 py-0.5 text-[11px]'>
                      {rule.matchKeys}
                    </code>
                  </div>
                </TableCell>
                <TableCell>
                  <div className='flex flex-col gap-0.5'>
                    <span className='font-mono text-xs font-medium tabular-nums'>
                      {rule.toleranceAmount}
                    </span>
                    {rule.toleranceNote && (
                      <span className='text-[11px] text-muted-foreground'>
                        {rule.toleranceNote}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant='outline'
                    className='border-sky-500/30 bg-sky-500/5 font-normal text-sky-700 tabular-nums dark:text-sky-300'
                  >
                    <Clock className='mr-1 h-3 w-3' />
                    {rule.crossDayWindowLabel}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className='flex max-w-[230px] flex-col gap-0.5'>
                    <div className='flex items-center gap-1 text-xs font-medium'>
                      <ShieldCheck className='h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400' />
                      <span>{rule.autoPolicy}</span>
                    </div>
                    {rule.autoPolicyDetail && (
                      <span className='line-clamp-2 text-[11px] text-muted-foreground'>
                        {rule.autoPolicyDetail}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell
                  className='text-center'
                  onClick={(e) => e.stopPropagation()}
                >
                  <Switch
                    checked={rule.enabled}
                    onCheckedChange={(checked) => {
                      onToggleRule(rule.id, checked)
                      toast.success(
                        `已${checked ? '启用' : '停用'}对账规则「${rule.name}」`
                      )
                    }}
                    aria-label={`切换 ${rule.name} 启用状态`}
                  />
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
                      <DropdownMenuItem onClick={() => handleOpenEdit(rule)}>
                        <Settings2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                        编辑对账规则
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}

            {filteredRules.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className='py-10 text-center text-sm text-muted-foreground'
                >
                  未找到符合条件的对账规则
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <ArrowLeftRight className='h-4 w-4 text-primary' />
              {editingRule ? '编辑对账规则' : '新建对账规则'}
            </SheetTitle>
            <SheetDescription>
              {editingRule
                ? `配置「${editingRule.name}」的双向数据源匹配主键、容差阈值、跨日挂账窗口与自动核销策略`
                : '定义新的跨系统自动对账规则，保存后立即在当前工作空间生效'}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='flex flex-col gap-4'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
              <div className='space-y-2 sm:col-span-2'>
                <Label htmlFor='recon-name'>规则名称</Label>
                <Input
                  id='recon-name'
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder='例如：平台结算与资金对账 (3P/DTC)'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='recon-category'>业务场景分类</Label>
                <Select
                  value={formCategory}
                  onValueChange={(v) =>
                    setFormCategory(v as ReconScenarioCategory)
                  }
                >
                  <SelectTrigger id='recon-category'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='recon-left'>左侧基准数据源</Label>
                <Input
                  id='recon-left'
                  value={formLeftSource}
                  onChange={(e) => setFormLeftSource(e.target.value)}
                  placeholder='例如：中台订单/退款表'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='recon-right'>右侧对账数据源</Label>
                <Input
                  id='recon-right'
                  value={formRightSource}
                  onChange={(e) => setFormRightSource(e.target.value)}
                  placeholder='例如：Amazon/Walmart 交易账单'
                />
              </div>
            </div>

            <Separator />

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
              <div className='space-y-2 sm:col-span-2'>
                <Label htmlFor='recon-keys'>匹配主键组合</Label>
                <Input
                  id='recon-keys'
                  value={formMatchKeys}
                  onChange={(e) => setFormMatchKeys(e.target.value)}
                  placeholder='例如：order_id + sku + event_type'
                  className='font-mono text-xs'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='recon-tag'>模式标签</Label>
                <Input
                  id='recon-tag'
                  value={formScenarioTag}
                  onChange={(e) => setFormScenarioTag(e.target.value)}
                  placeholder='如 3P / DSV / DI'
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='recon-tolerance'>容差阈值</Label>
                <Input
                  id='recon-tolerance'
                  value={formToleranceAmount}
                  onChange={(e) => setFormToleranceAmount(e.target.value)}
                  placeholder='例如：±$0.50 或 $0.00'
                  className='font-mono tabular-nums'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='recon-tolerance-note'>容差说明</Label>
                <Input
                  id='recon-tolerance-note'
                  value={formToleranceNote}
                  onChange={(e) => setFormToleranceNote(e.target.value)}
                  placeholder='例如：汇率尾差 / 严格核对'
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='recon-window-days'>跨日挂账窗口（天）</Label>
                <Input
                  id='recon-window-days'
                  type='number'
                  min={1}
                  max={180}
                  value={formWindowDays}
                  onChange={(e) => {
                    const val = e.target.value
                    setFormWindowDays(val)
                    if (val) setFormWindowLabel(`${val} 天`)
                  }}
                  className='tabular-nums'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='recon-window-label'>窗口展示口径</Label>
                <Input
                  id='recon-window-label'
                  value={formWindowLabel}
                  onChange={(e) => setFormWindowLabel(e.target.value)}
                  placeholder='例如：60 天 (Net 60)'
                />
              </div>
            </div>

            <Separator />

            <div className='space-y-2'>
              <Label htmlFor='recon-policy'>自动核销 / 异常处理策略</Label>
              <Select value={formAutoPolicy} onValueChange={setFormAutoPolicy}>
                <SelectTrigger id='recon-policy'>
                  <SelectValue placeholder='选择自动处理策略' />
                </SelectTrigger>
                <SelectContent>
                  {AUTO_POLICY_PRESETS.map((policy) => (
                    <SelectItem key={policy} value={policy}>
                      {policy}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='recon-policy-detail'>策略说明与关联单据示例</Label>
              <Textarea
                id='recon-policy-detail'
                rows={3}
                value={formAutoPolicyDetail}
                onChange={(e) => setFormAutoPolicyDetail(e.target.value)}
                placeholder='描述差额去向、异常工单流转规则或典型对账单号示例...'
              />
            </div>
            </div>
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setSheetOpen(false)}>
                取消
              </Button>
              <Button onClick={handleSave}>
                {editingRule ? '保存规则' : '创建规则'}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
