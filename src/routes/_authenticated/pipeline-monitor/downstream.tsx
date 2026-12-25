import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  FileJson2,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search as SearchIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { ChainStatusStrip } from '@/features/pipeline-monitor/components/chain-status-strip'
import { DownstreamDetailSheet } from '@/features/pipeline-monitor/components/downstream-detail-sheet'
import {
  INITIAL_DOWNSTREAM_JOBS,
  type DownstreamPushJob,
} from '@/features/pipeline-monitor/data'

export const Route = createFileRoute(
  '/_authenticated/pipeline-monitor/downstream'
)({
  component: DownstreamMonitorPage,
})

type DownstreamColKey =
  | 'targetSystem'
  | 'category'
  | 'lastPushAt'
  | 'pendingOrFailed'
  | 'status'
  | 'description'
  | 'channel'
  | 'receiptId'

const DOWNSTREAM_COL_LABELS: Record<DownstreamColKey, string> = {
  targetSystem: '目标系统',
  category: '推送类型',
  lastPushAt: '最近推送时间',
  pendingOrFailed: '待推/失败数',
  status: '状态',
  description: '描述',
  channel: '渠道',
  receiptId: '回执号',
}

function DownstreamMonitorPage() {
  const [jobs, setJobs] = useState<DownstreamPushJob[]>(INITIAL_DOWNSTREAM_JOBS)
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [visibleCols, setVisibleCols] = useState<
    Record<DownstreamColKey, boolean>
  >({
    targetSystem: true,
    category: true,
    lastPushAt: true,
    pendingOrFailed: true,
    status: true,
    description: false,
    channel: false,
    receiptId: false,
  })

  const toggleCol = (key: DownstreamColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  )

  const downstreamAbnormalCount = useMemo(
    () => jobs.filter((j) => j.status !== 'Success').length,
    [jobs]
  )

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchCategory =
        categoryFilter === 'ALL' ? true : job.category === categoryFilter
      const matchKeyword =
        !q ||
        job.name.toLowerCase().includes(q) ||
        job.label.toLowerCase().includes(q) ||
        job.targetSystem.toLowerCase().includes(q) ||
        (job.receiptId?.toLowerCase().includes(q) ?? false)
      return matchCategory && matchKeyword
    })
  }, [jobs, categoryFilter, keyword])

  const openDetail = (job: DownstreamPushJob) => {
    setSelectedJobId(job.id)
    setDetailOpen(true)
  }

  const handleRepush = (job: DownstreamPushJob) => {
    if (job.unresolvedExceptions.length > 0) {
      toast.warning(
        `推送已被门禁拦截：存在未核销对账差异 ${job.unresolvedExceptions.join('、')}，请先在「对账差异」完成核销闭环后再重新推送`
      )
      return
    }

    const nowText = '2026-02-28 10:30:18'
    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id
          ? {
              ...item,
              lastPushAt: nowText,
              retryHistory: [
                {
                  id: `retry-${Date.now()}`,
                  timestamp: nowText,
                  trigger: '手动重试',
                  status: 'Success',
                  duration: '0m 04s',
                  message: `幂等重推成功，回执编号 ${item.receiptId ?? 'OK'}`,
                },
                ...item.retryHistory,
              ],
            }
          : item
      )
    )
    toast.success(`已重新推送 ${job.name} 至 ${job.targetSystem}（幂等校验通过）`)
  }

  const renderStatus = (status: DownstreamPushJob['status']) => {
    switch (status) {
      case 'Success':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
            推送成功
          </span>
        )
      case 'Blocked':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-rose-600 dark:text-rose-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500' />
            门禁拦截
          </span>
        )
      case 'Pending':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-amber-700 dark:text-amber-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500' />
            待核到账
          </span>
        )
    }
  }

  const visibleColCount =
    2 + Object.values(visibleCols).filter(Boolean).length

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5'>
        {/* 标题行与操作栏 */}
        <div className='flex items-center justify-between gap-4'>
          <div className='min-w-0'>
            <h1 className='text-2xl font-bold tracking-tight whitespace-nowrap'>
              下游推送监控
            </h1>
            <p className='mt-0.5 truncate text-xs text-muted-foreground'>
              监控财务 ERP 凭证、BI 快照与 AI 指标库分发状态，点击行查看回执与推送报文
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='gap-1.5 whitespace-nowrap'
              onClick={() => toast.info('已同步财务 ERP 异步回执与 BI 快照状态')}
            >
              <RefreshCw className='h-3.5 w-3.5' />
              刷新回执状态
            </Button>
            <BusinessFlowMoreButton
              flowId='downstream'
              currentNodeId='pipe-downstream'
            />
          </div>
        </div>

        {/* 3 阶段全链路紧凑状态条：与下游推送表格异常数严格联动 */}
        <ChainStatusStrip
          activeStage='downstream'
          downstreamBlockedCount={downstreamAbnormalCount}
        />

        {/* 下游推送任务表（默认 7 列，1440px 零溢出） */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <CardTitle className='text-base'>下游分发与推送任务</CardTitle>
              <div className='flex flex-wrap items-center gap-2'>
                <div className='relative w-56'>
                  <SearchIcon className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                  <Input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder='搜索推送任务或目标系统...'
                    className='h-8 pl-8 text-xs'
                  />
                </div>
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      className='h-8 gap-1.5 text-xs'
                    >
                      <MixerHorizontalIcon className='h-3.5 w-3.5' />
                      列设置
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' className='w-40'>
                    <DropdownMenuLabel className='text-xs'>
                      显示列
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {(
                      Object.keys(DOWNSTREAM_COL_LABELS) as DownstreamColKey[]
                    ).map((colKey) => (
                      <DropdownMenuCheckboxItem
                        key={colKey}
                        className='text-xs'
                        checked={visibleCols[colKey]}
                        onCheckedChange={() => toggleCol(colKey)}
                      >
                        {DOWNSTREAM_COL_LABELS[colKey]}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className='pt-2'>
              <Tabs value={categoryFilter} onValueChange={setCategoryFilter}>
                <TabsList className='h-8 flex-wrap'>
                  <TabsTrigger value='ALL' className='px-3 text-xs'>
                    全部
                  </TabsTrigger>
                  <TabsTrigger
                    value='财务 ERP 凭证推送'
                    className='px-3 text-xs'
                  >
                    财务 ERP 凭证推送
                  </TabsTrigger>
                  <TabsTrigger value='BI 经营看板刷新' className='px-3 text-xs'>
                    BI 经营看板刷新
                  </TabsTrigger>
                  <TabsTrigger
                    value='AI Copilot 指标库同步'
                    className='px-3 text-xs'
                  >
                    AI Copilot 指标库同步
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>

          <CardContent className='p-0'>
            <TooltipProvider delayDuration={150}>
              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className='pl-6'>推送任务</TableHead>
                      {visibleCols.targetSystem && (
                        <TableHead>目标系统</TableHead>
                      )}
                      {visibleCols.category && <TableHead>推送类型</TableHead>}
                      {visibleCols.channel && <TableHead>渠道</TableHead>}
                      {visibleCols.lastPushAt && (
                        <TableHead>最近推送时间</TableHead>
                      )}
                      {visibleCols.pendingOrFailed && (
                        <TableHead className='text-right'>
                          待推/失败数
                        </TableHead>
                      )}
                      {visibleCols.receiptId && <TableHead>回执号</TableHead>}
                      {visibleCols.description && <TableHead>描述</TableHead>}
                      {visibleCols.status && <TableHead>状态</TableHead>}
                      <TableHead className='w-[64px] pr-6 text-right'>
                        操作
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredJobs.map((job) => {
                      const isBlocked = job.status === 'Blocked'
                      const isPending = job.status === 'Pending'
                      const abnormalItemsCount =
                        job.unresolvedExceptions.length > 0
                          ? job.unresolvedExceptions.length
                          : job.status === 'Success'
                            ? 0
                            : 1
                      const rowAccent = isBlocked
                        ? 'border-l-2 border-l-rose-500'
                        : isPending
                          ? 'border-l-2 border-l-amber-500'
                          : ''

                      return (
                        <TableRow
                          key={job.id}
                          onClick={() => openDetail(job)}
                          className={`cursor-pointer hover:bg-muted/40 ${rowAccent}`}
                        >
                          <TableCell
                            className={`pl-6 font-mono text-xs font-medium text-foreground ${rowAccent}`}
                          >
                            {job.name}
                          </TableCell>
                          {visibleCols.targetSystem && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.targetSystem}
                            </TableCell>
                          )}
                          {visibleCols.category && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.category}
                            </TableCell>
                          )}
                          {visibleCols.channel && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.channel}
                            </TableCell>
                          )}
                          {visibleCols.lastPushAt && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.lastPushAt}
                            </TableCell>
                          )}
                          {visibleCols.pendingOrFailed && (
                            <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                              <span
                                className={
                                  abnormalItemsCount > 0
                                    ? isBlocked
                                      ? 'font-medium text-rose-600 dark:text-rose-400'
                                      : 'font-medium text-amber-700 dark:text-amber-400'
                                    : 'text-muted-foreground'
                                }
                              >
                                {abnormalItemsCount}
                              </span>
                            </TableCell>
                          )}
                          {visibleCols.receiptId && (
                            <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.receiptId ?? '—'}
                            </TableCell>
                          )}
                          {visibleCols.description && (
                            <TableCell className='max-w-[200px]'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='block truncate text-xs text-muted-foreground'>
                                    {job.gateBlockReason ?? job.summary}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm space-y-1.5 p-3'
                                >
                                  <p className='text-xs leading-relaxed'>
                                    {job.summary}
                                  </p>
                                  {job.gateBlockReason && (
                                    <p className='border-t border-white/15 pt-1.5 text-[11px] text-rose-300'>
                                      {job.gateBlockReason}
                                    </p>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}
                          {visibleCols.status && (
                            <TableCell className='whitespace-nowrap'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='inline-flex cursor-default'>
                                    {renderStatus(job.status)}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm space-y-1.5 p-3'
                                >
                                  <p className='text-xs leading-relaxed'>
                                    {job.summary}
                                  </p>
                                  {job.gateBlockReason && (
                                    <p className='border-t border-white/15 pt-1.5 text-[11px] text-rose-300'>
                                      {job.gateBlockReason}
                                    </p>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}
                          <TableCell
                            className='w-[64px] pr-6 text-right'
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
                                <DropdownMenuItem
                                  onClick={() => openDetail(job)}
                                >
                                  <FileJson2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  查看报文与回执
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleRepush(job)}
                                >
                                  <RotateCcw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  重新推送
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {filteredJobs.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={visibleColCount}
                          className='py-8 text-center text-sm text-muted-foreground'
                        >
                          未找到匹配的下游推送任务
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </TooltipProvider>
          </CardContent>
        </Card>
      </Main>

      {/* 下游推送报文与重试历史抽屉（L2 75vw + L3 Tabs） */}
      <DownstreamDetailSheet
        job={selectedJob}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onRepush={handleRepush}
      />
    </>
  )
}
