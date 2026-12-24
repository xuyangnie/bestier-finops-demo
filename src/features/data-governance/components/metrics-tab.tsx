import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Search as SearchIcon,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { METRIC_SPECS, type MetricSpecItem } from '../data/governance-data'

export function MetricsTab() {
  const [metrics, setMetrics] = useState<MetricSpecItem[]>(METRIC_SPECS)
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [expandedId, setExpandedId] = useState<string>('metric_net_sales')

  const filteredMetrics = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return metrics.filter((m) => {
      const allSigned = m.signOffs.every((s) => s.status === '已签字')
      if (statusFilter === 'APPROVED' && !allSigned) return false
      if (statusFilter === 'PENDING' && allSigned) return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q) ||
        m.businessRule.toLowerCase().includes(q)
      )
    })
  }, [metrics, keyword, statusFilter])

  const handleConfirmSignOff = (metricId: string, metricName: string) => {
    const today = '2026-02-22'
    setMetrics((prev) =>
      prev.map((item) => {
        if (item.id !== metricId) return item
        return {
          ...item,
          lastVerifiedDate: today,
          signOffs: item.signOffs.map((s) =>
            s.status === '待复核'
              ? { ...s, status: '已签字', signedAt: today }
              : s
          ),
        }
      })
    )
    toast.success(`已完成「${metricName}」三方验收签字确认（v2.4）`)
  }

  return (
    <div className='flex flex-col gap-5'>
      {/* 筛选栏 */}
      <Card>
        <CardHeader className='pb-3'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <CardTitle className='text-base'>
                指标口径与业务三方验收台账（版本 v2.4）
              </CardTitle>
              <CardDescription className='text-xs'>
                沉淀经运营、供应链、财务三方签字确认的指标定义与生效账期（2026-02），杜绝跨部门口头扯皮
              </CardDescription>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              <div className='relative w-56'>
                <SearchIcon className='absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder='搜索指标名称、编号或公式...'
                  className='h-8 pl-8 text-xs'
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className='h-8 w-36 text-xs'>
                  <SelectValue placeholder='验收状态' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>全部验收状态</SelectItem>
                  <SelectItem value='APPROVED'>三方已全签</SelectItem>
                  <SelectItem value='PENDING'>待复核确认</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className='space-y-3'>
          {filteredMetrics.map((metric) => {
            const allSigned = metric.signOffs.every(
              (s) => s.status === '已签字'
            )
            const isExpanded = expandedId === metric.id

            return (
              <div
                key={metric.id}
                className={cn(
                  'rounded-lg border bg-card transition-colors',
                  isExpanded && 'border-primary/50 bg-muted/20'
                )}
              >
                <div
                  role='button'
                  tabIndex={0}
                  onClick={() =>
                    setExpandedId(isExpanded ? '' : metric.id)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setExpandedId(isExpanded ? '' : metric.id)
                    }
                  }}
                  className='flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between'
                >
                  <div className='min-w-0 flex-1 space-y-1.5'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <Badge
                        variant='outline'
                        className='font-mono text-[11px]'
                      >
                        {metric.code}
                      </Badge>
                      <span className='text-sm font-semibold'>
                        {metric.name}
                      </span>
                      <Badge className='font-mono text-[11px]'>
                        {metric.version}
                      </Badge>
                      {metric.channels.map((ch) => (
                        <Badge
                          key={ch}
                          variant='secondary'
                          className='text-[11px] font-normal'
                        >
                          {ch}
                        </Badge>
                      ))}
                    </div>

                    <div className='rounded bg-muted/60 px-2.5 py-1.5 font-mono text-xs text-foreground/90'>
                      {metric.formula}
                    </div>
                  </div>

                  {/* 三方签字状态 + 验收日期 */}
                  <div className='flex flex-wrap items-center gap-3 lg:shrink-0'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      {metric.signOffs.map((sign) => (
                        <Badge
                          key={sign.department}
                          variant='outline'
                          className={cn(
                            'gap-1 text-[11px]',
                            sign.status === '已签字'
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          )}
                        >
                          {sign.status === '已签字' ? (
                            <CheckCircle2 className='h-3 w-3' />
                          ) : (
                            <Clock className='h-3 w-3' />
                          )}
                          {sign.department}
                          {sign.status === '待复核' ? '·待复核' : ''}
                        </Badge>
                      ))}
                    </div>

                    <div className='text-right text-xs text-muted-foreground tabular-nums'>
                      <div>最近验收：{metric.lastVerifiedDate}</div>
                      <div>生效账期：{metric.effectiveMonth}</div>
                    </div>
                  </div>
                </div>

                {/* 展开详情 */}
                {isExpanded && (
                  <div className='border-t px-4 pt-3 pb-4'>
                    <div className='grid gap-4 lg:grid-cols-3'>
                      <div className='space-y-2.5 text-xs lg:col-span-2'>
                        <div>
                          <span className='font-semibold text-foreground'>
                            口径约束说明：
                          </span>
                          <span className='leading-relaxed text-muted-foreground'>
                            {metric.businessRule}
                          </span>
                        </div>
                        <div>
                          <span className='font-semibold text-foreground'>
                            单据验算示例：
                          </span>
                          <span className='leading-relaxed text-muted-foreground'>
                            {metric.sampleCase}
                          </span>
                        </div>
                        <div>
                          <span className='font-semibold text-foreground'>
                            {metric.version} 变更说明：
                          </span>
                          <span className='text-muted-foreground'>
                            {metric.changeLog}
                          </span>
                        </div>
                      </div>

                      <div className='space-y-2.5 rounded-lg border bg-background p-3'>
                        <div className='flex items-center justify-between'>
                          <span className='inline-flex items-center gap-1.5 text-xs font-semibold'>
                            <Users className='h-3.5 w-3.5 text-primary' />
                            三方业务确认明细
                          </span>
                          <Badge
                            variant='outline'
                            className={cn(
                              'text-[10px]',
                              allSigned
                                ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                : 'border-amber-500/40 text-amber-700 dark:text-amber-300'
                            )}
                          >
                            {allSigned ? '全员签字通过' : '1 项待复核'}
                          </Badge>
                        </div>

                        <Separator />

                        <div className='space-y-1.5 text-xs'>
                          {metric.signOffs.map((s) => (
                            <div
                              key={s.department}
                              className='flex items-center justify-between gap-2'
                            >
                              <span className='text-muted-foreground'>
                                <strong className='text-foreground'>
                                  {s.department}
                                </strong>{' '}
                                · {s.owner}
                              </span>
                              <span
                                className={cn(
                                  'shrink-0 font-medium tabular-nums',
                                  s.status === '已签字'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                )}
                              >
                                {s.status === '已签字'
                                  ? `✓ ${s.signedAt}`
                                  : '待复核'}
                              </span>
                            </div>
                          ))}
                        </div>

                        {!allSigned && (
                          <Button
                            size='sm'
                            className='mt-2 h-7 w-full gap-1.5 text-xs'
                            onClick={(e) => {
                              e.stopPropagation()
                              handleConfirmSignOff(metric.id, metric.name)
                            }}
                          >
                            <FileCheck2 className='h-3.5 w-3.5' />
                            记录供应链复核签字
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {filteredMetrics.length === 0 && (
            <div className='flex h-24 items-center justify-center rounded-md border text-xs text-muted-foreground'>
              未找到匹配的指标口径记录。
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
