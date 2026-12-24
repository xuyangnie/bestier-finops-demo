import { Link } from '@tanstack/react-router'
import {
  CheckCircle2,
  ChevronRight,
  Database,
  Scale,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export type PipelineStageKey = 'upstream' | 'recon-jobs' | 'downstream'

interface ChainStatusStripProps {
  activeStage: PipelineStageKey
  upstreamFailedCount?: number
  reconBlockedCount?: number
  downstreamBlockedCount?: number
}

export function ChainStatusStrip({
  activeStage,
  upstreamFailedCount = 1,
  reconBlockedCount = 1,
  downstreamBlockedCount = 0,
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
          ? `${downstreamBlockedCount} 门禁拦截`
          : '正常',
      tone: downstreamBlockedCount > 0 ? 'warn' : 'ok',
    },
  ]

  return (
    <div className='flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3.5 py-2.5'>
      <span className='mr-1 text-xs font-medium text-muted-foreground'>
        全链路健康度
      </span>

      <div className='flex flex-wrap items-center gap-1.5'>
        {stages.map((stage, idx) => {
          const Icon = stage.icon
          const isActive = activeStage === stage.key
          const badgeClass =
            stage.tone === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
              : stage.tone === 'warn'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'

          const StatusIcon =
            stage.tone === 'error'
              ? XCircle
              : stage.tone === 'warn'
                ? ShieldAlert
                : CheckCircle2

          return (
            <div key={stage.key} className='flex items-center gap-1.5'>
              <Link
                to={stage.to}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                  isActive
                    ? 'border-primary/40 bg-primary/5 font-semibold text-foreground shadow-2xs'
                    : 'border-transparent bg-muted/40 text-muted-foreground hover:border-border hover:bg-muted/70 hover:text-foreground'
                }`}
              >
                <Icon className='h-3.5 w-3.5 shrink-0' />
                <span>{stage.label}</span>
                <Badge
                  variant='outline'
                  className={`h-5 gap-1 px-1.5 text-[11px] font-medium tabular-nums ${badgeClass}`}
                >
                  <StatusIcon className='h-3 w-3' />
                  {stage.statusText}
                </Badge>
              </Link>
              {idx < stages.length - 1 && (
                <ChevronRight className='h-3.5 w-3.5 shrink-0 text-muted-foreground/60' />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
