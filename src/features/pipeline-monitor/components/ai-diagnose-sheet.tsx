import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  FileWarning,
  Link2,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { WAYFAIR_AI_DIAGNOSIS } from '../data'

interface AiDiagnoseSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isPatched: boolean
  onApplyPatchAndRetry: () => void
}

export function AiDiagnoseSheet({
  open,
  onOpenChange,
  isPatched,
  onApplyPatchAndRetry,
}: AiDiagnoseSheetProps) {
  const [isApplying, setIsApplying] = useState(false)

  const handleApply = () => {
    setIsApplying(true)
    setTimeout(() => {
      setIsApplying(false)
      onApplyPatchAndRetry()
      onOpenChange(false)
    }, 650)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
            <span className='inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-medium text-foreground'>
              <Sparkles className='h-3 w-3 text-primary' />
              AI 自动诊断
            </span>
            <span>·</span>
            {isPatched ? (
              <span className='inline-flex items-center gap-1.5 text-foreground'>
                <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                已应用补丁并恢复
              </span>
            ) : (
              <span className='inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400'>
                <span className='h-1.5 w-1.5 rounded-full bg-rose-500' />
                失败 · 阻断下游 3 个节点
              </span>
            )}
          </div>
          <SheetTitle className='mt-1 font-mono text-base'>
            {WAYFAIR_AI_DIAGNOSIS.jobName}
          </SheetTitle>
          <SheetDescription className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'>
            <span>账期：{WAYFAIR_AI_DIAGNOSIS.period}</span>
            <span>失败时间：{WAYFAIR_AI_DIAGNOSIS.failedAt}</span>
            <span className='tabular-nums'>
              重试状态：{WAYFAIR_AI_DIAGNOSIS.retryCount}
            </span>
          </SheetDescription>
        </SheetHeader>

        <Tabs
          defaultValue='analysis'
          className='flex flex-1 flex-col overflow-hidden'
        >
          <div className='border-b px-6 pt-2'>
            <TabsList className='h-9 bg-transparent p-0'>
              <TabsTrigger
                value='analysis'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                根因诊断与补丁预览
              </TabsTrigger>
              <TabsTrigger
                value='rawlog'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                原始报错日志
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value='analysis'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-5'>
              {/* 根因诊断 */}
              <div className='rounded-lg border border-l-2 border-l-rose-500 bg-card p-4'>
                <div className='flex items-center gap-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400'>
                  <AlertCircle className='h-4 w-4 shrink-0' />
                  根因诊断：上游 Wayfair DSV 账单新增“破损折让”字段
                </div>
                <p className='mt-2 text-xs leading-relaxed text-foreground/90'>
                  {WAYFAIR_AI_DIAGNOSIS.rootCause}
                </p>
                <div className='mt-3 flex items-start gap-2 rounded-md border bg-muted/40 p-2.5 text-xs text-foreground'>
                  <Link2 className='mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400' />
                  <div>
                    <span className='font-semibold'>
                      关联异常单 {WAYFAIR_AI_DIAGNOSIS.relatedOrderNo}：
                    </span>
                    {WAYFAIR_AI_DIAGNOSIS.orderCorrelation}
                  </div>
                </div>
              </div>

              {/* 影响范围评估 */}
              <div className='rounded-lg border p-4'>
                <div className='flex items-center gap-1.5 text-xs font-semibold'>
                  <FileWarning className='h-3.5 w-3.5 text-amber-600 dark:text-amber-400' />
                  影响范围评估
                </div>
                <ul className='mt-2 space-y-1.5 text-xs text-muted-foreground'>
                  {WAYFAIR_AI_DIAGNOSIS.impactScope.map((item) => (
                    <li key={item} className='flex items-start gap-2'>
                      <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500' />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 建议的字段映射补丁预览 */}
              <div className='space-y-2'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-1.5 text-xs font-semibold'>
                    <Code2 className='h-3.5 w-3.5 text-muted-foreground' />
                    建议的字段映射补丁预览（Schema Patch）
                  </div>
                  <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground'>
                    <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                    已通过幂等与科目校验
                  </span>
                </div>
                <div className='overflow-x-auto rounded-lg border bg-muted/40 p-3.5 text-xs leading-relaxed'>
                  <pre className='font-mono whitespace-pre-wrap'>
                    {WAYFAIR_AI_DIAGNOSIS.patchPreview
                      .split('\n')
                      .map((line, idx) => (
                        <div
                          key={idx}
                          className={
                            line.startsWith('+')
                              ? 'rounded bg-emerald-500/15 px-1 text-emerald-800 dark:text-emerald-300'
                              : 'px-1 text-muted-foreground'
                          }
                        >
                          {line}
                        </div>
                      ))}
                  </pre>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value='rawlog'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                  <Terminal className='h-4 w-4 text-rose-500' />
                  原始报错日志片段
                </h3>
                <span className='rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                  {WAYFAIR_AI_DIAGNOSIS.fileName}
                </span>
              </div>
              <div className='overflow-x-auto rounded-lg border bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-100'>
                <pre className='font-mono whitespace-pre-wrap break-all'>
                  {WAYFAIR_AI_DIAGNOSIS.rawLog}
                </pre>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <SheetFooter className='border-t px-6 py-3.5'>
          <div className='flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
              <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
              应用补丁将自动写入版本审计并触发下游恢复
            </div>
            <div>
              {isPatched ? (
                <Button disabled size='sm' className='gap-1.5'>
                  <CheckCircle2 className='h-4 w-4' />
                  已修复并重试成功
                </Button>
              ) : (
                <Button
                  size='sm'
                  onClick={handleApply}
                  disabled={isApplying}
                  className='gap-1.5'
                >
                  {isApplying ? (
                    <>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      正在应用补丁并重试...
                    </>
                  ) : (
                    <>
                      <Play className='h-4 w-4' />
                      应用映射补丁并一键重试 Job
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
