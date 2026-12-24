import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Database,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'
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
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ADS_VIEWS, GUARDRAIL_RULES, ROLE_PROFILES } from '../data'
import type { AccessLevel, RoleKey } from '../types'

interface DatasetGuardrailPanelProps {
  role: RoleKey
  onRoleChange: (role: RoleKey) => void
  onSelectViewPrompt: (promptId: string) => void
}

function getAccessBadgeClass(level: AccessLevel) {
  if (level === 'full') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
  }
  if (level === 'partial') {
    return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
  }
  return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400'
}

export function DatasetGuardrailPanel({
  role,
  onRoleChange,
  onSelectViewPrompt,
}: DatasetGuardrailPanelProps) {
  const [expandedView, setExpandedView] = useState<string | null>(
    'ads_sku_profit_monthly'
  )
  const currentProfile = ROLE_PROFILES[role]

  const handleRoleSwitch = (next: string) => {
    const nextRole = next as RoleKey
    onRoleChange(nextRole)
    toast.info(`已切换模拟视角：${ROLE_PROFILES[nextRole].label}`, {
      description: ROLE_PROFILES[nextRole].scopeSummary,
    })
  }

  return (
    <div className='flex flex-col gap-4'>
      {/* 模拟角色视角切换卡 */}
      <Card>
        <CardHeader className='pb-3'>
          <div className='flex items-center justify-between gap-2'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <UserCheck className='h-4 w-4 text-primary' />
              权限视角模拟
            </CardTitle>
            <Badge
              variant='outline'
              className={
                role === 'cfo'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }
            >
              {currentProfile.badgeText}
            </Badge>
          </div>
          <CardDescription>
            切换角色以实时验证 AI 对受控 ADS 视图的列级裁剪与越权拦截
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-3'>
          <Tabs value={role} onValueChange={handleRoleSwitch} className='w-full'>
            <TabsList className='grid w-full grid-cols-2'>
              <TabsTrigger value='cfo'>财务总监</TabsTrigger>
              <TabsTrigger value='store_ops'>店铺运营</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className='rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground'>
            <p className='font-medium text-foreground'>
              {currentProfile.label} · {currentProfile.subtitle}
            </p>
            <p className='mt-1'>{currentProfile.scopeSummary}</p>
          </div>
        </CardContent>
      </Card>

      {/* 3 张标准 ADS 只读视图 */}
      <Card>
        <CardHeader className='pb-3'>
          <div className='flex items-center justify-between gap-2'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <Database className='h-4 w-4 text-primary' />
              受控只读数据集（ADS 视图）
            </CardTitle>
            <Badge variant='secondary' className='tabular-nums text-xs'>
              3 张白名单视图
            </Badge>
          </div>
          <CardDescription>
            AI 仅允许查询以下预计算只读视图，禁止直连 ODS/DWD 明细表
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-3'>
          {ADS_VIEWS.map((view) => {
            const access = view.roleAccess[role]
            const isOpen = expandedView === view.id
            const isDenied = access.level === 'denied'

            return (
              <Collapsible
                key={view.id}
                open={isOpen}
                onOpenChange={(open) => setExpandedView(open ? view.id : null)}
                className='rounded-lg border bg-card transition-colors'
              >
                <div className='p-3'>
                  <div className='flex items-start justify-between gap-2'>
                    <div className='min-w-0'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <code className='rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground'>
                          {view.id}
                        </code>
                        <Badge
                          variant='outline'
                          className={`text-[11px] ${getAccessBadgeClass(access.level)}`}
                        >
                          {access.label}
                        </Badge>
                      </div>
                      <p className='mt-1.5 text-sm font-medium text-foreground'>
                        {view.title}
                      </p>
                      <p className='mt-0.5 text-xs text-muted-foreground'>
                        粒度：{view.granularity}
                      </p>
                    </div>
                    <CollapsibleTrigger asChild>
                      <Button
                        variant='ghost'
                        size='sm'
                        className='h-7 w-7 shrink-0 p-0'
                        aria-label={`展开或收起 ${view.id}`}
                      >
                        {isOpen ? (
                          <ChevronUp className='h-4 w-4' />
                        ) : (
                          <ChevronDown className='h-4 w-4' />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                  </div>

                  <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                    {access.note}
                  </p>
                </div>

                <CollapsibleContent>
                  <Separator />
                  <div className='space-y-3 bg-muted/25 p-3 text-xs'>
                    <div>
                      <p className='mb-1.5 font-medium text-foreground'>
                        开放字段范围（只读）
                      </p>
                      <div className='flex flex-wrap gap-1'>
                        {view.openFields.map((field) => (
                          <code
                            key={field}
                            className='rounded border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground'
                          >
                            {field}
                          </code>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className='mb-1 flex items-center gap-1 font-medium text-foreground'>
                        <EyeOff className='h-3.5 w-3.5 text-amber-600 dark:text-amber-400' />
                        脱敏与屏蔽规则
                      </p>
                      <ul className='space-y-1 text-muted-foreground'>
                        {view.maskedRules.map((rule) => (
                          <li key={rule} className='flex items-start gap-1.5'>
                            <span className='mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500' />
                            <span>{rule}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className='flex items-center justify-between pt-1'>
                      <span className='tabular-nums text-[11px] text-muted-foreground'>
                        {view.rowCountLabel} · 更新于 {view.updatedAt}
                      </span>
                      <Button
                        size='sm'
                        variant={isDenied ? 'outline' : 'secondary'}
                        className='h-7 gap-1.5 px-2.5 text-xs'
                        onClick={() => {
                          if (isDenied) {
                            toast.warning(
                              `当前「${currentProfile.label}」视角无权直接查询 ${view.id}`,
                              {
                                description:
                                  '将继续演示 AI 权限护栏拦截效果。',
                              }
                            )
                          }
                          onSelectViewPrompt(view.suggestedPromptId)
                        }}
                      >
                        {isDenied ? (
                          <>
                            <Lock className='h-3 w-3 text-rose-500' />
                            测试越权拦截
                          </>
                        ) : (
                          <>
                            <Sparkles className='h-3 w-3' />
                            用此视图提问
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </CardContent>
      </Card>

      {/* 安全护栏说明 */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='flex items-center gap-2 text-base'>
            <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            AI 安全护栏与口径约束
          </CardTitle>
        </CardHeader>
        <CardContent className='space-y-2.5'>
          {GUARDRAIL_RULES.map((rule) => (
            <div
              key={rule.title}
              className='flex items-start gap-2.5 rounded-md border bg-muted/30 px-3 py-2 text-xs'
            >
              <span className='mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500' />
              <div>
                <p className='font-medium text-foreground'>{rule.title}</p>
                <p className='mt-0.5 text-muted-foreground'>{rule.detail}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
