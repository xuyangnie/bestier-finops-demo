import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  RefreshCw,
  RotateCcw,
  Search as SearchIcon,
  ShieldAlert,
  Sparkles,
  XCircle,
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
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { AiDiagnoseSheet } from '@/features/pipeline-monitor/components/ai-diagnose-sheet'
import {
  BackfillDialog,
  type BackfillPayload,
} from '@/features/pipeline-monitor/components/backfill-dialog'
import { DagPipelineBar } from '@/features/pipeline-monitor/components/dag-pipeline-bar'
import {
  INITIAL_AUDIT_RECORDS,
  INITIAL_PIPELINE_JOBS,
  type AuditRecord,
  type JobLayer,
  type JobStatus,
  type PipelineJob,
} from '@/features/pipeline-monitor/data'

export const Route = createFileRoute('/_authenticated/pipeline-monitor/')({
  component: PipelineMonitorPage,
})

const LAYER_LABELS: Record<JobLayer, string> = {
  ODS: 'ODS 源同步',
  DWD: 'DWD 清洗',
  DWS: 'DWS 宽表',
  ADS: 'ADS 利润表',
  CHECK: '自动对账',
}

function PipelineMonitorPage() {
  const [jobs, setJobs] = useState<PipelineJob[]>(INITIAL_PIPELINE_JOBS)
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>(
    INITIAL_AUDIT_RECORDS
  )
  const [layerFilter, setLayerFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')
  const [isPatched, setIsPatched] = useState(false)
  const [diagnoseOpen, setDiagnoseOpen] = useState(false)
  const [backfillOpen, setBackfillOpen] = useState(false)
  const [auditSheetOpen, setAuditSheetOpen] = useState(false)

  const failedCount = useMemo(
    () => jobs.filter((j) => j.status === 'Failed').length,
    [jobs]
  )
  const blockedCount = useMemo(
    () => jobs.filter((j) => j.status === 'Blocked').length,
    [jobs]
  )

  const totalScheduledRuns = 12
  const succeededScheduledRuns = isPatched ? 12 : 11

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchLayer =
        layerFilter === 'ALL'
          ? true
          : layerFilter === 'ADS_CHECK'
            ? job.layer === 'ADS' || job.layer === 'CHECK'
            : job.layer === layerFilter
      const matchKeyword =
        !q ||
        job.name.toLowerCase().includes(q) ||
        job.label.toLowerCase().includes(q) ||
        job.channel.toLowerCase().includes(q)
      return matchLayer && matchKeyword
    })
  }, [jobs, layerFilter, keyword])

  const handleApplyPatchAndRetry = () => {
    const nowText = '2026-02-28 10:18:24'
    setIsPatched(true)
    setJobs((prev) =>
      prev.map((job) => {
        if (job.name === 'job_wayfair_dsv_settlement_sync') {
          return {
            ...job,
            status: 'Success',
            lastRunAt: nowText,
            duration: '0m 52s',
            rowsProcessed: 1284,
            errorBrief: undefined,
            summary:
              '已应用 AI 字段映射补丁（damage_allowance_usd → dsv_damage_claim_deduction_usd）并重试入库成功',
          }
        }
        if (job.status === 'Blocked') {
          const rowsMap: Record<string, number> = {
            job_dws_order_sku_finance: 49916,
            job_ads_sku_profit_monthly: 1420,
            job_auto_reconciliation: 386,
          }
          const durationMap: Record<string, string> = {
            job_dws_order_sku_finance: '3m 11s',
            job_ads_sku_profit_monthly: '1m 24s',
            job_auto_reconciliation: '0m 49s',
          }
          return {
            ...job,
            status: 'Success',
            lastRunAt: nowText,
            duration: durationMap[job.name] ?? '1m 10s',
            rowsProcessed: rowsMap[job.name] ?? 1200,
          }
        }
        return job
      })
    )

    setAuditRecords((prev) => [
      {
        id: `aud-${Date.now()}`,
        type: 'patch',
        title: 'AI 补丁生效 · job_wayfair_dsv_settlement_sync 重试成功',
        detail:
          '新增 damage_allowance_usd 字段映射（关联单 WFR-202602-3319），已自动解除下游 3 个 DSV 阻断节点并完成重算。',
        period: '2026-02',
        channel: 'DSV',
        operator: '系统维护者 + AI Copilot',
        timestamp: nowText,
        status: 'Success',
      },
      ...prev,
    ])

    toast.success(
      '映射补丁已生效，job_wayfair_dsv_settlement_sync 重试成功，下游 3 个阻断节点已自动恢复'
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
      `已触发 ${payload.period}（${payload.channel}）历史回补 · ${strategyLabel}${payload.idempotentLock ? '，分布式幂等保护已开启' : ''}`
    )
  }

  const handleManualRetry = (job: PipelineJob) => {
    if (job.name === 'job_wayfair_dsv_settlement_sync' && !isPatched) {
      setDiagnoseOpen(true)
      return
    }
    if (job.status === 'Blocked') {
      toast.warning(
        `任务 ${job.name} 正处于上游阻断状态，请先完成 Wayfair DSV 故障排查`
      )
      return
    }
    toast.success(`已提交 ${job.name} 单节点幂等重试请求`)
  }

  const renderStatusBadge = (status: JobStatus) => {
    switch (status) {
      case 'Success':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          >
            <CheckCircle2 className='h-3 w-3' />
            Success
          </Badge>
        )
      case 'Failed':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
          >
            <XCircle className='h-3 w-3' />
            Failed
          </Badge>
        )
      case 'Blocked':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          >
            <ShieldAlert className='h-3 w-3' />
            Blocked 已阻断
          </Badge>
        )
      default:
        return <Badge variant='secondary'>{status}</Badge>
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
        {/* 标题行与右上角操作栏 */}
        <div className='flex flex-col gap-3'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div>
              <div className='flex flex-wrap items-center gap-2.5'>
                <h1 className='text-2xl font-bold tracking-tight'>
                  调度监控与 AI 故障排查
                </h1>
                <Badge variant='secondary'>系统维护者视角</Badge>
                <Badge variant='outline' className='font-normal tabular-nums'>
                  账期：2026-02
                </Badge>
              </div>
              <p className='mt-1 text-sm text-muted-foreground'>
                监控 3P / DSV / DI / DTC 增量同步与数仓 DAG 跑批链路，支持 AI
                自动 Check 根因与按账期幂等回补
              </p>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                className='gap-1.5'
                onClick={() =>
                  toast.info('已同步最新调度心跳与 PostgreSQL 分区状态')
                }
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
                触发历史回补
              </Button>
            </div>
          </div>

          {/* 1 行紧凑运行状态条（替代原顶部 4 张 KPI 指标卡） */}
          <div
            className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border px-4 py-2.5 text-xs ${
              failedCount > 0
                ? 'border-rose-500/30 bg-rose-500/5'
                : 'border-emerald-500/30 bg-emerald-500/5'
            }`}
          >
            <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
              <span className='inline-flex items-center gap-1.5 font-medium tabular-nums'>
                <Activity
                  className={`h-3.5 w-3.5 ${
                    isPatched
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                />
                今日成功 {succeededScheduledRuns}/{totalScheduledRuns}
              </span>

              <span className='text-muted-foreground/60'>·</span>

              {failedCount > 0 ? (
                <button
                  type='button'
                  onClick={() => setDiagnoseOpen(true)}
                  className='inline-flex items-center gap-1.5 font-semibold text-rose-700 underline decoration-rose-500/40 underline-offset-2 hover:text-rose-800 tabular-nums dark:text-rose-400'
                >
                  <XCircle className='h-3.5 w-3.5' />
                  失败阻断 {failedCount}
                  <span className='font-normal text-rose-600/80 dark:text-rose-400/80'>
                    （下游 {blockedCount} 节点已阻断）
                  </span>
                </button>
              ) : (
                <span className='inline-flex items-center gap-1.5 font-medium text-emerald-700 tabular-nums dark:text-emerald-400'>
                  <CheckCircle2 className='h-3.5 w-3.5' />
                  失败阻断 0
                </span>
              )}

              <span className='text-muted-foreground/60'>·</span>

              <button
                type='button'
                onClick={() => setAuditSheetOpen(true)}
                className='inline-flex items-center gap-1.5 text-amber-700 hover:underline underline-offset-2 tabular-nums dark:text-amber-400'
              >
                <BellRing className='h-3.5 w-3.5' />
                飞书告警 3 次
              </button>
            </div>

            <div className='flex items-center gap-3 text-muted-foreground tabular-nums'>
              <span className='inline-flex items-center gap-1'>
                <Clock className='h-3.5 w-3.5' />
                平均耗时 2m 18s
              </span>
              {failedCount > 0 && (
                <button
                  type='button'
                  onClick={() => setDiagnoseOpen(true)}
                  className='inline-flex items-center gap-1 font-medium text-rose-700 hover:underline underline-offset-2 dark:text-rose-400'
                >
                  <Sparkles className='h-3.5 w-3.5' />
                  快速排障
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 精简 DAG 流水线状态条 */}
        <DagPipelineBar
          isPatched={isPatched}
          onOpenAiDiagnose={() => setDiagnoseOpen(true)}
        />

        {/* 干净的 Job 执行明细表 */}
        <Card>
          <CardHeader className='pb-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div>
                <CardTitle className='text-base'>Job 执行明细表</CardTitle>
                <CardDescription className='mt-1'>
                  覆盖 3P / DSV / DI / DTC 源同步与 ODS → DWD → DWS → ADS →
                  自动对账全链路（共 {jobs.length} 个核心任务）
                </CardDescription>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <div className='relative w-56'>
                  <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                  <Input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder='搜索 Job 名称或渠道...'
                    className='h-8 pl-8 text-xs'
                  />
                </div>
                <Tabs value={layerFilter} onValueChange={setLayerFilter}>
                  <TabsList className='h-8'>
                    <TabsTrigger value='ALL' className='px-2.5 text-xs'>
                      全部
                    </TabsTrigger>
                    <TabsTrigger value='ODS' className='px-2.5 text-xs'>
                      ODS
                    </TabsTrigger>
                    <TabsTrigger value='DWD' className='px-2.5 text-xs'>
                      DWD
                    </TabsTrigger>
                    <TabsTrigger value='DWS' className='px-2.5 text-xs'>
                      DWS
                    </TabsTrigger>
                    <TabsTrigger value='ADS_CHECK' className='px-2.5 text-xs'>
                      ADS &amp; 校验
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className='pl-6'>Job 名称与说明</TableHead>
                    <TableHead>数仓分层</TableHead>
                    <TableHead>渠道</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className='text-right'>处理行数</TableHead>
                    <TableHead className='text-right'>耗时</TableHead>
                    <TableHead>最近执行时间</TableHead>
                    <TableHead className='pr-6 text-right'>运维操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.map((job) => {
                    const isFailed = job.status === 'Failed'
                    return (
                      <TableRow
                        key={job.id}
                        className={
                          isFailed
                            ? 'bg-rose-500/5 hover:bg-rose-500/10'
                            : undefined
                        }
                      >
                        <TableCell className='max-w-[340px] pl-6'>
                          <div className='font-mono text-xs font-semibold'>
                            {job.name}
                          </div>
                          <div className='mt-0.5 text-xs text-muted-foreground'>
                            {job.summary}
                          </div>
                          {job.errorBrief && (
                            <div className='mt-1 inline-flex items-center gap-1 rounded bg-rose-500/10 px-1.5 py-0.5 font-mono text-[11px] text-rose-700 dark:text-rose-400'>
                              <AlertTriangle className='h-3 w-3 shrink-0' />
                              <span className='truncate'>{job.errorBrief}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant='outline' className='text-xs'>
                            {LAYER_LABELS[job.layer]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant='secondary' className='text-xs'>
                            {job.channel}
                          </Badge>
                        </TableCell>
                        <TableCell>{renderStatusBadge(job.status)}</TableCell>
                        <TableCell className='text-right text-xs tabular-nums'>
                          {job.rowsProcessed > 0
                            ? job.rowsProcessed.toLocaleString()
                            : '-'}
                        </TableCell>
                        <TableCell className='text-right text-xs tabular-nums'>
                          {job.duration}
                        </TableCell>
                        <TableCell className='text-xs text-muted-foreground tabular-nums'>
                          {job.lastRunAt}
                        </TableCell>
                        <TableCell className='pr-6 text-right'>
                          {job.hasAiDiagnosis && !isPatched ? (
                            <Button
                              size='sm'
                              variant='destructive'
                              onClick={() => setDiagnoseOpen(true)}
                              className='h-7 gap-1 px-2.5 text-xs'
                            >
                              <Sparkles className='h-3.5 w-3.5' />
                              AI 诊断排障
                            </Button>
                          ) : job.hasAiDiagnosis && isPatched ? (
                            <Button
                              size='sm'
                              variant='outline'
                              onClick={() => setDiagnoseOpen(true)}
                              className='h-7 gap-1 px-2.5 text-xs'
                            >
                              <Sparkles className='h-3.5 w-3.5 text-emerald-600' />
                              查看 AI 报告
                            </Button>
                          ) : (
                            <Button
                              size='sm'
                              variant='ghost'
                              onClick={() => handleManualRetry(job)}
                              className='h-7 gap-1 px-2 text-xs'
                            >
                              <RotateCcw className='h-3 w-3' />
                              重试
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filteredJobs.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className='py-8 text-center text-sm text-muted-foreground'
                      >
                        未找到匹配的调度任务，请调整分层或关键词筛选
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </Main>

      {/* 次级层 1：AI 自动 Check 故障诊断抽屉 */}
      <AiDiagnoseSheet
        open={diagnoseOpen}
        onOpenChange={setDiagnoseOpen}
        isPatched={isPatched}
        onApplyPatchAndRetry={handleApplyPatchAndRetry}
      />

      {/* 次级层 2：按账期触发幂等历史回补弹窗 */}
      <BackfillDialog
        open={backfillOpen}
        onOpenChange={setBackfillOpen}
        onSubmit={handleTriggerBackfill}
      />

      {/* 次级层 3：运维审计与飞书告警记录抽屉 */}
      <Sheet open={auditSheetOpen} onOpenChange={setAuditSheetOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 p-0 sm:max-w-xl'
        >
          <SheetHeader className='border-b px-6 py-4'>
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
              自动留痕每次 AI 映射补丁应用、账期幂等历史回补与飞书告警推送，满足财务数据变更可追溯要求
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className='flex-1 px-6 py-4'>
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
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  )
}
