import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Database,
  GitBranch,
  Layers,
  PanelRightOpen,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  CORE_DICTIONARY_TABLES,
  LAYER_META,
  LINEAGE_TABLES,
  type LineageTableNode,
  type WarehouseLayer,
} from '../data/governance-data'

const LAYER_ORDER: WarehouseLayer[] = ['ods', 'dwd', 'dws', 'ads']

const QUICK_SCENARIOS = [
  {
    label: '防膨胀核心 · dws_order_sku_finance',
    tableId: 'dws_order_sku_finance',
  },
  {
    label: '利润终端 · ads_sku_profit_monthly',
    tableId: 'ads_sku_profit_monthly',
  },
  {
    label: '拆箱包裹 · dwd_shipment_package',
    tableId: 'dwd_shipment_package',
  },
  {
    label: '变更影响 · ods_wayfair_dsv_csv',
    tableId: 'ods_wayfair_dsv_csv',
  },
]

function collectAncestors(
  startId: string,
  tableMap: Map<string, LineageTableNode>
): Set<string> {
  const visited = new Set<string>()
  const queue = [...(tableMap.get(startId)?.upstreamIds ?? [])]
  while (queue.length > 0) {
    const curr = queue.shift()!
    if (visited.has(curr)) continue
    visited.add(curr)
    const node = tableMap.get(curr)
    if (node) {
      for (const up of node.upstreamIds) {
        if (!visited.has(up)) queue.push(up)
      }
    }
  }
  return visited
}

function collectDescendants(
  startId: string,
  tableMap: Map<string, LineageTableNode>
): Set<string> {
  const visited = new Set<string>()
  const queue = [...(tableMap.get(startId)?.downstreamIds ?? [])]
  while (queue.length > 0) {
    const curr = queue.shift()!
    if (visited.has(curr)) continue
    visited.add(curr)
    const node = tableMap.get(curr)
    if (node) {
      for (const down of node.downstreamIds) {
        if (!visited.has(down)) queue.push(down)
      }
    }
  }
  return visited
}

