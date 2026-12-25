import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowUpRight,
  FileInput,
  FileOutput,
  GitBranch,
  ListOrdered,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  Workflow,
  ZoomIn,
  ZoomOut,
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
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  BUSINESS_FLOW_REGISTRY,
  BUSINESS_MODE_LIST,
  BUSINESS_MODE_MAP,
  type BusinessFlowId,
  type BusinessMode,
  type FlowLane,
  type FlowNode,
  resolveFlowNode,
} from './flow-data'

export interface BusinessFlowSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  flowId: BusinessFlowId
  currentNodeId?: string
  defaultMode?: BusinessMode
  sampleDocId?: string
}

type ViewMode = 'diagram' | 'steps'

const LANE_LABEL_WIDTH = 148
const COL_WIDTH = 224
const NODE_W = 186
const NODE_H = 68
const BASE_LANE_H = 104
const DOUBLE_LANE_H = 192
const SUB_ROW_GAP = 86

function getLaneAccentClasses(accent: FlowLane['accent']) {
  switch (accent) {
    case 'blue':
      return {
        bar: 'fill-blue-500',
        band: 'fill-blue-50/40 dark:fill-blue-950/15',
        nodeFill:
          'fill-blue-50/85 stroke-blue-300 dark:fill-blue-950/45 dark:stroke-blue-800',
        badge:
          'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
      }
    case 'violet':
      return {
        bar: 'fill-violet-500',
        band: 'fill-violet-50/40 dark:fill-violet-950/15',
        nodeFill:
          'fill-violet-50/85 stroke-violet-300 dark:fill-violet-950/45 dark:stroke-violet-800',
        badge:
          'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
      }
    case 'amber':
      return {
        bar: 'fill-amber-500',
        band: 'fill-amber-50/40 dark:fill-amber-950/15',
        nodeFill:
          'fill-amber-50/85 stroke-amber-300 dark:fill-amber-950/45 dark:stroke-amber-800',
        badge:
          'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      }
    case 'rose':
      return {
        bar: 'fill-rose-500',
        band: 'fill-rose-50/40 dark:fill-rose-950/15',
        nodeFill:
          'fill-rose-50/85 stroke-rose-300 dark:fill-rose-950/45 dark:stroke-rose-800',
        badge:
          'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      }
    case 'emerald':
      return {
        bar: 'fill-emerald-500',
        band: 'fill-emerald-50/40 dark:fill-emerald-950/15',
        nodeFill:
          'fill-emerald-50/85 stroke-emerald-300 dark:fill-emerald-950/45 dark:stroke-emerald-800',
        badge:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      }
    default:
      return {
        bar: 'fill-slate-500',
        band: 'fill-slate-50/60 dark:fill-slate-900/30',
        nodeFill:
          'fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700',
        badge:
          'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
      }
  }
}

function truncateText(text: string, maxLen: number) {
  if (text.length <= maxLen) return text
  return `${text.slice(0, maxLen - 1)}…`
}

export function BusinessFlowSheet({
  open,
  onOpenChange,
  flowId,
  currentNodeId,
  defaultMode,
  sampleDocId,
}: BusinessFlowSheetProps) {
  const navigate = useNavigate()
  const flow = BUSINESS_FLOW_REGISTRY[flowId]

  const effectiveCurrentNodeId = currentNodeId ?? flow.defaultCurrentNodeId
  const [mode, setMode] = useState<BusinessMode>(
    defaultMode ?? flow.defaultMode
  )
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    effectiveCurrentNodeId
  )
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
      ? 'steps'
      : 'diagram'
  )
  const [zoom, setZoom] = useState<number>(1)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Reset selected node & mode when opening or switching page/tab context
  useEffect(() => {
    if (open) {
      setSelectedNodeId(effectiveCurrentNodeId)
      if (defaultMode) {
        setMode(defaultMode)
      }
    }
  }, [open, effectiveCurrentNodeId, defaultMode])

  const resolvedNodes = useMemo(
    () => flow.nodes.map((node) => resolveFlowNode(node, mode)),
    [flow.nodes, mode]
  )

  const nodeMap = useMemo(() => {
    const map = new Map<string, FlowNode>()
    for (const n of resolvedNodes) map.set(n.id, n)
    return map
  }, [resolvedNodes])

  const selectedNode =
    nodeMap.get(selectedNodeId) ??
    nodeMap.get(effectiveCurrentNodeId) ??
    resolvedNodes[0]

  const modeMeta = BUSINESS_MODE_MAP[mode]
  const displaySampleDoc =
    sampleDocId ?? selectedNode?.sampleDocId ?? modeMeta.sampleDocId

  // Compute deterministic swimlane geometry
  const layout = useMemo(() => {
    const maxCol = Math.max(...flow.nodes.map((n) => n.col), 0)
    const laneTops: Record<string, { y: number; h: number }> = {}
    let cursorY = 12

    for (const lane of flow.lanes) {
      const hasDoubleRow = flow.nodes.some(
        (n) => n.laneId === lane.id && (n.subRow ?? 0) > 0
      )
      const h = hasDoubleRow ? DOUBLE_LANE_H : BASE_LANE_H
      laneTops[lane.id] = { y: cursorY, h }
      cursorY += h + 8
    }

    const totalWidth = LANE_LABEL_WIDTH + (maxCol + 1) * COL_WIDTH + 32
    const totalHeight = cursorY + 8

    const nodeRects: Record<
      string,
      { x: number; y: number; w: number; h: number; cx: number; cy: number }
    > = {}

    for (const node of flow.nodes) {
      const laneBox = laneTops[node.laneId]
      const x = LANE_LABEL_WIDTH + 18 + node.col * COL_WIDTH
      const hasDoubleRow = laneBox.h === DOUBLE_LANE_H
      const y = hasDoubleRow
        ? laneBox.y + 18 + (node.subRow ?? 0) * SUB_ROW_GAP
        : laneBox.y + (laneBox.h - NODE_H) / 2
      nodeRects[node.id] = {
        x,
        y,
        w: NODE_W,
        h: NODE_H,
        cx: x + NODE_W / 2,
        cy: y + NODE_H / 2,
      }
    }

    return { totalWidth, totalHeight, laneTops, nodeRects }
  }, [flow.lanes, flow.nodes])

  const handleJumpToNodeRoute = (node: FlowNode) => {
    if (!node.targetRoute) return
    onOpenChange(false)
    if (node.sampleDocId) {
      toast.info(`已跳转至「${node.targetLabel ?? node.title}」`, {
        description: `携带示例单据上下文：${node.sampleDocId}（返回浏览器上一页可恢复原筛选）`,
      })
    }
    void navigate({ to: node.targetRoute as never })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className={`flex w-full flex-col gap-0 overflow-hidden p-0 transition-[max-width,width] duration-200 ${
          isFullscreen
            ? 'sm:w-screen sm:max-w-[100vw]'
            : 'sm:w-3/4 sm:max-w-[75vw]'
        }`}
      >
        {/* 顶栏：标题、确认状态、版本、模式切换与视图/缩放控制 */}
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='gap-1 border-amber-500/40 bg-amber-500/10 text-xs font-medium text-amber-800 dark:text-amber-300'
            >
              <ShieldAlert className='h-3 w-3 shrink-0' />
              {flow.statusLabel}
            </Badge>
            <Badge
              variant='secondary'
              className='font-mono text-xs font-normal'
            >
              {flow.version}
            </Badge>
            <Badge variant='outline' className='text-xs font-medium'>
              当前模式：{mode}
            </Badge>
            {displaySampleDoc && (
              <Badge
                variant='outline'
                className='font-mono text-xs font-normal text-muted-foreground'
              >
                示例单据：{displaySampleDoc}
              </Badge>
            )}
          </div>

          <SheetTitle className='mt-1.5 text-lg'>{flow.title}</SheetTitle>
          <SheetDescription className='text-xs'>
            {flow.subtitle}
          </SheetDescription>

          {/* 交互工具栏：4 模式切换 | 视图切换 | 缩放与全屏 */}
          <div className='mt-3 flex flex-wrap items-center justify-between gap-2 pt-1'>
            {/* 4 模式切换 */}
            <div className='flex flex-wrap items-center gap-1.5'>
              <span className='text-xs text-muted-foreground'>业务模式：</span>
              <div className='inline-flex items-center rounded-md border bg-muted/40 p-0.5'>
                {flow.supportedModes.map((m) => (
                  <Button
                    key={m}
                    type='button'
                    size='sm'
                    variant={mode === m ? 'secondary' : 'ghost'}
                    className={`h-7 px-2.5 text-xs ${
                      mode === m ? 'font-semibold shadow-xs' : ''
                    }`}
                    onClick={() => setMode(m)}
                  >
                    {m}
                  </Button>
                ))}
              </div>
            </div>

            {/* 视图切换 + 缩放/全屏 */}
            <div className='flex flex-wrap items-center gap-1.5'>
              <div className='inline-flex items-center rounded-md border bg-muted/40 p-0.5'>
                <Button
                  type='button'
                  size='sm'
                  variant={viewMode === 'diagram' ? 'secondary' : 'ghost'}
                  className='h-7 gap-1 px-2.5 text-xs'
                  onClick={() => setViewMode('diagram')}
                >
                  <Workflow className='h-3.5 w-3.5' />
                  泳道流程图
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant={viewMode === 'steps' ? 'secondary' : 'ghost'}
                  className='h-7 gap-1 px-2.5 text-xs'
                  onClick={() => setViewMode('steps')}
                >
                  <ListOrdered className='h-3.5 w-3.5' />
                  文字步骤
                </Button>
              </div>

              {viewMode === 'diagram' && (
                <div className='inline-flex items-center rounded-md border bg-background p-0.5'>
                  <Button
                    type='button'
                    size='icon'
                    variant='ghost'
                    className='h-7 w-7'
                    aria-label='缩小'
                    onClick={() =>
                      setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))
                    }
                  >
                    <ZoomOut className='h-3.5 w-3.5' />
                  </Button>
                  <span className='w-11 text-center font-mono text-[11px] text-muted-foreground tabular-nums'>
                    {Math.round(zoom * 100)}%
                  </span>
                  <Button
                    type='button'
                    size='icon'
                    variant='ghost'
                    className='h-7 w-7'
                    aria-label='放大'
                    onClick={() =>
                      setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))
                    }
                  >
                    <ZoomIn className='h-3.5 w-3.5' />
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    className='h-7 gap-1 px-2 text-xs'
                    onClick={() => setZoom(1)}
                  >
                    <RotateCcw className='h-3 w-3' />
                    适应画布
                  </Button>
                </div>
              )}

              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-8 gap-1 px-2.5 text-xs'
                onClick={() => setIsFullscreen((prev) => !prev)}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className='h-3.5 w-3.5' />
                    退出全屏
                  </>
                ) : (
                  <>
                    <Maximize2 className='h-3.5 w-3.5' />
                    全屏
                  </>
                )}
              </Button>
            </div>
          </div>
        </SheetHeader>

        {/* 主体滚动区 */}
        <div className='flex-1 overflow-y-auto px-6 py-4'>
          <div className='space-y-4'>
            {/* 当前模式交易主线与重点确认提示条 */}
            <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-xs'>
              <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                <span className='font-semibold text-foreground'>
                  {modeMeta.label}主线：
                </span>
                <span className='text-muted-foreground'>
                  {modeMeta.mainline}
                </span>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <Badge
                  variant='outline'
                  className='border-amber-500/30 bg-amber-500/10 text-[11px] font-normal text-amber-800 dark:text-amber-300'
                >
                  重点确认：{modeMeta.focusPoints}
                </Badge>
              </div>
            </div>

            {/* 视图 1：高清自适应泳道流程图（SVG） */}
            {viewMode === 'diagram' ? (
              <div className='space-y-2'>
                <div className='flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                  <div className='flex flex-wrap items-center gap-3'>
                    <span className='inline-flex items-center gap-1.5'>
                      <span className='h-2.5 w-5 rounded-full border border-primary bg-primary/15' />
                      当前功能节点
                    </span>
                    <span className='inline-flex items-center gap-1.5'>
                      <span className='h-0.5 w-5 bg-slate-400 dark:bg-slate-500' />
                      主路径（实线）
                    </span>
                    <span className='inline-flex items-center gap-1.5'>
                      <span className='h-0.5 w-5 border-t-2 border-dashed border-amber-500' />
                      异常/支路（虚线）
                    </span>
                    <span className='inline-flex items-center gap-1.5'>
                      <span className='h-2.5 w-2.5 rotate-45 border border-rose-400 bg-rose-50 dark:bg-rose-950' />
                      菱形判断
                    </span>
                  </div>
                  <span>点击任意节点查看责任人、输入输出单据与异常支路</span>
                </div>

                <div className='overflow-x-auto rounded-lg border bg-card p-3'>
                  <div
                    style={{
                      width:
                        zoom === 1
                          ? '100%'
                          : `${Math.round(layout.totalWidth * zoom)}px`,
                    }}
                  >
                    <svg
                      viewBox={`0 0 ${layout.totalWidth} ${layout.totalHeight}`}
                      className='block h-auto w-full select-none'
                      role='img'
                      aria-label={flow.title}
                    >
                      <defs>
                        <marker
                          id='bf-arrow-main'
                          viewBox='0 0 10 10'
                          refX='9'
                          refY='5'
                          markerWidth='6.5'
                          markerHeight='6.5'
                          orient='auto-start-reverse'
                        >
                          <path
                            d='M 0 1 L 10 5 L 0 9 z'
                            className='fill-slate-400 dark:fill-slate-500'
                          />
                        </marker>
                        <marker
                          id='bf-arrow-exc'
                          viewBox='0 0 10 10'
                          refX='9'
                          refY='5'
                          markerWidth='6.5'
                          markerHeight='6.5'
                          orient='auto-start-reverse'
                        >
                          <path
                            d='M 0 1 L 10 5 L 0 9 z'
                            className='fill-amber-500 dark:fill-amber-400'
                          />
                        </marker>
                      </defs>

                      {/* 泳道背景带 */}
                      {flow.lanes.map((lane) => {
                        const box = layout.laneTops[lane.id]
                        const accent = getLaneAccentClasses(lane.accent)
                        return (
                          <g key={lane.id}>
                            <rect
                              x={8}
                              y={box.y}
                              width={layout.totalWidth - 16}
                              height={box.h}
                              rx={8}
                              className={`${accent.band} stroke-border/70`}
                              strokeWidth={1}
                            />
                            <rect
                              x={8}
                              y={box.y}
                              width={4}
                              height={box.h}
                              rx={2}
                              className={accent.bar}
                            />
                            <line
                              x1={LANE_LABEL_WIDTH}
                              y1={box.y + 8}
                              x2={LANE_LABEL_WIDTH}
                              y2={box.y + box.h - 8}
                              className='stroke-border/60'
                              strokeDasharray='3 3'
                            />
                            <text
                              x={22}
                              y={box.y + box.h / 2 - (lane.sublabel ? 5 : -4)}
                              className='fill-foreground text-[12px] font-semibold'
                            >
                              {lane.label}
                            </text>
                            {lane.sublabel && (
                              <text
                                x={22}
                                y={box.y + box.h / 2 + 12}
                                className='fill-muted-foreground text-[10.5px]'
                              >
                                {lane.sublabel}
                              </text>
                            )}
                          </g>
                        )
                      })}

                      {/* 连线（先画连线，再画节点，保证节点在上层） */}
                      {flow.edges.map((edge, idx) => {
                        const fromRect = layout.nodeRects[edge.from]
                        const toRect = layout.nodeRects[edge.to]
                        if (!fromRect || !toRect) return null

                        const isException = edge.kind === 'exception'
                        const labelText = edge.modeLabels?.[mode] ?? edge.label

                        let pathD = ''
                        let labelX = 0
                        let labelY = 0

                        if (fromRect.x === toRect.x) {
                          // 同列垂直连线（如判断节点 -> 下方 DMN 异常节点）
                          const goingDown = toRect.y > fromRect.y
                          const startY = goingDown
                            ? fromRect.y + fromRect.h
                            : fromRect.y
                          const endY = goingDown
                            ? toRect.y
                            : toRect.y + toRect.h
                          pathD = `M ${fromRect.cx} ${startY} L ${toRect.cx} ${endY}`
                          labelX = fromRect.cx + 4
                          labelY = (startY + endY) / 2 + 3
                        } else if (toRect.x < fromRect.x) {
                          // 回退异常连线（如审批驳回、口径争议）
                          const startX = fromRect.cx
                          const startY = fromRect.y
                          const endX = toRect.cx
                          const endY = toRect.y
                          const archY = Math.min(startY, endY) - 18
                          pathD = `M ${startX} ${startY} L ${startX} ${archY} L ${endX} ${archY} L ${endX} ${endY}`
                          labelX = (startX + endX) / 2
                          labelY = archY - 5
                        } else {
                          // 从左向右的折线连接
                          const startX = fromRect.x + fromRect.w
                          const startY = fromRect.cy
                          const endX = toRect.x
                          const endY = toRect.cy
                          const midX = startX + (endX - startX) * 0.5
                          pathD = `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`
                          labelX = midX
                          labelY = (startY + endY) / 2 - 5
                        }

                        return (
                          <g key={`${edge.from}-${edge.to}-${idx}`}>
                            <path
                              d={pathD}
                              fill='none'
                              strokeWidth={isException ? 1.6 : 1.5}
                              strokeDasharray={isException ? '5 4' : undefined}
                              className={
                                isException
                                  ? 'stroke-amber-500 dark:stroke-amber-400'
                                  : 'stroke-slate-400 dark:stroke-slate-500'
                              }
                              markerEnd={
                                isException
                                  ? 'url(#bf-arrow-exc)'
                                  : 'url(#bf-arrow-main)'
                              }
                            />
                            {labelText && (
                              <g>
                                <rect
                                  x={labelX - Math.min(labelText.length * 5.2 + 10, 88)}
                                  y={labelY - 10}
                                  width={Math.min(labelText.length * 10.4 + 20, 176)}
                                  height={17}
                                  rx={4}
                                  className={
                                    isException
                                      ? 'fill-amber-50 stroke-amber-400/70 dark:fill-amber-950/90 dark:stroke-amber-600/70'
                                      : 'fill-background stroke-border'
                                  }
                                  strokeWidth={0.9}
                                />
                                <text
                                  x={labelX}
                                  y={labelY + 2}
                                  textAnchor='middle'
                                  className={
                                    isException
                                      ? 'fill-amber-800 text-[10px] font-medium dark:fill-amber-300'
                                      : 'fill-muted-foreground text-[10px]'
                                  }
                                >
                                  {truncateText(labelText, 16)}
                                </text>
                              </g>
                            )}
                          </g>
                        )
                      })}

                      {/* 节点（圆角起止 / 矩形动作 / 菱形判断） */}
                      {resolvedNodes.map((node) => {
                        const rect = layout.nodeRects[node.id]
                        if (!rect) return null
                        const lane = flow.lanes.find((l) => l.id === node.laneId)
                        const accent = getLaneAccentClasses(
                          lane?.accent ?? 'slate'
                        )
                        const isCurrent = node.id === effectiveCurrentNodeId
                        const isSelected = node.id === selectedNode?.id

                        const strokeClass = isCurrent
                          ? 'stroke-primary'
                          : isSelected
                            ? 'stroke-foreground'
                            : ''

                        const diamondPoints = `${rect.cx},${rect.y - 4} ${rect.x + rect.w + 4},${rect.cy} ${rect.cx},${rect.y + rect.h + 4} ${rect.x - 4},${rect.cy}`

                        return (
                          <g
                            key={node.id}
                            role='button'
                            tabIndex={0}
                            aria-label={`${node.title}：${node.shortDesc}`}
                            className='cursor-pointer focus:outline-none'
                            onClick={() => setSelectedNodeId(node.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setSelectedNodeId(node.id)
                              }
                            }}
                          >
                            {/* 当前功能外发光高亮框 */}
                            {isCurrent && node.shape !== 'decision' && (
                              <rect
                                x={rect.x - 4}
                                y={rect.y - 4}
                                width={rect.w + 8}
                                height={rect.h + 8}
                                rx={node.shape === 'start-end' ? 28 : 11}
                                fill='none'
                                className='stroke-primary/35'
                                strokeWidth={3}
                              />
                            )}

                            {node.shape === 'decision' ? (
                              <polygon
                                points={diamondPoints}
                                className={`${accent.nodeFill} ${strokeClass} transition-colors`}
                                strokeWidth={isCurrent ? 2.4 : isSelected ? 2 : 1.3}
                              />
                            ) : (
                              <rect
                                x={rect.x}
                                y={rect.y}
                                width={rect.w}
                                height={rect.h}
                                rx={node.shape === 'start-end' ? 24 : 8}
                                className={`${accent.nodeFill} ${strokeClass} transition-colors`}
                                strokeWidth={isCurrent ? 2.4 : isSelected ? 2 : 1.3}
                              />
                            )}

                            {/* 当前功能定位角标 */}
                            {isCurrent && (
                              <g>
                                <rect
                                  x={rect.x + rect.w - 58}
                                  y={rect.y - 11}
                                  width={56}
                                  height={18}
                                  rx={9}
                                  className='fill-primary'
                                />
                                <text
                                  x={rect.x + rect.w - 30}
                                  y={rect.y + 1.5}
                                  textAnchor='middle'
                                  className='fill-primary-foreground text-[9.5px] font-semibold'
                                >
                                  当前功能
                                </text>
                              </g>
                            )}

                            {/* 步骤编号徽章 */}
                            {node.stepNumber && (
                              <g>
                                <circle
                                  cx={rect.x + 14}
                                  cy={rect.y + 14}
                                  r={9.5}
                                  className='fill-background stroke-border'
                                  strokeWidth={1}
                                />
                                <text
                                  x={rect.x + 14}
                                  y={rect.y + 17.5}
                                  textAnchor='middle'
                                  className='fill-foreground font-mono text-[9.5px] font-semibold'
                                >
                                  {node.stepNumber}
                                </text>
                              </g>
                            )}

                            {/* 节点主标题与副标题 */}
                            <text
                              x={rect.cx + (node.stepNumber ? 4 : 0)}
                              y={rect.cy - 4}
                              textAnchor='middle'
                              className='fill-foreground text-[12px] font-semibold'
                            >
                              {truncateText(node.title, 13)}
                            </text>
                            <text
                              x={rect.cx}
                              y={rect.cy + 14}
                              textAnchor='middle'
                              className='fill-muted-foreground text-[10px]'
                            >
                              {truncateText(node.shortDesc, 17)}
                            </text>
                          </g>
                        )
                      })}
                    </svg>
                  </div>
                </div>
              </div>
            ) : (
              /* 视图 2：文字步骤模式（可选中复制，适合窄屏与业务校对） */
              <div className='space-y-2.5'>
                {resolvedNodes.map((node) => {
                  const lane = flow.lanes.find((l) => l.id === node.laneId)
                  const isCurrent = node.id === effectiveCurrentNodeId
                  const isSelected = node.id === selectedNode?.id
                  const accent = getLaneAccentClasses(lane?.accent ?? 'slate')

                  return (
                    <div
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`cursor-pointer rounded-lg border p-3.5 transition-colors ${
                        isCurrent
                          ? 'border-primary bg-primary/5'
                          : isSelected
                            ? 'border-foreground/40 bg-muted/40'
                            : 'bg-card hover:bg-muted/30'
                      }`}
                    >
                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <div className='flex flex-wrap items-center gap-2'>
                          {node.stepNumber && (
                            <Badge
                              variant='secondary'
                              className='font-mono text-[11px]'
                            >
                              Step {node.stepNumber}
                            </Badge>
                          )}
                          <Badge
                            variant='outline'
                            className={`text-[11px] ${accent.badge}`}
                          >
                            {lane?.label}
                          </Badge>
                          <span className='text-sm font-semibold'>
                            {node.title}
                          </span>
                          {isCurrent && (
                            <Badge className='text-[10px]'>当前功能</Badge>
                          )}
                        </div>
                        <span className='text-xs text-muted-foreground'>
                          责任人：{node.owner}
                        </span>
                      </div>
                      <p className='mt-1.5 text-xs text-muted-foreground'>
                        {node.shortDesc}
                      </p>
                      {node.exceptions.length > 0 && (
                        <div className='mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300'>
                          <AlertTriangle className='h-3 w-3 shrink-0' />
                          <span>
                            异常支路：{node.exceptions[0].condition} →{' '}
                            {node.exceptions[0].target}
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* 节点详情就地展开面板 */}
            {selectedNode && (
              <div className='rounded-lg border bg-card p-4 shadow-xs'>
                <div className='flex flex-wrap items-start justify-between gap-3'>
                  <div className='space-y-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      {selectedNode.stepNumber && (
                        <Badge
                          variant='secondary'
                          className='font-mono text-xs'
                        >
                          步骤 {selectedNode.stepNumber}
                        </Badge>
                      )}
                      <h3 className='text-sm font-semibold'>
                        {selectedNode.title}
                      </h3>
                      {selectedNode.id === effectiveCurrentNodeId && (
                        <Badge className='text-[11px]'>当前所在功能</Badge>
                      )}
                      {selectedNode.shape === 'decision' && (
                        <Badge
                          variant='outline'
                          className='border-rose-500/30 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-300'
                        >
                          条件判断节点
                        </Badge>
                      )}
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      {selectedNode.shortDesc}
                    </p>
                  </div>

                  {selectedNode.targetRoute && (
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-8 gap-1.5 text-xs'
                      onClick={() => handleJumpToNodeRoute(selectedNode)}
                    >
                      <span>{selectedNode.targetLabel ?? '前往对应功能'}</span>
                      <ArrowUpRight className='h-3.5 w-3.5' />
                    </Button>
                  )}
                </div>

                <Separator className='my-3' />

                <div className='grid gap-4 md:grid-cols-3'>
                  {/* 责任人与输入单据 */}
                  <div className='space-y-3 text-xs'>
                    <div>
                      <div className='flex items-center gap-1.5 font-medium text-foreground'>
                        <UserCheck className='h-3.5 w-3.5 text-muted-foreground' />
                        责任人 / 系统
                      </div>
                      <p className='mt-1 text-muted-foreground'>
                        {selectedNode.owner}
                      </p>
                    </div>
                    <div>
                      <div className='flex items-center gap-1.5 font-medium text-foreground'>
                        <FileInput className='h-3.5 w-3.5 text-muted-foreground' />
                        输入单据
                      </div>
                      <ul className='mt-1 list-disc space-y-1 pl-4 text-muted-foreground'>
                        {selectedNode.inputs.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* 主动作与输出单据 */}
                  <div className='space-y-3 text-xs'>
                    <div>
                      <div className='flex items-center gap-1.5 font-medium text-foreground'>
                        <GitBranch className='h-3.5 w-3.5 text-muted-foreground' />
                        主动作
                      </div>
                      <ul className='mt-1 list-disc space-y-1 pl-4 leading-relaxed text-muted-foreground'>
                        {selectedNode.actions.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className='flex items-center gap-1.5 font-medium text-foreground'>
                        <FileOutput className='h-3.5 w-3.5 text-muted-foreground' />
                        输出单据
                      </div>
                      <ul className='mt-1 list-disc space-y-1 pl-4 text-muted-foreground'>
                        {selectedNode.outputs.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* 异常支路 */}
                  <div className='space-y-2 text-xs'>
                    <div className='flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-300'>
                      <AlertTriangle className='h-3.5 w-3.5' />
                      异常与支路去向
                    </div>
                    {selectedNode.exceptions.length > 0 ? (
                      <div className='space-y-2'>
                        {selectedNode.exceptions.map((exc, i) => (
                          <div
                            key={i}
                            className='rounded-md border border-dashed border-amber-500/40 bg-amber-500/5 p-2.5'
                          >
                            <div className='font-medium text-foreground'>
                              {exc.condition} → {exc.target}
                            </div>
                            <p className='mt-1 leading-relaxed text-muted-foreground'>
                              {exc.note}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className='text-muted-foreground'>当前节点无额外异常支路</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 底部口径说明 */}
            <div className='flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground'>
              <span>{flow.note ?? modeMeta.caveat}</span>
              <span>
                切换模式对照：
                {BUSINESS_MODE_LIST.map((m) => m.id).join(' / ')}
              </span>
            </div>
          </div>
        </div>

        <SheetFooter className='flex-row items-center justify-between border-t px-6 py-3.5'>
          <span className='text-xs text-muted-foreground'>
            按 Esc 键可关闭抽屉，原页面筛选状态保持不变
          </span>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/**
 * 供已有「···」菜单的页面直接插入的统一菜单项（带 Workflow 图标，绝不新增第二个省略号）
 */
export interface BusinessFlowMenuItemProps {
  onSelect: () => void
  label?: string
}

export function BusinessFlowMenuItem({
  onSelect,
  label = '查看业务流程图',
}: BusinessFlowMenuItemProps) {
  return (
    <DropdownMenuItem onClick={onSelect}>
      <Workflow className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
      {label}
    </DropdownMenuItem>
  )
}

/**
 * 供无「···」菜单的页面直接放在右上角的标准「···」按钮 + 抽屉一体组件
 */
export interface BusinessFlowMoreButtonProps {
  flowId: BusinessFlowId
  currentNodeId?: string
  defaultMode?: BusinessMode
  sampleDocId?: string
  label?: string
  extraMenuItems?: ReactNode
  className?: string
}

export function BusinessFlowMoreButton({
  flowId,
  currentNodeId,
  defaultMode,
  sampleDocId,
  label = '查看业务流程图',
  extraMenuItems,
  className,
}: BusinessFlowMoreButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type='button'
            size='icon'
            variant='outline'
            className={className ?? 'h-8 w-8'}
            aria-label='更多操作'
          >
            <MoreHorizontal className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-44'>
          {extraMenuItems}
          <BusinessFlowMenuItem
            onSelect={() => setOpen(true)}
            label={label}
          />
        </DropdownMenuContent>
      </DropdownMenu>

      <BusinessFlowSheet
        open={open}
        onOpenChange={setOpen}
        flowId={flowId}
        currentNodeId={currentNodeId}
        defaultMode={defaultMode}
        sampleDocId={sampleDocId}
      />
    </>
  )
}
