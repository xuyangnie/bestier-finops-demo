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
  CheckCircle2,
  Eye,
  Filter,
  GitFork,
  Layers,
  Link2Off,
  Lock,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
const MODEL_NODE_W = 236
const MODEL_NODE_H = 112
const CANVAS_W = 1280
const CANVAS_H = 720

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

  // 同列上下连线（如 订单→中台→ERP，订单行→标准SKU，结算→银行回单）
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

  // 横向左右连线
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

  // 选中态（节点或边）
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
  const [wideSheetOpen, setWideSheetOpen] = useState<boolean>(false)

  // 画布缩放、平移与拖拽节点坐标覆盖（默认 0.66 保证 4 列单据在首屏完整可见不裁切）
  const [zoom, setZoom] = useState<number>(0.66)
  const [pan, setPan] = useState<Point>({ x: 12, y: 20 })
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

      // 检查是否命中多订单 SKU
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
        // 如果查的是具体包裹，自动展开包裹以便直观看到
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

  // 当前案例数据（含同单同 SKU 第二行测试与包裹折叠态）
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

  // 高亮路径集合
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

  // 模型高亮集合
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

  const selectedModelNode: ModelNode | null = useMemo(() => {
    if (!selectedModelNodeId) return null
    return MODEL_NODES.find((n) => n.id === selectedModelNodeId) ?? null
  }, [selectedModelNodeId])

  const selectedModelEdge: ModelEdge | null = useMemo(() => {
    if (!selectedModelEdgeId) return null
    return MODEL_EDGES.find((e) => e.id === selectedModelEdgeId) ?? null
  }, [selectedModelEdgeId])

  const getOrderNodePos = useCallback(
    (node: RelationNode): Point => nodePositions[node.id] ?? { x: node.x, y: node.y },
    [nodePositions]
  )

  const getModelNodePos = useCallback(
    (node: ModelNode): Point => modelPositions[node.id] ?? { x: node.x, y: node.y },
    [modelPositions]
  )

  // 适应画布
  const handleFitCanvas = useCallback(() => {
    const rect = viewportRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) {
      setZoom(0.85)
      setPan({ x: 16, y: 12 })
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

    const pad = 40
    const contentW = Math.max(300, maxX - minX + pad * 2)
    const contentH = Math.max(260, maxY - minY + pad * 2)

    const scaleX = rect.width / contentW
    const scaleY = rect.height / contentH
    const nextZoom = Math.max(0.55, Math.min(1.05, Math.min(scaleX, scaleY)))

    const offsetX = (rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom
    const offsetY = (rect.height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom

    setZoom(Number(nextZoom.toFixed(2)))
    setPan({ x: Math.round(offsetX), y: Math.round(offsetY) })
  }, [mode, visibleNodes, getOrderNodePos, getModelNodePos])

  const handleResetLayout = useCallback(() => {
    if (mode === 'order') {
      setNodePositions({})
    } else {
      setModelPositions({})
    }
    setZoom(0.86)
    setPan({ x: 16, y: 12 })
  }, [mode])

  // 指针拖拽（画布平移 & 节点拖动，禁止拖线改关系）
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

  const handleSwitchCase = (caseId: RelationCase['id']) => {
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
  }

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

  // 右侧详情面板内容（查一笔单 & 看关联模型复用，同时可用于 75vw 宽抽屉）
  const renderInspectorContent = () => {
    if (mode === 'model') {
      if (selectedModelEdge) {
        return (
          <div className='space-y-4'>
            <div className='space-y-1.5'>
              <div className='flex flex-wrap items-center gap-2'>
                <Badge variant='default' className='font-mono text-xs'>
                  关系 #{selectedModelEdge.relationNo}
                </Badge>
                <Badge variant='outline' className='font-mono text-xs'>
                  基数 {selectedModelEdge.cardinality}
                </Badge>
              </div>
              <h3 className='text-sm font-semibold'>{selectedModelEdge.title}</h3>
              <p className='text-xs text-muted-foreground'>
                {selectedModelEdge.designNote}
              </p>
            </div>

            <Separator />

            <div className='space-y-2'>
              <div className='text-xs font-medium text-muted-foreground'>
                命名空间限定（防跨店串单）
              </div>
              <div className='rounded-md border bg-muted/40 px-2.5 py-2 font-mono text-xs'>
                {selectedModelEdge.namespacePrefix}
              </div>
            </div>

            <div className='space-y-2'>
              <div className='text-xs font-medium text-muted-foreground'>
                桥接业务键
              </div>
              <div className='flex flex-wrap gap-1.5'>
                {selectedModelEdge.bridgeKeys.map((k) => (
                  <Badge
                    key={k}
                    variant='secondary'
                    className='font-mono text-[11px]'
                  >
                    {k}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-1.5'>
              <div className='text-xs font-medium text-muted-foreground'>
                桥接依据与粒度规则
              </div>
              <p className='text-xs leading-relaxed text-foreground/90'>
                {selectedModelEdge.bridgeBasis}
              </p>
            </div>

            <Alert variant='destructive' className='py-2.5'>
              <ShieldAlert className='h-4 w-4' />
              <AlertTitle className='text-xs font-semibold'>
                不允许的做法
              </AlertTitle>
              <AlertDescription className='mt-1 text-xs'>
                {selectedModelEdge.forbiddenPractice}
              </AlertDescription>
            </Alert>
          </div>
        )
      }

      if (selectedModelNode) {
        return (
          <div className='space-y-4'>
            <div>
              <Badge variant='outline' className='font-mono text-xs'>
                {selectedModelNode.tableName}
              </Badge>
              <h3 className='mt-2 text-sm font-semibold'>
                {selectedModelNode.title}
              </h3>
              <p className='mt-1 text-xs text-muted-foreground'>
                {selectedModelNode.subtitle}
              </p>
            </div>
            <Separator />
            <div className='space-y-2 text-xs'>
              <div className='flex justify-between gap-2'>
                <span className='text-muted-foreground'>数据粒度</span>
                <span className='font-medium'>{selectedModelNode.grain}</span>
              </div>
              <div className='flex justify-between gap-2'>
                <span className='text-muted-foreground'>核心业务键</span>
                <span className='font-mono font-medium'>
                  {selectedModelNode.businessKey}
                </span>
              </div>
              <div className='rounded-md border bg-muted/40 p-2.5 text-muted-foreground'>
                点击画布中任意连线（或下方 5 条关系快捷按钮），可查看完整桥接键名与「不允许的做法」。
              </div>
            </div>
          </div>
        )
      }

      return (
        <p className='text-xs text-muted-foreground'>
          点击画布中的模型节点或关联边，查看跨系统基数、命名空间桥接键与防膨胀约束。
        </p>
      )
    }

    // 查一笔单：边详情
    if (selectedEdge) {
      const src = visibleNodes.find((n) => n.id === selectedEdge.source)
      const tgt = visibleNodes.find((n) => n.id === selectedEdge.target)
      return (
        <div className='space-y-4'>
          <div className='space-y-1.5'>
            <div className='flex flex-wrap items-center gap-2'>
              <Badge
                variant={selectedEdge.isMissing ? 'destructive' : 'default'}
                className='text-xs'
              >
                {selectedEdge.isMissing ? '缺关联异常边' : '单据关联边'}
              </Badge>
              <Badge variant='outline' className='font-mono text-xs'>
                基数 {selectedEdge.cardinality}
              </Badge>
              {selectedEdge.isDemoMapping && (
                <Badge
                  variant='outline'
                  className='border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300'
                >
                  演示映射
                </Badge>
              )}
            </div>
            <h3 className='text-sm font-semibold'>
              {src?.code ?? selectedEdge.source} → {selectedEdge.verb} →{' '}
              {tgt?.code ?? selectedEdge.target}
            </h3>
          </div>

          <Separator />

          <div className='space-y-2'>
            <div className='text-xs font-medium text-muted-foreground'>
              关联字段 / 桥接键
            </div>
            <div className='flex flex-wrap gap-1.5'>
              {selectedEdge.joinKeys.map((k) => (
                <Badge
                  key={k}
                  variant='secondary'
                  className='font-mono text-[11px]'
                >
                  {k}
                </Badge>
              ))}
            </div>
          </div>

          <div className='space-y-2 text-xs'>
            <div className='rounded-md border bg-muted/35 p-2.5'>
              <div className='text-[11px] text-muted-foreground'>
                已分配数量 / 金额
              </div>
              <div className='mt-0.5 font-semibold'>
                {selectedEdge.allocatedSummary}
              </div>
            </div>
            <div>
              <div className='text-[11px] text-muted-foreground'>匹配依据</div>
              <p className='mt-0.5 leading-relaxed'>
                {selectedEdge.matchBasis}
              </p>
            </div>
            <div>
              <div className='text-[11px] text-muted-foreground'>业务解释</div>
              <p className='mt-0.5 leading-relaxed text-muted-foreground'>
                {selectedEdge.explanation}
              </p>
            </div>
          </div>

          {selectedEdge.forbiddenPractice && (
            <Alert variant='destructive' className='py-2.5'>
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
      )
    }

    // 查一笔单：节点详情
    if (selectedNode) {
      const catMeta = NODE_CATEGORY_META[selectedNode.category]
      return (
        <div className='space-y-4'>
          <div className='space-y-1.5'>
            <div className='flex flex-wrap items-center gap-1.5'>
              <Badge variant='outline' className={cn('text-xs', catMeta.badgeClass)}>
                {selectedNode.typeLabel}
              </Badge>
              {selectedNode.isMissing && (
                <Badge variant='destructive' className='gap-1 text-xs'>
                  <Link2Off className='h-3 w-3' />
                  缺关联
                </Badge>
              )}
              {selectedNode.isDemoMapping && (
                <Badge
                  variant='outline'
                  className='border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300'
                >
                  演示映射（需原单验真）
                </Badge>
              )}
            </div>
            <h3 className='font-mono text-sm font-bold'>{selectedNode.code}</h3>
            <p className='text-xs font-medium text-foreground/90'>
              {selectedNode.title}
            </p>
          </div>

          <Separator />

          {/* 来源表与主键 */}
          <div className='space-y-2 rounded-md border bg-muted/30 p-2.5 text-xs'>
            <div className='flex items-start justify-between gap-2'>
              <span className='shrink-0 text-muted-foreground'>来源表</span>
              <span className='break-all text-right font-mono font-medium'>
                {selectedNode.sourceTable}
              </span>
            </div>
            <div className='flex items-start justify-between gap-2'>
              <span className='shrink-0 text-muted-foreground'>限定主键</span>
              <span className='break-all text-right font-mono text-[11px]'>
                {selectedNode.primaryKey}
              </span>
            </div>
            <div className='flex items-start justify-between gap-2'>
              <span className='shrink-0 text-muted-foreground'>命名空间</span>
              <span className='text-right text-[11px]'>
                {selectedNode.namespace.entity} · {selectedNode.namespace.sourceSystem} ·{' '}
                {selectedNode.namespace.store}
              </span>
            </div>
          </div>

          {/* 脱敏业务字段 */}
          <div className='space-y-1.5'>
            <div className='text-xs font-medium text-muted-foreground'>
              脱敏业务明细与金额/数量
            </div>
            <div className='divide-y rounded-md border'>
              {selectedNode.desensitizedFields.map((f) => (
                <div
                  key={f.label}
                  className='flex items-start justify-between gap-3 px-2.5 py-2 text-xs'
                >
                  <span className='text-muted-foreground'>{f.label}</span>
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

          <div className='rounded-md border bg-card p-2.5 text-xs leading-relaxed text-muted-foreground'>
            {selectedNode.explanation}
          </div>

          {selectedNode.actionLinks && selectedNode.actionLinks.length > 0 && (
            <div className='space-y-1.5'>
              <div className='text-xs font-medium text-muted-foreground'>
                定位原单 / 规则与映射入口
              </div>
              <div className='flex flex-wrap gap-2'>
                {selectedNode.actionLinks.map((act) => (
                  <Button
                    key={act.label}
                    size='sm'
                    variant='outline'
                    className='h-7 gap-1 text-xs'
                    onClick={() => navigateSafe(act.to)}
                  >
                    {act.label}
                    <ArrowUpRight className='h-3.5 w-3.5' />
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )
    }

    return (
      <p className='text-xs text-muted-foreground'>
        单击画布中任意节点高亮关联路径，或单击任意连线查看关联键、基数与已分配金额。
      </p>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      {/* 顶部模式切换 + 只读声明 */}
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <Tabs value={mode} onValueChange={handleModeChange}>
            <TabsList>
              <TabsTrigger value='order' className='gap-1.5 text-xs'>
                <Search className='h-3.5 w-3.5' />
                查一笔单
              </TabsTrigger>
              <TabsTrigger value='model' className='gap-1.5 text-xs'>
                <Network className='h-3.5 w-3.5' />
                看关联模型（5 条核心关系）
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Badge
            variant='outline'
            className='gap-1 border-muted-foreground/30 text-[11px] font-normal text-muted-foreground'
          >
            <Lock className='h-3 w-3' />
            只读查询 · 可拖拽节点 · 禁止拖线改关系
          </Badge>
        </div>

        <div className='flex items-center gap-2'>
          <Button
            size='sm'
            variant={viewType === 'graph' ? 'default' : 'outline'}
            className='h-8 gap-1.5 text-xs'
            onClick={() => setViewType('graph')}
          >
            <GitFork className='h-3.5 w-3.5' />
            关系图画布
          </Button>
          <Button
            size='sm'
            variant={viewType === 'table' ? 'default' : 'outline'}
            className='h-8 gap-1.5 text-xs'
            onClick={() => setViewType('table')}
          >
            <Table2 className='h-3.5 w-3.5' />
            同源表格视图
          </Button>
        </div>
      </div>

      {/* ========================= 查一笔单：搜索栏 + 样例切换 + 恒定汇总条 ========================= */}
      {mode === 'order' && (
        <>
          <Card>
            <CardContent className='flex flex-col gap-3 p-3.5'>
              <div className='flex flex-wrap items-center gap-2.5'>
                {/* 反查搜索框 */}
                <div className='relative min-w-[260px] flex-1 max-w-md'>
                  <Search className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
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
                    placeholder='输入订单号 / 订单行 / SKU / 包裹 / 退款 / 结算单 / 打款号...'
                    className='h-9 pl-8 pr-16 font-mono text-xs'
                  />
                  <Button
                    size='sm'
                    className='absolute top-1 right-1 h-7 px-2.5 text-xs'
                    onClick={() => applyQuery(searchInput)}
                  >
                    反查
                  </Button>

                  {searchDropdownOpen && filteredSuggestions.length > 0 && (
                    <div className='absolute top-10 left-0 z-30 w-full rounded-md border bg-popover p-1 shadow-lg'>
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
                              <Badge
                                variant='secondary'
                                className='px-1.5 py-0 text-[10px]'
                              >
                                {item.categoryLabel}
                              </Badge>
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

                {/* 预置快捷样例切换 */}
                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='text-xs text-muted-foreground'>
                    快捷样例：
                  </span>
                  {CASE_PRESET_LIST.map((c) => (
                    <Button
                      key={c.id}
                      size='sm'
                      variant={activeCaseId === c.id ? 'default' : 'outline'}
                      className='h-8 text-xs'
                      onClick={() => handleSwitchCase(c.id)}
                    >
                      {c.shortLabel}
                    </Button>
                  ))}
                </div>
              </div>

              {/* SKU 多命中消歧条（先选店铺与日期，再选订单） */}
              {skuDisambiguation && (
                <div className='rounded-md border border-violet-500/40 bg-violet-500/5 p-3'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex items-center gap-2 text-xs font-medium'>
                      <Sparkles className='h-3.5 w-3.5 text-violet-600 dark:text-violet-400' />
                      SKU{' '}
                      <span className='font-mono font-bold'>
                        {skuDisambiguation.sku}
                      </span>{' '}
                      命中多笔订单：请先确认店铺与起始日期，再选择目标订单（跨月关系不会被截断）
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
                  <div className='mt-2.5 grid gap-2 sm:grid-cols-2'>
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
                        className='flex flex-col gap-1 rounded-md border bg-card p-2.5 text-left transition-colors hover:border-primary'
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <span className='font-mono text-xs font-semibold'>
                            {cand.orderId}
                          </span>
                          <Badge variant='outline' className='font-mono text-[10px]'>
                            {cand.store} · {cand.orderDate}
                          </Badge>
                        </div>
                        <p className='text-[11px] text-muted-foreground'>
                          {cand.summary}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 当前案例上下文 + 快捷反查热点 */}
              <div className='flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant='secondary' className='font-mono text-[11px]'>
                    {activeCase.entity}
                  </Badge>
                  <Badge variant='outline' className='font-mono text-[11px]'>
                    {activeCase.channel} · {activeCase.store}
                  </Badge>
                  <span className='text-muted-foreground'>
                    {activeCase.periodRange}
                  </span>
                </div>

                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='text-muted-foreground'>一键反查高亮：</span>
                  {activeCase.quickFocusHints.map((hint) => (
                    <Button
                      key={hint.nodeId}
                      size='sm'
                      variant={
                        selectedNodeId === hint.nodeId ? 'secondary' : 'ghost'
                      }
                      className='h-6 border px-2 text-[11px]'
                      onClick={() => {
                        if (hint.nodeId.startsWith('pkg-')) {
                          setCollapsePackages(false)
                        }
                        setSelectedNodeId(hint.nodeId)
                        setSelectedEdgeId(null)
                      }}
                    >
                      {hint.label}
                    </Button>
                  ))}
                </div>
              </div>

              {activeCase.independentNotice && (
                <div className='flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/35 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-200'>
                  <div className='flex items-start gap-2'>
                    <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0' />
                    <span>{activeCase.independentNotice}</span>
                  </div>
                  {activeCaseId === 'REF-B' && (
                    <Button
                      size='sm'
                      variant='outline'
                      className='h-7 gap-1 border-amber-500/50 bg-background text-xs'
                      onClick={() => navigateSafe('/config-center/decisions')}
                    >
                      查看 DMN 决策依据
                      <ArrowUpRight className='h-3.5 w-3.5' />
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 恒定汇总条（实时证明：无论折叠/展开包裹，原销售恒为 $300，累计净销售恒为 $270） */}
          <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
            {activeCase.summaryMetrics.map((m) => (
              <Card
                key={m.label}
                className={cn(
                  'transition-colors',
                  m.linkTo && 'cursor-pointer hover:border-primary/60'
                )}
                onClick={() => m.linkTo && navigateSafe(m.linkTo)}
              >
                <CardHeader className='p-3.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <CardDescription className='text-xs'>
                      {m.label}
                    </CardDescription>
                    {m.linkTo && (
                      <span className='inline-flex items-center gap-0.5 text-[11px] font-medium text-primary'>
                        {m.linkLabel ?? '口径'}
                        <ArrowUpRight className='h-3 w-3' />
                      </span>
                    )}
                  </div>
                  <CardTitle
                    className={cn(
                      'mt-0.5 font-mono text-lg tabular-nums',
                      m.tone === 'positive' &&
                        'text-emerald-700 dark:text-emerald-400',
                      m.tone === 'negative' && 'text-rose-700 dark:text-rose-400',
                      m.tone === 'warning' &&
                        'text-amber-700 dark:text-amber-400'
                    )}
                  >
                    {m.value}
                  </CardTitle>
                  <p className='text-[11px] text-muted-foreground'>
                    {m.subtext}
                  </p>
                </CardHeader>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* ========================= 看关联模型：命名空间说明与 5 条关系快捷选择 ========================= */}
      {mode === 'model' && (
        <Card>
          <CardContent className='flex flex-col gap-3 p-3.5'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div className='flex flex-wrap items-center gap-2 text-xs'>
                <Badge variant='default' className='font-mono text-[11px]'>
                  命名空间前置
                </Badge>
                <span className='font-medium'>
                  先限定法人 <code className='rounded bg-muted px-1'>entity_id</code> +
                  来源系统 <code className='rounded bg-muted px-1'>source_system</code> +
                  渠道账号/店铺 <code className='rounded bg-muted px-1'>store_id</code>，再使用各系统业务键（跨店同号严禁串单）
                </span>
              </div>
              <Button
                size='sm'
                variant='outline'
                className='h-7 gap-1 text-xs'
                onClick={() => navigateSafe('/data-governance/metrics')}
              >
                查看指标口径字典
                <ArrowUpRight className='h-3.5 w-3.5' />
              </Button>
            </div>

            <div className='flex flex-wrap items-center gap-1.5'>
              <span className='text-xs text-muted-foreground'>
                点击查看 5 条核心关系：
              </span>
              {[
                { label: '1. 平台↔中台↔ERP (M:N)', edgeId: 'me-1-plat-oms' },
                { label: '2. 订单→订单行→标准SKU (1:N)', edgeId: 'me-2-ord-line' },
                { label: '3. SKU→BOM & 行↔包裹内容表', edgeId: 'me-3-line-pkg' },
                { label: '4. 退款事件↔订单行 (分配表 M:N)', edgeId: 'me-4-line-ref' },
                { label: '5. 交易↔结算→批次↔打款↔银行', edgeId: 'me-5-set-pay' },
              ].map((item) => (
                <Button
                  key={item.edgeId}
                  size='sm'
                  variant={
                    selectedModelEdgeId === item.edgeId ? 'default' : 'outline'
                  }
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
          </CardContent>
        </Card>
      )}

      {/* ========================= 主内容区：画布 / 同源表格 + 右侧详情面板 ========================= */}
      <div className='grid gap-4 xl:grid-cols-[1fr_360px]'>
        {/* 左侧：画布或同源表格 */}
        <Card className='overflow-hidden'>
          {/* 画布工具栏 */}
          <div className='flex flex-wrap items-center justify-between gap-2 border-b bg-muted/25 px-3.5 py-2.5'>
            <div className='flex flex-wrap items-center gap-2'>
              {mode === 'order' && activeCase.collapsedPackageNode && (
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
                      折叠包裹节点（4 箱）
                    </>
                  )}
                </Button>
              )}

              {mode === 'order' && activeCaseId === 'AMZ-202601-8801' && (
                <div className='flex items-center gap-2 rounded-md border bg-background px-2.5 py-1'>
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
                    className='cursor-pointer text-[11px] font-medium'
                  >
                    模拟同单同 SKU 第二行（验证退款隔离）
                  </label>
                </div>
              )}

              {mode === 'order' && (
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
                        <Badge
                          variant='secondary'
                          className='px-1 py-0 text-[10px]'
                        >
                          -{hiddenCategories.size}
                        </Badge>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align='start' className='w-56 p-3'>
                    <div className='mb-2 flex items-center justify-between'>
                      <span className='text-xs font-semibold'>节点类型筛选</span>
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
              )}

              {mode === 'order' && activeCaseId === 'AMZ-202601-8801' && (
                <Badge
                  variant='outline'
                  className='gap-1 border-emerald-500/40 bg-emerald-500/10 font-mono text-[11px] text-emerald-700 dark:text-emerald-300'
                >
                  <CheckCircle2 className='h-3 w-3' />
                  {collapsePackages ? '包裹已折叠' : '4 包裹已展开'} · 原销售
                  $300 / 净销售 $270 恒定
                </Badge>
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
                <span className='w-11 text-center font-mono text-[11px] tabular-nums text-muted-foreground'>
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

          {/* 视图 A：交互式 SVG + HTML 分层画布 */}
          {viewType === 'graph' ? (
            <div
              ref={viewportRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className='relative h-[620px] w-full cursor-grab overflow-hidden bg-[radial-gradient(circle_at_1px_1px,hsl(var(--border))_1px,transparent_0)] [background-size:20px_20px] active:cursor-grabbing select-none'
            >
              {/* 画布区域水印提示 */}
              <div className='pointer-events-none absolute top-2.5 left-3 z-10 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                <span className='inline-flex items-center gap-1 rounded bg-background/85 px-2 py-0.5 border'>
                  <Move className='h-3 w-3' />
                  拖动空白平移 · 拖动节点调位置 · 单击节点高亮路径 · 单击连线查键名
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
                            }}
                          >
                            {/* 加宽透明命中区便于点击 */}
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
                              strokeDasharray={
                                edge.isMissing ? '6 4' : undefined
                              }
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
                        const src = MODEL_NODES.find(
                          (n) => n.id === edge.source
                        )
                        const tgt = MODEL_NODES.find(
                          (n) => n.id === edge.target
                        )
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
                      const meta = NODE_CATEGORY_META[node.category]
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
                              : meta.borderClass,
                            isSelected &&
                              'ring-2 ring-primary border-primary shadow-md',
                            isDimmed && 'opacity-25 hover:opacity-75'
                          )}
                        >
                          <div className='flex items-center justify-between gap-1.5'>
                            <Badge
                              variant='outline'
                              className={cn(
                                'px-1.5 py-0 text-[10px]',
                                node.isMissing
                                  ? 'border-dashed border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                  : meta.badgeClass
                              )}
                            >
                              {node.typeLabel}
                            </Badge>
                            {node.statusText && (
                              <span
                                className={cn(
                                  'truncate rounded px-1.5 py-0.5 text-[10px] font-medium',
                                  node.isMissing
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                    : node.status === 'replacement'
                                      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                      : node.status === 'refund'
                                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                        : 'bg-muted text-muted-foreground'
                                )}
                              >
                                {node.statusText}
                              </span>
                            )}
                          </div>

                          <div className='min-w-0'>
                            <div className='truncate font-mono text-xs font-bold'>
                              {node.code}
                            </div>
                            <div className='truncate text-[11px] text-foreground/85'>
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
                                  'shrink-0 font-mono text-xs font-bold tabular-nums',
                                  node.metricTone === 'positive' &&
                                    'text-emerald-700 dark:text-emerald-400',
                                  node.metricTone === 'negative' &&
                                    'text-rose-700 dark:text-rose-400',
                                  node.metricTone === 'warning' &&
                                    'text-amber-700 dark:text-amber-400'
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
                          }}
                          className={cn(
                            'absolute flex cursor-pointer flex-col justify-between rounded-lg border bg-card p-2.5 shadow-xs transition-all hover:shadow-md',
                            isSelected
                              ? 'border-primary ring-2 ring-primary'
                              : isRelated
                                ? 'border-primary/60'
                                : 'border-border',
                            isDimmed && 'opacity-30 hover:opacity-80'
                          )}
                        >
                          <div className='flex items-center justify-between gap-1.5'>
                            <span className='inline-flex items-center gap-1 text-xs font-semibold'>
                              <Layers className='h-3.5 w-3.5 text-primary' />
                              {node.title}
                            </span>
                          </div>
                          <div className='truncate font-mono text-[11px] text-muted-foreground'>
                            {node.tableName}
                          </div>
                          <div className='flex items-center justify-between gap-2 border-t pt-1 text-[10px]'>
                            <span className='truncate text-muted-foreground'>
                              {node.grain}
                            </span>
                            <span className='shrink-0 rounded bg-muted px-1 font-mono text-[10px]'>
                              {node.businessKey}
                            </span>
                          </div>
                        </div>
                      )
                    })}
              </div>
            </div>
          ) : (
            /* 视图 B：同源表格视图（节点 + 关联边明细表） */
            <div className='space-y-5 p-4'>
              {mode === 'order' ? (
                <>
                  <div>
                    <div className='mb-2 flex items-center justify-between'>
                      <h3 className='text-sm font-semibold'>
                        同源节点清单（{visibleNodes.length} 个）
                      </h3>
                      <span className='text-xs text-muted-foreground'>
                        点击行可同步查看右侧来源表与脱敏明细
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
                              }}
                            >
                              <TableCell>
                                <Badge
                                  variant='outline'
                                  className={cn(
                                    'text-[10px]',
                                    NODE_CATEGORY_META[n.category].badgeClass
                                  )}
                                >
                                  {n.typeLabel}
                                </Badge>
                              </TableCell>
                              <TableCell className='font-mono font-semibold'>
                                {n.code}
                              </TableCell>
                              <TableCell>{n.title}</TableCell>
                              <TableCell className='font-mono'>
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
                            <TableHead className='text-xs'>已分配数量/金额</TableHead>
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
                    跨系统关联模型关系表（5 条核心关系 · {MODEL_EDGES.length}{' '}
                    条逻辑边）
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

        {/* 右侧：实时详面板（点节点/边立即联动 + 可展开 75vw 宽抽屉） */}
        <Card className='flex flex-col'>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 border-b px-4 py-3'>
            <div className='flex items-center gap-2'>
              <Eye className='h-4 w-4 text-primary' />
              <CardTitle className='text-sm'>
                {mode === 'model'
                  ? '模型边 / 节点规范详情'
                  : selectedEdge
                    ? '关联边与分配详情'
                    : '单据节点详情'}
              </CardTitle>
            </div>
            <Button
              size='sm'
              variant='ghost'
              className='h-7 gap-1 px-2 text-xs'
              onClick={() => setWideSheetOpen(true)}
            >
              <PanelRightOpen className='h-3.5 w-3.5' />
              全屏抽屉
            </Button>
          </CardHeader>
          <ScrollArea className='h-[580px]'>
            <CardContent className='p-4'>{renderInspectorContent()}</CardContent>
          </ScrollArea>
        </Card>
      </div>

      {/* 75vw 宽抽屉详情（便于大屏完整查看来源表、主键、脱敏字段与跳转入口） */}
      <Sheet open={wideSheetOpen} onOpenChange={setWideSheetOpen}>
        <SheetContent className='w-full sm:max-w-[75vw] overflow-y-auto'>
          <SheetHeader>
            <SheetTitle className='flex items-center gap-2'>
              <Box className='h-4 w-4 text-primary' />
              {mode === 'model'
                ? '跨系统关联模型 · 桥接键与治理约束'
                : '跨系统单据关系 · 节点与关联边详单'}
            </SheetTitle>
            <SheetDescription>
              只读查询视图：所有汇总金额均来自目标粒度预聚合，绝不从画布展开后的节点求和。
            </SheetDescription>
          </SheetHeader>
          <div className='mt-6'>{renderInspectorContent()}</div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
