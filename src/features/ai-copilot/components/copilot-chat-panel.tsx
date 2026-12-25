import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  Bot,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Loader2,
  Sparkles,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { PROMPT_CHIPS, ROLE_PROFILES } from '../data'
import type { ChatMessage, RoleKey } from '../types'

interface CopilotChatPanelProps {
  role: RoleKey
  messages: ChatMessage[]
  isThinking: boolean
  onAskQuestion: (question: string, promptId?: string) => void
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
      <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground'>
        <span className='inline-flex items-center gap-1 font-medium text-foreground/80'>
          <Database className='h-3 w-3 text-muted-foreground' />
          溯源
        </span>
        <span className='font-mono text-[11px] text-muted-foreground'>
          {prov.views.join(' · ')}
        </span>
        <span className='text-border'>|</span>
        <span className='tabular-nums'>账期 {prov.period}</span>
        <span className='text-border'>|</span>
        <span className='inline-flex items-center gap-1.5 text-foreground/80'>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              prov.guardTriggered ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
          />
          {prov.securityStatus}
        </span>

        <CollapsibleTrigger asChild>
          <Button
            variant='ghost'
            size='sm'
            className='ms-auto h-6 gap-1 px-1.5 text-[11px] text-muted-foreground hover:text-foreground'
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

