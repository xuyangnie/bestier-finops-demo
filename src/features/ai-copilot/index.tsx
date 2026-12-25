import { useRef, useState } from 'react'
import { Database, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { CopilotChatPanel } from './components/copilot-chat-panel'
import { DatasetGuardrailPanel } from './components/dataset-guardrail-panel'
import {
  ADS_VIEWS,
  DEFAULT_FX_RATE,
  DEFAULT_PERIOD,
  generateCopilotReply,
  PROMPT_CHIPS,
  ROLE_PROFILES,
} from './data'
import type { ChatMessage, RoleKey } from './types'

function formatNowTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function AiCopilotFeature() {
  const [role, setRole] = useState<RoleKey>('cfo')
  const [guardrailOpen, setGuardrailOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isThinking, setIsThinking] = useState(false)
  const timerRef = useRef<number | null>(null)

  const handleRoleChange = (next: string) => {
    const nextRole = next as RoleKey
    if (nextRole === role) return
    setRole(nextRole)
    toast.info(`已切换模拟视角：${ROLE_PROFILES[nextRole].label}`, {
      description: ROLE_PROFILES[nextRole].scopeSummary,
    })
  }

  const handleAskQuestion = (question: string, promptId?: string) => {
    if (isThinking) return

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      timestamp: formatNowTime(),
      text: question,
    }

    setMessages((prev) => [...prev, userMsg])
    setIsThinking(true)

    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }

    timerRef.current = window.setTimeout(() => {
      const reply = generateCopilotReply(question, role, promptId)
      setMessages((prev) => [...prev, reply])
      setIsThinking(false)
    }, 420)
  }

  const handleSelectViewPrompt = (promptId: string) => {
    const chip = PROMPT_CHIPS.find((item) => item.id === promptId)
    if (!chip) return
    setGuardrailOpen(false)
    handleAskQuestion(chip.question, chip.id)
  }

  const handleResetChat = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }
    setIsThinking(false)
    setMessages([])
    toast.success('已重置 AI Copilot 对话上下文')
  }

  return (
    <>
      <Header fixed className='shrink-0'>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main
        fixed
        fluid
        className='min-h-0 max-h-[calc(100vh-4rem)] flex-1 flex-col overflow-hidden p-0'
      >
        {/* 顶部极简单行栏（≤48px）：左标题 + 右侧视角切换、数据口径护栏入口与流程菜单挂载点 */}
        <div className='flex h-12 shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6'>
          <div className='flex min-w-0 items-center gap-2.5'>
            <h1 className='truncate text-sm font-semibold tracking-tight text-foreground sm:text-base'>
              AI FinOps Copilot
            </h1>
          </div>

          <div className='flex shrink-0 items-center gap-2'>
            {messages.length > 0 && (
              <Button
                variant='ghost'
                size='sm'
                className='h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground'
                onClick={handleResetChat}
                disabled={isThinking}
              >
                <RotateCcw className='h-3.5 w-3.5' />
                <span className='hidden sm:inline'>新对话</span>
              </Button>
            )}

            <Tabs value={role} onValueChange={handleRoleChange}>
              <TabsList className='h-8 p-0.5'>
                <TabsTrigger value='cfo' className='h-7 px-2.5 text-xs'>
                  财务总监
                </TabsTrigger>
                <TabsTrigger value='store_ops' className='h-7 px-2.5 text-xs'>
                  店铺运营
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button
              variant='outline'
              size='sm'
              className='h-8 gap-2 px-2.5 text-xs font-normal text-foreground'
              onClick={() => setGuardrailOpen(true)}
            >
              <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
              <span className='tabular-nums'>
                数据口径护栏：{DEFAULT_PERIOD} · ADS 只读
              </span>
            </Button>
          </div>
        </div>

        {/* 主画布：中部独立滚动对话区 + 底部永久吸底输入框 */}
        <div className='flex min-h-0 flex-1 flex-col overflow-hidden bg-background'>
          <CopilotChatPanel
            role={role}
            messages={messages}
            isThinking={isThinking}
            onAskQuestion={handleAskQuestion}
          />
        </div>

        {/* L2 75vw 右侧抽屉：完整收纳账期/汇率口径、受控 ADS 视图清单、脱敏规则与权限护栏 */}
        <Sheet open={guardrailOpen} onOpenChange={setGuardrailOpen}>
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
          >
            <SheetHeader className='border-b px-6 py-4 pe-12'>
              <SheetTitle className='flex items-center gap-2 text-base'>
                <Database className='h-4 w-4 text-muted-foreground' />
                数据口径与安全护栏
              </SheetTitle>
              <SheetDescription className='tabular-nums'>
                默认账期 {DEFAULT_PERIOD} · 统一记账汇率 {DEFAULT_FX_RATE} · 仅允许只读查询以下{' '}
                {ADS_VIEWS.length} 张预计算 ADS 视图，自动执行角色列级裁剪、PII 脱敏与工厂底价屏蔽。
              </SheetDescription>
            </SheetHeader>

            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <DatasetGuardrailPanel
                role={role}
                onRoleChange={setRole}
                onSelectViewPrompt={handleSelectViewPrompt}
              />
            </div>
          </SheetContent>
        </Sheet>
      </Main>
    </>
  )
}
