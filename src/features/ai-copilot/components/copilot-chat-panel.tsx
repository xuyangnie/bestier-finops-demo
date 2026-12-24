import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  DEFAULT_FX_RATE,
  DEFAULT_PERIOD,
  PROMPT_CHIPS,
  ROLE_PROFILES,
} from '../data'
import type { ChatMessage, RoleKey } from '../types'

interface CopilotChatPanelProps {
  role: RoleKey
  messages: ChatMessage[]
  isThinking: boolean
  onAskQuestion: (question: string, promptId?: string) => void
  onResetChat: () => void
}

function getToneTextClass(
  tone?: 'neutral' | 'positive' | 'negative' | 'warning'
) {
  if (tone === 'positive') return 'text-emerald-600 dark:text-emerald-400'
  if (tone === 'negative') return 'text-rose-600 dark:text-rose-400'
  if (tone === 'warning') return 'text-amber-600 dark:text-amber-400'
  return 'text-foreground'
}

function MessageAuditCollapsible({ message }: { message: ChatMessage }) {
  const [open, setOpen] = useState(false)
  const prov = message.provenance
  if (!prov) return null

  const handleCopySql = () => {
    void navigator.clipboard?.writeText(prov.auditSql)
    toast.success('已复制受控视图查询 SQL 摘要')
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} className='mt-3'>
      <div className='flex flex-wrap items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-2'>
        <span className='flex items-center gap-1 text-[11px] font-medium text-muted-foreground'>
          <Database className='h-3 w-3 text-primary' />
          数据溯源：
        </span>
        {prov.views.map((view) => (
          <Badge
            key={view}
            variant='secondary'
            className='font-mono text-[11px] font-normal'
          >
            {view}
          </Badge>
        ))}
        <Badge variant='outline' className='tabular-nums text-[11px] font-normal'>
          账期 {prov.period}
        </Badge>
        <Badge
          variant='outline'
          className={
            prov.guardTriggered
              ? 'border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-400'
              : 'border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-400'
          }
        >
          <ShieldCheck className='mr-1 h-3 w-3' />
          {prov.securityStatus}
        </Badge>

        <CollapsibleTrigger asChild>
          <Button
            variant='ghost'
            size='sm'
            className='ms-auto h-6 gap-1 px-2 text-[11px] text-muted-foreground'
          >
            查询审计
            {open ? (
              <ChevronUp className='h-3 w-3' />
            ) : (
              <ChevronDown className='h-3 w-3' />
            )}
          </Button>
        </CollapsibleTrigger>
      </div>

      <CollapsibleContent className='mt-2 rounded-md border bg-muted/30 p-3 text-xs'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <span className='font-medium text-foreground'>
            受控只读查询审计（{ROLE_PROFILES[prov.roleUsed].label}视角 ·{' '}
            <span className='tabular-nums'>{prov.latencyMs} ms</span>）
          </span>
          <Button
            variant='ghost'
            size='sm'
            className='h-6 gap-1 px-2 text-[11px]'
            onClick={handleCopySql}
          >
            <Copy className='h-3 w-3' />
            复制 SQL
          </Button>
        </div>
        <pre className='mt-2 overflow-x-auto rounded bg-background p-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground'>
          {prov.auditSql}
        </pre>
        <div className='mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground'>
          <span>汇率口径：{prov.fxRate}</span>
          <span>·</span>
          <span>已脱敏字段：</span>
          {prov.maskedFields.map((field) => (
            <code
              key={field}
              className='rounded bg-background px-1.5 py-0.5 font-mono text-[10px]'
            >
              {field}
            </code>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function CopilotChatPanel({
  role,
  messages,
  isThinking,
  onAskQuestion,
  onResetChat,
}: CopilotChatPanelProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking])

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed || isThinking) return
    setInput('')
    onAskQuestion(trimmed)
  }

  return (
    <Card className='flex h-full min-h-[680px] flex-col'>
      {/* 顶部会话状态栏 */}
      <CardHeader className='pb-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div>
            <CardTitle className='flex items-center gap-2 text-base'>
              <Sparkles className='h-4 w-4 text-primary' />
              AI 财务归因问答窗口
            </CardTitle>
            <CardDescription className='mt-1'>
              默认绑定账期 <span className='tabular-nums font-medium'>{DEFAULT_PERIOD}</span> · 统一记账汇率{' '}
              <span className='tabular-nums font-medium'>{DEFAULT_FX_RATE}</span> · 当前视角：
              <span className='font-medium text-foreground'>{ROLE_PROFILES[role].label}</span>
            </CardDescription>
          </div>
          <Button
            variant='outline'
            size='sm'
            className='h-8 gap-1.5 text-xs'
            onClick={onResetChat}
            disabled={isThinking}
          >
            <RotateCcw className='h-3.5 w-3.5' />
            重置对话
          </Button>
        </div>
      </CardHeader>

      <Separator />

      {/* 4 个一键提问 Prompt Chips */}
      <div className='border-b bg-muted/20 px-4 py-3'>
        <div className='mb-2 flex items-center justify-between'>
          <span className='text-xs font-medium text-muted-foreground'>
            典型经营归因场景（点击一键提问）
          </span>
          <span className='text-[11px] text-muted-foreground'>
            强制绑定受控 ADS 视图
          </span>
        </div>
        <div className='grid gap-2 sm:grid-cols-2'>
          {PROMPT_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type='button'
              disabled={isThinking}
              onClick={() => onAskQuestion(chip.question, chip.id)}
              className='group flex flex-col items-start rounded-lg border bg-card p-2.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/50 disabled:cursor-not-allowed disabled:opacity-60'
            >
              <div className='flex w-full items-center justify-between gap-2'>
                <Badge variant='secondary' className='px-1.5 py-0 text-[10px]'>
                  {chip.tag}
                </Badge>
                <span className='truncate font-mono text-[10px] text-muted-foreground'>
                  {chip.views[0]}
                </span>
              </div>
              <p className='mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover:text-primary'>
                {chip.question}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 对话消息流 */}
      <CardContent className='flex flex-1 flex-col p-0'>
        <ScrollArea className='h-[430px] flex-1 px-4 py-4'>
          <div className='space-y-5'>
            {messages.map((msg) => {
              const isUser = msg.sender === 'user'

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                      isUser
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-primary'
                    }`}
                  >
                    {isUser ? (
                      <User className='h-4 w-4' />
                    ) : (
                      <Bot className='h-4 w-4' />
                    )}
                  </div>

                  <div
                    className={`max-w-[90%] space-y-2.5 ${
                      isUser ? 'items-end text-right' : 'flex-1'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 text-[11px] text-muted-foreground ${
                        isUser ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <span className='font-medium text-foreground'>
                        {isUser
                          ? `${ROLE_PROFILES[role].label}（你）`
                          : 'Bestier FinOps Copilot'}
                      </span>
                      <span className='tabular-nums'>{msg.timestamp}</span>
                    </div>

                    <div
                      className={`rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card text-card-foreground'
                      }`}
                    >
                      <p className='whitespace-pre-wrap'>{msg.text}</p>

                      {msg.guardAlert && (
                        <Alert
                          className={`mt-3 ${
                            msg.guardAlert.tone === 'warning'
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                              : 'border-primary/30 bg-muted/50'
                          }`}
                        >
                          <AlertTriangle className='h-4 w-4 text-amber-600 dark:text-amber-400' />
                          <AlertTitle className='text-xs font-semibold'>
                            {msg.guardAlert.title}
                          </AlertTitle>
                          <AlertDescription className='text-xs'>
                            {msg.guardAlert.description}
                          </AlertDescription>
                        </Alert>
                      )}

                      {msg.metrics && msg.metrics.length > 0 && (
                        <div className='mt-3 grid gap-2 sm:grid-cols-3'>
                          {msg.metrics.map((metric) => (
                            <div
                              key={metric.label}
                              className='rounded-lg border bg-muted/30 px-3 py-2'
                            >
                              <p className='text-[11px] text-muted-foreground'>
                                {metric.label}
                              </p>
                              <p
                                className={`mt-0.5 tabular-nums text-base font-semibold ${getToneTextClass(metric.tone)}`}
                              >
                                {metric.value}
                              </p>
                              {metric.delta && (
                                <p className='mt-0.5 tabular-nums text-[11px] text-muted-foreground'>
                                  {metric.delta}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.table && (
                        <div className='mt-3 overflow-hidden rounded-lg border'>
                          <div className='border-b bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground'>
                            {msg.table.title}
                          </div>
                          <div className='overflow-x-auto'>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  {msg.table.columns.map((col) => (
                                    <TableHead
                                      key={col.key}
                                      className={`h-8 text-xs ${
                                        col.align === 'right'
                                          ? 'text-right'
                                          : 'text-left'
                                      }`}
                                    >
                                      {col.label}
                                    </TableHead>
                                  ))}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {msg.table.rows.map((row, idx) => (
                                  <TableRow
                                    key={idx}
                                    className={
                                      row.highlight ? 'bg-muted/40 font-medium' : ''
                                    }
                                  >
                                    {msg.table?.columns.map((col) => (
                                      <TableCell
                                        key={col.key}
                                        className={`py-2 text-xs ${
                                          col.align === 'right'
                                            ? `tabular-nums text-right font-medium ${getToneTextClass(row.tone)}`
                                            : 'text-left'
                                        }`}
                                      >
                                        {row.cells[col.key]}
                                      </TableCell>
                                    ))}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          {msg.table.footnote && (
                            <div className='border-t bg-muted/20 px-3 py-1.5 text-[11px] text-muted-foreground'>
                              {msg.table.footnote}
                            </div>
                          )}
                        </div>
                      )}

                      {msg.bullets && msg.bullets.length > 0 && (
                        <ul className='mt-3 space-y-1.5 text-xs text-muted-foreground'>
                          {msg.bullets.map((bullet) => (
                            <li key={bullet} className='flex items-start gap-2'>
                              <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70' />
                              <span className='leading-relaxed'>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {!isUser && <MessageAuditCollapsible message={msg} />}
                    </div>
                  </div>
                </div>
              )
            })}

            {isThinking && (
              <div className='flex gap-3'>
                <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-muted text-primary'>
                  <Bot className='h-4 w-4' />
                </div>
                <div className='flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground'>
                  <Loader2 className='h-3.5 w-3.5 animate-spin text-primary' />
                  正在检索受控只读 ADS 视图并校验「{ROLE_PROFILES[role].label}」脱敏规则...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <Separator />

        {/* 底部自定义提问输入区 */}
        <div className='p-4'>
          <div className='flex flex-col gap-2 sm:flex-row sm:items-end'>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              placeholder='输入财务归因问题，如“分析 BS-DESK-001 拆箱尾程成本”或“查询 AMZ-202601-8801 跨月退款”（Enter 发送，Shift+Enter 换行）'
              className='min-h-[56px] resize-none text-sm'
              disabled={isThinking}
            />
            <Button
              onClick={handleSubmit}
              disabled={!input.trim() || isThinking}
              className='h-10 shrink-0 gap-1.5 px-4 sm:self-end'
            >
              <Send className='h-4 w-4' />
              发送提问
            </Button>
          </div>
          <p className='mt-2 text-[11px] text-muted-foreground'>
            所有回答均由受控只读 ADS 视图驱动，严禁模型越权访问客户 PII 与工厂原始采购底价。
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