      <CollapsibleContent className='mt-2 rounded-lg border bg-muted/25 p-3 text-xs'>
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
        <pre className='mt-2 overflow-x-auto rounded-md border bg-background p-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground'>
          {prov.auditSql}
        </pre>
        <div className='mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground'>
          <span className='tabular-nums'>汇率口径：{prov.fxRate}</span>
          <span>·</span>
          <span>已脱敏字段：</span>
          {prov.maskedFields.map((field) => (
            <code
              key={field}
              className='rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]'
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
}: CopilotChatPanelProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const isEmpty = messages.length === 0 && !isThinking

  useEffect(() => {
    if (messages.length > 0 || isThinking) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isThinking])

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed || isThinking) return
    setInput('')
    onAskQuestion(trimmed)
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>
      {/* 中部独立滚动对话区 */}
      <div className='min-h-0 flex-1 overflow-y-auto'>
        {isEmpty ? (
          <div className='mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6'>
            <div className='flex h-10 w-10 items-center justify-center rounded-full border bg-muted/50 text-foreground'>
              <Sparkles className='h-4 w-4' />
            </div>
            <h2 className='mt-4 text-center text-lg font-semibold tracking-tight text-foreground'>
              有什么经营或财务问题需要分析？
            </h2>
            <p className='mt-1.5 text-center text-sm text-muted-foreground'>
              支持毛利归因、模式对比、异常巡检与结算凭证摘要，所有回答均基于统一口径自动溯源。
            </p>

            {/* 4 张极简中性推荐提问卡：隐藏 ads_* 技术表名与彩色徽章 */}
            <div className='mt-7 grid w-full gap-2.5 sm:grid-cols-2'>
              {PROMPT_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type='button'
                  disabled={isThinking}
                  onClick={() => onAskQuestion(chip.question, chip.id)}
                  className='group flex items-start justify-between gap-3 rounded-xl border bg-background px-4 py-3 text-left transition-colors hover:border-foreground/20 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-60'
                >
                  <p className='line-clamp-2 text-sm leading-snug text-foreground'>
                    {chip.question}
                  </p>
                  <ArrowUpRight className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground' />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className='mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6'>
            {messages.map((msg) => {
              const isUser = msg.sender === 'user'

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      isUser
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'bg-muted/60 text-foreground'
                    }`}
                  >
                    {isUser ? (
                      <User className='h-3.5 w-3.5' />
                    ) : (
                      <Bot className='h-3.5 w-3.5' />
                    )}
                  </div>

                  <div
                    className={`min-w-0 space-y-1.5 ${
                      isUser ? 'max-w-[82%] items-end text-right' : 'flex-1'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 text-[11px] text-muted-foreground ${
                        isUser ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <span className='font-medium text-foreground/80'>
                        {isUser
                          ? `${ROLE_PROFILES[role].label}（你）`
                          : 'Bestier FinOps Copilot'}
                      </span>
                      <span className='tabular-nums'>{msg.timestamp}</span>
                    </div>

                    <div
                      className={`rounded-xl text-sm leading-relaxed ${
                        isUser
                          ? 'bg-primary px-3.5 py-2.5 text-primary-foreground'
                          : 'border bg-background px-4 py-3.5 text-foreground'
                      }`}
                    >
                      <p className='whitespace-pre-wrap'>{msg.text}</p>

                      {msg.guardAlert && (
                        <Alert
                          className={`mt-3 ${
                            msg.guardAlert.tone === 'warning'
                              ? 'border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200'
                              : 'border-border bg-muted/40'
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
                              className='rounded-lg border bg-muted/25 px-3 py-2'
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
                                <p className='mt-0.5 truncate tabular-nums text-[11px] text-muted-foreground'>
                                  {metric.delta}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.table && (
                        <div className='mt-3 overflow-hidden rounded-lg border'>
                          <div className='border-b bg-muted/30 px-3 py-1.5 text-xs font-medium text-foreground'>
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
                                      row.highlight
                                        ? 'bg-muted/35 font-medium'
                                        : ''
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
                            <div className='border-t bg-muted/15 px-3 py-1.5 text-[11px] text-muted-foreground'>
                              {msg.table.footnote}
                            </div>
                          )}
                        </div>
                      )}

                      {msg.bullets && msg.bullets.length > 0 && (
                        <ul className='mt-3 space-y-1.5 text-xs text-muted-foreground'>
                          {msg.bullets.map((bullet) => (
                            <li key={bullet} className='flex items-start gap-2'>
                              <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/40' />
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
                <div className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-muted/60 text-foreground'>
                  <Bot className='h-3.5 w-3.5' />
                </div>
                <div className='flex items-center gap-2 rounded-xl border bg-background px-3.5 py-2.5 text-xs text-muted-foreground'>
                  <Loader2 className='h-3.5 w-3.5 animate-spin text-foreground' />
                  正在按「{ROLE_PROFILES[role].label}」权限口径检索并校验数据...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* 底部永久吸底输入区 */}
      <div className='shrink-0 border-t bg-background px-4 py-3 sm:px-6'>
        <div className='mx-auto w-full max-w-3xl'>
          <div className='flex items-end gap-2 rounded-xl border bg-background p-2 shadow-xs transition-colors focus-within:border-foreground/30'>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground'
                  disabled={isThinking}
                  title='快捷提问'
                  aria-label='快捷提问'
                >
                  <Sparkles className='h-4 w-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='start' side='top' className='w-80'>
                <DropdownMenuLabel className='text-xs text-muted-foreground'>
                  快捷经营提问
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {PROMPT_CHIPS.map((chip) => (
                  <DropdownMenuItem
                    key={chip.id}
                    className='cursor-pointer py-2 text-xs leading-snug'
                    onSelect={() => onAskQuestion(chip.question, chip.id)}
                  >
                    {chip.question}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              rows={1}
              placeholder='输入经营或财务归因问题（Enter 发送，Shift+Enter 换行）'
              className='max-h-28 min-h-[32px] flex-1 resize-none border-0 bg-transparent px-1 py-1.5 text-sm shadow-none focus-visible:ring-0'
              disabled={isThinking}
            />

            <Button
              type='button'
              size='sm'
              onClick={handleSubmit}
              disabled={!input.trim() || isThinking}
              className='h-8 shrink-0 gap-1.5 rounded-lg px-3 text-xs'
            >
              <ArrowUp className='h-3.5 w-3.5' />
              发送
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
