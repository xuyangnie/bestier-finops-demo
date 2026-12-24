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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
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
        className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl'
      >
        <SheetHeader className='border-b px-6 py-4'>
          <div className='flex items-center gap-2'>
            <Badge
              variant='outline'
              className='gap-1 border-primary/30 bg-primary/10 text-primary'
            >
              <Sparkles className='h-3 w-3' />
              AI Copilot 自动 Check
            </Badge>
            {isPatched ? (
              <Badge
                variant='outline'
                className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              >
                已应用补丁并恢复
              </Badge>
            ) : (
              <Badge
                variant='outline'
                className='border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
              >
                Failed · 阻断下游 3 个节点
              </Badge>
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

        <ScrollArea className='flex-1 px-6 py-5'>
          <div className='space-y-5'>
            {/* 1. 原始报错日志片段 */}
            <section className='space-y-2'>
              <div className='flex items-center justify-between'>
                <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                  <Terminal className='h-4 w-4 text-rose-500' />
                  1. 原始报错日志片段
                </h3>
                <Badge variant='secondary' className='font-mono text-[11px]'>
                  {WAYFAIR_AI_DIAGNOSIS.fileName}
                </Badge>
              </div>
              <div className='overflow-x-auto rounded-lg border bg-zinc-950 p-3.5 text-xs leading-relaxed text-zinc-100'>
                <pre className='font-mono whitespace-pre-wrap break-all'>
                  {WAYFAIR_AI_DIAGNOSIS.rawLog}
                </pre>
              </div>
            </section>

            <Separator />

            {/* 2. AI 自动 Check 分析报告 */}
            <section className='space-y-3'>
              <div className='flex items-center justify-between'>
                <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                  <Sparkles className='h-4 w-4 text-primary' />
                  2. AI 自动 Check 分析报告
                </h3>
                <span className='text-xs text-muted-foreground'>
                  自动解析日志 + 关联业财单据
                </span>
              </div>

              <Alert className='border-rose-500/30 bg-rose-500/5'>
                <AlertCircle className='h-4 w-4 text-rose-600 dark:text-rose-400' />
                <AlertTitle className='text-sm font-semibold text-rose-700 dark:text-rose-400'>
                  根因诊断：上游 Wayfair DSV 账单新增“破损折让”字段
                </AlertTitle>
                <AlertDescription className='mt-1.5 space-y-2 text-xs leading-relaxed text-foreground/90'>
                  <p>{WAYFAIR_AI_DIAGNOSIS.rootCause}</p>
                  <div className='flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-900 dark:text-amber-300'>
                    <Link2 className='mt-0.5 h-3.5 w-3.5 shrink-0' />
                    <div>
                      <span className='font-semibold'>
                        关联异常单 {WAYFAIR_AI_DIAGNOSIS.relatedOrderNo}：
                      </span>
                      {WAYFAIR_AI_DIAGNOSIS.orderCorrelation}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>

              {/* 影响范围评估 */}
              <div className='rounded-lg border p-3.5'>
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
                    <Code2 className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                    建议的字段映射补丁预览（Schema Patch）
                  </div>
                  <Badge
                    variant='outline'
                    className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-400'
                  >
                    已通过幂等与科目校验
                  </Badge>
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
            </section>
          </div>
        </ScrollArea>

        <SheetFooter className='border-t px-6 py-4'>
          <div className='flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
              <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
              应用补丁将自动写入版本审计并触发下游恢复
            </div>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                onClick={() => onOpenChange(false)}
                disabled={isApplying}
              >
                关闭
              </Button>
              {isPatched ? (
                <Button disabled className='gap-1.5'>
                  <CheckCircle2 className='h-4 w-4' />
                  已修复并重试成功
                </Button>
              ) : (
                <Button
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
