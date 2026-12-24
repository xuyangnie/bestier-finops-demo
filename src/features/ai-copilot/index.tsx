import { useRef, useState } from 'react'
import { Database, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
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
  createWelcomeMessage,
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
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ])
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
    setMessages([createWelcomeMessage()])
    toast.success('已重置 AI Copilot 对话上下文')
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-6'>
        {/* 顶部页面标题栏：左侧标题与口径 + 右侧角色切换与受控数据集抽屉入口 */}
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>AI Copilot</h1>
              <Badge
                variant='outline'
                className='tabular-nums px-2 py-0.5 text-xs font-normal text-muted-foreground'
              >
                账期 {DEFAULT_PERIOD} · {DEFAULT_FX_RATE}
              </Badge>
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              基于预计算、已脱敏的只读 ADS 视图提供财务归因问答，强制绑定统一口径并全程可溯源
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2.5'>
            <Tabs value={role} onValueChange={handleRoleChange}>
              <TabsList className='h-9'>
                <TabsTrigger value='cfo' className='px-3 text-xs'>
                  财务总监
                </TabsTrigger>
                <TabsTrigger value='store_ops' className='px-3 text-xs'>
                  店铺运营
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button
              variant='outline'
              size='sm'
              className='h-9 gap-2 px-3'
              onClick={() => setGuardrailOpen(true)}
            >
              <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
              <span>受控数据集与护栏</span>
              <Badge
                variant='secondary'
                className='tabular-nums px-1.5 py-0 text-[11px] font-normal'
              >
                {ADS_VIEWS.length} 视图
              </Badge>
            </Button>
          </div>
        </div>

        {/* 主画布：全宽居中、极简专注的 AI 归因对话区 */}
        <div className='mx-auto flex w-full max-w-4xl flex-1 flex-col'>
          <CopilotChatPanel
            role={role}
            messages={messages}
            isThinking={isThinking}
            onAskQuestion={handleAskQuestion}
            onResetChat={handleResetChat}
          />
        </div>

        {/* 次级层：右侧 Sheet 抽屉收纳受控 ADS 视图、脱敏规则与权限护栏 */}
        <Sheet open={guardrailOpen} onOpenChange={setGuardrailOpen}>
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl'
          >
            <SheetHeader className='border-b px-6 py-4'>
              <SheetTitle className='flex items-center gap-2 text-base'>
                <Database className='h-4 w-4 text-primary' />
                受控数据集与安全护栏
              </SheetTitle>
              <SheetDescription>
                AI 仅允许只读查询以下 {ADS_VIEWS.length} 张预计算 ADS 视图，自动执行角色列级裁剪、PII 脱敏与工厂底价屏蔽。
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className='flex-1'>
              <div className='p-6'>
                <DatasetGuardrailPanel
                  role={role}
                  onRoleChange={setRole}
                  onSelectViewPrompt={handleSelectViewPrompt}
                />
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </Main>
    </>
  )
}
