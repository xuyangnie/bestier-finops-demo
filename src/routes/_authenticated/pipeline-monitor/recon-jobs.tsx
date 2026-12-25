import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  FileText,
  MoreHorizontal,
  Play,
  RefreshCw,
  RotateCcw,
  Search as SearchIcon,
  ShieldAlert,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { ReconJobDetailSheet } from '@/features/pipeline-monitor/components/recon-job-detail-sheet'
import {
  INITIAL_RECON_JOBS,
  type ReconJob,
} from '@/features/pipeline-monitor/data'

export const Route = createFileRoute(
  '/_authenticated/pipeline-monitor/recon-jobs'
)({
  component: ReconJobsMonitorPage,
})

type ReconColKey =
  | 'channel'
  | 'cycle'
  | 'lastRunAt'
  | 'duration'
  | 'status'
  | 'description'
  | 'blockedBy'
  | 'schedule'
  | 'gate'
  | 'matched'

const RECON_COL_LABELS: Record<ReconColKey, string> = {
  channel: '业务范围',
  cycle: '调度周期',
  lastRunAt: '最近运行时间',
  duration: '耗时',
  status: '状态',
  description: '描述',
  blockedBy: '上游依赖',
  schedule: '调度频率',
  gate: '门禁校验',
  matched: '匹配 / 异常',
}