export function LineageTab() {
  const [selectedId, setSelectedId] = useState<string>('dws_order_sku_finance')
  const [detailOpen, setDetailOpen] = useState<boolean>(false)
  const [layerFilter, setLayerFilter] = useState<'all' | WarehouseLayer>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [drawerTab, setDrawerTab] = useState<'deps' | 'fields' | 'meta'>('deps')

  const tableMap = useMemo(() => {
    const map = new Map<string, LineageTableNode>()
    for (const item of LINEAGE_TABLES) {
      map.set(item.id, item)
    }
    return map
  }, [])

  const selectedTable = tableMap.get(selectedId) ?? LINEAGE_TABLES[0]

  const matchedDictionary = useMemo(
    () =>
      CORE_DICTIONARY_TABLES.find(
        (t) => t.tableName === selectedTable.tableName
      ) ?? null,
    [selectedTable.tableName]
  )

  const { upstreamSet, downstreamSet } = useMemo(() => {
    return {
      upstreamSet: collectAncestors(selectedId, tableMap),
      downstreamSet: collectDescendants(selectedId, tableMap),
    }
  }, [selectedId, tableMap])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const visibleLayers = useMemo(
    () => (layerFilter === 'all' ? LAYER_ORDER : [layerFilter]),
    [layerFilter]
  )

  const handleSelectNode = (id: string, openDrawer = true) => {
    setSelectedId(id)
    if (openDrawer) {
      setDetailOpen(true)
    }
  }

  return (
    <div className='flex flex-col gap-3.5'>
      {/* 单行紧凑工具栏：左快捷血缘视角下拉，右分层筛选 + 搜索框 + 详情入口 */}
      <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <Select
            value={selectedId}
            onValueChange={(val) => handleSelectNode(val, false)}
          >
            <SelectTrigger
              size='sm'
              className='h-8 w-[268px] text-xs'
              aria-label='快捷血缘视角'
            >
              <SelectValue placeholder='选择快捷血缘视角' />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>快捷血缘视角</SelectLabel>
                {QUICK_SCENARIOS.map((sc) => (
                  <SelectItem
                    key={sc.tableId}
                    value={sc.tableId}
                    className='text-xs'
                  >
                    {sc.label}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectSeparator />
              <SelectGroup>
                <SelectLabel>全部数仓表（16）</SelectLabel>
                {LINEAGE_TABLES.filter(
                  (t) => !QUICK_SCENARIOS.some((s) => s.tableId === t.id)
                ).map((t) => (
                  <SelectItem key={t.id} value={t.id} className='text-xs'>
                    <span className='font-mono'>{t.tableName}</span>
                    <span className='text-muted-foreground'>· {t.cnName}</span>
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <span className='hidden text-xs text-muted-foreground sm:inline-flex items-center gap-1.5'>
            <span>
              上游 <strong className='font-mono text-foreground tabular-nums'>{upstreamSet.size}</strong>
            </span>
            <span>·</span>
            <span>
              下游 <strong className='font-mono text-foreground tabular-nums'>{downstreamSet.size}</strong>
            </span>
          </span>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Select
            value={layerFilter}
            onValueChange={(val) =>
              setLayerFilter(val as 'all' | WarehouseLayer)
            }
          >
            <SelectTrigger
              size='sm'
              className='h-8 w-[124px] text-xs'
              aria-label='分层筛选'
            >
              <SelectValue placeholder='全部分层' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all' className='text-xs'>
                全部分层 (16)
              </SelectItem>
              {LAYER_ORDER.map((layer) => {
                const count = LINEAGE_TABLES.filter(
                  (t) => t.layer === layer
                ).length
                return (
                  <SelectItem key={layer} value={layer} className='text-xs'>
                    {LAYER_META[layer].code} ({count})
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>

          <div className='relative w-[188px]'>
            <Search className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='搜索表名或中文名...'
              className='h-8 pl-7 text-xs'
            />
          </div>

          <Button
            size='sm'
            variant='outline'
            className='h-8 gap-1.5 text-xs'
            onClick={() => setDetailOpen(true)}
          >
            <PanelRightOpen className='h-3.5 w-3.5' />
            表详情
          </Button>
        </div>
      </div>

      {/* 四层数仓泳道画布（16 张表紧凑卡片，1440×900 首屏完整一览无余） */}
      <div
        className={cn(
          'grid gap-3',
          visibleLayers.length === 1
            ? 'grid-cols-1 max-w-xl'
            : 'md:grid-cols-2 xl:grid-cols-4'
        )}
      >
        {visibleLayers.map((layer, idx) => {
          const meta = LAYER_META[layer]
          const allLayerNodes = LINEAGE_TABLES.filter((t) => t.layer === layer)
          const nodes = normalizedQuery
            ? allLayerNodes.filter(
                (t) =>
                  t.tableName.toLowerCase().includes(normalizedQuery) ||
                  t.cnName.toLowerCase().includes(normalizedQuery) ||
                  t.grain.toLowerCase().includes(normalizedQuery)
              )
            : allLayerNodes

          return (
            <div
              key={layer}
              className='flex flex-col gap-2 rounded-lg border bg-muted/15 p-2.5'
            >
              {/* 极简灰泳道列头 */}
              <div className='flex items-center justify-between gap-2 border-b pb-2'>
                <div className='flex items-center gap-1.5 min-w-0'>
                  <span className='rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground'>
                    {meta.code}
                  </span>
                  <span className='truncate text-xs font-medium text-muted-foreground'>
                    {meta.title}
                  </span>
                  <span className='font-mono text-[11px] tabular-nums text-muted-foreground/70'>
                    {nodes.length}
                  </span>
                </div>
                {layerFilter === 'all' && idx < visibleLayers.length - 1 && (
                  <ArrowRight className='hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/50 xl:block' />
                )}
              </div>

              {/* 紧凑双行表卡片（~56-60px 高） */}
              <div className='flex flex-1 flex-col gap-2'>
                {nodes.length === 0 ? (
                  <div className='flex h-14 items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground'>
                    无匹配数据表
                  </div>
                ) : (
                  nodes.map((node) => {
                    const isSelected = node.id === selectedId
                    const isUpstream = upstreamSet.has(node.id)
                    const isDownstream = downstreamSet.has(node.id)
                    const isDimmed = !isSelected && !isUpstream && !isDownstream
                    const relationLabel = isSelected
                      ? '当前选中'
                      : isUpstream
                        ? '上游依赖'
                        : isDownstream
                          ? '下游受影响'
                          : '非当前链路'

                    return (
                      <Tooltip key={node.id}>
                        <TooltipTrigger asChild>
                          <button
                            type='button'
                            onClick={() => handleSelectNode(node.id, true)}
                            className={cn(
                              'group flex min-h-[56px] w-full flex-col justify-center rounded-md border bg-card px-3 py-2 text-left transition-all hover:border-primary/60',
                              isSelected &&
                                'border-primary bg-primary/[0.04] ring-1 ring-primary/25',
                              !isSelected &&
                                !isDimmed &&
                                'border-border bg-card',
                              isDimmed && 'opacity-40 hover:opacity-85'
                            )}
                          >
                            <div className='flex items-center gap-1.5 min-w-0'>
                              <Database className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                              <span className='truncate font-mono text-xs font-medium text-foreground'>
                                {node.tableName}
                              </span>
                              {node.alertNote && (
                                <span
                                  className='ms-auto h-1.5 w-1.5 shrink-0 rounded-full bg-destructive'
                                  aria-label='上游新增字段待处理'
                                />
                              )}
                            </div>
                            <p className='mt-0.5 truncate pl-5 text-[11px] text-muted-foreground'>
                              {node.cnName}
                            </p>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent
                          side='top'
                          className='max-w-xs space-y-1 text-xs'
                        >
                          <div className='font-mono font-semibold'>
                            {node.tableName}
                          </div>
                          <div>
                            {node.cnName} · {relationLabel}
                          </div>
                          <div className='opacity-85'>粒度：{node.grain}</div>
                          {node.alertNote && (
                            <div className='text-rose-200'>
                              告警：上游新增字段待处理
                            </div>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* L2 75vw 表血缘与结构详情抽屉（内分 L3 Tabs：上下游依赖 / 字段级血缘 / 表元数据） */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-[75vw] sm:max-w-[75vw] lg:min-w-[760px] max-w-[1200px]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex flex-wrap items-center gap-2'>
              <GitBranch className='h-4 w-4 text-primary' />
              <SheetTitle className='font-mono text-base'>
                {selectedTable.tableName}
              </SheetTitle>
              <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                {LAYER_META[selectedTable.layer].code} ·{' '}
                {LAYER_META[selectedTable.layer].title}
              </span>
              {selectedTable.alertNote && (
                <span className='inline-flex items-center gap-1.5 rounded bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive'>
                  <span className='h-1.5 w-1.5 rounded-full bg-destructive' />
                  Schema 变更待处理
                </span>
              )}
            </div>
            <SheetDescription className='flex flex-wrap items-center justify-between gap-2 text-xs'>
              <span>{selectedTable.cnName}</span>
              <span className='font-mono text-[11px] text-muted-foreground'>
                调度 Job：{selectedTable.relatedJob}
              </span>
            </SheetDescription>
          </SheetHeader>

          <Tabs
            value={drawerTab}
            onValueChange={(v) =>
              setDrawerTab(v as 'deps' | 'fields' | 'meta')
            }
            className='flex min-h-0 flex-1 flex-col gap-0'
          >
            <div className='border-b bg-muted/20 px-6 py-2'>
              <TabsList className='h-8'>
                <TabsTrigger value='deps' className='text-xs'>
                  上下游依赖（{selectedTable.upstreamIds.length} /{' '}
                  {selectedTable.downstreamIds.length}）
                </TabsTrigger>
                <TabsTrigger value='fields' className='text-xs'>
                  字段级血缘
                  {matchedDictionary
                    ? `（${matchedDictionary.columns.length}）`
                    : ''}
                </TabsTrigger>
                <TabsTrigger value='meta' className='text-xs'>
                  表元数据
                </TabsTrigger>
              </TabsList>
            </div>

            {/* L3 Tab 1：上下游依赖 */}
            <TabsContent
              value='deps'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              <div className='space-y-5'>
                {selectedTable.alertNote && (
                  <Alert className='border-destructive/40 bg-destructive/5 text-destructive'>
                    <AlertTriangle className='h-4 w-4' />
                    <AlertTitle className='text-xs font-semibold'>
                      上游 Schema 变更影响提示
                    </AlertTitle>
                    <AlertDescription className='text-xs'>
                      {selectedTable.alertNote}
                    </AlertDescription>
                  </Alert>
                )}

                {selectedTable.antiInflationNote && (
                  <Alert className='border-border bg-muted/40'>
                    <ShieldCheck className='h-4 w-4 text-primary' />
                    <AlertTitle className='text-xs font-semibold'>
                      先聚合再 Join 防膨胀规范
                    </AlertTitle>
                    <AlertDescription className='text-xs text-muted-foreground'>
                      {selectedTable.antiInflationNote}
                    </AlertDescription>
                  </Alert>
                )}

                <div className='grid gap-4 md:grid-cols-2'>
                  <div className='space-y-2.5 rounded-lg border bg-card p-4'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='font-semibold text-foreground'>
                        直接上游依赖
                      </span>
                      <span className='font-mono text-muted-foreground tabular-nums'>
                        直接 {selectedTable.upstreamIds.length} · 全链路{' '}
                        {upstreamSet.size}
                      </span>
                    </div>
                    <div className='flex flex-wrap gap-1.5'>
                      {selectedTable.upstreamIds.length > 0 ? (
                        selectedTable.upstreamIds.map((id) => (
                          <Button
                            key={id}
                            size='sm'
                            variant='outline'
                            className='h-7 px-2 font-mono text-[11px]'
                            onClick={() => handleSelectNode(id, true)}
                          >
                            {id}
                          </Button>
                        ))
                      ) : (
                        <span className='text-xs text-muted-foreground'>
                          最上游原始接入表（无数仓上游）
                        </span>
                      )}
                    </div>
                  </div>

                  <div className='space-y-2.5 rounded-lg border bg-card p-4'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='font-semibold text-foreground'>
                        直接下游消费
                      </span>
                      <span className='font-mono text-muted-foreground tabular-nums'>
                        直接 {selectedTable.downstreamIds.length} · 全链路{' '}
                        {downstreamSet.size}
                      </span>
                    </div>
                    <div className='flex flex-wrap gap-1.5'>
                      {selectedTable.downstreamIds.length > 0 ? (
                        selectedTable.downstreamIds.map((id) => (
                          <Button
                            key={id}
                            size='sm'
                            variant='outline'
                            className='h-7 px-2 font-mono text-[11px]'
                            onClick={() => handleSelectNode(id, true)}
                          >
                            {id}
                          </Button>
                        ))
                      ) : (
                        <span className='text-xs text-muted-foreground'>
                          终端应用只读表（供 BI / 对账 / AI 查询）
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className='space-y-2.5 rounded-lg border bg-muted/25 p-4'>
                  <div className='flex items-center gap-1.5 text-xs font-semibold'>
                    <Layers className='h-3.5 w-3.5 text-primary' />
                    加工逻辑摘要与表粒度
                  </div>
                  <p className='text-xs font-medium text-foreground'>
                    表粒度：{selectedTable.grain}
                  </p>
                  <p className='text-xs leading-relaxed text-muted-foreground'>
                    {selectedTable.sqlSummary}
                  </p>
                  <Separator className='my-2' />
                  <div className='flex items-start gap-1.5 text-xs'>
                    <Sparkles className='mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                    <span className='leading-relaxed text-muted-foreground'>
                      <strong className='text-foreground'>
                        单据串联验证：
                      </strong>
                      {selectedTable.sampleCase}
                    </span>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* L3 Tab 2：字段级血缘 */}
            <TabsContent
              value='fields'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              <div className='space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/25 px-3.5 py-2.5 text-xs'>
                  <span className='text-muted-foreground'>
                    来源上游表：
                    <span className='font-mono text-foreground'>
                      {selectedTable.upstreamIds.length > 0
                        ? selectedTable.upstreamIds.join(' , ')
                        : '外部系统原始接入（API / CSV / ERP）'}
                    </span>
                  </span>
                  {matchedDictionary && (
                    <span className='font-mono text-muted-foreground'>
                      主键：{matchedDictionary.primaryKey}
                    </span>
                  )}
                </div>

                {matchedDictionary ? (
                  <div className='rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='text-xs'>字段名</TableHead>
                          <TableHead className='text-xs'>数据类型</TableHead>
                          <TableHead className='text-xs'>约束</TableHead>
                          <TableHead className='text-xs'>脱敏等级</TableHead>
                          <TableHead className='text-xs'>
                            口径与加工说明
                          </TableHead>
                          <TableHead className='text-xs'>样例值</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {matchedDictionary.columns.map((col) => (
                          <TableRow key={col.name} className='text-xs'>
                            <TableCell className='font-mono font-medium'>
                              {col.name}
                            </TableCell>
                            <TableCell className='font-mono text-[11px] text-muted-foreground'>
                              {col.dataType}
                            </TableCell>
                            <TableCell className='font-mono text-[11px] text-muted-foreground'>
                              {[
                                col.isPk && 'PK',
                                col.isFk && 'FK',
                                col.isMoneyField && '金额',
                              ]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </TableCell>
                            <TableCell className='text-[11px]'>
                              {col.sensitivity.startsWith('L3') ? (
                                <span className='inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400'>
                                  <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
                                  {col.sensitivity}
                                </span>
                              ) : (
                                <span className='text-muted-foreground'>
                                  {col.sensitivity}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className='max-w-[260px] text-muted-foreground'>
                              {col.description}
                            </TableCell>
                            <TableCell className='font-mono text-[11px] text-foreground'>
                              {col.example}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className='space-y-3 rounded-lg border bg-card p-4 text-xs'>
                    <div className='font-semibold text-foreground'>
                      字段加工规则与来源映射
                    </div>
                    <p className='leading-relaxed text-muted-foreground'>
                      {selectedTable.sqlSummary}
                    </p>
                    <Separator />
                    <div className='grid gap-3 sm:grid-cols-2'>
                      <div>
                        <div className='text-muted-foreground'>输出粒度</div>
                        <div className='mt-1 font-medium text-foreground'>
                          {selectedTable.grain}
                        </div>
                      </div>
                      <div>
                        <div className='text-muted-foreground'>
                          验证样本字段值
                        </div>
                        <div className='mt-1 text-foreground'>
                          {selectedTable.sampleCase}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* L3 Tab 3：表元数据 */}
            <TabsContent
              value='meta'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              <div className='space-y-4'>
                <div className='grid gap-3 sm:grid-cols-2'>
                  {[
                    { label: '物理表名', value: selectedTable.tableName, mono: true },
                    { label: '中文名称', value: selectedTable.cnName },
                    {
                      label: '数仓分层',
                      value: `${LAYER_META[selectedTable.layer].code} · ${LAYER_META[selectedTable.layer].title}`,
                    },
                    { label: '调度任务 Job', value: selectedTable.relatedJob, mono: true },
                    { label: '数据粒度', value: selectedTable.grain },
                    {
                      label: '上下游依赖数',
                      value: `上游 ${selectedTable.upstreamIds.length} 张 / 下游 ${selectedTable.downstreamIds.length} 张`,
                    },
                    ...(matchedDictionary
                      ? [
                          { label: '所属业务域', value: matchedDictionary.domain },
                          { label: '逻辑主键', value: matchedDictionary.primaryKey, mono: true },
                          { label: '更新策略', value: matchedDictionary.updateStrategy },
                          { label: '更新模式', value: matchedDictionary.updateMode },
                          { label: '脱敏等级', value: matchedDictionary.sensitivity },
                          { label: '预估数据量', value: matchedDictionary.rowEstimate },
                          { label: '数据负责人', value: matchedDictionary.owner },
                        ]
                      : []),
                  ].map((item) => (
                    <div
                      key={item.label}
                      className='rounded-md border bg-card px-3.5 py-2.5 text-xs'
                    >
                      <div className='text-[11px] text-muted-foreground'>
                        {item.label}
                      </div>
                      <div
                        className={cn(
                          'mt-1 font-medium text-foreground break-all',
                          item.mono && 'font-mono'
                        )}
                      >
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>

                {(matchedDictionary?.antiInflationRule ||
                  selectedTable.antiInflationNote) && (
                  <div className='rounded-md border bg-muted/30 p-3.5 text-xs'>
                    <div className='font-semibold text-foreground'>
                      防膨胀与口径约束
                    </div>
                    <p className='mt-1 leading-relaxed text-muted-foreground'>
                      {matchedDictionary?.antiInflationRule ??
                        selectedTable.antiInflationNote}
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>
    </div>
  )
}
