import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  KeyRound,
  PlugZap,
  RefreshCw,
  Search,
  Settings2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ConnectorItem } from '../data'

interface ConnectorsTabProps {
  connectors: ConnectorItem[]
  onToggleConnector: (id: string, enabled: boolean) => void
  onUpdateConnector: (updated: ConnectorItem) => void
}

const MODE_FILTERS = ['全部', '3P', 'DSV', 'DSV/DI', 'DTC', '内部与资金'] as const

const FREQUENCY_OPTIONS = [
  '每 1 小时',
  '每 2 小时',
  '每 4 小时',
  '每日 02:00',
  '每日 06:00',
]

export function ConnectorsTab({
  connectors,
  onToggleConnector,
  onUpdateConnector,
}: ConnectorsTabProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [modeFilter, setModeFilter] = useState<string>('全部')
  const [testingId, setTestingId] = useState<string | null>(null)
  const [editingConnector, setEditingConnector] = useState<ConnectorItem | null>(
    null
  )

  // Sheet form state
  const [formEndpoint, setFormEndpoint] = useState('')
  const [formFrequency, setFormFrequency] = useState('')
  const [formWindowDays, setFormWindowDays] = useState('7')
  const [formWindowNote, setFormWindowNote] = useState('')
  const [formTimeout, setFormTimeout] = useState('45')
  const [formRetries, setFormRetries] = useState('3')

  const filteredConnectors = connectors.filter((item) => {
    const matchesSearch =
      !searchTerm.trim() ||
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.accessMethod.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.credentialMask.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesMode =
      modeFilter === '全部' ||
      (modeFilter === '内部与资金'
        ? item.channelMode === '内部系统' || item.channelMode === '资金账户'
        : item.channelMode === modeFilter)
    return matchesSearch && matchesMode
  })

  const handleOpenEdit = (connector: ConnectorItem) => {
    setEditingConnector(connector)
    setFormEndpoint(connector.endpoint)
    setFormFrequency(connector.syncFrequency)
    setFormWindowDays(String(connector.slidingWindowDays))
    setFormWindowNote(connector.slidingWindowNote)
    setFormTimeout(String(connector.timeoutSeconds))
    setFormRetries(String(connector.maxRetries))
  }

  const handleSaveEdit = () => {
    if (!editingConnector) return
    const parsedDays = Math.max(1, Math.min(90, Number(formWindowDays) || 7))
    const parsedTimeout = Math.max(5, Number(formTimeout) || 30)
    const parsedRetries = Math.max(0, Math.min(10, Number(formRetries) || 3))

    onUpdateConnector({
      ...editingConnector,
      endpoint: formEndpoint.trim() || editingConnector.endpoint,
      syncFrequency: formFrequency || editingConnector.syncFrequency,
      slidingWindowDays: parsedDays,
      slidingWindowNote: formWindowNote.trim() || editingConnector.slidingWindowNote,
      timeoutSeconds: parsedTimeout,
      maxRetries: parsedRetries,
    })
    toast.success(`已保存「${editingConnector.name}」的拉取与滑动窗口参数`)
    setEditingConnector(null)
  }

  const handleTestConnection = (connector: ConnectorItem) => {
    setTestingId(connector.id)
    window.setTimeout(() => {
      setTestingId(null)
      if (connector.status === 'warning') {
        toast.warning(
          `「${connector.name}」SFTP 连通正常（168ms），但检测到 ${connector.relatedJobId} 新增列 damage_allowance_usd，请前往调度监控处理`
        )
      } else {
        toast.success(
          `「${connector.name}」连接测试通过（延迟 112ms，凭据 ${connector.credentialMask} 有效）`
        )
      }
    }, 450)
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='relative w-full sm:w-64'>
          <Search className='absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder='搜索连接器、接入方式或凭据...'
            className='pl-8'
          />
        </div>
        <div className='flex flex-wrap items-center gap-1'>
          {MODE_FILTERS.map((mode) => (
            <Button
              key={mode}
              size='sm'
              variant={modeFilter === mode ? 'default' : 'outline'}
              onClick={() => setModeFilter(mode)}
              className='h-8 px-2.5 text-xs'
            >
              {mode}
            </Button>
          ))}
        </div>
      </div>

      <div className='rounded-lg border bg-card'>
        <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[240px]'>数据源与渠道模式</TableHead>
                  <TableHead>接入方式</TableHead>
                  <TableHead>凭据脱敏状态</TableHead>
                  <TableHead>同步频率</TableHead>
                  <TableHead>增量滑动窗口</TableHead>
                  <TableHead className='text-center'>启用</TableHead>
                  <TableHead className='text-right'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredConnectors.map((connector) => (
                  <TableRow key={connector.id}>
                    <TableCell>
                      <div className='flex flex-col gap-1'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <span className='font-medium'>{connector.name}</span>
                          <Badge variant='secondary' className='text-[11px]'>
                            {connector.channelMode}
                          </Badge>
                        </div>
                        <span className='line-clamp-1 text-xs text-muted-foreground'>
                          {connector.description}
                        </span>
                        {connector.status === 'warning' && connector.statusNote ? (
                          <div className='mt-0.5 flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400'>
                            <AlertTriangle className='h-3.5 w-3.5 shrink-0' />
                            <span>{connector.statusNote}</span>
                          </div>
                        ) : (
                          <div className='mt-0.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400'>
                            <CheckCircle2 className='h-3.5 w-3.5 shrink-0' />
                            <span className='tabular-nums'>
                              最近同步 {connector.lastSyncAt}
                            </span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant='outline' className='font-normal'>
                        {connector.accessMethod}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1.5 font-mono text-xs text-muted-foreground'>
                        <KeyRound className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                        <span>{connector.credentialMask}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-1.5 text-sm tabular-nums'>
                        <Clock className='h-3.5 w-3.5 text-muted-foreground' />
                        <span>{connector.syncFrequency}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-col gap-0.5'>
                        <Badge
                          variant='outline'
                          className='w-fit border-sky-500/30 bg-sky-500/5 text-xs font-medium text-sky-700 tabular-nums dark:text-sky-300'
                        >
                          回溯 {connector.slidingWindowDays} 天
                        </Badge>
                        <span className='text-xs text-muted-foreground'>
                          {connector.slidingWindowNote}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className='text-center'>
                      <Switch
                        checked={connector.enabled}
                        onCheckedChange={(checked) => {
                          onToggleConnector(connector.id, checked)
                          toast.success(
                            `已${checked ? '启用' : '暂停'}「${connector.name}」定时同步`
                          )
                        }}
                        aria-label={`切换 ${connector.name} 启用状态`}
                      />
                    </TableCell>
                    <TableCell className='text-right'>
                      <div className='flex items-center justify-end gap-1.5'>
                        <Button
                          size='sm'
                          variant='outline'
                          className='h-8 gap-1 text-xs'
                          disabled={testingId === connector.id}
                          onClick={() => handleTestConnection(connector)}
                        >
                          {testingId === connector.id ? (
                            <RefreshCw className='h-3.5 w-3.5 animate-spin' />
                          ) : (
                            <PlugZap className='h-3.5 w-3.5' />
                          )}
                          测试连接
                        </Button>
                        <Button
                          size='sm'
                          variant='secondary'
                          className='h-8 gap-1 text-xs'
                          onClick={() => handleOpenEdit(connector)}
                        >
                          <Settings2 className='h-3.5 w-3.5' />
                          编辑参数
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
        </Table>
      </div>

      <Sheet
        open={Boolean(editingConnector)}
        onOpenChange={(open) => {
          if (!open) setEditingConnector(null)
        }}
      >
        <SheetContent className='flex flex-col sm:max-w-lg'>
          <SheetHeader>
            <SheetTitle>编辑连接器参数</SheetTitle>
            <SheetDescription>
              {editingConnector?.name} · {editingConnector?.accessMethod}（
              {editingConnector?.channelMode}）
            </SheetDescription>
          </SheetHeader>

          {editingConnector && (
            <div className='flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-2'>
              <div className='space-y-2'>
                <Label htmlFor='conn-endpoint'>接入端点 / 目录路径</Label>
                <Input
                  id='conn-endpoint'
                  value={formEndpoint}
                  onChange={(e) => setFormEndpoint(e.target.value)}
                  className='font-mono text-xs'
                />
              </div>

              <div className='space-y-2'>
                <Label>凭据密钥（脱敏托管）</Label>
                <div className='flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-xs'>
                  <span className='font-mono'>{editingConnector.credentialMask}</span>
                  <Badge variant='outline' className='text-[11px]'>
                    KMS 已加密
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='conn-freq'>同步调度频率</Label>
                  <Select value={formFrequency} onValueChange={setFormFrequency}>
                    <SelectTrigger id='conn-freq'>
                      <SelectValue placeholder='选择同步频率' />
                    </SelectTrigger>
                    <SelectContent>
                      {FREQUENCY_OPTIONS.map((freq) => (
                        <SelectItem key={freq} value={freq}>
                          {freq}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='conn-window'>增量滑动窗口（天）</Label>
                  <Input
                    id='conn-window'
                    type='number'
                    min={1}
                    max={90}
                    value={formWindowDays}
                    onChange={(e) => setFormWindowDays(e.target.value)}
                    className='tabular-nums'
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='conn-window-note'>滑动窗口业务说明</Label>
                <Input
                  id='conn-window-note'
                  value={formWindowNote}
                  onChange={(e) => setFormWindowNote(e.target.value)}
                />
                <p className='text-xs text-muted-foreground'>
                  每次增量调度将自动回溯指定天数内的变更记录，结合单据主键幂等覆盖，防止跨月部分退款或破损索赔漏单。
                </p>
              </div>

              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='conn-timeout'>请求超时（秒）</Label>
                  <Input
                    id='conn-timeout'
                    type='number'
                    min={5}
                    value={formTimeout}
                    onChange={(e) => setFormTimeout(e.target.value)}
                    className='tabular-nums'
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='conn-retries'>失败重试次数</Label>
                  <Input
                    id='conn-retries'
                    type='number'
                    min={0}
                    max={10}
                    value={formRetries}
                    onChange={(e) => setFormRetries(e.target.value)}
                    className='tabular-nums'
                  />
                </div>
              </div>
            </div>
          )}

          <SheetFooter className='border-t pt-4'>
            <Button
              variant='outline'
              onClick={() => setEditingConnector(null)}
            >
              取消
            </Button>
            <Button onClick={handleSaveEdit}>保存参数</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
