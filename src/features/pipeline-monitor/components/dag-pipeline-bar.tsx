import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { DAG_STAGES, type DagStage } from '../data'

interface DagPipelineBarProps {
  isPatched: boolean
  onOpenAiDiagnose: () => void
}

export function DagPipelineBar({
  isPatched,
  onOpenAiDiagnose,
}: DagPipelineBarProps) {
  const getStageVisual = (stage: DagStage) => {
    if (isPatched) {
      return {
        statusLabel: 'Success 正常',
        borderClass: 'border-emerald-500/40 bg-emerald-500/5',
        badgeClass:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        icon: <CheckCircle2 className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />,
        branchText: 'Wayfair DSV 分支已恢复',
        subText: '全渠道 2026-02 链路畅通',
      }
    }

    if (stage.id === 'ods') {
      return {
        statusLabel: 'Failed 失败',
        borderClass: 'border-rose-500/50 bg-rose-500/5',
        badgeClass:
          'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400',
        icon: <XCircle className='h-4 w-4 text-rose-600 dark:text-rose-400' />,
        branchText: stage.affectedBranch,
        subText: stage.blockedReason,
      }
    }

    if (stage.id === 'dwd') {
      return {
        statusLabel: 'Partial 隔离',
        borderClass: 'border-amber-500/40 bg-amber-500/5',
        badgeClass:
          'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        icon: <AlertTriangle className='h-4 w-4 text-amber-600 dark:text-amber-400' />,
        branchText: stage.affectedBranch,
        subText: stage.blockedReason,
      }
    }

    return {
      statusLabel: 'Blocked 已阻断',
      borderClass: 'border-amber-500/50 bg-amber-500/5',
      badgeClass:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
      icon: <ShieldAlert className='h-4 w-4 text-amber-600 dark:text-amber-400' />,
      branchText: stage.affectedBranch,
      subText: stage.blockedReason,
    }
  }

  return (
    <Card>
      <CardHeader className='pb-3'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle className='flex items-center gap-2 text-base'>
              数仓 DAG 依赖链路与阻断状态
              {isPatched ? (
                <Badge
                  variant='outline'
                  className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                >
                  全链路已恢复
                </Badge>
              ) : (
                <Badge
                  variant='outline'
                  className='border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                >
                  DSV 下游自动阻断保护中
                </Badge>
              )}
            </CardTitle>
            <CardDescription className='mt-1'>
              {isPatched
                ? 'Wayfair DSV 映射补丁已生效，ODS → DWD → DWS → ADS → 自动对账全链路已完成 2026-02 账期重算。'
                : 'Wayfair ODS 节点解析失败后，调度器已自动将下游 DSV 汇总与利润出表节点置为 Blocked，防止向管理层推送残缺数据。'}
            </CardDescription>
          </div>
          {!isPatched && (
            <Button
              size='sm'
              variant='destructive'
              onClick={onOpenAiDiagnose}
              className='gap-1.5'
            >
              <Sparkles className='h-3.5 w-3.5' />
              AI 诊断排障并解除阻断
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className='flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-2'>
          {DAG_STAGES.map((stage, index) => {
            const visual = getStageVisual(stage)
            return (
              <div
                key={stage.id}
                className='flex flex-1 flex-col items-stretch lg:flex-row lg:items-center'
              >
                <div
                  className={`flex flex-1 flex-col justify-between rounded-lg border p-3.5 transition-colors ${visual.borderClass}`}
                >
                  <div className='flex items-start justify-between gap-2'>
                    <div className='flex items-center gap-1.5'>
                      {visual.icon}
                      <span className='text-sm font-semibold'>
                        {stage.title}
                      </span>
                    </div>
                    <Badge
                      variant='outline'
                      className={`shrink-0 px-1.5 py-0 text-[11px] font-medium ${visual.badgeClass}`}
                    >
                      {visual.statusLabel}
                    </Badge>
                  </div>

                  <p className='mt-1 text-xs text-muted-foreground'>
                    {stage.subtitle}
                  </p>

                  <div className='mt-3 space-y-1.5 border-t pt-2.5 text-xs'>
                    <div className='flex flex-wrap items-center gap-1'>
                      <span className='text-[11px] text-muted-foreground'>
                        正常分支：
                      </span>
                      {stage.normalBranches.map((ch) => (
                        <Badge
                          key={ch}
                          variant='secondary'
                          className='px-1.5 py-0 text-[10px] font-normal'
                        >
                          {ch}
                        </Badge>
                      ))}
                    </div>
                    <div
                      className={`font-medium ${
                        isPatched
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : stage.id === 'ods'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {visual.branchText}
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      {visual.subText}
                    </div>
                  </div>
                </div>

                {index < DAG_STAGES.length - 1 && (
                  <div className='flex items-center justify-center py-1 text-muted-foreground lg:px-1 lg:py-0'>
                    <ArrowRight className='h-4 w-4 rotate-90 lg:rotate-0' />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