function ReconJobsMonitorPage() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<ReconJob[]>(INITIAL_RECON_JOBS)
  const [cycleFilter, setCycleFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')
  const [manualDialogOpen, setManualDialogOpen] = useState(false)
  const [manualPeriod, setManualPeriod] = useState('2026-02')
  const [manualScope, setManualScope] = useState('3P')
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [visibleCols, setVisibleCols] = useState<Record<ReconColKey, boolean>>({
    channel: true,
    cycle: true,
    lastRunAt: true,
    duration: true,
    status: true,
    description: false,
    blockedBy: false,
    schedule: false,
    gate: false,
    matched: false,
  })

  const toggleCol = (key: ReconColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  )

  const blockedCount = useMemo(
    () => jobs.filter((j) => j.status === 'Blocked').length,
    [jobs]
  )

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return jobs
      .filter((job) => {
        const matchCycle =
          cycleFilter === 'ALL' ? true : job.cycle === cycleFilter
        const matchKeyword =
          !q ||
          job.name.toLowerCase().includes(q) ||
          job.label.toLowerCase().includes(q) ||
          job.channel.toLowerCase().includes(q)
        return matchCycle && matchKeyword
      })
      .sort((a, b) => {
        const rank = (s: ReconJob['status']) =>
          s === 'Blocked' ? 0 : s === 'Warning' ? 1 : 2
        return rank(a.status) - rank(b.status)
      })
  }, [jobs, cycleFilter, keyword])

  const openDetail = (job: ReconJob) => {
    setSelectedJobId(job.id)
    setDetailOpen(true)
  }

  const handleRerunJob = (job: ReconJob) => {
    if (job.status === 'Blocked') {
      toast.warning(
        `任务 ${job.name} 处于上游阻断状态：依赖 ${job.blockedBy} 尚未恢复，请先在「上游数据同步」完成排障`
      )
      return
    }
    const nowText = '2026-02-28 10:26:12'
    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id ? { ...item, lastRunAt: nowText } : item
      )
    )
    toast.success(`已提交对账任务 ${job.name} 重跑请求，前置完整性门禁校验通过`)
  }

  const handleManualReconSubmit = () => {
    if (manualScope === 'DSV') {
      toast.warning(
        `无法手动发起 ${manualPeriod} DSV 对账：上游 job_wayfair_dsv_settlement_sync 尚未恢复，前置完整性门禁已拦截`
      )
      setManualDialogOpen(false)
      return
    }
    toast.success(
      `已手动发起 ${manualPeriod}（${manualScope}）对账引擎跑批，预计 1-2 分钟完成`
    )
    setManualDialogOpen(false)
  }

  const renderStatus = (status: ReconJob['status']) => {
    switch (status) {
      case 'Blocked':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-rose-600 dark:text-rose-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500' />
            上游阻断
          </span>
        )
      case 'Warning':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-amber-700 dark:text-amber-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500' />
            存在差异
          </span>
        )
      case 'Success':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
            已完成
          </span>
        )
    }
  }

  const renderGateStatus = (gateStatus: ReconJob['gateStatus']) => {
    switch (gateStatus) {
      case '通过':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
            通过
          </span>
        )
      case '部分拦截':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-amber-700 dark:text-amber-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500' />
            部分拦截
          </span>
        )
      case '未通过':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-rose-600 dark:text-rose-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500' />
            未通过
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
              对账任务调度
            </h1>
            <p className='mt-0.5 truncate text-xs text-muted-foreground'>
              监控各渠道对账引擎与前置完整性门禁执行状态，点击行查看排障摘要与依赖明细
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <Button
              size='sm'
              className='gap-1.5 whitespace-nowrap'
              onClick={() => setManualDialogOpen(true)}
            >
              <Play className='h-3.5 w-3.5' />
              手动发起对账
            </Button>
            <BusinessFlowMoreButton
              flowId='recon-jobs'
              currentNodeId='pipe-recon'
              extraMenuItems={
                <>
                  <DropdownMenuItem
                    onClick={() =>
                      toast.info('已刷新对账引擎调度状态与门禁结果')
                    }
                  >
                    <RefreshCw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                    刷新状态
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              }
            />
          </div>
        </div>

        {/* 3 阶段全链路紧凑状态条 */}
        <ChainStatusStrip
          activeStage='recon-jobs'
          reconBlockedCount={blockedCount}
        />

        {/* 对账任务调度表（默认 7 列，1440px 零溢出） */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <CardTitle className='text-base'>对账引擎调度列表</CardTitle>
              <div className='flex flex-wrap items-center gap-2'>
                <div className='relative w-56'>
                  <SearchIcon className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                  <Input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder='搜索对账任务或业务范围...'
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
                    {(Object.keys(RECON_COL_LABELS) as ReconColKey[]).map(
                      (colKey) => (
                        <DropdownMenuCheckboxItem
                          key={colKey}
                          className='text-xs'
                          checked={visibleCols[colKey]}
                          onCheckedChange={() => toggleCol(colKey)}
                        >
                          {RECON_COL_LABELS[colKey]}
                        </DropdownMenuCheckboxItem>
                      )
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className='pt-2'>
              <Tabs value={cycleFilter} onValueChange={setCycleFilter}>
                <TabsList className='h-8 flex-wrap'>
                  <TabsTrigger value='ALL' className='px-3 text-xs'>
                    全部
                  </TabsTrigger>
                  <TabsTrigger value='日对账' className='px-3 text-xs'>
                    日对账
                  </TabsTrigger>
                  <TabsTrigger value='双周结算对账' className='px-3 text-xs'>
                    双周结算对账
                  </TabsTrigger>
                  <TabsTrigger value='月结对账' className='px-3 text-xs'>
                    月结对账
                  </TabsTrigger>
                  <TabsTrigger value='完整性门禁校验' className='px-3 text-xs'>
                    完整性门禁校验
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
                      <TableHead className='pl-6'>任务名</TableHead>
                      {visibleCols.channel && <TableHead>业务范围</TableHead>}
                      {visibleCols.cycle && <TableHead>调度周期</TableHead>}
                      {visibleCols.lastRunAt && (
                        <TableHead>最近运行时间</TableHead>
                      )}
                      {visibleCols.duration && (
                        <TableHead className='text-right'>耗时</TableHead>
                      )}
                      {visibleCols.schedule && <TableHead>调度频率</TableHead>}
                      {visibleCols.gate && <TableHead>门禁校验</TableHead>}
                      {visibleCols.matched && (
                        <TableHead className='text-right'>匹配 / 异常</TableHead>
                      )}
                      {visibleCols.blockedBy && <TableHead>上游依赖</TableHead>}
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
                      return (
                        <TableRow
                          key={job.id}
                          onClick={() => openDetail(job)}
                          className={`cursor-pointer hover:bg-muted/40 ${
                            isBlocked ? 'border-l-2 border-l-rose-500' : ''
                          }`}
                        >
                          <TableCell
                            className={`pl-6 font-mono text-xs font-medium text-foreground ${
                              isBlocked ? 'border-l-2 border-l-rose-500' : ''
                            }`}
                          >
                            {job.name}
                          </TableCell>
                          {visibleCols.channel && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.channel}
                            </TableCell>
                          )}
                          {visibleCols.cycle && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.cycle}
                            </TableCell>
                          )}
                          {visibleCols.lastRunAt && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.lastRunAt}
                            </TableCell>
                          )}
                          {visibleCols.duration && (
                            <TableCell className='text-right text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.duration}
                            </TableCell>
                          )}
                          {visibleCols.schedule && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.schedule}
                            </TableCell>
                          )}
                          {visibleCols.gate && (
                            <TableCell>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='inline-flex cursor-default'>
                                    {renderGateStatus(job.gateStatus)}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-xs p-2.5'
                                >
                                  <p className='text-xs leading-relaxed'>
                                    {job.gateDetail}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}
                          {visibleCols.matched && (
                            <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                              <span className='text-foreground'>
                                {job.matchedCount.toLocaleString()}
                              </span>
                              <span className='mx-1 text-muted-foreground'>
                                /
                              </span>
                              <span
                                className={
                                  job.exceptionCount > 0
                                    ? 'font-medium text-rose-600 dark:text-rose-400'
                                    : 'text-muted-foreground'
                                }
                              >
                                {job.exceptionCount}
                              </span>
                            </TableCell>
                          )}
                          {visibleCols.blockedBy && (
                            <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap'>
                              {job.blockedBy ?? '—'}
                            </TableCell>
                          )}
                          {visibleCols.description && (
                            <TableCell className='max-w-[200px]'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='block truncate text-xs text-muted-foreground'>
                                    {job.summary}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm p-2.5'
                                >
                                  <p className='text-xs leading-relaxed'>
                                    {job.summary}
                                  </p>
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
                                  <p className='text-[11px] text-muted-foreground'>
                                    门禁校验（{job.gateStatus}）：{job.gateDetail}
                                  </p>
                                  {job.blockedBy && (
                                    <p className='border-t border-white/15 pt-1.5 font-mono text-[11px] text-rose-300'>
                                      上游阻断源：{job.blockedBy}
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
                                  <FileText className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  查看排障与明细
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleRerunJob(job)}
                                >
                                  <RotateCcw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  重新执行对账
                                </DropdownMenuItem>
                                {job.status === 'Blocked' && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      navigate({
                                        to: '/pipeline-monitor/upstream',
                                      })
                                    }
                                  >
                                    <ShieldAlert className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    查看上游阻断
                                  </DropdownMenuItem>
                                )}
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
                          未找到匹配的对账调度任务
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

      {/* 对账任务排障与运行详情抽屉（L2 75vw + L3 Tabs） */}
      <ReconJobDetailSheet
        job={selectedJob}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onRerun={handleRerunJob}
        onNavigateUpstream={() =>
          navigate({ to: '/pipeline-monitor/upstream' })
        }
      />

      {/* 手动发起对账弹窗（L3 Dialog） */}
      <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base'>
              <Play className='h-4 w-4 text-primary' />
              手动发起对账任务
            </DialogTitle>
            <DialogDescription className='text-xs'>
              选择账期与对账渠道范围，系统将先执行前置完整性门禁校验后再启动引擎。
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 py-2'>
            <div className='space-y-2'>
              <Label htmlFor='recon-period'>对账账期</Label>
              <Select value={manualPeriod} onValueChange={setManualPeriod}>
                <SelectTrigger id='recon-period' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='2026-02'>2026-02（当前账期）</SelectItem>
                  <SelectItem value='2026-01'>2026-01（历史复核）</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='recon-scope'>渠道模式</Label>
              <Select value={manualScope} onValueChange={setManualScope}>
                <SelectTrigger id='recon-scope' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='3P'>3P（Amazon US / EU）</SelectItem>
                  <SelectItem value='DSV'>
                    DSV（Wayfair US — 当前上游阻断）
                  </SelectItem>
                  <SelectItem value='DI'>DI（Walmart DI Vendor）</SelectItem>
                  <SelectItem value='DTC'>DTC（Shopify + Stripe）</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant='outline'
              onClick={() => setManualDialogOpen(false)}
            >
              取消
            </Button>
            <Button onClick={handleManualReconSubmit} className='gap-1.5'>
              <Play className='h-4 w-4' />
              确认发起
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
