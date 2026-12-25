import { Link } from '@tanstack/react-router'
import { ChevronRight, Database, Scale, Send } from 'lucide-react'
import {
  INITIAL_DOWNSTREAM_JOBS,
  INITIAL_RECON_JOBS,
  INITIAL_UPSTREAM_JOBS,
} from '../data'

export type PipelineStageKey = 'upstream' | 'recon-jobs' | 'downstream'

const DEFAULT_UPSTREAM_FAILED = INITIAL_UPSTREAM_JOBS.filter(
  (j) => j.status === 'Failed'
).length
const DEFAULT_RECON_BLOCKED = INITIAL_RECON_JOBS.filter(
  (j) => j.status === 'Blocked'
).length
const DEFAULT_DOWNSTREAM_ABNORMAL = INITIAL_DOWNSTREAM_JOBS.filter(
  (j) => j.status !== 'Success'
).length

interface ChainStatusStripProps {
  activeStage: PipelineStageKey
  upstreamFailedCount?: number
  reconBlockedCount?: number
  downstreamBlockedCount?: number
}

export function ChainStatusStrip({
  activeStage,
  upstreamFailedCount = DEFAULT_UPSTREAM_FAILED,
  reconBlockedCount = DEFAULT_RECON_BLOCKED,
  downstreamBlockedCount = DEFAULT_DOWNSTREAM_ABNORMAL,
}: ChainStatusStripProps) {
  const stages: {
    key: PipelineStageKey
    to:
      | '/pipeline-monitor/upstream'
      | '/pipeline-monitor/recon-jobs'
      | '/pipeline-monitor/downstream'
    label: string
    icon: typeof Database
    statusText: string
    tone: 'error' | 'warn' | 'ok'
  }[] = [
    {
      key: 'upstream',
      to: '/pipeline-monitor/upstream',
      label: '上游数据同步',
      icon: Database,
      statusText:
        upstreamFailedCount > 0 ? `${upstreamFailedCount} 异常` : '正常',
      tone: upstreamFailedCount > 0 ? 'error' : 'ok',
    },
    {
      key: 'recon-jobs',
      to: '/pipeline-monitor/recon-jobs',
      label: '对账任务调度',
      icon: Scale,
      statusText:
        reconBlockedCount > 0 ? `${reconBlockedCount} 阻断` : '正常',
      tone: reconBlockedCount > 0 ? 'warn' : 'ok',
    },
    {
      key: 'downstream',
      to: '/pipeline-monitor/downstream',
      label: '下游推送监控',
      icon: Send,
      statusText:
        downstreamBlockedCount > 0
          ? `存在异常 (${downstreamBlockedCount})`
          : '正常',
      tone: downstreamBlockedCount > 0 ? 'error' : 'ok',
    },
  ]

  return (
    <div className='flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3.5 py-2'>
      <span className='mr-1 text-xs font-medium text-muted-foreground whitespace-nowrap'>
        全链路健康度
      </span>

      <div className='flex flex-wrap items-center gap-1.5'>
        {stages.map((stage, idx) => {
          const Icon = stage.icon
          const isActive = activeStage === stage.key
          const dotClass =
            stage.tone === 'error'
              ? 'bg-rose-500'
              : stage.tone === 'warn'
                ? 'bg-amber-500'
                : 'bg-emerald-500'
          const textClass =
            stage.tone === 'error'
              ? 'text-rose-600 dark:text-rose-400 font-medium'
              : stage.tone === 'warn'
                ? 'text-amber-700 dark:text-amber-400 font-medium'
                : 'text-muted-foreground'

          return (
            <div key={stage.key} className='flex items-center gap-1.5'>
              <Link
                to={stage.to}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-border bg-muted/60 font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                }`}
              >
                <Icon className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                <span>{stage.label}</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${textClass}`}
                >
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
                  {stage.statusText}
                </span>
              </Link>
              {idx < stages.length - 1 && (
                <ChevronRight className='h-3.5 w-3.5 shrink-0 text-muted-foreground/50' />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
