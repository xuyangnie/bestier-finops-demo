import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  CheckCircle2,
  MoreHorizontal,
  Play,
  RefreshCw,
  RotateCcw,
  Search as SearchIcon,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ChainStatusStrip } from '@/features/pipeline-monitor/components/chain-status-strip'
import {
  INITIAL_RECON_JOBS,
  type ReconJob,
} from '@/features/pipeline-monitor/data'

export const Route = createFileRoute(
  '/_authenticated/pipeline-monitor/recon-jobs'
)({
  component: ReconJobsMonitorPage,
})

function ReconJobsMonitorPage() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<ReconJob[]>(INITIAL_RECON_JOBS)
  const [cycleFilter, setCycleFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')
  const [manualDialogOpen, setManualDialogOpen] = useState(false)
  const [manualPeriod, setManualPeriod] = useState('2026-02')
  const [manualScope, setManualScope] = useState('3P')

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

  const renderStatusBadge = (status: ReconJob['status']) => {
    switch (status) {
      case 'Blocked':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
          >
            <ShieldAlert className='h-3 w-3' />
            上游阻断
          </Badge>
        )
      case 'Warning':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          >
            <AlertTriangle className='h-3 w-3' />
            存在差异
          </Badge>
        )
      case 'Success':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          >
            <CheckCircle2 className='h-3 w-3' />
            已完成
          </Badge>
        )
    }
  }

  const renderGateBadge = (gateStatus: ReconJob['gateStatus']) => {
    switch (gateStatus) {
      case '通过':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          >
            <ShieldCheck className='h-3 w-3' />
            通过
          </Badge>
        )
      case '部分拦截':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          >
            <AlertTriangle className='h-3 w-3' />
            部分拦截
          </Badge>
        )
      case '未通过':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
          >
            <ShieldAlert className='h-3 w-3' />
            未通过
          </Badge>
        )
    }
  }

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

      <Main className='flex flex-1 flex-col gap-6'>
        {/* 标题行与操作栏 */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>对账任务调度</h1>
              <Badge variant='outline' className='font-normal tabular-nums'>
                账期：2026-02
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              监控日对账、双周结算对账、月结对账与完整性门禁校验调度状态，支持手动发起与单任务重跑
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='gap-1.5'
              onClick={() => toast.info('已刷新对账引擎调度状态与门禁结果')}
            >
              <RefreshCw className='h-3.5 w-3.5' />
              刷新状态
            </Button>
            <Button
              size='sm'
              className='gap-1.5'
              onClick={() => setManualDialogOpen(true)}
            >
              <Play className='h-3.5 w-3.5' />
              手动发起对账
            </Button>
          </div>
        </div>

        {/* 3 阶段全链路紧凑状态条 */}
        <ChainStatusStrip
          activeStage='recon-jobs'
          upstreamFailedCount={1}
          reconBlockedCount={blockedCount}
          downstreamBlockedCount={0}
        />

        {/* 对账任务调度表 */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div>
                <CardTitle className='text-base'>对账引擎调度列表</CardTitle>
                <CardDescription className='mt-1'>
                  跑批前自动执行完整性门禁校验；若上游 ODS 缺失则自动阻断，防止产出残缺对账结论
                </CardDescription>
              </div>
              <div className='relative w-60'>
                <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder='搜索对账任务或渠道...'
                  className='h-8 pl-8 text-xs'
                />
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
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className='pl-6'>对账任务与说明</TableHead>
                    <TableHead>周期 / 频率</TableHead>
                    <TableHead>对账前门禁校验</TableHead>
                    <TableHead className='text-right'>匹配 / 异常</TableHead>
                    <TableHead className='text-right'>耗时</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className='pr-6 text-right'>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.map((job) => (
                    <TableRow
                      key={job.id}
                      className={
                        job.status === 'Blocked'
                          ? 'bg-rose-500/5 hover:bg-rose-500/10'
                          : undefined
                      }
                    >
                      <TableCell className='max-w-[360px] pl-6'>
                        <div className='flex items-center gap-2'>
                          <span className='font-mono text-xs font-semibold'>
                            {job.name}
                          </span>
                          <Badge variant='secondary' className='text-[11px]'>
                            {job.channel}
                          </Badge>
                        </div>
                        <div className='mt-0.5 text-xs text-muted-foreground'>
                          {job.summary}
                        </div>
                        {job.blockedBy && (
                          <div className='mt-1 inline-flex items-center gap-1 rounded bg-rose-500/10 px-1.5 py-0.5 font-mono text-[11px] text-rose-700 dark:text-rose-400'>
                            <ShieldAlert className='h-3 w-3 shrink-0' />
                            <span>阻断源：{job.blockedBy}</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className='text-xs font-medium'>{job.cycle}</div>
                        <div className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                          {job.schedule}
                        </div>
                      </TableCell>
                      <TableCell className='max-w-[240px]'>
                        <div className='flex flex-col items-start gap-1'>
                          {renderGateBadge(job.gateStatus)}
                          <span className='text-[11px] text-muted-foreground'>
                            {job.gateDetail}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                        <span className='font-medium text-emerald-700 dark:text-emerald-400'>
                          {job.matchedCount.toLocaleString()}
                        </span>
                        <span className='mx-1 text-muted-foreground'>/</span>
                        <span
                          className={
                            job.exceptionCount > 0
                              ? 'font-semibold text-rose-700 dark:text-rose-400'
                              : 'text-muted-foreground'
                          }
                        >
                          {job.exceptionCount}
                        </span>
                      </TableCell>
                      <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                        <div>{job.duration}</div>
                        <div className='mt-0.5 text-[11px] text-muted-foreground'>
                          {job.lastRunAt}
                        </div>
                      </TableCell>
                      <TableCell>{renderStatusBadge(job.status)}</TableCell>
                      <TableCell className='pr-6 text-right'>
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
                              onClick={() => handleRerunJob(job)}
                            >
                              <RotateCcw className='mr-2 h-4 w-4' />
                              重新执行对账
                            </DropdownMenuItem>
                            {job.status === 'Blocked' && (
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate({ to: '/pipeline-monitor/upstream' })
                                }
                              >
                                <ShieldAlert className='mr-2 h-4 w-4' />
                                查看上游阻断
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredJobs.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className='py-8 text-center text-sm text-muted-foreground'
                      >
                        未找到匹配的对账调度任务
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </Main>

      {/* 手动发起对账抽屉 */}
      <Sheet open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Play className='h-4 w-4 text-primary' />
              手动发起对账任务
            </SheetTitle>
            <SheetDescription>
              选择账期与对账渠道范围，系统将先执行前置完整性门禁校验后再启动引擎。
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='grid gap-4'>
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
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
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
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
