import { type ReactNode, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  FileCheck2,
  GitBranch,
  GitCompareArrows,
  Info,
  Layers,
  MinusCircle,
  Network,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  getMetricSpecById,
  type MetricApprovalStatus,
  type MetricSpecItem,
} from '../data/governance-data'

export function getApprovalStatusBadgeClass(status: MetricApprovalStatus): string {
  if (status === '已生效') {
    return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
  }
  if (status === '待确认') {
    return 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
  }
  return 'border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-300'
}

export interface MetricDetailSheetProps {
  metric: MetricSpecItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  contextNote?: string
  currentValueDisplay?: string
  hideDictionaryLink?: boolean
  defaultOpenRevision?: boolean
  extraSections?: ReactNode
}

export function MetricDetailSheet({
  metric,
  open,
  onOpenChange,
  contextNote,
  currentValueDisplay,
  hideDictionaryLink = false,
  defaultOpenRevision = false,
  extraSections,
}: MetricDetailSheetProps) {
  const navigate = useNavigate()
  const [activePerspectiveId, setActivePerspectiveId] = useState<string>('')
  const [openSources, setOpenSources] = useState(false)
  const [openRules, setOpenRules] = useState(false)
  const [openMeta, setOpenMeta] = useState(false)
  const [openSignOffs, setOpenSignOffs] = useState(false)
  const [openRevision, setOpenRevision] = useState(defaultOpenRevision)

  useEffect(() => {
    if (metric) {
      setActivePerspectiveId(metric.perspectives[0]?.id ?? '')
      setOpenSources(false)
      setOpenRules(false)
      setOpenMeta(false)
      setOpenSignOffs(false)
      setOpenRevision(defaultOpenRevision)
    }
  }, [metric?.metricId, open, defaultOpenRevision])

  if (!metric) return null

  const activePerspective =
    metric.perspectives.find((p) => p.id === activePerspectiveId) ??
    metric.perspectives[0]

  const goToLineage = () => {
    onOpenChange(false)
    navigate({ to: '/data-governance/lineage' })
  }

  const goToRelations = () => {
    onOpenChange(false)
    navigate({ to: '/data-governance/relations' as '/data-governance/lineage' })
  }

  const goToDictionary = () => {
    onOpenChange(false)
    navigate({
      to: '/data-governance/metrics',
      search: { metricId: metric.metricId } as Record<string, string>,
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        {/* 头部 */}
        <SheetHeader className='border-b bg-muted/20 px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant='outline' className='font-mono text-[11px]'>
              {metric.metricId}
            </Badge>
            <Badge variant='secondary' className='font-mono text-[11px]'>
              {metric.code}
            </Badge>
            <Badge className='font-mono text-[11px]'>{metric.version}</Badge>
            <Badge
              variant='outline'
              className={cn(
                'text-[11px]',
                getApprovalStatusBadgeClass(metric.approvalStatus)
              )}
            >
              {metric.approvalStatus}
            </Badge>
            {metric.isManagementCaliber && (
              <Badge
                variant='outline'
                className='border-blue-500/30 bg-blue-500/10 text-[11px] text-blue-700 dark:text-blue-300'
              >
                经营分析口径 · 不替代法定会计政策
              </Badge>
            )}
          </div>
          <SheetTitle className='mt-1 text-lg'>{metric.name}</SheetTitle>
          <SheetDescription className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs'>
            <span>业务域：{metric.domain}</span>
            <span>·</span>
            <span>单位：{metric.unit}</span>
            <span>·</span>
            <span>生效账期：{metric.effectiveMonth}</span>
            {metric.aliases.length > 0 && (
              <>
                <span>·</span>
                <span>别名：{metric.aliases.join(' / ')}</span>
              </>
            )}
          </SheetDescription>
        </SheetHeader>

        {/* 主内容区 */}
        <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
          {/* 当前页面上下文区（与静态算例严格分区） */}
          {(contextNote || currentValueDisplay) && (
            <div className='rounded-lg border border-primary/30 bg-primary/5 p-3.5 text-xs'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <span className='inline-flex items-center gap-1.5 font-semibold text-primary'>
                  <Layers className='h-3.5 w-3.5' />
                  当前页面筛选实际值（与下方静态算例分区）
                </span>
                {currentValueDisplay && (
                  <span className='font-mono text-sm font-bold text-foreground tabular-nums'>
                    {currentValueDisplay}
                  </span>
                )}
              </div>
              {contextNote && (
                <p className='mt-1.5 leading-relaxed text-muted-foreground'>
                  {contextNote}
                </p>
              )}
            </div>
          )}

          {/* 首屏 1：定义 */}
          <section className='space-y-2'>
            <h3 className='text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              1. 指标定义
            </h3>
            <p className='text-sm leading-relaxed font-medium text-foreground'>
              {metric.shortDefinition}
            </p>
            <p className='text-xs leading-relaxed text-muted-foreground'>
              {metric.businessRule}
            </p>
          </section>

          {/* 首屏 2：公式 */}
          <section className='space-y-2'>
            <h3 className='text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              2. 计算公式
            </h3>
            <div className='rounded-lg border bg-muted/50 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-foreground'>
              {metric.formula}
            </div>
            <div className='grid gap-2 text-xs sm:grid-cols-3'>
              <div className='rounded-md border bg-card px-3 py-2'>
                <div className='text-[11px] text-muted-foreground'>统计粒度</div>
                <div className='mt-0.5 font-medium text-foreground'>
                  {metric.grain}
                </div>
              </div>
              <div className='rounded-md border bg-card px-3 py-2'>
                <div className='text-[11px] text-muted-foreground'>时间字段与时区</div>
                <div className='mt-0.5 font-medium text-foreground'>
                  {metric.timeFieldAndTimezone}
                </div>
              </div>
              <div className='rounded-md border bg-card px-3 py-2'>
                <div className='text-[11px] text-muted-foreground'>适用渠道模式</div>
                <div className='mt-1 flex flex-wrap gap-1'>
                  {metric.channels.map((ch) => (
                    <Badge
                      key={ch}
                      variant='secondary'
                      className='h-5 px-1.5 text-[11px] font-normal'
                    >
                      {ch}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 首屏 3：当前生效口径摘要 */}
          <section className='space-y-2'>
            <h3 className='text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              3. 当前生效口径
            </h3>
            <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-2.5 text-xs'>
              <div className='flex items-center gap-2'>
                <ShieldCheck className='h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400' />
                <span>
                  生效版本 <strong className='font-mono'>{metric.version}</strong> · 生效账期{' '}
                  <strong className='font-mono'>{metric.effectiveMonth}</strong> · 责任人{' '}
                  <strong>{metric.owner}</strong>
                </span>
              </div>
              <span className='text-[11px] text-muted-foreground'>
                最近验收：{metric.lastVerifiedDate}
              </span>
            </div>
            {metric.currencyRule && (
              <p className='text-xs text-muted-foreground'>
                <strong className='text-foreground'>币种与汇率说明：</strong>
                {metric.currencyRule}
              </p>
            )}
          </section>

          {/* 首屏 4：计算例子（可切换视角，与当前筛选实际值严格分区） */}
          <section className='space-y-2.5'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <h3 className='text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
                4. 计算例子（静态算例 · 非当前筛选结果）
              </h3>
              <Badge variant='outline' className='text-[11px] font-normal'>
                支持切换视角与边界样例
              </Badge>
            </div>

            {metric.perspectives.length > 1 && (
              <div className='flex flex-wrap gap-1.5'>
                {metric.perspectives.map((p) => (
                  <Button
                    key={p.id}
                    type='button'
                    size='sm'
                    variant={
                      activePerspective?.id === p.id ? 'default' : 'outline'
                    }
                    className='h-7 px-2.5 text-xs'
                    onClick={() => setActivePerspectiveId(p.id)}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
            )}

            {activePerspective && (
              <div className='space-y-2 rounded-lg border bg-card p-3.5 text-xs'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <span className='font-semibold text-foreground'>
                    {activePerspective.label}
                  </span>
                  <Badge variant='secondary' className='font-mono text-[11px]'>
                    例单：{activePerspective.caseRef}
                  </Badge>
                </div>
                <div className='rounded bg-muted/60 px-3 py-2 font-mono text-xs text-foreground'>
                  {activePerspective.expression}
                </div>
                <div className='flex flex-wrap items-center justify-between gap-2 pt-0.5'>
                  <span className='text-muted-foreground'>算例输出：</span>
                  <span className='font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400'>
                    {activePerspective.result}
                  </span>
                </div>
                <p className='border-t pt-2 leading-relaxed text-muted-foreground'>
                  {activePerspective.note}
                </p>
              </div>
            )}
          </section>

          {/* 字典页注入的审批流转与改版对比区域 */}
          {extraSections}

          <Separator />

          {/* 可折叠详情区 */}
          <div className='space-y-2.5'>
            <div className='text-xs font-semibold text-muted-foreground'>
              按需展开追溯（来源、除外情形、版本与三方签字）
            </div>

            {/* 折叠 1：数据来源 */}
            <Collapsible open={openSources} onOpenChange={setOpenSources}>
              <div className='rounded-lg border'>
                <CollapsibleTrigger asChild>
                  <button
                    type='button'
                    className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold hover:bg-muted/40'
                  >
                    <span className='inline-flex items-center gap-2'>
                      <Database className='h-3.5 w-3.5 text-primary' />
                      数据来源表与字段（{metric.sourceFields.length} 项）
                    </span>
                    {openSources ? (
                      <ChevronDown className='h-4 w-4 text-muted-foreground' />
                    ) : (
                      <ChevronRight className='h-4 w-4 text-muted-foreground' />
                    )}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className='space-y-2.5 border-t px-4 py-3 text-xs'>
                  <div className='space-y-2'>
                    {metric.sourceFields.map((sf, idx) => (
                      <div
                        key={`${sf.table}-${sf.field}-${idx}`}
                        className='flex flex-col gap-0.5 rounded bg-muted/40 px-3 py-2 sm:flex-row sm:items-center sm:justify-between'
                      >
                        <code className='font-mono text-[11px] font-semibold text-foreground'>
                          {sf.table}.{sf.field}
                        </code>
                        <span className='text-muted-foreground'>
                          {sf.description}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className='flex justify-end'>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='h-7 gap-1.5 text-xs'
                      onClick={goToLineage}
                    >
                      <GitBranch className='h-3.5 w-3.5' />
                      看数据来源（跳数仓血缘）
                      <ArrowUpRight className='h-3 w-3' />
                    </Button>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* 折叠 2：包含、除外情形与空值舍入规则 */}
            <Collapsible open={openRules} onOpenChange={setOpenRules}>
              <div className='rounded-lg border'>
                <CollapsibleTrigger asChild>
                  <button
                    type='button'
                    className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold hover:bg-muted/40'
                  >
                    <span className='inline-flex items-center gap-2'>
                      <AlertCircle className='h-3.5 w-3.5 text-primary' />
                      包含项、除外情形与空值 / 舍入规则
                    </span>
                    {openRules ? (
                      <ChevronDown className='h-4 w-4 text-muted-foreground' />
                    ) : (
                      <ChevronRight className='h-4 w-4 text-muted-foreground' />
                    )}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className='space-y-3 border-t px-4 py-3 text-xs'>
                  <div className='grid gap-3 sm:grid-cols-2'>
                    <div className='space-y-1.5'>
                      <div className='font-semibold text-emerald-700 dark:text-emerald-400'>
                        包含范围
                      </div>
                      <ul className='list-disc space-y-1 ps-4 text-muted-foreground'>
                        {metric.includes.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className='space-y-1.5'>
                      <div className='font-semibold text-rose-700 dark:text-rose-400'>
                        除外情形（严禁计入）
                      </div>
                      <ul className='list-disc space-y-1 ps-4 text-muted-foreground'>
                        {metric.excludes.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className='rounded bg-muted/40 px-3 py-2 text-muted-foreground'>
                    <strong className='text-foreground'>
                      空值、分母为零与舍入规则：
                    </strong>
                    {metric.nullZeroRoundingRule}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* 折叠 3：版本、责任人与使用页面 */}
            <Collapsible open={openMeta} onOpenChange={setOpenMeta}>
              <div className='rounded-lg border'>
                <CollapsibleTrigger asChild>
                  <button
                    type='button'
                    className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold hover:bg-muted/40'
                  >
                    <span className='inline-flex items-center gap-2'>
                      <FileCheck2 className='h-3.5 w-3.5 text-primary' />
                      版本变更、责任人与使用页面清单
                    </span>
                    {openMeta ? (
                      <ChevronDown className='h-4 w-4 text-muted-foreground' />
                    ) : (
                      <ChevronRight className='h-4 w-4 text-muted-foreground' />
                    )}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className='space-y-2.5 border-t px-4 py-3 text-xs'>
                  <div>
                    <span className='font-semibold text-foreground'>
                      {metric.version} 变更说明：
                    </span>
                    <span className='text-muted-foreground'>
                      {metric.changeLog}
                    </span>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='font-semibold text-foreground'>
                      已挂载页面：
                    </span>
                    {metric.usedPages.map((p) => (
                      <Button
                        key={p.route + p.label}
                        type='button'
                        size='sm'
                        variant='secondary'
                        className='h-6 gap-1 px-2 text-[11px]'
                        onClick={() => {
                          onOpenChange(false)
                          navigate({ to: p.route as '/' })
                        }}
                      >
                        {p.label}
                        <ArrowUpRight className='h-3 w-3' />
                      </Button>
                    ))}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* 折叠 4：三方确认签字（模拟） */}
            <Collapsible open={openSignOffs} onOpenChange={setOpenSignOffs}>
              <div className='rounded-lg border'>
                <CollapsibleTrigger asChild>
                  <button
                    type='button'
                    className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold hover:bg-muted/40'
                  >
                    <span className='inline-flex items-center gap-2'>
                      <Users className='h-3.5 w-3.5 text-primary' />
                      三方确认签字（运营 / 供应链 / 财务 · 模拟）
                    </span>
                    {openSignOffs ? (
                      <ChevronDown className='h-4 w-4 text-muted-foreground' />
                    ) : (
                      <ChevronRight className='h-4 w-4 text-muted-foreground' />
                    )}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className='space-y-2 border-t px-4 py-3 text-xs'>
                  {metric.signOffs.map((s) => (
                    <div
                      key={s.department}
                      className='flex flex-col gap-1 rounded-md border bg-muted/20 p-2.5'
                    >
                      <div className='flex items-center justify-between gap-2'>
                        <span className='font-medium text-foreground'>
                          {s.department} · {s.owner}
                        </span>
                        <Badge
                          variant='outline'
                          className={cn(
                            'gap-1 text-[11px]',
                            s.status === '已签字'
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : s.status === '不适用'
                                ? 'border-muted-foreground/30 text-muted-foreground'
                                : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          )}
                        >
                          {s.status === '已签字' ? (
                            <CheckCircle2 className='h-3 w-3' />
                          ) : s.status === '不适用' ? (
                            <MinusCircle className='h-3 w-3' />
                          ) : (
                            <Clock className='h-3 w-3' />
                          )}
                          {s.status}
                          {s.signedAt ? ` (${s.signedAt})` : ''}
                        </Badge>
                      </div>
                      {s.comment && (
                        <p className='text-[11px] leading-relaxed text-muted-foreground'>
                          意见：{s.comment}
                        </p>
                      )}
                    </div>
                  ))}
                  <p className='text-[11px] text-muted-foreground'>
                    注：以上角色确认与签字记录为系统演示模拟数据，未通过审批的草稿不会替换已生效指标值。
                  </p>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* 折叠 5：改版对比（如有历史版本差异） */}
            {metric.revisionDiff && (
              <Collapsible open={openRevision} onOpenChange={setOpenRevision}>
                <div className='rounded-lg border'>
                  <CollapsibleTrigger asChild>
                    <button
                      type='button'
                      className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold hover:bg-muted/40'
                    >
                      <span className='inline-flex items-center gap-2'>
                        <GitCompareArrows className='h-3.5 w-3.5 text-primary' />
                        改版对比（{metric.revisionDiff.previousVersion} →{' '}
                        {metric.revisionDiff.newVersion}）
                      </span>
                      {openRevision ? (
                        <ChevronDown className='h-4 w-4 text-muted-foreground' />
                      ) : (
                        <ChevronRight className='h-4 w-4 text-muted-foreground' />
                      )}
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className='space-y-2.5 border-t px-4 py-3 text-xs'>
                    <div className='grid gap-3 sm:grid-cols-2'>
                      <div className='space-y-1.5 rounded-md border bg-muted/30 p-3'>
                        <Badge variant='outline' className='font-mono text-[11px]'>
                          旧口径 {metric.revisionDiff.previousVersion}
                        </Badge>
                        <div className='font-mono text-[11px] text-muted-foreground'>
                          {metric.revisionDiff.previousFormula}
                        </div>
                        <div className='border-t pt-1.5 text-[11px]'>
                          <span className='font-semibold text-foreground'>
                            同算例旧结果：
                          </span>
                          <span className='text-muted-foreground'>
                            {metric.revisionDiff.previousExampleResult}
                          </span>
                        </div>
                      </div>
                      <div className='space-y-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3'>
                        <Badge className='font-mono text-[11px]'>
                          新口径 {metric.revisionDiff.newVersion}
                        </Badge>
                        <div className='font-mono text-[11px] text-foreground'>
                          {metric.revisionDiff.newFormula}
                        </div>
                        <div className='border-t pt-1.5 text-[11px]'>
                          <span className='font-semibold text-foreground'>
                            同算例新结果：
                          </span>
                          <span className='font-medium text-emerald-700 dark:text-emerald-400'>
                            {metric.revisionDiff.newExampleResult}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className='text-[11px] text-muted-foreground'>
                      <strong className='text-foreground'>差异说明：</strong>
                      {metric.revisionDiff.diffSummary}
                    </p>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            )}
          </div>
        </div>

        {/* 底部操作栏 */}
        <SheetFooter className='flex flex-row flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-6 py-3.5'>
          <div className='flex flex-wrap items-center gap-2'>
            {!hideDictionaryLink && (
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-8 gap-1.5 text-xs'
                onClick={goToDictionary}
              >
                <BookOpen className='h-3.5 w-3.5' />
                在指标口径字典中查看
              </Button>
            )}
            <Button
              type='button'
              size='sm'
              variant='outline'
              className='h-8 gap-1.5 text-xs'
              onClick={goToRelations}
            >
              <Network className='h-3.5 w-3.5' />
              查看例单关系图
            </Button>
          </div>
          <Button
            type='button'
            size='sm'
            variant='secondary'
            className='h-8 text-xs'
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

export interface MetricInfoBadgeProps {
  metricId: string
  contextNote?: string
  currentValueDisplay?: string
  className?: string
}

export function MetricInfoBadge({
  metricId,
  contextNote,
  currentValueDisplay,
  className,
}: MetricInfoBadgeProps) {
  const [open, setOpen] = useState(false)
  const metric = getMetricSpecById(metricId)

  if (!metric) {
    return (
      <TooltipProvider delayDuration={180}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type='button'
              aria-label={`指标 ${metricId} 待业务确认`}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'inline-flex h-4 w-4 items-center justify-center rounded-full text-amber-600 transition-colors hover:text-amber-700',
                className
              )}
            >
              <Info className='h-3.5 w-3.5' />
            </button>
          </TooltipTrigger>
          <TooltipContent side='top' className='max-w-xs text-xs'>
            指标 {metricId} 尚未在口径字典中定义（待业务确认）
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return (
    <>
      <TooltipProvider delayDuration={180}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type='button'
              aria-label={`查看「${metric.name}」口径定义与计算例子`}
              onClick={(e) => {
                e.stopPropagation()
                setOpen(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation()
                }
              }}
              className={cn(
                'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
                className
              )}
            >
              <Info className='h-3.5 w-3.5' />
            </button>
          </TooltipTrigger>
          <TooltipContent side='top' className='max-w-xs space-y-1 text-xs'>
            <div className='font-semibold'>
              {metric.name}（{metric.version}）
            </div>
            <p className='leading-relaxed opacity-90'>{metric.shortDefinition}</p>
            <div className='text-[10px] opacity-75'>点击查看完整公式与计算例子</div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <MetricDetailSheet
        metric={metric}
        open={open}
        onOpenChange={setOpen}
        contextNote={contextNote}
        currentValueDisplay={currentValueDisplay}
      />
    </>
  )
}
