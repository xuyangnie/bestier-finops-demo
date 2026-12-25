import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useRouter } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowUpRight,
  Box,
  ChevronDown,
  Filter,
  GitFork,
  HelpCircle,
  Info,
  Layers,
  Link2Off,
  Maximize2,
  Minimize2,
  Move,
  Network,
  PanelRightOpen,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Table2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  ALL_NODE_CATEGORIES,
  CASE_PRESET_LIST,
  MODEL_EDGES,
  MODEL_NODES,
  NODE_CATEGORY_META,
  RELATION_CASES,
  SEARCH_INDEX,
  SKU_MULTI_HITS,
  buildCase8801WithSecondSameSkuLine,
  computeHighlightedSubgraph,
  type CaseInvariantMetric,
  type GraphMode,
  type ModelEdge,
  type ModelNode,
  type NodeCategory,
  type RelationCase,
  type RelationEdge,
  type RelationNode,
  type SkuHitCandidate,
} from '../relations-data'

const NODE_W = 228
const NODE_H = 112
const MODEL_NODE_W = 240
const MODEL_NODE_H = 126
const CANVAS_W = 1280
const CANVAS_H = 720

const MODEL_RELATION_OPTIONS = [
  { label: '1. 平台↔中台↔ERP (M:N)', edgeId: 'me-1-plat-oms' },
  { label: '2. 订单→订单行→标准SKU (1:N)', edgeId: 'me-2-ord-line' },
  { label: '3. SKU→BOM & 行↔包裹内容表', edgeId: 'me-3-line-pkg' },
  { label: '4. 退款事件↔订单行 (分配表 M:N)', edgeId: 'me-4-line-ref' },
  { label: '5. 交易↔结算→批次↔打款↔银行', edgeId: 'me-5-set-pay' },
]

interface RelationsGraphProps {
  initialMode?: GraphMode
  initialQuery?: string
  onUrlSync?: (next: { mode: GraphMode; q?: string }) => void
}

interface Point {
  x: number
  y: number
}

function buildCurvePath(
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  tx: number,
  ty: number,
  tw: number,
  th: number
): { path: string; midX: number; midY: number } {
  const dx = tx - sx
  const dy = ty - sy

  if (Math.abs(dx) < 90) {
    const startX = sx + sw / 2
    const endX = tx + tw / 2
    const goingDown = dy >= 0
    const startY = goingDown ? sy + sh : sy
    const endY = goingDown ? ty : ty + th
    const ctrlOffset = Math.max(28, Math.abs(endY - startY) * 0.45)
    const c1y = goingDown ? startY + ctrlOffset : startY - ctrlOffset
    const c2y = goingDown ? endY - ctrlOffset : endY + ctrlOffset
    const path = `M ${startX} ${startY} C ${startX} ${c1y}, ${endX} ${c2y}, ${endX} ${endY}`
    return {
      path,
      midX: (startX + endX) / 2,
      midY: (startY + endY) / 2,
    }
  }

  const goingRight = dx >= 0
  const startX = goingRight ? sx + sw : sx
  const startY = sy + sh / 2
  const endX = goingRight ? tx : tx + tw
  const endY = ty + th / 2
  const ctrlOffset = Math.max(48, Math.abs(endX - startX) * 0.42)
  const c1x = goingRight ? startX + ctrlOffset : startX - ctrlOffset
  const c2x = goingRight ? endX - ctrlOffset : endX + ctrlOffset
  const path = `M ${startX} ${startY} C ${c1x} ${startY}, ${c2x} ${endY}, ${endX} ${endY}`
  return {
    path,
    midX: (startX + endX) / 2,
    midY: (startY + endY) / 2,
  }
}

function resolveInitialQueryState(rawQuery?: string): {
  caseId: RelationCase['id']
  focusNodeId: string
  searchText: string
} {
  const q = (rawQuery ?? '').trim()
  if (q) {
    const upper = q.toUpperCase()
    const hit = SEARCH_INDEX.find(
      (item) =>
        item.query.toUpperCase() === upper ||
        item.label.toUpperCase().includes(upper)
    )
    if (hit) {
      return {
        caseId: hit.caseId,
        focusNodeId: hit.focusNodeId,
        searchText: hit.query,
      }
    }
  }
  return {
    caseId: 'AMZ-202601-8801',
    focusNodeId: 'ord-amz-8801',
    searchText: 'AMZ-202601-8801',
  }
}

function formatCompactMetricLabel(m: CaseInvariantMetric): string {
  if (m.label.includes('原商品销售')) return '原销'
  if (m.label.includes('累计净销售')) return '累计净销'
  if (m.label.includes('平台净打款')) return '净打款'
  if (m.label.includes('包裹结构')) return '包裹'
  return m.label.replace(/（.*?）/g, '').slice(0, 6)
}

function formatCompactMetricValue(m: CaseInvariantMetric): string {
  if (m.label.includes('包裹结构')) {
    const pkgMatch = m.value.match(/(\d+\s*包裹)/)
    if (pkgMatch) return pkgMatch[1]
  }
  return m.value
}

