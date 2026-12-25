import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  History,
  MoreHorizontal,
  RefreshCw,
  Search as SearchIcon,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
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
import { AiDiagnoseSheet } from '@/features/pipeline-monitor/components/ai-diagnose-sheet'
import {
  BackfillDialog,
  type BackfillPayload,
} from '@/features/pipeline-monitor/components/backfill-dialog'
import { ChainStatusStrip } from '@/features/pipeline-monitor/components/chain-status-strip'
import { UpstreamHistorySheet } from '@/features/pipeline-monitor/components/upstream-history-sheet'
import {
  INITIAL_AUDIT_RECORDS,
  INITIAL_UPSTREAM_JOBS,
  UPSTREAM_DOMAINS,
  type AuditRecord,
  type UpstreamSyncJob,
} from '@/features/pipeline-monitor/data'

export const Route = createFileRoute(
  '/_authenticated/pipeline-monitor/upstream'
)({
  component: UpstreamMonitorPage,
})

type UpstreamColKey =
  | 'description'
  | 'domain'
  | 'sourceSystem'
  | 'schedule'
  | 'status'
  | 'rowsProcessed'
  | 'duration'
  | 'lastRunAt'

const UPSTREAM_COL_LABELS: Record<UpstreamColKey, string> = {
  description: '描述',
  domain: '上游源域',
  sourceSystem: '数据源',
  schedule: '调度周期',
  status: '状态',
  rowsProcessed: '入库条数',
  duration: '耗时',
  lastRunAt: '最近拉取时间',
}

