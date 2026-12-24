import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Database,
  GitBranch,
  Layers,
  PanelRightOpen,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  LAYER_META,
  LINEAGE_TABLES,
  type LineageTableNode,
  type WarehouseLayer,
} from '../data/governance-data'

const LAYER_ORDER: WarehouseLayer[] = ['ods', 'dwd', 'dws', 'ads']

const QUICK_SCENARIOS = [
  {
    label: '防膨胀核心：dws_order_sku_finance',
    tableId: 'dws_order_sku_finance',
  },
  {
    label: '利润终端：ads_sku_profit_monthly',
    tableId: 'ads_sku_profit_monthly',
  },
  {
    label: '拆箱包裹：dwd_shipment_package',
    tableId: 'dwd_shipment_package',
  },
  {
    label: '字段变更影响：ods_wayfair_dsv_csv',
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

  const tableMap = useMemo(() => {
    const map = new Map<string, LineageTableNode>()
    for (const item of LINEAGE_TABLES) {
      map.set(item.id, item)
    }
    return map
  }, [])

  const selectedTable = tableMap.get(selectedId) ?? LINEAGE_TABLES[0]

  const { upstreamSet, downstreamSet } = useMemo(() => {
    return {
      upstreamSet: collectAncestors(selectedId, tableMap),
      downstreamSet: collectDescendants(selectedId, tableMap),
    }
  }, [selectedId, tableMap])

  const handleSelectNode = (id: string, openDrawer = true) => {
    setSelectedId(id)
    if (openDrawer) {
      setDetailOpen(true)
    }
  }

  return (
    <div className='flex flex-col gap-5'>
      {/* 快捷场景切换 + 图例 + 详情抽屉入口 */}
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3.5'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-xs font-medium text-muted-foreground'>
            快捷血缘视角：
          </span>
          {QUICK_SCENARIOS.map((sc) => (
            <Button
              key={sc.tableId}
              size='sm'
              variant={selectedId === sc.tableId ? 'default' : 'outline'}
              className='h-7 text-xs'
              onClick={() => handleSelectNode(sc.tableId, false)}
            >
              {sc.label}
            </Button>
          ))}
        </div>

        <div className='flex flex-wrap items-center gap-3 text-xs text-muted-foreground'>
          <span className='inline-flex items-center gap-1.5'>
            <span className='h-2.5 w-2.5 rounded-full bg-primary' />
            当前选中
          </span>
          <span className='inline-flex items-center gap-1.5'>
            <span className='h-2.5 w-2.5 rounded-full bg-blue-500' />
            上游依赖（<span className='tabular-nums'>{upstreamSet.size}</span>）
          </span>
          <span className='inline-flex items-center gap-1.5'>
            <span className='h-2.5 w-2.5 rounded-full bg-emerald-500' />
            下游受影响（
            <span className='tabular-nums'>{downstreamSet.size}</span>）
          </span>
          <Button
            size='sm'
            variant='secondary'
            className='h-7 gap-1.5 text-xs'
            onClick={() => setDetailOpen(true)}
          >
            <PanelRightOpen className='h-3.5 w-3.5' />
            查看当前表详情
          </Button>
        </div>
      </div>

      {/* 四层数仓流向卡片画布 */}
      <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-4'>
        {LAYER_ORDER.map((layer, idx) => {
          const meta = LAYER_META[layer]
          const nodes = LINEAGE_TABLES.filter((t) => t.layer === layer)

          return (
            <div key={layer} className='relative flex flex-col gap-3'>
              {/* 列头 */}
              <Card className={cn('border-t-2', meta.accentBorder)}>
                <CardHeader className='p-3.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <Badge
                        variant='outline'
                        className={cn('font-mono text-xs', meta.badgeClass)}
                      >
                        {meta.code}
                      </Badge>
                      <CardTitle className='text-sm'>{meta.title}</CardTitle>
                    </div>
                    {idx < LAYER_ORDER.length - 1 && (
                      <ArrowRight className='hidden h-4 w-4 text-muted-foreground/70 xl:block' />
                    )}
                  </div>
                  <CardDescription className='text-xs'>
                    {meta.subtitle}
                  </CardDescription>
                </CardHeader>
              </Card>

              {/* 该分层下的表节点 */}
              <div className='flex flex-1 flex-col gap-2.5'>
                {nodes.map((node) => {
                  const isSelected = node.id === selectedId
                  const isUpstream = upstreamSet.has(node.id)
                  const isDownstream = downstreamSet.has(node.id)
                  const isDimmed = !isSelected && !isUpstream && !isDownstream

                  return (
                    <button
                      key={node.id}
                      type='button'
                      onClick={() => handleSelectNode(node.id, true)}
                      className={cn(
                        'group w-full rounded-lg border bg-card p-3 text-left transition-all hover:border-primary/60 hover:shadow-sm',
                        isSelected &&
                          'border-primary bg-primary/5 ring-2 ring-primary/20',
                        isUpstream &&
                          'border-blue-500/60 bg-blue-500/5 dark:bg-blue-500/10',
                        isDownstream &&
                          'border-emerald-500/60 bg-emerald-500/5 dark:bg-emerald-500/10',
                        isDimmed && 'opacity-45 hover:opacity-85'
                      )}
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1.5'>
                            <Database className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                            <span className='truncate font-mono text-xs font-semibold'>
                              {node.tableName}
                            </span>
                          </div>
                          <p className='mt-1 text-xs font-medium text-foreground/90'>
                            {node.cnName}
                          </p>
                        </div>

                        {isSelected && (
                          <Badge className='shrink-0 text-[10px]'>当前</Badge>
                        )}
                        {isUpstream && (
                          <Badge
                            variant='outline'
                            className='shrink-0 border-blue-500/40 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-300'
                          >
                            上游
                          </Badge>
                        )}
                        {isDownstream && (
                          <Badge
                            variant='outline'
                            className='shrink-0 border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300'
                          >
                            下游
                          </Badge>
                        )}
                      </div>

                      <p className='mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground'>
                        粒度：{node.grain}
                      </p>

                      {node.alertNote && (
                        <div className='mt-2 flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400'>
                          <AlertTriangle className='h-3 w-3 shrink-0' />
                          <span className='truncate'>上游新增字段待处理</span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* 表加工逻辑与单号详情：右侧 Sheet 抽屉 */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex flex-wrap items-center gap-2'>
              <GitBranch className='h-4 w-4 text-primary' />
              <SheetTitle className='font-mono text-base'>
                {selectedTable.tableName}
              </SheetTitle>
              <Badge
                variant='outline'
                className={cn(
                  'font-mono text-xs',
                  LAYER_META[selectedTable.layer].badgeClass
                )}
              >
                {LAYER_META[selectedTable.layer].code} ·{' '}
                {LAYER_META[selectedTable.layer].title}
              </Badge>
            </div>
            <SheetDescription className='flex flex-wrap items-center justify-between gap-2 text-xs'>
              <span>{selectedTable.cnName}</span>
              <Badge
                variant='secondary'
                className='font-mono text-[11px] font-normal'
              >
                调度 Job：{selectedTable.relatedJob}
              </Badge>
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-5'>
              {selectedTable.alertNote && (
                <Alert className='border-rose-500/40 bg-rose-500/5 text-rose-700 dark:text-rose-300'>
                  <AlertTriangle className='h-4 w-4 text-rose-600 dark:text-rose-400' />
                  <AlertTitle>上游 Schema 变更影响提示</AlertTitle>
                  <AlertDescription className='text-xs'>
                    {selectedTable.alertNote}
                  </AlertDescription>
                </Alert>
              )}

              {selectedTable.antiInflationNote && (
                <Alert className='border-violet-500/40 bg-violet-500/5'>
                  <ShieldCheck className='h-4 w-4 text-violet-600 dark:text-violet-400' />
                  <AlertTitle className='text-violet-700 dark:text-violet-300'>
                    先聚合再 Join 防膨胀规范
                  </AlertTitle>
                  <AlertDescription className='text-xs text-foreground/90'>
                    {selectedTable.antiInflationNote}
                  </AlertDescription>
                </Alert>
              )}

              <div className='space-y-2.5 rounded-lg border bg-muted/30 p-3.5'>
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
                  <Sparkles className='mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500' />
                  <span className='leading-relaxed text-muted-foreground'>
                    <strong className='text-foreground'>单据串联验证：</strong>
                    {selectedTable.sampleCase}
                  </span>
                </div>
              </div>

              <div className='space-y-3 rounded-lg border bg-muted/30 p-3.5'>
                <div>
                  <p className='text-xs font-semibold text-blue-700 dark:text-blue-300'>
                    直接上游依赖（
                    <span className='tabular-nums'>
                      {selectedTable.upstreamIds.length}
                    </span>
                    ）
                  </p>
                  <div className='mt-2 flex flex-wrap gap-1.5'>
                    {selectedTable.upstreamIds.length > 0 ? (
                      selectedTable.upstreamIds.map((id) => (
                        <Button
                          key={id}
                          size='sm'
                          variant='outline'
                          className='h-6 px-2 font-mono text-[11px]'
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

                <Separator />

                <div>
                  <p className='text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
                    直接下游消费（
                    <span className='tabular-nums'>
                      {selectedTable.downstreamIds.length}
                    </span>
                    ）
                  </p>
                  <div className='mt-2 flex flex-wrap gap-1.5'>
                    {selectedTable.downstreamIds.length > 0 ? (
                      selectedTable.downstreamIds.map((id) => (
                        <Button
                          key={id}
                          size='sm'
                          variant='outline'
                          className='h-6 px-2 font-mono text-[11px]'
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
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
