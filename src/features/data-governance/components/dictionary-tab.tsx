import { useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  Database,
  Eye,
  FileText,
  KeyRound,
  MoreHorizontal,
  Search as SearchIcon,
  ShieldAlert,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  CORE_DICTIONARY_TABLES,
  type CoreTableDictionary,
  type SensitivityLevel,
} from '../data/governance-data'

function isHighSensitivity(level: SensitivityLevel) {
  return level.startsWith('L3') || level.startsWith('L4')
}

function SensitivityIndicator({
  level,
  compact = false,
}: {
  level: SensitivityLevel
  compact?: boolean
}) {
  const label = compact ? level.split(' ')[0] : level
  if (isHighSensitivity(level)) {
    return (
      <span className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-rose-700 dark:text-rose-400'>
        <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500' />
        <span>{label}</span>
      </span>
    )
  }
  return (
    <span className='text-xs whitespace-nowrap text-muted-foreground'>
      {label}
    </span>
  )
}

export function DictionaryTab() {
  const [keyword, setKeyword] = useState('')
  const [layerFilter, setLayerFilter] = useState<string>('ALL')
  const [domainFilter, setDomainFilter] = useState<string>('ALL')
  const [sensitivityFilter, setSensitivityFilter] = useState<string>('ALL')
  const [activeTable, setActiveTable] = useState<CoreTableDictionary | null>(
    null
  )
  const [drawerTab, setDrawerTab] = useState<'fields' | 'metadata'>('fields')

  // 默认严格展示 6 列（表名与中文名、数仓分层、业务域、字段数、脱敏等级、操作）
  const [visibleCols, setVisibleCols] = useState({
    grain: false,
    primaryKey: false,
    updateStrategy: false,
    owner: false,
  })

  const domainOptions = useMemo(() => {
    return Array.from(new Set(CORE_DICTIONARY_TABLES.map((t) => t.domain)))
  }, [])

  const filteredTables = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return CORE_DICTIONARY_TABLES.filter((tbl) => {
      if (layerFilter !== 'ALL' && tbl.layer !== layerFilter) return false
      if (domainFilter !== 'ALL' && tbl.domain !== domainFilter) return false
      if (
        sensitivityFilter !== 'ALL' &&
        tbl.sensitivity !== sensitivityFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        tbl.tableName.toLowerCase().includes(q) ||
        tbl.cnName.toLowerCase().includes(q) ||
        tbl.domain.toLowerCase().includes(q) ||
        tbl.grain.toLowerCase().includes(q) ||
        tbl.primaryKey.toLowerCase().includes(q)
      )
    })
  }, [keyword, layerFilter, domainFilter, sensitivityFilter])

  const openTableDrawer = (
    tbl: CoreTableDictionary,
    tab: 'fields' | 'metadata' = 'fields'
  ) => {
    setActiveTable(tbl)
    setDrawerTab(tab)
  }

  const colSpanCount =
    6 +
    (visibleCols.grain ? 1 : 0) +
    (visibleCols.primaryKey ? 1 : 0) +
    (visibleCols.updateStrategy ? 1 : 0) +
    (visibleCols.owner ? 1 : 0)

  return (
    <TooltipProvider delayDuration={180}>
      <div className='flex flex-col gap-4'>
        {/* 单行紧凑筛选与列设置工具栏 */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-1 flex-wrap items-center gap-2'>
            <div className='relative w-full sm:w-60'>
              <SearchIcon className='absolute top-2 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder='搜索表名、中文名、粒度或主键...'
                className='h-8 pl-8 text-xs'
              />
            </div>

            <Select value={layerFilter} onValueChange={setLayerFilter}>
              <SelectTrigger className='h-8 w-28 text-xs'>
                <SelectValue placeholder='数仓分层' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  全部分层
                </SelectItem>
                <SelectItem value='DWD' className='text-xs'>
                  DWD 层
                </SelectItem>
                <SelectItem value='DWS' className='text-xs'>
                  DWS 层
                </SelectItem>
                <SelectItem value='ADS' className='text-xs'>
                  ADS 层
                </SelectItem>
              </SelectContent>
            </Select>

            <Select value={domainFilter} onValueChange={setDomainFilter}>
              <SelectTrigger className='h-8 w-36 text-xs'>
                <SelectValue placeholder='业务域' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  全部业务域
                </SelectItem>
                {domainOptions.map((domain) => (
                  <SelectItem key={domain} value={domain} className='text-xs'>
                    {domain}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sensitivityFilter}
              onValueChange={setSensitivityFilter}
            >
              <SelectTrigger className='h-8 w-36 text-xs'>
                <SelectValue placeholder='脱敏等级' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL' className='text-xs'>
                  全部脱敏等级
                </SelectItem>
                <SelectItem value='L1 公开' className='text-xs'>
                  L1 公开
                </SelectItem>
                <SelectItem value='L2 内部' className='text-xs'>
                  L2 内部
                </SelectItem>
                <SelectItem value='L3 敏感脱敏' className='text-xs'>
                  L3 敏感脱敏
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className='flex items-center gap-2'>
            <span className='hidden text-xs text-muted-foreground tabular-nums xl:inline'>
              共 {filteredTables.length} / {CORE_DICTIONARY_TABLES.length} 张表
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant='outline'
                  size='sm'
                  className='h-8 gap-1.5 text-xs'
                >
                  <MixerHorizontalIcon className='h-3.5 w-3.5' />
                  列设置
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-44'>
                <DropdownMenuLabel className='text-xs'>
                  辅助列配置
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(
                  [
                    ['grain', '表粒度'],
                    ['primaryKey', '主键（PK）'],
                    ['updateStrategy', '更新策略'],
                    ['owner', '负责人'],
                  ] as const
                ).map(([key, label]) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={(v) =>
                      setVisibleCols((prev) => ({ ...prev, [key]: Boolean(v) }))
                    }
                  >
                    {label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 6 列主表（1440px 零横向溢出） */}
        <div className='overflow-x-auto rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='min-w-[240px] pl-4 text-xs'>
                  表名 / 中文名
                </TableHead>
                <TableHead className='w-[92px] text-xs'>数仓分层</TableHead>
                <TableHead className='w-[140px] text-xs'>业务域</TableHead>
                <TableHead className='w-[96px] text-right text-xs'>
                  字段数
                </TableHead>
                <TableHead className='w-[128px] text-xs'>脱敏等级</TableHead>
                {visibleCols.grain && (
                  <TableHead className='min-w-[200px] text-xs'>
                    表粒度
                  </TableHead>
                )}
                {visibleCols.primaryKey && (
                  <TableHead className='min-w-[160px] text-xs'>
                    主键（PK）
                  </TableHead>
                )}
                {visibleCols.updateStrategy && (
                  <TableHead className='min-w-[150px] text-xs'>
                    更新策略
                  </TableHead>
                )}
                {visibleCols.owner && (
                  <TableHead className='w-[110px] text-xs'>负责人</TableHead>
                )}
                <TableHead className='w-[64px] pr-4 text-right text-xs'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTables.map((tbl) => {
                const isSelected = activeTable?.id === tbl.id
                return (
                  <TableRow
                    key={tbl.id}
                    className={cn(
                      'cursor-pointer',
                      isSelected
                        ? 'bg-primary/5 hover:bg-primary/10'
                        : 'hover:bg-muted/40'
                    )}
                    onClick={() => openTableDrawer(tbl, 'fields')}
                  >
                    <TableCell className='pl-4'>
                      <div className='flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground'>
                        <Database className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                        <span className='truncate'>{tbl.tableName}</span>
                      </div>
                      <div className='mt-0.5 text-xs text-muted-foreground'>
                        {tbl.cnName}
                      </div>
                    </TableCell>

                    <TableCell className='font-mono text-xs whitespace-nowrap text-muted-foreground'>
                      {tbl.layer}
                    </TableCell>

                    <TableCell className='text-xs whitespace-nowrap text-muted-foreground'>
                      {tbl.domain}
                    </TableCell>

                    <TableCell className='text-right font-mono text-xs whitespace-nowrap text-foreground tabular-nums'>
                      {tbl.columns.length}
                    </TableCell>

                    <TableCell>
                      <SensitivityIndicator level={tbl.sensitivity} />
                    </TableCell>

                    {visibleCols.grain && (
                      <TableCell className='max-w-[240px] text-xs text-muted-foreground'>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className='block truncate'>{tbl.grain}</span>
                          </TooltipTrigger>
                          <TooltipContent side='top' className='max-w-md text-xs'>
                            {tbl.grain}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    )}

                    {visibleCols.primaryKey && (
                      <TableCell className='font-mono text-[11px] whitespace-nowrap text-muted-foreground'>
                        {tbl.primaryKey}
                      </TableCell>
                    )}

                    {visibleCols.updateStrategy && (
                      <TableCell className='text-xs whitespace-nowrap text-muted-foreground'>
                        <div>{tbl.updateMode}</div>
                        <div className='text-[11px] opacity-80 tabular-nums'>
                          {tbl.rowEstimate}
                        </div>
                      </TableCell>
                    )}

                    {visibleCols.owner && (
                      <TableCell className='text-xs whitespace-nowrap text-muted-foreground'>
                        {tbl.owner}
                      </TableCell>
                    )}

                    <TableCell
                      className='pr-4 text-right'
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='h-7 w-7'
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`操作 ${tbl.tableName}`}
                          >
                            <MoreHorizontal className='h-4 w-4' />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-48'>
                          <DropdownMenuItem
                            className='gap-2 text-xs'
                            onClick={() => openTableDrawer(tbl, 'fields')}
                          >
                            <Eye className='h-3.5 w-3.5 text-muted-foreground' />
                            查看字段与精度规范
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className='gap-2 text-xs'
                            onClick={() => openTableDrawer(tbl, 'metadata')}
                          >
                            <FileText className='h-3.5 w-3.5 text-muted-foreground' />
                            查看元数据与更新策略
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filteredTables.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={colSpanCount}
                    className='h-24 text-center text-xs text-muted-foreground'
                  >
                    未找到符合条件的数仓表，请调整筛选条件。
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* L2 75vw 详情抽屉（L3 Tabs：字段与精度规范 / 元数据与更新策略） */}
        <Sheet
          open={Boolean(activeTable)}
          onOpenChange={(open) => {
            if (!open) setActiveTable(null)
          }}
        >
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-[75vw] sm:max-w-[75vw] xl:max-w-[1200px]'
          >
            {activeTable && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2.5'>
                    <SheetTitle className='font-mono text-base font-semibold'>
                      {activeTable.tableName}
                    </SheetTitle>
                    <span className='rounded bg-muted/60 px-1.5 py-0.5 font-mono text-xs text-muted-foreground'>
                      {activeTable.layer}
                    </span>
                    <SensitivityIndicator level={activeTable.sensitivity} />
                  </div>
                  <SheetDescription className='text-xs'>
                    {activeTable.cnName} · {activeTable.domain} · 负责人：
                    {activeTable.owner} · 预估规模：
                    <span className='tabular-nums'>
                      {activeTable.rowEstimate}
                    </span>
                  </SheetDescription>
                </SheetHeader>

                <Tabs
                  value={drawerTab}
                  onValueChange={(v) =>
                    setDrawerTab(v as 'fields' | 'metadata')
                  }
                  className='flex flex-1 flex-col gap-0 overflow-hidden'
                >
                  <div className='border-b bg-muted/20 px-6 py-2'>
                    <TabsList className='h-8'>
                      <TabsTrigger value='fields' className='px-3 text-xs'>
                        字段与精度规范（{activeTable.columns.length}）
                      </TabsTrigger>
                      <TabsTrigger value='metadata' className='px-3 text-xs'>
                        元数据与更新策略
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  {/* L3 Tab 1: 字段与精度规范 */}
                  <TabsContent
                    value='fields'
                    className='flex-1 overflow-y-auto px-6 py-5'
                  >
                    <div className='space-y-4'>
                      <div className='flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 px-3.5 py-2.5 text-xs'>
                        <div className='flex items-center gap-2 text-muted-foreground'>
                          <ShieldAlert className='h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400' />
                          <span>
                            财务精度红线：金额字段强制{' '}
                            <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
                              NUMERIC(14,2)
                            </code>
                            ，体积/系数使用{' '}
                            <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
                              NUMERIC(10,4)
                            </code>
                            ，严禁浮点类型
                          </span>
                        </div>
                        <span className='inline-flex items-center gap-1.5 text-xs text-foreground'>
                          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                          金额字段均已校验
                        </span>
                      </div>

                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40 hover:bg-muted/40'>
                              <TableHead className='w-[180px] pl-4 text-xs'>
                                字段名
                              </TableHead>
                              <TableHead className='w-[140px] text-xs'>
                                数据类型
                              </TableHead>
                              <TableHead className='w-[84px] text-xs'>
                                脱敏
                              </TableHead>
                              <TableHead className='pr-4 text-xs'>
                                业务说明与示例
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {activeTable.columns.map((col) => (
                              <TableRow key={col.name}>
                                <TableCell className='pl-4 align-top'>
                                  <div className='font-mono text-xs font-semibold text-foreground'>
                                    {col.name}
                                  </div>
                                  <div className='mt-1 flex flex-wrap gap-1'>
                                    {col.isPk && (
                                      <span className='rounded bg-foreground/10 px-1 py-0.5 font-mono text-[10px] font-medium text-foreground'>
                                        PK
                                      </span>
                                    )}
                                    {col.isFk && (
                                      <span className='rounded bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground'>
                                        FK
                                      </span>
                                    )}
                                    {!col.nullable && (
                                      <span className='rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-muted-foreground'>
                                        NOT NULL
                                      </span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className='align-top'>
                                  <code
                                    className={cn(
                                      'rounded px-1.5 py-0.5 font-mono text-[11px]',
                                      col.isMoneyField
                                        ? 'bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-400'
                                        : 'bg-muted/70 text-foreground'
                                    )}
                                  >
                                    {col.dataType}
                                  </code>
                                  {col.isMoneyField && (
                                    <p className='mt-1 text-[10px] text-muted-foreground'>
                                      定点金额 · 禁浮点
                                    </p>
                                  )}
                                </TableCell>
                                <TableCell className='align-top'>
                                  <SensitivityIndicator
                                    level={col.sensitivity}
                                    compact
                                  />
                                </TableCell>
                                <TableCell className='pr-4 align-top text-xs'>
                                  <p className='text-foreground/90'>
                                    {col.description}
                                  </p>
                                  <p className='mt-1 font-mono text-[11px] text-muted-foreground tabular-nums'>
                                    示例：{col.example}
                                  </p>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  </TabsContent>

                  {/* L3 Tab 2: 元数据与更新策略 */}
                  <TabsContent
                    value='metadata'
                    className='flex-1 overflow-y-auto px-6 py-5'
                  >
                    <div className='space-y-4'>
                      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                        <div className='rounded-md border bg-muted/20 p-3.5'>
                          <div className='text-[11px] text-muted-foreground'>
                            数仓分层 / 业务域
                          </div>
                          <div className='mt-1 text-xs font-medium text-foreground'>
                            <span className='font-mono'>
                              {activeTable.layer}
                            </span>{' '}
                            · {activeTable.domain}
                          </div>
                        </div>

                        <div className='rounded-md border bg-muted/20 p-3.5'>
                          <div className='text-[11px] text-muted-foreground'>
                            更新模式 / 预估规模
                          </div>
                          <div className='mt-1 text-xs font-medium text-foreground'>
                            {activeTable.updateMode} ·{' '}
                            <span className='tabular-nums text-muted-foreground'>
                              {activeTable.rowEstimate}
                            </span>
                          </div>
                        </div>

                        <div className='rounded-md border bg-muted/20 p-3.5'>
                          <div className='text-[11px] text-muted-foreground'>
                            负责人 / 脱敏等级
                          </div>
                          <div className='mt-1 flex items-center gap-2 text-xs font-medium text-foreground'>
                            <span>{activeTable.owner}</span>
                            <span className='text-muted-foreground'>·</span>
                            <SensitivityIndicator
                              level={activeTable.sensitivity}
                            />
                          </div>
                        </div>
                      </div>

                      <div className='space-y-3 rounded-md border p-4 text-xs'>
                        <div>
                          <div className='font-semibold text-foreground'>
                            表粒度（一行代表什么）
                          </div>
                          <p className='mt-1 leading-relaxed text-muted-foreground'>
                            {activeTable.grain}
                          </p>
                        </div>

                        <div className='border-t pt-3'>
                          <div className='flex items-center gap-1.5 font-semibold text-foreground'>
                            <KeyRound className='h-3.5 w-3.5 text-muted-foreground' />
                            主键（PK）
                          </div>
                          <code className='mt-1.5 inline-block rounded bg-muted px-2 py-1 font-mono text-[11px] text-foreground'>
                            {activeTable.primaryKey}
                          </code>
                        </div>

                        <div className='border-t pt-3'>
                          <div className='font-semibold text-foreground'>
                            更新策略说明
                          </div>
                          <p className='mt-1 leading-relaxed text-muted-foreground'>
                            {activeTable.updateStrategy}
                          </p>
                        </div>

                        <div className='border-t pt-3'>
                          <div className='font-semibold text-foreground'>
                            防数据膨胀约束
                          </div>
                          <p className='mt-1 leading-relaxed text-muted-foreground'>
                            {activeTable.antiInflationRule}
                          </p>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}
