import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  CalendarClock,
  ClipboardList,
  History,
  MoreHorizontal,
  RefreshCw,
  Search as SearchIcon,
  Sparkles,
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
  INITIAL_DOWNSTREAM_JOBS,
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
  | 'sourceSystem'
  | 'schedule'
  | 'lastRunAt'
  | 'rowsProcessed'
  | 'status'
  | 'description'
  | 'domain'
  | 'duration'

const UPSTREAM_COL_LABELS: Record<UpstreamColKey, string> = {
  sourceSystem: '上游系统',
  schedule: '调度频次',
  lastRunAt: '最近拉取时间',
  rowsProcessed: '同步行数',
  status: '状态',
  description: '描述',
  domain: '上游源域',
  duration: '耗时',
}

const BASE_DOWNSTREAM_ABNORMAL = INITIAL_DOWNSTREAM_JOBS.filter(
  (j) => j.status !== 'Success'
).length

function UpstreamMonitorPage() {
  const [jobs, setJobs] = useState<UpstreamSyncJob[]>(INITIAL_UPSTREAM_JOBS)
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>(
    INITIAL_AUDIT_RECORDS
  )
  const [domainFilter, setDomainFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')
  const [isPatched, setIsPatched] = useState(false)
  const [visibleCols, setVisibleCols] = useState<
    Record<UpstreamColKey, boolean>
  >({
    sourceSystem: true,
    schedule: true,
    lastRunAt: true,
    rowsProcessed: true,
    status: true,
    description: false,
    domain: false,
    duration: false,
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
        {/* 标题行与操作栏：收敛至主操作 + ··· 菜单，杜绝折行 */}
        <div className='flex items-center justify-between gap-4'>
          <div className='min-w-0'>
            <div className='flex items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight whitespace-nowrap'>
                上游数据同步
              </h1>
              <span className='rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap'>
                账期 2026-02
              </span>
            </div>
            <p className='mt-0.5 truncate text-xs text-muted-foreground'>
              监控 5 大上游源域的每日定时拉取与 ODS 入库状态，点击任意任务查看近 14 天到账明细与排障
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <Button
              size='sm'
              className='gap-1.5 whitespace-nowrap'
              onClick={() => setBackfillOpen(true)}
            >
              <History className='h-3.5 w-3.5' />
              回补历史数据
            </Button>
            <BusinessFlowMoreButton
              flowId='upstream'
              currentNodeId='pipe-upstream'
              extraMenuItems={
                <>
                  <DropdownMenuItem
                    onClick={() =>
                      toast.info('已同步最新上游连接器心跳与 ODS 分区状态')
                    }
                  >
                    <RefreshCw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                    刷新状态
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setAuditSheetOpen(true)}>
                    <ClipboardList className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                    运维记录（{auditRecords.length}）
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              }
            />
          </div>
        </div>

        {/* 3 阶段全链路紧凑状态条 */}
        <ChainStatusStrip
          activeStage='upstream'
          upstreamFailedCount={failedCount}
          reconBlockedCount={isPatched ? 0 : 1}
          downstreamBlockedCount={
            isPatched
              ? Math.max(0, BASE_DOWNSTREAM_ABNORMAL - 1)
              : BASE_DOWNSTREAM_ABNORMAL
          }
        />

        {/* 5 大源域任务主表（默认 7 列，1440px 零溢出） */}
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
                    placeholder='搜索任务名或上游系统...'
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
                      <TableHead className='pl-6'>任务名</TableHead>
                      {visibleCols.sourceSystem && (
                        <TableHead>上游系统</TableHead>
                      )}
                      {visibleCols.domain && <TableHead>上游源域</TableHead>}
                      {visibleCols.schedule && <TableHead>调度频次</TableHead>}
                      {visibleCols.lastRunAt && (
                        <TableHead>最近拉取时间</TableHead>
                      )}
                      {visibleCols.rowsProcessed && (
                        <TableHead className='text-right'>同步行数</TableHead>
                      )}
                      {visibleCols.duration && (
                        <TableHead className='text-right'>耗时</TableHead>
                      )}
                      {visibleCols.description && <TableHead>描述</TableHead>}
                      {visibleCols.status && <TableHead>状态</TableHead>}
                      <TableHead className='w-[64px] pr-6 text-right'>
                        操作
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredJobs.map((job) => {
                      const isFailed = job.status === 'Failed'
                      return (
                        <TableRow
                          key={job.id}
                          onClick={() => openJobHistory(job)}
                          className={`cursor-pointer hover:bg-muted/40 ${
                            isFailed ? 'border-l-2 border-l-rose-500' : ''
                          }`}
                        >
                          <TableCell
                            className={`pl-6 font-mono text-xs font-medium text-foreground ${
                              isFailed ? 'border-l-2 border-l-rose-500' : ''
                            }`}
                          >
                            {job.name}
                          </TableCell>
                          {visibleCols.sourceSystem && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.sourceSystem}
                            </TableCell>
                          )}
                          {visibleCols.domain && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                              {job.domain}
                            </TableCell>
                          )}
                          {visibleCols.schedule && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.schedule}
                            </TableCell>
                          )}
                          {visibleCols.lastRunAt && (
                            <TableCell className='text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.lastRunAt}
                            </TableCell>
                          )}
                          {visibleCols.rowsProcessed && (
                            <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                              {job.rowsProcessed > 0
                                ? job.rowsProcessed.toLocaleString()
                                : '-'}
                            </TableCell>
                          )}
                          {visibleCols.duration && (
                            <TableCell className='text-right text-xs text-muted-foreground whitespace-nowrap tabular-nums'>
                              {job.duration}
                            </TableCell>
                          )}
                          {visibleCols.description && (
                            <TableCell className='max-w-[200px]'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className='block truncate text-xs text-muted-foreground'>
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
                          {visibleCols.status && (
                            <TableCell className='whitespace-nowrap'>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {isFailed ? (
                                    <span className='inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400'>
                                      <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500' />
                                      失败
                                    </span>
                                  ) : (
                                    <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground'>
                                      <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
                                      正常
                                    </span>
                                  )}
                                </TooltipTrigger>
                                <TooltipContent
                                  side='top'
                                  className='max-w-sm space-y-1 p-2.5'
                                >
                                  <p className='text-xs leading-relaxed'>
                                    {job.summary}
                                  </p>
                                  {job.errorBrief && (
                                    <p className='font-mono text-[11px] text-rose-300'>
                                      {job.errorBrief}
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
                          colSpan={visibleColCount}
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

      {/* 近 14 天运行历史与明细抽屉（L2 75vw + L3 Tabs） */}
      <UpstreamHistorySheet
        job={selectedJob}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        isWayfairPatched={isPatched}
        onOpenAiDiagnose={() => setDiagnoseOpen(true)}
        onOpenBackfill={() => setBackfillOpen(true)}
      />

      {/* AI 自动 Check 故障诊断抽屉（L2 75vw + L3 Tabs） */}
      <AiDiagnoseSheet
        open={diagnoseOpen}
        onOpenChange={setDiagnoseOpen}
        isPatched={isPatched}
        onApplyPatchAndRetry={handleApplyPatchAndRetry}
      />

      {/* 幂等历史回补弹窗（L3 Dialog） */}
      <BackfillDialog
        open={backfillOpen}
        onOpenChange={setBackfillOpen}
        onSubmit={handleTriggerBackfill}
      />

      {/* 运维审计记录抽屉（L2 75vw） */}
      <Sheet open={auditSheetOpen} onOpenChange={setAuditSheetOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <div className='flex items-center gap-2'>
              <ClipboardList className='h-4 w-4 text-muted-foreground' />
              <SheetTitle className='text-base'>
                运维审计与飞书告警记录
              </SheetTitle>
              <span className='rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground tabular-nums'>
                {auditRecords.length} 条
              </span>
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
                  className={`space-y-2 rounded-lg border p-3.5 ${
                    rec.status === 'Failed'
                      ? 'border-l-2 border-l-rose-500'
                      : rec.status === 'Warning'
                        ? 'border-l-2 border-l-amber-500'
                        : ''
                  }`}
                >
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex flex-wrap items-center gap-2 text-xs'>
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          rec.status === 'Failed'
                            ? 'text-rose-600 dark:text-rose-400'
                            : rec.status === 'Warning'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-foreground'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            rec.status === 'Failed'
                              ? 'bg-rose-500'
                              : rec.status === 'Warning'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                        />
                        {rec.type === 'backfill'
                          ? '幂等回补'
                          : rec.type === 'patch'
                            ? 'AI 补丁修复'
                            : '飞书告警'}
                      </span>
                      <span className='rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground tabular-nums'>
                        {rec.period} · {rec.channel}
                      </span>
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