export function RelationsGraph({
  initialMode = 'order',
  initialQuery = 'AMZ-202601-8801',
  onUrlSync,
}: RelationsGraphProps) {
  const router = useRouter()

  const navigateSafe = useCallback(
    (to: string) => {
      void router.navigate({ to: to as never })
    },
    [router]
  )

  const initialResolved = useMemo(
    () => resolveInitialQueryState(initialQuery),
    [initialQuery]
  )

  const [mode, setMode] = useState<GraphMode>(initialMode)
  const [viewType, setViewType] = useState<'graph' | 'table'>('graph')

  // 查一笔单状态
  const [activeCaseId, setActiveCaseId] = useState<RelationCase['id']>(
    initialResolved.caseId
  )
  const [searchInput, setSearchInput] = useState<string>(
    initialResolved.searchText
  )
  const [searchDropdownOpen, setSearchDropdownOpen] = useState<boolean>(false)
  const [skuDisambiguation, setSkuDisambiguation] = useState<{
    sku: string
    candidates: SkuHitCandidate[]
    storeFilter: string
    dateFilter: string
  } | null>(null)

  const [collapsePackages, setCollapsePackages] = useState<boolean>(false)
  const [includeSameSkuSecondLine, setIncludeSameSkuSecondLine] =
    useState<boolean>(false)
  const [hiddenCategories, setHiddenCategories] = useState<Set<NodeCategory>>(
    () => new Set()
  )

  // 选中态（节点或边）与 L2 75vw 详情抽屉
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialResolved.focusNodeId
  )
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [selectedModelNodeId, setSelectedModelNodeId] = useState<string | null>(
    null
  )
  const [selectedModelEdgeId, setSelectedModelEdgeId] = useState<string | null>(
    'me-3-line-pkg'
  )
  const [detailSheetOpen, setDetailSheetOpen] = useState<boolean>(false)
  const [drawerTab, setDrawerTab] = useState<'summary' | 'spec'>('summary')

  // 画布缩放、平移与拖拽节点坐标覆盖（移除右侧常驻栏后 100% 宽度，默认 0.85 保证 4 列完整清晰）
  const [zoom, setZoom] = useState<number>(0.85)
  const [pan, setPan] = useState<Point>({ x: 12, y: 12 })
  const [nodePositions, setNodePositions] = useState<Record<string, Point>>({})
  const [modelPositions, setModelPositions] = useState<Record<string, Point>>(
    {}
  )

  const viewportRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    type: 'node' | 'pan'
    nodeId?: string
    startClientX: number
    startClientY: number
    originX: number
    originY: number
    moved: boolean
  } | null>(null)

  // 切换查询（支持订单号、订单行、SKU、包裹、退款、结算单、打款号反查）
  const applyQuery = useCallback(
    (rawQuery: string, syncUrl = true) => {
      const q = rawQuery.trim()
      if (!q) return
      const upper = q.toUpperCase()

      const matchedSkuKey = Object.keys(SKU_MULTI_HITS).find(
        (k) => k.toUpperCase() === upper
      )
      if (matchedSkuKey && SKU_MULTI_HITS[matchedSkuKey].length > 1) {
        setSkuDisambiguation({
          sku: matchedSkuKey,
          candidates: SKU_MULTI_HITS[matchedSkuKey],
          storeFilter: 'ALL',
          dateFilter: 'ALL',
        })
        setSearchInput(matchedSkuKey)
        setSearchDropdownOpen(false)
        return
      }

      setSkuDisambiguation(null)
      const hit = SEARCH_INDEX.find(
        (item) =>
          item.query.toUpperCase() === upper ||
          item.label.toUpperCase().includes(upper)
      )

      if (hit) {
        setActiveCaseId(hit.caseId)
        if (hit.focusNodeId.startsWith('pkg-')) {
          setCollapsePackages(false)
        }
        setSelectedNodeId(hit.focusNodeId)
        setSelectedEdgeId(null)
        setSearchInput(hit.query)
        setSearchDropdownOpen(false)
        setNodePositions({})
        if (syncUrl) {
          onUrlSync?.({ mode: 'order', q: hit.query })
        }
      }
    },
    [onUrlSync]
  )

  const activeCase: RelationCase = useMemo(() => {
    if (activeCaseId === 'AMZ-202601-8801' && includeSameSkuSecondLine) {
      return buildCase8801WithSecondSameSkuLine()
    }
    return RELATION_CASES[activeCaseId]
  }, [activeCaseId, includeSameSkuSecondLine])

  const { visibleNodes, visibleEdges } = useMemo(() => {
    let nodes = activeCase.nodes
    let edges = activeCase.edges

    if (collapsePackages && activeCase.collapsedPackageNode) {
      const groupKey = activeCase.collapsedPackageNode.groupKey
      const removedIds = new Set(
        nodes
          .filter((n) => n.collapsibleGroup === groupKey)
          .map((n) => n.id)
      )
      nodes = [
        ...nodes.filter((n) => !removedIds.has(n.id)),
        activeCase.collapsedPackageNode.node,
      ]
      edges = [
        ...edges.filter(
          (e) => !removedIds.has(e.source) && !removedIds.has(e.target)
        ),
        ...activeCase.collapsedPackageNode.edges,
      ]
    }

    const filteredNodes = nodes.filter((n) => !hiddenCategories.has(n.category))
    const visibleNodeIdSet = new Set(filteredNodes.map((n) => n.id))
    const filteredEdges = edges.filter(
      (e) => visibleNodeIdSet.has(e.source) && visibleNodeIdSet.has(e.target)
    )

    return {
      visibleNodes: filteredNodes,
      visibleEdges: filteredEdges,
    }
  }, [activeCase, collapsePackages, hiddenCategories])

  const highlighted = useMemo(() => {
    if (selectedEdgeId) {
      const edge = visibleEdges.find((e) => e.id === selectedEdgeId)
      if (edge) {
        return {
          nodeIds: new Set([edge.source, edge.target]),
          edgeIds: new Set([edge.id]),
        }
      }
    }
    return computeHighlightedSubgraph(selectedNodeId, visibleEdges)
  }, [selectedNodeId, selectedEdgeId, visibleEdges])

  const modelHighlighted = useMemo(() => {
    if (selectedModelEdgeId) {
      const edge = MODEL_EDGES.find((e) => e.id === selectedModelEdgeId)
      if (edge) {
        return {
          nodeIds: new Set([edge.source, edge.target]),
          edgeIds: new Set([edge.id]),
        }
      }
    }
    if (selectedModelNodeId) {
      const connectedEdges = MODEL_EDGES.filter(
        (e) =>
          e.source === selectedModelNodeId || e.target === selectedModelNodeId
      )
      const nSet = new Set<string>([selectedModelNodeId])
      const eSet = new Set<string>()
      for (const e of connectedEdges) {
        eSet.add(e.id)
        nSet.add(e.source)
        nSet.add(e.target)
      }
      return { nodeIds: nSet, edgeIds: eSet }
    }
    return { nodeIds: new Set<string>(), edgeIds: new Set<string>() }
  }, [selectedModelEdgeId, selectedModelNodeId])

  const selectedNode: RelationNode | null = useMemo(() => {
    if (!selectedNodeId) return null
    return visibleNodes.find((n) => n.id === selectedNodeId) ?? null
  }, [selectedNodeId, visibleNodes])

  const selectedEdge: RelationEdge | null = useMemo(() => {
    if (!selectedEdgeId) return null
    return visibleEdges.find((e) => e.id === selectedEdgeId) ?? null
  }, [selectedEdgeId, visibleEdges])

  const connectedEdgesForSelectedNode = useMemo(() => {
    if (!selectedNode) return []
    return visibleEdges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    )
  }, [selectedNode, visibleEdges])

  const selectedModelNode: ModelNode | null = useMemo(() => {
    if (!selectedModelNodeId) return null
    return MODEL_NODES.find((n) => n.id === selectedModelNodeId) ?? null
  }, [selectedModelNodeId])

  const selectedModelEdge: ModelEdge | null = useMemo(() => {
    if (!selectedModelEdgeId) return null
    return MODEL_EDGES.find((e) => e.id === selectedModelEdgeId) ?? null
  }, [selectedModelEdgeId])

  const getOrderNodePos = useCallback(
    (node: RelationNode): Point =>
      nodePositions[node.id] ?? { x: node.x, y: node.y },
    [nodePositions]
  )

  const getModelNodePos = useCallback(
    (node: ModelNode): Point =>
      modelPositions[node.id] ?? { x: node.x, y: node.y },
    [modelPositions]
  )

  const handleFitCanvas = useCallback(() => {
    const rect = viewportRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) {
      setZoom(0.85)
      setPan({ x: 12, y: 12 })
      return
    }
    const items =
      mode === 'order'
        ? visibleNodes.map((n) => ({
            ...getOrderNodePos(n),
            w: NODE_W,
            h: NODE_H,
          }))
        : MODEL_NODES.map((n) => ({
            ...getModelNodePos(n),
            w: MODEL_NODE_W,
            h: MODEL_NODE_H,
          }))

    if (items.length === 0) return

    const minX = Math.min(...items.map((i) => i.x))
    const minY = Math.min(...items.map((i) => i.y))
    const maxX = Math.max(...items.map((i) => i.x + i.w))
    const maxY = Math.max(...items.map((i) => i.y + i.h))

    const pad = 36
    const contentW = Math.max(300, maxX - minX + pad * 2)
    const contentH = Math.max(260, maxY - minY + pad * 2)

    const scaleX = rect.width / contentW
    const scaleY = rect.height / contentH
    const nextZoom = Math.max(0.55, Math.min(1.05, Math.min(scaleX, scaleY)))

    const offsetX =
      (rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom
    const offsetY =
      (rect.height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom

    setZoom(Number(nextZoom.toFixed(2)))
    setPan({ x: Math.round(offsetX), y: Math.round(offsetY) })
  }, [mode, visibleNodes, getOrderNodePos, getModelNodePos])

  const handleResetLayout = useCallback(() => {
    if (mode === 'order') {
      setNodePositions({})
    } else {
      setModelPositions({})
    }
    setZoom(0.85)
    setPan({ x: 12, y: 12 })
  }, [mode])

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragRef.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleNodePointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    nodeId: string,
    currentPos: Point
  ) => {
    e.stopPropagation()
    if (e.button !== 0) return
    dragRef.current = {
      type: 'node',
      nodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: currentPos.x,
      originY: currentPos.y,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = e.clientX - drag.startClientX
    const dy = e.clientY - drag.startClientY
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      drag.moved = true
    }

    if (drag.type === 'pan') {
      setPan({ x: drag.originX + dx, y: drag.originY + dy })
    } else if (drag.type === 'node' && drag.nodeId) {
      const nextPos = {
        x: Math.round(drag.originX + dx / zoom),
        y: Math.round(drag.originY + dy / zoom),
      }
      if (mode === 'order') {
        setNodePositions((prev) => ({ ...prev, [drag.nodeId!]: nextPos }))
      } else {
        setModelPositions((prev) => ({ ...prev, [drag.nodeId!]: nextPos }))
      }
    }
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  const filteredSuggestions = useMemo(() => {
    const q = searchInput.trim().toUpperCase()
    if (!q) return SEARCH_INDEX.slice(0, 10)
    return SEARCH_INDEX.filter(
      (item) =>
        item.query.toUpperCase().includes(q) ||
        item.label.toUpperCase().includes(q) ||
        item.note.toUpperCase().includes(q)
    ).slice(0, 10)
  }, [searchInput])

  const handleSwitchCase = useCallback(
    (caseId: RelationCase['id']) => {
      setActiveCaseId(caseId)
      setSkuDisambiguation(null)
      setSearchInput(caseId)
      setNodePositions({})
      setSelectedEdgeId(null)
      if (caseId === 'AMZ-202601-8801') {
        setSelectedNodeId('ord-amz-8801')
      } else if (caseId === 'SET-01') {
        setSelectedNodeId('set-01')
      } else {
        setSelectedNodeId('ref-b-node')
      }
      onUrlSync?.({ mode: 'order', q: caseId })
    },
    [onUrlSync]
  )

  const handleQuickPresetSelect = (val: string) => {
    if (val.startsWith('case:')) {
      const caseId = val.slice(5) as RelationCase['id']
      handleSwitchCase(caseId)
      return
    }
    if (val.startsWith('hint:')) {
      const nodeId = val.slice(5)
      if (nodeId.startsWith('pkg-')) {
        setCollapsePackages(false)
      }
      setSelectedNodeId(nodeId)
      setSelectedEdgeId(null)
      return
    }
    if (val.startsWith('query:')) {
      applyQuery(val.slice(6))
    }
  }

  const currentQuickSelectValue = useMemo(() => {
    const matchedHint = activeCase.quickFocusHints.find(
      (h) => h.nodeId === selectedNodeId
    )
    if (matchedHint) return `hint:${matchedHint.nodeId}`
    return `case:${activeCaseId}`
  }, [activeCase.quickFocusHints, selectedNodeId, activeCaseId])

  const handleModeChange = (nextMode: string) => {
    const m = nextMode === 'model' ? 'model' : 'order'
    setMode(m)
    onUrlSync?.({ mode: m, q: activeCaseId })
  }

  const toggleCategory = (cat: NodeCategory) => {
    setHiddenCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  // 构建紧凑单行汇总数字条（优先顺序：原销、累计净销、净打款、包裹）
  const orderedCompactMetrics = useMemo(() => {
    const list = [...activeCase.summaryMetrics]
    const pkgIdx = list.findIndex((m) => m.label.includes('包裹结构'))
    if (pkgIdx > -1) {
      const [pkgItem] = list.splice(pkgIdx, 1)
      list.push(pkgItem)
    }
    return list
  }, [activeCase.summaryMetrics])

  // L2 75vw 抽屉标题
  const drawerHeaderTitle = useMemo(() => {
    if (mode === 'model') {
      if (selectedModelEdge) return `关系 #${selectedModelEdge.relationNo} · ${selectedModelEdge.title}`
      if (selectedModelNode) return `${selectedModelNode.title} (${selectedModelNode.tableName})`
      return '跨系统关联模型规范'
    }
    if (selectedEdge) {
      const src = visibleNodes.find((n) => n.id === selectedEdge.source)
      const tgt = visibleNodes.find((n) => n.id === selectedEdge.target)
      return `${src?.code ?? selectedEdge.source} → ${selectedEdge.verb} → ${tgt?.code ?? selectedEdge.target}`
    }
    if (selectedNode) {
      return `${selectedNode.code} · ${selectedNode.title}`
    }
    return '跨系统单据关系详单'
  }, [
    mode,
    selectedModelEdge,
    selectedModelNode,
    selectedEdge,
    selectedNode,
    visibleNodes,
  ])

  return (
    <div className='flex flex-col gap-2.5'>
      {/* 极简模式切换栏（查一笔单 / 看关联模型 + 视图切换 + 详情抽屉入口） */}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <Tabs value={mode} onValueChange={handleModeChange}>
          <TabsList className='h-8'>
            <TabsTrigger value='order' className='gap-1.5 px-3 text-xs'>
              <Search className='h-3.5 w-3.5' />
              查一笔单
            </TabsTrigger>
            <TabsTrigger value='model' className='gap-1.5 px-3 text-xs'>
              <Network className='h-3.5 w-3.5' />
              看关联模型
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className='flex items-center gap-2'>
          {mode === 'order' && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  size='sm'
                  variant='ghost'
                  className='h-8 gap-1.5 px-2 text-xs text-muted-foreground'
                >
                  <Info className='h-3.5 w-3.5' />
                  <span className='hidden sm:inline'>
                    {activeCase.channel} · {activeCase.periodRange}
                  </span>
                  {activeCase.independentNotice && (
                    <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align='end' className='w-80 space-y-2.5 p-3.5 text-xs'>
                <div className='font-semibold text-foreground'>
                  当前案例上下文
                </div>
                <div className='space-y-1 text-muted-foreground'>
                  <div>主体：{activeCase.entity}</div>
                  <div>
                    渠道 / 店铺：{activeCase.channel} · {activeCase.store}
                  </div>
                  <div>周期：{activeCase.periodRange}</div>
                </div>
                {activeCase.independentNotice && (
                  <>
                    <Separator />
                    <div className='flex items-start gap-2 rounded-md bg-muted/60 p-2.5 text-foreground/90'>
                      <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600' />
                      <span className='leading-relaxed'>
                        {activeCase.independentNotice}
                      </span>
                    </div>
                    {activeCaseId === 'REF-B' && (
                      <Button
                        size='sm'
                        variant='outline'
                        className='h-7 w-full gap-1 text-xs'
                        onClick={() => navigateSafe('/config-center/decisions')}
                      >
                        查看 DMN 决策依据
                        <ArrowUpRight className='h-3.5 w-3.5' />
                      </Button>
                    )}
                  </>
                )}
              </PopoverContent>
            </Popover>
          )}

          <div className='inline-flex items-center rounded-md border bg-muted/40 p-0.5'>
            <Button
              size='sm'
              variant={viewType === 'graph' ? 'secondary' : 'ghost'}
              className='h-7 gap-1 px-2.5 text-xs'
              onClick={() => setViewType('graph')}
            >
              <GitFork className='h-3.5 w-3.5' />
              关系图
            </Button>
            <Button
              size='sm'
              variant={viewType === 'table' ? 'secondary' : 'ghost'}
              className='h-7 gap-1 px-2.5 text-xs'
              onClick={() => setViewType('table')}
            >
              <Table2 className='h-3.5 w-3.5' />
              同源表格
            </Button>
          </div>

          <Button
            size='sm'
            variant='outline'
            className='h-8 gap-1.5 text-xs'
            onClick={() => setDetailSheetOpen(true)}
          >
            <PanelRightOpen className='h-3.5 w-3.5' />
            详情抽屉
          </Button>
        </div>
      </div>

      {/* ========================= 查一笔单：单行紧凑工具栏（搜索 + 快捷样例与反查下拉 + 行内汇总条） ========================= */}
      {mode === 'order' && (
        <div className='flex flex-col gap-2'>
          <div className='flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-1.5'>
            {/* 反查搜索框 */}
            <div className='relative w-[240px] shrink-0'>
              <Search className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
              <Input
                value={searchInput}
                onFocus={() => setSearchDropdownOpen(true)}
                onBlur={() =>
                  setTimeout(() => setSearchDropdownOpen(false), 180)
                }
                onChange={(e) => {
                  setSearchInput(e.target.value)
                  setSearchDropdownOpen(true)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyQuery(searchInput)
                }}
                placeholder='订单/SKU/包裹/退款/结算号...'
                className='h-8 pl-7 pr-12 font-mono text-xs'
              />
              <Button
                size='sm'
                variant='secondary'
                className='absolute top-1 right-1 h-6 px-2 text-[11px]'
                onClick={() => applyQuery(searchInput)}
              >
                反查
              </Button>

              {searchDropdownOpen && filteredSuggestions.length > 0 && (
                <div className='absolute top-9 left-0 z-30 w-[320px] rounded-md border bg-popover p-1 shadow-lg'>
                  {filteredSuggestions.map((item) => (
                    <button
                      key={item.query}
                      type='button'
                      onMouseDown={(e) => {
                        e.preventDefault()
                        applyQuery(item.query)
                      }}
                      className='flex w-full items-start justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-xs hover:bg-accent'
                    >
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5'>
                          <span className='font-mono font-semibold'>
                            {item.query}
                          </span>
                          <span className='rounded bg-muted px-1 py-0 text-[10px] text-muted-foreground'>
                            {item.categoryLabel}
                          </span>
                        </div>
                        <p className='truncate text-[11px] text-muted-foreground'>
                          {item.note}
                        </p>
                      </div>
                      <span className='shrink-0 font-mono text-[10px] text-muted-foreground'>
                        {item.date}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 快捷样例与反查下拉选择器（完整保留 AMZ-202601-8801 / SET-01 / REF-B / PKG-8801-D / REF-202602-104） */}
            <Select
              value={currentQuickSelectValue}
              onValueChange={handleQuickPresetSelect}
            >
              <SelectTrigger
                size='sm'
                className='h-8 w-[228px] shrink-0 text-xs'
                aria-label='快捷样例与反查'
              >
                <SelectValue placeholder='快捷样例与反查' />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>预置样例切换</SelectLabel>
                  {CASE_PRESET_LIST.map((c) => (
                    <SelectItem
                      key={c.id}
                      value={`case:${c.id}`}
                      className='text-xs'
                    >
                      {c.shortLabel}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectSeparator />
                <SelectGroup>
                  <SelectLabel>当前案例一键反查</SelectLabel>
                  {activeCase.quickFocusHints.map((hint) => (
                    <SelectItem
                      key={hint.nodeId}
                      value={`hint:${hint.nodeId}`}
                      className='text-xs'
                    >
                      {hint.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
                {activeCaseId !== 'AMZ-202601-8801' && (
                  <>
                    <SelectSeparator />
                    <SelectGroup>
                      <SelectLabel>跨样例快捷反查</SelectLabel>
                      <SelectItem value='query:PKG-8801-D' className='text-xs'>
                        反查补发箱 PKG-8801-D
                      </SelectItem>
                      <SelectItem
                        value='query:REF-202602-104'
                        className='text-xs'
                      >
                        反查跨月退款 REF-202602-104
                      </SelectItem>
                    </SelectGroup>
                  </>
                )}
              </SelectContent>
            </Select>

            {/* 紧凑单行汇总数字条（点击展开 4 项恒定指标明细与口径字典跳转） */}
            <div className='flex min-w-0 flex-1 items-center justify-end'>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type='button'
                    className='inline-flex max-w-full items-center gap-1.5 overflow-x-auto rounded-md px-2 py-1 text-xs transition-colors hover:bg-muted/70'
                  >
                    {orderedCompactMetrics.map((m, idx) => (
                      <span
                        key={m.label}
                        className='inline-flex shrink-0 items-center gap-1'
                      >
                        {idx > 0 && (
                          <span className='text-muted-foreground/50'>·</span>
                        )}
                        <span className='text-muted-foreground'>
                          {formatCompactMetricLabel(m)}
                        </span>
                        <span className='font-mono font-semibold tabular-nums text-foreground'>
                          {formatCompactMetricValue(m)}
                        </span>
                      </span>
                    ))}
                    <ChevronDown className='h-3 w-3 shrink-0 text-muted-foreground' />
                  </button>
                </PopoverTrigger>
                <PopoverContent align='end' className='w-[440px] p-3.5'>
                  <div className='mb-2.5 flex items-center justify-between'>
                    <span className='text-xs font-semibold'>
                      恒定汇总指标（目标粒度预聚合 · 防拆箱膨胀）
                    </span>
                    <Button
                      size='sm'
                      variant='ghost'
                      className='h-6 gap-1 px-1.5 text-[11px] text-primary'
                      onClick={() => navigateSafe('/data-governance/metrics')}
                    >
                      指标口径字典
                      <ArrowUpRight className='h-3 w-3' />
                    </Button>
                  </div>
                  <div className='grid grid-cols-2 gap-2.5'>
                    {activeCase.summaryMetrics.map((m) => (
                      <div
                        key={m.label}
                        onClick={() => m.linkTo && navigateSafe(m.linkTo)}
                        className={cn(
                          'rounded-md border bg-card p-2.5 text-xs transition-colors',
                          m.linkTo && 'cursor-pointer hover:border-primary/60'
                        )}
                      >
                        <div className='flex items-center justify-between gap-1 text-[11px] text-muted-foreground'>
                          <span className='truncate'>{m.label}</span>
                          {m.linkTo && (
                            <ArrowUpRight className='h-3 w-3 shrink-0 text-primary' />
                          )}
                        </div>
                        <div className='mt-1 font-mono text-sm font-semibold tabular-nums text-foreground'>
                          {m.value}
                        </div>
                        <p className='mt-0.5 text-[11px] leading-snug text-muted-foreground'>
                          {m.subtext}
                        </p>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* SKU 多命中消歧条（仅输入多命中 SKU 时按需出现） */}
          {skuDisambiguation && (
            <div className='rounded-md border bg-card p-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2 text-xs font-medium'>
                  <Sparkles className='h-3.5 w-3.5 text-primary' />
                  SKU{' '}
                  <span className='font-mono font-bold'>
                    {skuDisambiguation.sku}
                  </span>{' '}
                  命中多笔订单：请选择目标订单（跨月关系不会被截断）
                </div>
                <Button
                  size='sm'
                  variant='ghost'
                  className='h-6 text-xs'
                  onClick={() => setSkuDisambiguation(null)}
                >
                  关闭
                </Button>
              </div>
              <div className='mt-2 grid gap-2 sm:grid-cols-2'>
                {skuDisambiguation.candidates.map((cand) => (
                  <button
                    key={cand.orderId}
                    type='button'
                    onClick={() => {
                      setActiveCaseId(cand.caseId)
                      setSelectedNodeId(cand.focusNodeId)
                      setSelectedEdgeId(null)
                      setSearchInput(cand.orderId)
                      setSkuDisambiguation(null)
                      onUrlSync?.({ mode: 'order', q: cand.orderId })
                    }}
                    className='flex flex-col gap-1 rounded-md border bg-muted/20 p-2 text-left transition-colors hover:border-primary'
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <span className='font-mono text-xs font-semibold'>
                        {cand.orderId}
                      </span>
                      <span className='font-mono text-[10px] text-muted-foreground'>
                        {cand.store} · {cand.orderDate}
                      </span>
                    </div>
                    <p className='text-[11px] text-muted-foreground'>
                      {cand.summary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================= 全宽主画布 / 同源表格（移除右侧常驻 360px 栏，画布 ≥ 580px） ========================= */}
      <Card className='overflow-hidden'>
        {/* 画布内紧凑工具栏 */}
        <div className='flex flex-wrap items-center justify-between gap-2 border-b bg-muted/20 px-3 py-2'>
          <div className='flex flex-wrap items-center gap-2'>
            {mode === 'order' ? (
              <>
                {activeCase.collapsedPackageNode && (
                  <Button
                    size='sm'
                    variant={collapsePackages ? 'default' : 'outline'}
                    className='h-7 gap-1.5 text-xs'
                    onClick={() => {
                      setCollapsePackages((prev) => !prev)
                      setSelectedEdgeId(null)
                    }}
                  >
                    {collapsePackages ? (
                      <>
                        <Maximize2 className='h-3.5 w-3.5' />
                        展开全部包裹（4 箱）
                      </>
                    ) : (
                      <>
                        <Minimize2 className='h-3.5 w-3.5' />
                        折叠包裹（4 箱）
                      </>
                    )}
                  </Button>
                )}

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      size='sm'
                      variant='outline'
                      className='h-7 gap-1.5 text-xs'
                    >
                      <Filter className='h-3.5 w-3.5' />
                      按类型显隐
                      {hiddenCategories.size > 0 && (
                        <span className='rounded bg-muted px-1 font-mono text-[10px]'>
                          -{hiddenCategories.size}
                        </span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align='start' className='w-56 p-3'>
                    <div className='mb-2 flex items-center justify-between'>
                      <span className='text-xs font-semibold'>
                        节点类型筛选
                      </span>
                      {hiddenCategories.size > 0 && (
                        <Button
                          size='sm'
                          variant='ghost'
                          className='h-6 px-1.5 text-[11px]'
                          onClick={() => setHiddenCategories(new Set())}
                        >
                          全部显示
                        </Button>
                      )}
                    </div>
                    <div className='space-y-2'>
                      {ALL_NODE_CATEGORIES.map((cat) => {
                        const meta = NODE_CATEGORY_META[cat]
                        const checked = !hiddenCategories.has(cat)
                        return (
                          <label
                            key={cat}
                            className='flex cursor-pointer items-center gap-2 text-xs'
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleCategory(cat)}
                            />
                            <span
                              className={cn(
                                'h-2 w-2 rounded-full',
                                meta.dotClass
                              )}
                            />
                            <span>{meta.label}</span>
                          </label>
                        )
                      })}
                    </div>
                  </PopoverContent>
                </Popover>

                {activeCaseId === 'AMZ-202601-8801' && (
                  <div className='flex items-center gap-1.5 rounded-md border bg-background px-2 py-0.5'>
                    <Switch
                      id='same-sku-second-line'
                      checked={includeSameSkuSecondLine}
                      onCheckedChange={(checked) => {
                        setIncludeSameSkuSecondLine(checked)
                        setSelectedNodeId(
                          checked ? 'ref-202602-104' : 'ord-amz-8801'
                        )
                        setSelectedEdgeId(null)
                      }}
                    />
                    <label
                      htmlFor='same-sku-second-line'
                      className='cursor-pointer text-[11px] text-muted-foreground'
                    >
                      模拟同单同 SKU 二行
                    </label>
                  </div>
                )}
              </>
            ) : (
              /* 看关联模型：紧凑视角下拉选择器（取代原占高度的 5 按钮大卡片） */
              <>
                <Select
                  value={selectedModelEdgeId ?? 'me-3-line-pkg'}
                  onValueChange={(edgeId) => {
                    setSelectedModelEdgeId(edgeId)
                    setSelectedModelNodeId(null)
                  }}
                >
                  <SelectTrigger
                    size='sm'
                    className='h-7 w-[250px] text-xs'
                    aria-label='选择核心关联关系'
                  >
                    <SelectValue placeholder='选择 5 条核心关联关系' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>5 条跨系统核心关系</SelectLabel>
                      {MODEL_RELATION_OPTIONS.map((item) => (
                        <SelectItem
                          key={item.edgeId}
                          value={item.edgeId}
                          className='text-xs'
                        >
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className='inline-flex cursor-help items-center gap-1 rounded bg-muted/60 px-2 py-1 text-[11px] text-muted-foreground'>
                      <HelpCircle className='h-3 w-3' />
                      命名空间前置规范
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side='bottom' className='max-w-sm text-xs'>
                    先限定法人 entity_id + 来源系统 source_system + 渠道账号/店铺 store_id，再使用各系统业务键（跨店同号严禁串单）。
                  </TooltipContent>
                </Tooltip>

                <Button
                  size='sm'
                  variant='ghost'
                  className='h-7 gap-1 px-2 text-xs text-muted-foreground'
                  onClick={() => navigateSafe('/data-governance/metrics')}
                >
                  指标口径字典
                  <ArrowUpRight className='h-3 w-3' />
                </Button>
              </>
            )}
          </div>

          {/* 缩放 / 适应画布 / 重置 */}
          {viewType === 'graph' && (
            <div className='flex items-center gap-1'>
              <Button
                size='icon'
                variant='outline'
                className='h-7 w-7'
                title='缩小'
                onClick={() =>
                  setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))
                }
              >
                <ZoomOut className='h-3.5 w-3.5' />
              </Button>
              <span className='w-10 text-center font-mono text-[11px] tabular-nums text-muted-foreground'>
                {Math.round(zoom * 100)}%
              </span>
              <Button
                size='icon'
                variant='outline'
                className='h-7 w-7'
                title='放大'
                onClick={() =>
                  setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))
                }
              >
                <ZoomIn className='h-3.5 w-3.5' />
              </Button>
              <Button
                size='sm'
                variant='outline'
                className='h-7 px-2 text-xs'
                onClick={handleFitCanvas}
              >
                适应画布
              </Button>
              <Button
                size='sm'
                variant='outline'
                className='h-7 gap-1 px-2 text-xs'
                onClick={handleResetLayout}
              >
                <RotateCcw className='h-3 w-3' />
                重置
              </Button>
            </div>
          )}
        </div>

        {/* 视图 A：交互式 SVG + HTML 分层画布（≥ 580px 高，4 列全宽可见） */}
        {viewType === 'graph' ? (
          <div
            ref={viewportRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className='relative h-[580px] w-full cursor-grab overflow-hidden bg-[radial-gradient(circle_at_1px_1px,hsl(var(--border))_1px,transparent_0)] [background-size:20px_20px] select-none active:cursor-grabbing'
          >
            <div className='pointer-events-none absolute top-2.5 left-3 z-10 flex items-center gap-2 text-[11px] text-muted-foreground'>
              <span className='inline-flex items-center gap-1 rounded border bg-background/85 px-2 py-0.5'>
                <Move className='h-3 w-3' />
                拖动空白平移 · 拖动节点调位 · 单击节点或连线打开 L2 详情抽屉
              </span>
            </div>

            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                width: CANVAS_W,
                height: CANVAS_H,
              }}
              className='relative'
            >
              {/* 分层背景引导带 */}
              {mode === 'order' ? (
                <div className='pointer-events-none absolute inset-0 grid grid-cols-4 gap-4 p-4 opacity-55'>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      平台 / 中台 / ERP
                    </span>
                  </div>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      订单行 / 标准 SKU（核心粒度）
                    </span>
                  </div>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      履约包裹（上）/ 退款分配（下）
                    </span>
                  </div>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      平台结算 / 打款 / 银行回单
                    </span>
                  </div>
                </div>
              ) : (
                <div className='pointer-events-none absolute inset-0 grid grid-cols-4 gap-4 p-4 opacity-55'>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      1. 多系统单据桥接（M:N）
                    </span>
                  </div>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      2. 订单行与标准 SKU（1:N）
                    </span>
                  </div>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      3 & 4. 实发包裹内容表 / 退款分配表
                    </span>
                  </div>
                  <div className='rounded-lg border border-dashed border-border/70 bg-muted/15 p-2'>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      5. 结算批次 ↔ 打款 ↔ 银行流水
                    </span>
                  </div>
                </div>
              )}

              {/* SVG 连线层 */}
              <svg
                width={CANVAS_W}
                height={CANVAS_H}
                className='pointer-events-none absolute inset-0 overflow-visible'
              >
                <defs>
                  <marker
                    id='rel-arrow-normal'
                    viewBox='0 0 10 10'
                    refX='8'
                    refY='5'
                    markerWidth='6'
                    markerHeight='6'
                    orient='auto-start-reverse'
                  >
                    <path d='M 0 1 L 10 5 L 0 9 z' fill='currentColor' />
                  </marker>
                </defs>

                {mode === 'order'
                  ? visibleEdges.map((edge) => {
                      const src = visibleNodes.find(
                        (n) => n.id === edge.source
                      )
                      const tgt = visibleNodes.find(
                        (n) => n.id === edge.target
                      )
                      if (!src || !tgt) return null
                      const sp = getOrderNodePos(src)
                      const tp = getOrderNodePos(tgt)
                      const { path, midX, midY } = buildCurvePath(
                        sp.x,
                        sp.y,
                        NODE_W,
                        NODE_H,
                        tp.x,
                        tp.y,
                        NODE_W,
                        NODE_H
                      )
                      const hasFocus = highlighted.nodeIds.size > 0
                      const isHi = highlighted.edgeIds.has(edge.id)
                      const isSel = selectedEdgeId === edge.id

                      return (
                        <g
                          key={edge.id}
                          className={cn(
                            'pointer-events-auto cursor-pointer transition-opacity',
                            hasFocus && !isHi && 'opacity-20'
                          )}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedEdgeId(edge.id)
                            setSelectedNodeId(null)
                            setDrawerTab('spec')
                            setDetailSheetOpen(true)
                          }}
                        >
                          <path
                            d={path}
                            fill='none'
                            stroke='transparent'
                            strokeWidth={16}
                          />
                          <path
                            d={path}
                            fill='none'
                            strokeWidth={isSel ? 3 : isHi ? 2.4 : 1.7}
                            strokeDasharray={edge.isMissing ? '6 4' : undefined}
                            markerEnd='url(#rel-arrow-normal)'
                            className={cn(
                              edge.isMissing
                                ? 'stroke-rose-500 text-rose-500'
                                : isSel || isHi
                                  ? 'stroke-primary text-primary'
                                  : 'stroke-muted-foreground/60 text-muted-foreground/60'
                            )}
                          />
                          <foreignObject
                            x={midX - 78}
                            y={midY - 14}
                            width={156}
                            height={28}
                            className='overflow-visible'
                          >
                            <div className='flex justify-center'>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium shadow-xs',
                                  edge.isMissing
                                    ? 'border-dashed border-rose-500/70 bg-rose-50 text-rose-700 dark:bg-rose-950/90 dark:text-rose-200'
                                    : isSel
                                      ? 'border-primary bg-primary text-primary-foreground'
                                      : isHi
                                        ? 'border-primary/60 bg-background text-foreground'
                                        : 'border-border bg-background/95 text-muted-foreground'
                                )}
                              >
                                {edge.isMissing ? (
                                  <>
                                    <Link2Off className='h-2.5 w-2.5' />
                                    {edge.missingLabel ?? '缺关联'}
                                  </>
                                ) : (
                                  <>
                                    <span>{edge.verb}</span>
                                    <span className='font-mono opacity-80'>
                                      {edge.cardinality}
                                    </span>
                                  </>
                                )}
                              </span>
                            </div>
                          </foreignObject>
                        </g>
                      )
                    })
                  : MODEL_EDGES.map((edge) => {
                      const src = MODEL_NODES.find((n) => n.id === edge.source)
                      const tgt = MODEL_NODES.find((n) => n.id === edge.target)
                      if (!src || !tgt) return null
                      const sp = getModelNodePos(src)
                      const tp = getModelNodePos(tgt)
                      const { path, midX, midY } = buildCurvePath(
                        sp.x,
                        sp.y,
                        MODEL_NODE_W,
                        MODEL_NODE_H,
                        tp.x,
                        tp.y,
                        MODEL_NODE_W,
                        MODEL_NODE_H
                      )
                      const hasFocus = modelHighlighted.nodeIds.size > 0
                      const isHi = modelHighlighted.edgeIds.has(edge.id)
                      const isSel = selectedModelEdgeId === edge.id

                      return (
                        <g
                          key={edge.id}
                          className={cn(
                            'pointer-events-auto cursor-pointer transition-opacity',
                            hasFocus && !isHi && 'opacity-25'
                          )}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedModelEdgeId(edge.id)
                            setSelectedModelNodeId(null)
                            setDrawerTab('spec')
                            setDetailSheetOpen(true)
                          }}
                        >
                          <path
                            d={path}
                            fill='none'
                            stroke='transparent'
                            strokeWidth={16}
                          />
                          <path
                            d={path}
                            fill='none'
                            strokeWidth={isSel ? 3 : isHi ? 2.4 : 1.7}
                            markerEnd='url(#rel-arrow-normal)'
                            className={cn(
                              isSel || isHi
                                ? 'stroke-primary text-primary'
                                : 'stroke-muted-foreground/60 text-muted-foreground/60'
                            )}
                          />
                          <foreignObject
                            x={midX - 84}
                            y={midY - 14}
                            width={168}
                            height={28}
                            className='overflow-visible'
                          >
                            <div className='flex justify-center'>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium shadow-xs',
                                  isSel
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-background/95 text-foreground'
                                )}
                              >
                                <span>#{edge.relationNo}</span>
                                <span>{edge.verb}</span>
                                <span className='font-mono opacity-80'>
                                  {edge.cardinality}
                                </span>
                              </span>
                            </div>
                          </foreignObject>
                        </g>
                      )
                    })}
              </svg>

              {/* HTML 节点层 */}
              {mode === 'order'
                ? visibleNodes.map((node) => {
                    const pos = getOrderNodePos(node)
                    const hasFocus = highlighted.nodeIds.size > 0
                    const isSelected = selectedNodeId === node.id
                    const isRelated = highlighted.nodeIds.has(node.id)
                    const isDimmed = hasFocus && !isRelated

                    return (
                      <div
                        key={node.id}
                        style={{
                          left: pos.x,
                          top: pos.y,
                          width: NODE_W,
                          height: NODE_H,
                        }}
                        onPointerDown={(e) =>
                          handleNodePointerDown(e, node.id, pos)
                        }
                        onClick={(e) => {
                          e.stopPropagation()
                          if (dragRef.current?.moved) return
                          setSelectedNodeId(node.id)
                          setSelectedEdgeId(null)
                          setDrawerTab('summary')
                          setDetailSheetOpen(true)
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation()
                          if (node.id === 'pkg-group-8801') {
                            setCollapsePackages(false)
                          }
                        }}
                        className={cn(
                          'absolute flex cursor-pointer flex-col justify-between rounded-lg border bg-card p-2.5 shadow-xs transition-all hover:shadow-md',
                          node.isMissing
                            ? 'border-dashed border-rose-500/75 bg-rose-50/40 dark:bg-rose-950/20'
                            : 'border-border',
                          isSelected &&
                            'border-primary ring-2 ring-primary/30 shadow-md',
                          isDimmed && 'opacity-25 hover:opacity-75'
                        )}
                      >
                        <div className='flex items-center justify-between gap-1.5'>
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-medium',
                              node.isMissing
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-muted/70 text-muted-foreground'
                            )}
                          >
                            {node.typeLabel}
                          </span>
                          {node.statusText && (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 truncate text-[10px] font-medium',
                                node.isMissing || node.status === 'refund'
                                  ? 'text-rose-700 dark:text-rose-300'
                                  : node.status === 'replacement'
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-muted-foreground'
                              )}
                            >
                              {(node.isMissing ||
                                node.status === 'refund' ||
                                node.status === 'replacement') && (
                                <span
                                  className={cn(
                                    'h-1.5 w-1.5 shrink-0 rounded-full',
                                    node.status === 'replacement'
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                  )}
                                />
                              )}
                              {node.statusText}
                            </span>
                          )}
                        </div>

                        <div className='min-w-0'>
                          <div className='truncate font-mono text-xs font-semibold'>
                            {node.code}
                          </div>
                          <div className='truncate text-[11px] text-muted-foreground'>
                            {node.title}
                          </div>
                        </div>

                        <div className='flex items-center justify-between gap-2 border-t pt-1 text-[10px]'>
                          <span className='truncate text-muted-foreground'>
                            {node.metricLabel ?? node.subtitle}
                          </span>
                          {node.metricValue && (
                            <span
                              className={cn(
                                'shrink-0 font-mono text-xs font-semibold tabular-nums',
                                node.metricTone === 'negative'
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : node.metricTone === 'warning'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-foreground'
                              )}
                            >
                              {node.metricValue}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })
                : MODEL_NODES.map((node) => {
                    const pos = getModelNodePos(node)
                    const hasFocus = modelHighlighted.nodeIds.size > 0
                    const isSelected = selectedModelNodeId === node.id
                    const isRelated = modelHighlighted.nodeIds.has(node.id)
                    const isDimmed = hasFocus && !isRelated

                    return (
                      <div
                        key={node.id}
                        style={{
                          left: pos.x,
                          top: pos.y,
                          width: MODEL_NODE_W,
                          height: MODEL_NODE_H,
                        }}
                        onPointerDown={(e) =>
                          handleNodePointerDown(e, node.id, pos)
                        }
                        onClick={(e) => {
                          e.stopPropagation()
                          if (dragRef.current?.moved) return
                          setSelectedModelNodeId(node.id)
                          setSelectedModelEdgeId(null)
                          setDrawerTab('summary')
                          setDetailSheetOpen(true)
                        }}
                        className={cn(
                          'absolute flex cursor-pointer flex-col justify-between rounded-lg border bg-card p-2.5 shadow-xs transition-all hover:shadow-md',
                          isSelected
                            ? 'border-primary ring-2 ring-primary/30'
                            : isRelated
                              ? 'border-primary/60'
                              : 'border-border',
                          isDimmed && 'opacity-30 hover:opacity-80'
                        )}
                      >
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1.5 text-xs font-semibold'>
                            <Layers className='h-3.5 w-3.5 shrink-0 text-primary' />
                            <span className='truncate'>{node.title}</span>
                          </div>
                          <div className='mt-0.5 truncate font-mono text-[11px] text-muted-foreground'>
                            {node.tableName}
                          </div>
                        </div>

                        {/* 粒度说明与业务主键拆为上下两行，彻底避免截断 */}
                        <div className='space-y-1 border-t pt-1.5 text-[10px]'>
                          <div className='truncate text-muted-foreground'>
                            粒度：{node.grain}
                          </div>
                          <div className='truncate font-mono text-foreground'>
                            <span className='rounded bg-muted/70 px-1 py-0.5'>
                              PK: {node.businessKey}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
            </div>
          </div>
        ) : (
          /* 视图 B：同源表格视图 */
          <div className='space-y-5 p-4'>
            {mode === 'order' ? (
              <>
                <div>
                  <div className='mb-2 flex items-center justify-between'>
                    <h3 className='text-sm font-semibold'>
                      同源节点清单（{visibleNodes.length} 个）
                    </h3>
                    <span className='text-xs text-muted-foreground'>
                      点击行滑出 L2 详情抽屉查看来源表与脱敏明细
                    </span>
                  </div>
                  <div className='rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='text-xs'>节点类型</TableHead>
                          <TableHead className='text-xs'>单据编号</TableHead>
                          <TableHead className='text-xs'>说明</TableHead>
                          <TableHead className='text-xs'>金额 / 指标</TableHead>
                          <TableHead className='text-xs'>来源表</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleNodes.map((n) => (
                          <TableRow
                            key={n.id}
                            className={cn(
                              'cursor-pointer text-xs',
                              selectedNodeId === n.id && 'bg-primary/5'
                            )}
                            onClick={() => {
                              setSelectedNodeId(n.id)
                              setSelectedEdgeId(null)
                              setDrawerTab('summary')
                              setDetailSheetOpen(true)
                            }}
                          >
                            <TableCell>
                              <span className='rounded bg-muted/70 px-1.5 py-0.5 text-[11px] text-muted-foreground'>
                                {n.typeLabel}
                              </span>
                            </TableCell>
                            <TableCell className='font-mono font-semibold'>
                              {n.code}
                            </TableCell>
                            <TableCell>{n.title}</TableCell>
                            <TableCell className='font-mono tabular-nums'>
                              {n.metricValue ?? '—'}
                            </TableCell>
                            <TableCell className='font-mono text-[11px] text-muted-foreground'>
                              {n.sourceTable}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <div>
                  <h3 className='mb-2 text-sm font-semibold'>
                    同源关联边清单（{visibleEdges.length} 条）
                  </h3>
                  <div className='rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='text-xs'>起点 → 终点</TableHead>
                          <TableHead className='text-xs'>关系 / 基数</TableHead>
                          <TableHead className='text-xs'>关联键</TableHead>
                          <TableHead className='text-xs'>
                            已分配数量/金额
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleEdges.map((e) => {
                          const src = visibleNodes.find(
                            (n) => n.id === e.source
                          )
                          const tgt = visibleNodes.find(
                            (n) => n.id === e.target
                          )
                          return (
                            <TableRow
                              key={e.id}
                              className={cn(
                                'cursor-pointer text-xs',
                                selectedEdgeId === e.id && 'bg-primary/5'
                              )}
                              onClick={() => {
                                setSelectedEdgeId(e.id)
                                setSelectedNodeId(null)
                                setDrawerTab('spec')
                                setDetailSheetOpen(true)
                              }}
                            >
                              <TableCell className='font-mono'>
                                {src?.code ?? e.source} →{' '}
                                {tgt?.code ?? e.target}
                              </TableCell>
                              <TableCell>
                                {e.isMissing ? (
                                  <Badge
                                    variant='destructive'
                                    className='text-[10px]'
                                  >
                                    缺关联 ({e.cardinality})
                                  </Badge>
                                ) : (
                                  <span>
                                    {e.verb} ({e.cardinality})
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className='font-mono text-[11px]'>
                                {e.joinKeys.join(', ')}
                              </TableCell>
                              <TableCell>{e.allocatedSummary}</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </>
            ) : (
              <div>
                <h3 className='mb-2 text-sm font-semibold'>
                  跨系统关联模型关系表（5 条核心关系 · {MODEL_EDGES.length} 条逻辑边）
                </h3>
                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className='text-xs'>关系</TableHead>
                        <TableHead className='text-xs'>基数</TableHead>
                        <TableHead className='text-xs'>桥接键</TableHead>
                        <TableHead className='text-xs'>不允许的做法</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {MODEL_EDGES.map((me) => (
                        <TableRow
                          key={me.id}
                          className={cn(
                            'cursor-pointer text-xs',
                            selectedModelEdgeId === me.id && 'bg-primary/5'
                          )}
                          onClick={() => {
                            setSelectedModelEdgeId(me.id)
                            setSelectedModelNodeId(null)
                            setDrawerTab('spec')
                            setDetailSheetOpen(true)
                          }}
                        >
                          <TableCell className='font-medium'>
                            {me.title}
                          </TableCell>
                          <TableCell className='font-mono'>
                            {me.cardinality}
                          </TableCell>
                          <TableCell className='font-mono text-[11px]'>
                            {me.bridgeKeys.join(', ')}
                          </TableCell>
                          <TableCell className='text-rose-700 dark:text-rose-300'>
                            {me.forbiddenPractice}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* L2 75vw 详情抽屉（内分 L3 Tabs：节点与金额 / 关联字段与规范） */}
      <Sheet open={detailSheetOpen} onOpenChange={setDetailSheetOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-[75vw] sm:max-w-[75vw] lg:min-w-[760px] max-w-[1200px]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex flex-wrap items-center gap-2'>
              <Box className='h-4 w-4 text-primary' />
              <SheetTitle className='font-mono text-base'>
                {drawerHeaderTitle}
              </SheetTitle>
              {mode === 'order' && selectedNode && (
                <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                  {selectedNode.typeLabel}
                </span>
              )}
              {mode === 'order' &&
                (selectedNode?.isMissing || selectedEdge?.isMissing) && (
                  <Badge variant='destructive' className='gap-1 text-xs'>
                    <Link2Off className='h-3 w-3' />
                    缺关联异常
                  </Badge>
                )}
            </div>
            <SheetDescription className='text-xs'>
              {mode === 'model'
                ? '跨系统关联模型规范：先限定法人 + 来源系统 + 店铺命名空间，再使用业务键桥接。'
                : `${activeCase.entity} · ${activeCase.channel} · ${activeCase.store} · ${activeCase.periodRange}`}
            </SheetDescription>
          </SheetHeader>

          <Tabs
            value={drawerTab}
            onValueChange={(v) => setDrawerTab(v as 'summary' | 'spec')}
            className='flex min-h-0 flex-1 flex-col gap-0'
          >
            <div className='border-b bg-muted/20 px-6 py-2'>
              <TabsList className='h-8'>
                <TabsTrigger value='summary' className='text-xs'>
                  节点与金额
                </TabsTrigger>
                <TabsTrigger value='spec' className='text-xs'>
                  关联字段与规范
                </TabsTrigger>
              </TabsList>
            </div>

            {/* L3 Tab 1：节点与金额 */}
            <TabsContent
              value='summary'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              {mode === 'model' ? (
                <div className='space-y-4 text-xs'>
                  {selectedModelNode ? (
                    <>
                      <div className='space-y-1'>
                        <div className='font-mono text-xs text-muted-foreground'>
                          {selectedModelNode.tableName}
                        </div>
                        <h3 className='text-sm font-semibold'>
                          {selectedModelNode.title}
                        </h3>
                        <p className='text-muted-foreground'>
                          {selectedModelNode.subtitle}
                        </p>
                      </div>
                      <div className='grid gap-3 sm:grid-cols-2'>
                        <div className='rounded-md border p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            数据粒度
                          </div>
                          <div className='mt-1 font-medium'>
                            {selectedModelNode.grain}
                          </div>
                        </div>
                        <div className='rounded-md border p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            核心业务键
                          </div>
                          <div className='mt-1 font-mono font-medium'>
                            {selectedModelNode.businessKey}
                          </div>
                        </div>
                      </div>
                    </>
                  ) : selectedModelEdge ? (
                    <div className='space-y-3'>
                      <div className='flex items-center gap-2'>
                        <span className='rounded bg-muted px-2 py-0.5 font-mono font-medium'>
                          关系 #{selectedModelEdge.relationNo}
                        </span>
                        <span className='rounded bg-muted px-2 py-0.5 font-mono'>
                          基数 {selectedModelEdge.cardinality}
                        </span>
                      </div>
                      <h3 className='text-sm font-semibold'>
                        {selectedModelEdge.title}
                      </h3>
                      <p className='leading-relaxed text-muted-foreground'>
                        {selectedModelEdge.designNote}
                      </p>
                    </div>
                  ) : (
                    <p className='text-muted-foreground'>
                      请在画布中选择任意模型节点或关联边。
                    </p>
                  )}
                </div>
              ) : selectedEdge ? (
                <div className='space-y-4 text-xs'>
                  <div className='rounded-lg border bg-muted/25 p-4'>
                    <div className='text-[11px] text-muted-foreground'>
                      已分配数量 / 金额
                    </div>
                    <div className='mt-1 text-sm font-semibold text-foreground'>
                      {selectedEdge.allocatedSummary}
                    </div>
                  </div>
                  <div className='rounded-lg border bg-card p-4'>
                    <div className='font-semibold text-foreground'>业务解释</div>
                    <p className='mt-1 leading-relaxed text-muted-foreground'>
                      {selectedEdge.explanation}
                    </p>
                  </div>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      size='sm'
                      variant='outline'
                      className='h-7 text-xs'
                      onClick={() => {
                        setSelectedNodeId(selectedEdge.source)
                        setSelectedEdgeId(null)
                      }}
                    >
                      查看起点节点
                    </Button>
                    <Button
                      size='sm'
                      variant='outline'
                      className='h-7 text-xs'
                      onClick={() => {
                        setSelectedNodeId(selectedEdge.target)
                        setSelectedEdgeId(null)
                      }}
                    >
                      查看终点节点
                    </Button>
                  </div>
                </div>
              ) : selectedNode ? (
                <div className='space-y-5 text-xs'>
                  {/* 脱敏业务明细与金额 */}
                  <div className='space-y-2'>
                    <div className='font-semibold text-foreground'>
                      脱敏业务明细与金额 / 数量
                    </div>
                    <div className='divide-y rounded-lg border'>
                      {selectedNode.desensitizedFields.map((f) => (
                        <div
                          key={f.label}
                          className='flex items-start justify-between gap-4 px-3.5 py-2.5'
                        >
                          <span className='text-muted-foreground'>
                            {f.label}
                          </span>
                          <span
                            className={cn(
                              'text-right font-medium',
                              f.mono && 'font-mono text-[11px]',
                              f.highlight === 'positive' &&
                                'text-emerald-700 dark:text-emerald-400',
                              f.highlight === 'negative' &&
                                'text-rose-700 dark:text-rose-400',
                              f.highlight === 'warning' &&
                                'text-amber-700 dark:text-amber-400'
                            )}
                          >
                            {f.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3.5 leading-relaxed text-muted-foreground'>
                    {selectedNode.explanation}
                  </div>

                  {selectedNode.actionLinks &&
                    selectedNode.actionLinks.length > 0 && (
                      <div className='space-y-2'>
                        <div className='font-semibold text-foreground'>
                          定位原单 / 规则与映射入口
                        </div>
                        <div className='flex flex-wrap gap-2'>
                          {selectedNode.actionLinks.map((act) => (
                            <Button
                              key={act.label}
                              size='sm'
                              variant='outline'
                              className='h-8 gap-1 text-xs'
                              onClick={() => navigateSafe(act.to)}
                            >
                              {act.label}
                              <ArrowUpRight className='h-3.5 w-3.5' />
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                  <Separator />

                  {/* 当前案例 4 项恒定汇总指标完整卡片 */}
                  <div className='space-y-2'>
                    <div className='font-semibold text-foreground'>
                      整单恒定汇总指标（目标粒度预聚合）
                    </div>
                    <div className='grid gap-3 sm:grid-cols-2'>
                      {activeCase.summaryMetrics.map((m) => (
                        <div
                          key={m.label}
                          onClick={() => m.linkTo && navigateSafe(m.linkTo)}
                          className={cn(
                            'rounded-md border bg-card p-3 transition-colors',
                            m.linkTo && 'cursor-pointer hover:border-primary/60'
                          )}
                        >
                          <div className='flex items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                            <span>{m.label}</span>
                            {m.linkTo && (
                              <span className='inline-flex items-center gap-0.5 text-primary'>
                                {m.linkLabel ?? '口径'}
                                <ArrowUpRight className='h-3 w-3' />
                              </span>
                            )}
                          </div>
                          <div className='mt-1 font-mono text-base font-semibold tabular-nums text-foreground'>
                            {m.value}
                          </div>
                          <p className='mt-0.5 text-[11px] text-muted-foreground'>
                            {m.subtext}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className='text-xs text-muted-foreground'>
                  单击画布中任意节点或连线查看详单。
                </p>
              )}
            </TabsContent>

            {/* L3 Tab 2：关联字段与规范 */}
            <TabsContent
              value='spec'
              className='flex-1 overflow-y-auto px-6 py-5'
            >
              {mode === 'model' ? (
                selectedModelEdge ? (
                  <div className='space-y-4 text-xs'>
                    <div className='space-y-1.5'>
                      <div className='font-medium text-muted-foreground'>
                        命名空间限定（防跨店串单）
                      </div>
                      <div className='rounded-md border bg-muted/35 px-3 py-2 font-mono'>
                        {selectedModelEdge.namespacePrefix}
                      </div>
                    </div>

                    <div className='space-y-1.5'>
                      <div className='font-medium text-muted-foreground'>
                        桥接业务键
                      </div>
                      <div className='flex flex-wrap gap-1.5'>
                        {selectedModelEdge.bridgeKeys.map((k) => (
                          <span
                            key={k}
                            className='rounded bg-muted px-2 py-0.5 font-mono text-[11px]'
                          >
                            {k}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className='space-y-1.5'>
                      <div className='font-medium text-muted-foreground'>
                        桥接依据与粒度规则
                      </div>
                      <p className='leading-relaxed text-foreground/90'>
                        {selectedModelEdge.bridgeBasis}
                      </p>
                    </div>

                    <Alert variant='destructive' className='py-3'>
                      <ShieldAlert className='h-4 w-4' />
                      <AlertTitle className='text-xs font-semibold'>
                        不允许的做法
                      </AlertTitle>
                      <AlertDescription className='mt-1 text-xs'>
                        {selectedModelEdge.forbiddenPractice}
                      </AlertDescription>
                    </Alert>
                  </div>
                ) : (
                  <div className='space-y-3 text-xs'>
                    <p className='text-muted-foreground'>
                      选择下方 5 条核心关系之一，查看完整桥接键名与治理禁令：
                    </p>
                    <div className='flex flex-wrap gap-2'>
                      {MODEL_RELATION_OPTIONS.map((item) => (
                        <Button
                          key={item.edgeId}
                          size='sm'
                          variant='outline'
                          className='h-7 text-xs'
                          onClick={() => {
                            setSelectedModelEdgeId(item.edgeId)
                            setSelectedModelNodeId(null)
                          }}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )
              ) : selectedEdge ? (
                <div className='space-y-4 text-xs'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='rounded bg-muted px-2 py-0.5 font-mono'>
                      基数 {selectedEdge.cardinality}
                    </span>
                    {selectedEdge.isDemoMapping && (
                      <span className='rounded bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300'>
                        演示映射（需原单验真）
                      </span>
                    )}
                  </div>

                  <div className='space-y-1.5'>
                    <div className='font-medium text-muted-foreground'>
                      关联字段 / 桥接键
                    </div>
                    <div className='flex flex-wrap gap-1.5'>
                      {selectedEdge.joinKeys.map((k) => (
                        <span
                          key={k}
                          className='rounded bg-muted px-2 py-0.5 font-mono text-[11px]'
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className='space-y-1.5'>
                    <div className='font-medium text-muted-foreground'>
                      匹配依据
                    </div>
                    <p className='leading-relaxed'>{selectedEdge.matchBasis}</p>
                  </div>

                  {selectedEdge.forbiddenPractice && (
                    <Alert variant='destructive' className='py-3'>
                      <ShieldAlert className='h-4 w-4' />
                      <AlertTitle className='text-xs font-semibold'>
                        治理禁令
                      </AlertTitle>
                      <AlertDescription className='mt-1 text-xs'>
                        {selectedEdge.forbiddenPractice}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ) : selectedNode ? (
                <div className='space-y-5 text-xs'>
                  {/* 来源表与限定主键 */}
                  <div className='space-y-2 rounded-lg border bg-muted/25 p-3.5'>
                    <div className='flex items-start justify-between gap-3'>
                      <span className='shrink-0 text-muted-foreground'>
                        来源表
                      </span>
                      <span className='break-all text-right font-mono font-medium'>
                        {selectedNode.sourceTable}
                      </span>
                    </div>
                    <div className='flex items-start justify-between gap-3'>
                      <span className='shrink-0 text-muted-foreground'>
                        限定主键
                      </span>
                      <span className='break-all text-right font-mono text-[11px]'>
                        {selectedNode.primaryKey}
                      </span>
                    </div>
                    <div className='flex items-start justify-between gap-3'>
                      <span className='shrink-0 text-muted-foreground'>
                        命名空间
                      </span>
                      <span className='text-right text-[11px]'>
                        {selectedNode.namespace.entity} ·{' '}
                        {selectedNode.namespace.sourceSystem} ·{' '}
                        {selectedNode.namespace.store}
                      </span>
                    </div>
                  </div>

                  {/* 与当前节点相连的关联边 */}
                  <div className='space-y-2'>
                    <div className='font-semibold text-foreground'>
                      相连关联边与桥接键（{connectedEdgesForSelectedNode.length}）
                    </div>
                    <div className='space-y-2'>
                      {connectedEdgesForSelectedNode.map((e) => {
                        const src = visibleNodes.find((n) => n.id === e.source)
                        const tgt = visibleNodes.find((n) => n.id === e.target)
                        return (
                          <button
                            key={e.id}
                            type='button'
                            onClick={() => {
                              setSelectedEdgeId(e.id)
                              setSelectedNodeId(null)
                            }}
                            className='flex w-full flex-col gap-1.5 rounded-md border bg-card p-3 text-left transition-colors hover:border-primary/60'
                          >
                            <div className='flex items-center justify-between gap-2'>
                              <span className='font-mono font-medium'>
                                {src?.code ?? e.source} → {e.verb} →{' '}
                                {tgt?.code ?? e.target}
                              </span>
                              <span className='rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]'>
                                {e.cardinality}
                              </span>
                            </div>
                            <div className='flex flex-wrap gap-1'>
                              {e.joinKeys.map((k) => (
                                <span
                                  key={k}
                                  className='rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground'
                                >
                                  {k}
                                </span>
                              ))}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {activeCase.independentNotice && (
                    <div className='flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 p-3'>
                      <div className='flex items-start gap-2 text-muted-foreground'>
                        <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600' />
                        <span>{activeCase.independentNotice}</span>
                      </div>
                      {activeCaseId === 'REF-B' && (
                        <Button
                          size='sm'
                          variant='outline'
                          className='h-7 gap-1 text-xs'
                          onClick={() => navigateSafe('/config-center/decisions')}
                        >
                          查看 DMN 决策依据
                          <ArrowUpRight className='h-3.5 w-3.5' />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className='text-xs text-muted-foreground'>
                  请选择画布节点或连线查看关联字段与规范。
                </p>
              )}
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>
    </div>
  )
}
