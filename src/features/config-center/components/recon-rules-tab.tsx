import { useState } from 'react'
import {
  ArrowLeftRight,
  Columns3,
  KeyRound,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

interface ExtraReconColumns {
  matchKeys: boolean
  tolerance: boolean
  updatedAt: boolean
}

export function ReconRulesTab({
  rules,
  onToggleRule,
  onSaveRule,
}: ReconRulesTabProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<
    '全部' | ReconScenarioCategory
  >('全部')
  const [extraColumns, setExtraColumns] = useState<ExtraReconColumns>({
    matchKeys: false,
    tolerance: false,
    updatedAt: false,
  })

  // Sheet state
  const [sheetOpen, setSheetOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<'matching' | 'policy'>('matching')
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
      rule.id.toLowerCase().includes(q) ||
      rule.leftSource.toLowerCase().includes(q) ||
      rule.rightSource.toLowerCase().includes(q) ||
      rule.matchKeys.toLowerCase().includes(q) ||
      rule.autoPolicy.toLowerCase().includes(q)
    const matchesCategory =
      categoryFilter === '全部' || rule.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const extraCount = Object.values(extraColumns).filter(Boolean).length

  const handleOpenEdit = (rule: ReconRuleItem) => {
    setEditingRule(rule)
    setDrawerTab('matching')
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
    setDrawerTab('matching')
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
      setDrawerTab('matching')
      return
    }
    if (!formMatchKeys.trim()) {
      toast.error('请填写匹配主键')
      setDrawerTab('matching')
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

  const totalColSpan = 6 + extraCount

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
              className='h-8 pl-8 text-xs'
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

        <div className='flex items-center gap-2'>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='h-8 gap-1.5 text-xs'
              >
                <Columns3 className='h-3.5 w-3.5' />
                列设置
                {extraCount > 0 && (
                  <span className='rounded bg-muted px-1 text-[10px] tabular-nums'>
                    +{extraCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align='end' className='w-56 p-3'>
              <div className='mb-2 text-xs font-medium text-foreground'>
                展开辅助列
              </div>
              <div className='space-y-2'>
                <label className='flex cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground'>
                  <Checkbox
                    checked={extraColumns.matchKeys}
                    onCheckedChange={() =>
                      setExtraColumns((prev) => ({
                        ...prev,
                        matchKeys: !prev.matchKeys,
                      }))
                    }
                  />
                  <span>匹配主键</span>
                </label>
                <label className='flex cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground'>
                  <Checkbox
                    checked={extraColumns.tolerance}
                    onCheckedChange={() =>
                      setExtraColumns((prev) => ({
                        ...prev,
                        tolerance: !prev.tolerance,
                      }))
                    }
                  />
                  <span>容差阈值</span>
                </label>
                <label className='flex cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground'>
                  <Checkbox
                    checked={extraColumns.updatedAt}
                    onCheckedChange={() =>
                      setExtraColumns((prev) => ({
                        ...prev,
                        updatedAt: !prev.updatedAt,
                      }))
                    }
                  />
                  <span>更新时间</span>
                </label>
              </div>
              <p className='mt-2.5 border-t pt-2 text-[11px] text-muted-foreground'>
                点击任意规则行可在抽屉中查看并编辑完整主键与容差参数。
              </p>
            </PopoverContent>
          </Popover>

          <Button
            size='sm'
            className='h-8 gap-1.5 text-xs'
            onClick={handleOpenCreate}
          >
            <Plus className='h-3.5 w-3.5' />
            新建规则
          </Button>
        </div>
      </div>

      {/* Main Table: Strictly 6 default columns, 0 horizontal overflow at 1440px */}
      <div className='rounded-lg border bg-card'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-[250px]'>规则名称 / 编号</TableHead>
              <TableHead className='w-[270px]'>对账双端来源</TableHead>
              {extraColumns.matchKeys && <TableHead>匹配主键</TableHead>}
              {extraColumns.tolerance && <TableHead>容差阈值</TableHead>}
              <TableHead className='w-[115px] whitespace-nowrap'>
                跨日窗口
              </TableHead>
              <TableHead className='w-[190px]'>自动处理策略</TableHead>
              {extraColumns.updatedAt && (
                <TableHead className='whitespace-nowrap'>更新时间</TableHead>
              )}
              <TableHead className='w-[68px] text-center'>启用</TableHead>
              <TableHead className='w-[56px] text-right'>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRules.map((rule) => {
              const sourcePair = `${rule.leftSource} ↔ ${rule.rightSource}`
              return (
                <TableRow
                  key={rule.id}
                  className='cursor-pointer'
                  onClick={() => handleOpenEdit(rule)}
                >
                  <TableCell>
                    <div className='flex max-w-[240px] flex-col gap-0.5'>
                      <div className='flex items-center gap-1.5'>
                        <span
                          className='truncate font-medium'
                          title={rule.name}
                        >
                          {rule.name}
                        </span>
                        <span className='shrink-0 rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground'>
                          {rule.scenarioTag}
                        </span>
                      </div>
                      <span
                        className='truncate text-xs text-muted-foreground'
                        title={`${rule.category} · ${rule.id}`}
                      >
                        {rule.category} ·{' '}
                        <span className='font-mono'>{rule.id}</span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div
                      className='max-w-[260px] truncate text-xs text-foreground'
                      title={sourcePair}
                    >
                      {sourcePair}
                    </div>
                  </TableCell>
                  {extraColumns.matchKeys && (
                    <TableCell>
                      <code
                        className='block max-w-[220px] truncate rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground'
                        title={rule.matchKeys}
                      >
                        {rule.matchKeys}
                      </code>
                    </TableCell>
                  )}
                  {extraColumns.tolerance && (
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
                  )}
                  <TableCell className='text-xs text-foreground tabular-nums whitespace-nowrap'>
                    {rule.crossDayWindowLabel}
                  </TableCell>
                  <TableCell>
                    <div
                      className='max-w-[180px] truncate text-xs text-foreground'
                      title={
                        rule.autoPolicyDetail
                          ? `${rule.autoPolicy}：${rule.autoPolicyDetail}`
                          : rule.autoPolicy
                      }
                    >
                      {rule.autoPolicy}
                    </div>
                  </TableCell>
                  {extraColumns.updatedAt && (
                    <TableCell className='text-xs text-muted-foreground tabular-nums whitespace-nowrap'>
                      {rule.updatedAt}
                    </TableCell>
                  )}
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
                          查看 / 编辑规则
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}

            {filteredRules.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={totalColSpan}
                  className='py-10 text-center text-sm text-muted-foreground'
                >
                  未找到符合条件的对账规则
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* L2 75vw Rule Detail / Edit Sheet with L3 Tabs */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side='right' size='l2'>
          <SheetHeader className='border-b bg-background px-6 py-4 pe-12'>
            <SheetTitle className='flex flex-wrap items-center gap-2.5'>
              <ArrowLeftRight className='h-4 w-4 text-primary' />
              <span>{editingRule ? editingRule.name : '新建对账规则'}</span>
              {editingRule && (
                <StatusDot
                  tone={editingRule.enabled ? 'success' : 'neutral'}
                  label={editingRule.enabled ? '已启用' : '已停用'}
                />
              )}
            </SheetTitle>
            <SheetDescription className='text-xs'>
              {editingRule
                ? `编号 ${editingRule.id} · ${editingRule.category} · 更新于 ${editingRule.updatedAt}`
                : '定义新的跨系统自动对账规则，保存后立即在当前工作空间生效'}
            </SheetDescription>
          </SheetHeader>

          <Tabs
            value={drawerTab}
            onValueChange={(v) => setDrawerTab(v as 'matching' | 'policy')}
            className='flex min-h-0 flex-1 flex-col'
          >
            <div className='border-b bg-muted/20 px-6 py-2'>
              <TabsList className='grid w-full max-w-md grid-cols-2'>
                <TabsTrigger value='matching' className='gap-1.5 text-xs'>
                  <KeyRound className='h-3.5 w-3.5' />
                  匹配主键与容差
                </TabsTrigger>
                <TabsTrigger value='policy' className='gap-1.5 text-xs'>
                  <ShieldCheck className='h-3.5 w-3.5' />
                  自动处置策略
                </TabsTrigger>
              </TabsList>
            </div>

            <div className='flex-1 overflow-y-auto px-6 py-5'>
              {/* L3 Tab 1: 匹配主键与容差 */}
              <TabsContent value='matching' className='m-0 space-y-5'>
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
                    <Label htmlFor='recon-window-days'>
                      跨日挂账窗口（天）
                    </Label>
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
              </TabsContent>

              {/* L3 Tab 2: 自动处置策略 */}
              <TabsContent value='policy' className='m-0 space-y-5'>
                <div className='rounded-lg border bg-muted/20 p-4 text-xs'>
                  <div className='font-medium text-foreground'>
                    当前规则匹配摘要
                  </div>
                  <div className='mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3'>
                    <div>
                      <span className='text-muted-foreground'>双端来源：</span>
                      <span className='font-medium'>
                        {formLeftSource || '未填写'} ↔{' '}
                        {formRightSource || '未填写'}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>容差阈值：</span>
                      <span className='font-mono font-medium tabular-nums'>
                        {formToleranceAmount || '$0.00'}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>跨日窗口：</span>
                      <span className='font-medium tabular-nums'>
                        {formWindowLabel || `${formWindowDays} 天`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='recon-policy'>自动核销 / 异常处理策略</Label>
                  <Select
                    value={formAutoPolicy}
                    onValueChange={setFormAutoPolicy}
                  >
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
                  <Label htmlFor='recon-policy-detail'>
                    策略说明与关联单据示例
                  </Label>
                  <Textarea
                    id='recon-policy-detail'
                    rows={5}
                    value={formAutoPolicyDetail}
                    onChange={(e) => setFormAutoPolicyDetail(e.target.value)}
                    placeholder='描述差额去向、异常工单流转规则或典型对账单号示例...'
                  />
                </div>
              </TabsContent>
            </div>
          </Tabs>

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