function UpstreamMonitorPage() {
  const [jobs, setJobs] = useState<UpstreamSyncJob[]>(INITIAL_UPSTREAM_JOBS)
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>(
    INITIAL_AUDIT_RECORDS
  )
  const [domainFilter, setDomainFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')
  const [isPatched, setIsPatched] = useState(false)
  const [visibleCols, setVisibleCols] = useState<Record<UpstreamColKey, boolean>>({
    description: true,
    domain: true,
    sourceSystem: false,
    schedule: true,
    status: true,
    rowsProcessed: true,
    duration: true,
    lastRunAt: true,
  })

  const toggleCol = (key: UpstreamColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [diagnoseOpen, setDiagnoseOpen] = useState(false)
  const [backfillOpen, setBackfillOpen] = useState(false)
  const [auditSheetOpen, setAuditSheetOpen] = useState(false)

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  )

  const failedCount = useMemo(
    () => jobs.filter((j) => j.status === 'Failed').length,
    [jobs]
  )

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return jobs
      .filter((job) => {
        const matchDomain =
          domainFilter === 'ALL' ? true : job.domain === domainFilter
        const matchKeyword =
          !q ||
          job.name.toLowerCase().includes(q) ||
          job.label.toLowerCase().includes(q) ||
          job.sourceSystem.toLowerCase().includes(q) ||
          job.domain.toLowerCase().includes(q)
        return matchDomain && matchKeyword
      })
      .sort((a, b) => {
        if (a.status === 'Failed' && b.status !== 'Failed') return -1
        if (a.status !== 'Failed' && b.status === 'Failed') return 1
        return 0
      })
  }, [jobs, domainFilter, keyword])

  const openJobHistory = (job: UpstreamSyncJob) => {
    setSelectedJobId(job.id)
    setHistoryOpen(true)
  }

  const handleApplyPatchAndRetry = () => {
    const nowText = '2026-02-28 10:18:24'
    setIsPatched(true)
    setJobs((prev) =>
      prev.map((job) => {
        if (job.name !== 'job_wayfair_dsv_settlement_sync') return job
        return {
          ...job,
          status: 'Success',
          lastRunAt: nowText,
          duration: '0m 52s',
          rowsProcessed: 1284,
          errorBrief: undefined,
          summary:
            '已应用 AI 字段映射补丁（damage_allowance_usd → dsv_damage_claim_deduction_usd）并重试入库成功',
          dailyHistory14d: job.dailyHistory14d.map((d) =>
            d.date === '02-28'
              ? {
                  ...d,
                  status: 'Success',
                  arrivedAt: '10:18:24',
                  rowsProcessed: 1284,
                  duration: '0m 52s',
                  note: 'AI 补丁修复后重跑入库成功',
                }
              : d
          ),
        }
      })
    )

    setAuditRecords((prev) => [
      {
        id: `aud-${Date.now()}`,
        type: 'patch',
        title: 'AI 补丁生效 · job_wayfair_dsv_settlement_sync 重试成功',
        detail:
          '新增 damage_allowance_usd 字段映射（关联单 WFR-202602-3319），2026-02 正式快照阻断已解除。',
        period: '2026-02',
        channel: 'DSV',
        operator: '系统维护者 + AI Copilot',
        timestamp: nowText,
        status: 'Success',
      },
      ...prev,
    ])

    toast.success(
      '映射补丁已生效，job_wayfair_dsv_settlement_sync 重试成功，下游对账阻断已解除'
    )
  }

  const handleTriggerBackfill = (payload: BackfillPayload) => {
    const strategyLabel =
      payload.strategy === 'upsert'
        ? 'Upsert 主键幂等覆盖'
        : '事务内先删后插（DELETE + INSERT）'
    const nowText = '2026-02-28 10:22:05'

    setAuditRecords((prev) => [
      {
        id: `aud-${Date.now()}`,
        type: 'backfill',
        title: `幂等历史回补已触发 · ${payload.period}（${payload.channel}）`,
        detail: `策略：${strategyLabel}；幂等锁：${payload.idempotentLock ? '已开启' : '未开启'}；备注：${payload.reason}`,
        period: payload.period,
        channel: payload.channel,
        operator: '系统维护者（手动）',
        timestamp: nowText,
        status: 'Success',
      },
      ...prev,
    ])

    toast.success(
      `已触发 ${payload.period}（${payload.channel}）历史回补 · ${strategyLabel}`
    )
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
              <h1 className='text-2xl font-bold tracking-tight'>上游数据同步</h1>
              <Badge variant='outline' className='font-normal tabular-nums'>
                账期：2026-02
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              监控 5 大上游源域的每日定时拉取与 ODS 入库状态，点击任意任务查看近 14 天到账明细与排障
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='gap-1.5'
              onClick={() => toast.info('已同步最新上游连接器心跳与 ODS 分区状态')}
            >
              <RefreshCw className='h-3.5 w-3.5' />
              刷新状态
            </Button>
            <Button
              variant='outline'
              size='sm'
              className='gap-1.5'
              onClick={() => setAuditSheetOpen(true)}
            >
              <ClipboardList className='h-3.5 w-3.5' />
              运维记录
              <Badge
                variant='secondary'
                className='ml-0.5 h-4 min-w-4 px-1 text-[10px] tabular-nums'
              >
                {auditRecords.length}
              </Badge>
            </Button>
            <Button
              size='sm'
              className='gap-1.5'
              onClick={() => setBackfillOpen(true)}
            >
              <History className='h-3.5 w-3.5' />
              回补历史数据
            </Button>
            <BusinessFlowMoreButton
              flowId='upstream'
              currentNodeId='pipe-upstream'
            />
          </div>
        </div>

        {/* 3 阶段全链路紧凑状态条 */}
        <ChainStatusStrip
          activeStage='upstream'
          upstreamFailedCount={failedCount}
          reconBlockedCount={isPatched ? 0 : 1}
          downstreamBlockedCount={0}
        />

        {/* 5 大源域任务主表 */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <CardTitle className='text-base'>上游源域同步任务</CardTitle>
              <div className='flex flex-wrap items-center gap-2'>
                <div className='relative w-56'>
                  <SearchIcon className='pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                  <Input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder='搜索 Job 名称或数据源...'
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
                    {(Object.keys(UPSTREAM_COL_LABELS) as UpstreamColKey[]).map(
                      (colKey) => (
                        <DropdownMenuCheckboxItem
                          key={colKey}
                          className='text-xs'
                          checked={visibleCols[colKey]}
                          onCheckedChange={() => toggleCol(colKey)}
                        >
                          {UPSTREAM_COL_LABELS[colKey]}
                        </DropdownMenuCheckboxItem>
                      )
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* 5 大上游源域快速筛选 Tabs */}
            <div className='pt-2'>
              <Tabs value={domainFilter} onValueChange={setDomainFilter}>
                <TabsList className='h-8 flex-wrap'>
                  <TabsTrigger value='ALL' className='px-3 text-xs'>
                    全部
                  </TabsTrigger>
                  {UPSTREAM_DOMAINS.map((domain) => (
                    <TabsTrigger
                      key={domain}
                      value={domain}
                      className='px-3 text-xs'
                    >
                      {domain}
                    </TabsTrigger>
                  ))}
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
                      <TableHead className='pl-6'>Job 名称</TableHead>
                      {visibleCols.description && <TableHead>描述</TableHead>}
                      {visibleCols.domain && <TableHead>上游源域</TableHead>}
                      {visibleCols.sourceSystem && (
                        <TableHead>数据源</TableHead>
                      )}
                      {visibleCols.schedule && <TableHead>调度周期</TableHead>}
                      {visibleCols.status && <TableHead>状态</TableHead>}
                      {visibleCols.rowsProcessed && (
                        <TableHead className='text-right'>入库条数</TableHead>
                      )}
                      {visibleCols.duration && (
                        <TableHead className='text-right'>耗时</TableHead>
                      )}
                      {visibleCols.lastRunAt && (
                        <TableHead>最近拉取时间</TableHead>
                      )}
                      <TableHead className='pr-6 text-right'>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredJobs.map((job) => {
                      const isFailed = job.status === 'Failed'
                      return (
                        <TableRow
                          key={job.id}
                          onClick={() => openJobHistory(job)}
                          className={`cursor-pointer ${
                            isFailed
                              ? 'bg-rose-500/5 hover:bg-rose-500/10'
                              : 'hover:bg-muted/40'
                          }`}
                        >
                          <TableCell className='pl-6 font-mono text-xs font-semibold'>
                            {job.name}
                          </TableCell>
                          {visibleCols.description && (
                            <TableCell className='max-w-[200px]'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className={`block truncate text-xs ${
                                      isFailed
                                        ? 'text-rose-700 dark:text-rose-400'
                                        : 'text-muted-foreground'
                                    }`}
                                  >
                                    {job.errorBrief ?? job.summary}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm space-y-1.5 p-3'
                                >
                                  <p className='text-xs leading-relaxed'>
                                    {job.summary}
                                  </p>
                                  {job.errorBrief && (
                                    <p className='border-t border-white/15 pt-1.5 font-mono text-[11px] text-rose-300'>
                                      {job.errorBrief}
                                    </p>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}
                          {visibleCols.domain && (
                            <TableCell>
                              <Badge variant='secondary' className='text-xs'>
                                {job.domain}
                              </Badge>
                            </TableCell>
                          )}
                          {visibleCols.sourceSystem && (
                            <TableCell className='text-xs text-muted-foreground'>
                              {job.sourceSystem}
                            </TableCell>
                          )}
                          {visibleCols.schedule && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.schedule}
                            </TableCell>
                          )}
                          {visibleCols.status && (
                            <TableCell>
                              {isFailed ? (
                                <Badge
                                  variant='outline'
                                  className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                >
                                  <XCircle className='h-3 w-3' />
                                  FAILED
                                </Badge>
                              ) : (
                                <Badge
                                  variant='outline'
                                  className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                >
                                  <CheckCircle2 className='h-3 w-3' />
                                  SUCCESS
                                </Badge>
                              )}
                            </TableCell>
                          )}
                          {visibleCols.rowsProcessed && (
                            <TableCell className='text-right text-xs tabular-nums'>
                              {job.rowsProcessed > 0
                                ? job.rowsProcessed.toLocaleString()
                                : '-'}
                            </TableCell>
                          )}
                          {visibleCols.duration && (
                            <TableCell className='text-right text-xs tabular-nums'>
                              {job.duration}
                            </TableCell>
                          )}
                          {visibleCols.lastRunAt && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.lastRunAt}
                            </TableCell>
                          )}
                          <TableCell
                            className='pr-6 text-right'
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
                                  onClick={() => openJobHistory(job)}
                                >
                                  <CalendarClock className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  查看 14 天运行历史
                                </DropdownMenuItem>
                                {job.hasAiDiagnosis && !isPatched && (
                                  <DropdownMenuItem
                                    className='text-destructive focus:text-destructive'
                                    onClick={() => setDiagnoseOpen(true)}
                                  >
                                    <Sparkles className='mr-2 h-4 w-4 shrink-0 text-destructive' />
                                    AI Check 诊断
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => setBackfillOpen(true)}
                                >
                                  <History className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  回补历史数据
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
                          colSpan={10}
                          className='py-8 text-center text-sm text-muted-foreground'
                        >
                          未找到匹配的上游同步任务，请调整源域筛选或关键词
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

      {/* 近 14 天运行历史与明细抽屉 */}
      <UpstreamHistorySheet
        job={selectedJob}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        isWayfairPatched={isPatched}
        onOpenAiDiagnose={() => setDiagnoseOpen(true)}
        onOpenBackfill={() => setBackfillOpen(true)}
      />

      {/* AI 自动 Check 故障诊断抽屉 */}
      <AiDiagnoseSheet
        open={diagnoseOpen}
        onOpenChange={setDiagnoseOpen}
        isPatched={isPatched}
        onApplyPatchAndRetry={handleApplyPatchAndRetry}
      />

      {/* 幂等历史回补弹窗 */}
      <BackfillDialog
        open={backfillOpen}
        onOpenChange={setBackfillOpen}
        onSubmit={handleTriggerBackfill}
      />

      {/* 运维审计记录抽屉 */}
      <Sheet open={auditSheetOpen} onOpenChange={setAuditSheetOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex items-center gap-2'>
              <ClipboardList className='h-4 w-4 text-primary' />
              <SheetTitle className='text-base'>
                运维审计与飞书告警记录
              </SheetTitle>
              <Badge variant='secondary' className='text-xs tabular-nums'>
                {auditRecords.length} 条
              </Badge>
            </div>
            <SheetDescription className='text-xs'>
              自动留痕每次 AI 映射补丁应用、账期幂等历史回补与飞书告警推送
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='space-y-3'>
              {auditRecords.map((rec) => (
                <div
                  key={rec.id}
                  className='space-y-2 rounded-lg border p-3.5'
                >
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <Badge
                        variant='outline'
                        className={
                          rec.status === 'Success'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : rec.status === 'Failed'
                              ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                              : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        }
                      >
                        {rec.type === 'backfill'
                          ? '幂等回补'
                          : rec.type === 'patch'
                            ? 'AI 补丁修复'
                            : '飞书告警'}
                      </Badge>
                      <Badge
                        variant='secondary'
                        className='text-[11px] tabular-nums'
                      >
                        {rec.period} · {rec.channel}
                      </Badge>
                    </div>
                    <span className='text-[11px] text-muted-foreground tabular-nums'>
                      {rec.timestamp}
                    </span>
                  </div>
                  <div className='text-sm font-medium'>{rec.title}</div>
                  <p className='text-xs leading-relaxed text-muted-foreground'>
                    {rec.detail}
                  </p>
                  <div className='text-[11px] text-muted-foreground'>
                    操作人：{rec.operator}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
