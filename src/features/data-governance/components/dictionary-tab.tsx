import { useMemo, useState } from 'react'
import {
  Database,
  Eye,
  KeyRound,
  Lock,
  MoreHorizontal,
  Search as SearchIcon,
  ShieldAlert,
} from 'lucide-react'
import { cn } from '@/lib/utils'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { Separator } from '@/components/ui/separator'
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
import {
  CORE_DICTIONARY_TABLES,
  type CoreTableDictionary,
  type SensitivityLevel,
} from '../data/governance-data'

function getSensitivityBadgeClass(level: SensitivityLevel) {
  switch (level) {
    case 'L1 公开':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case 'L2 内部':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case 'L3 敏感脱敏':
      return 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
  }
}

export function DictionaryTab() {
  const [keyword, setKeyword] = useState('')
  const [layerFilter, setLayerFilter] = useState<string>('ALL')
  const [sensitivityFilter, setSensitivityFilter] = useState<string>('ALL')
  const [activeTable, setActiveTable] = useState<CoreTableDictionary | null>(
    null
  )

  const filteredTables = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return CORE_DICTIONARY_TABLES.filter((tbl) => {
      if (layerFilter !== 'ALL' && tbl.layer !== layerFilter) return false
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
        tbl.grain.toLowerCase().includes(q) ||
        tbl.primaryKey.toLowerCase().includes(q)
      )
    })
  }, [keyword, layerFilter, sensitivityFilter])

  return (
    <div className='flex flex-col gap-5'>
      {/* 筛选栏 + 核心表清单 */}
      <Card>
        <CardHeader className='pb-3'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <CardTitle className='text-base'>
                核心数仓表粒度与主键规范（6 张主干表）
              </CardTitle>
              <CardDescription className='text-xs'>
                明确定义每张表的一行代表什么，保障跨部门自助查询与 SQL 加工不发生数据膨胀
              </CardDescription>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              <div className='relative w-56'>
                <SearchIcon className='absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder='搜索表名、粒度或主键...'
                  className='h-8 pl-8 text-xs'
                />
              </div>
              <Select value={layerFilter} onValueChange={setLayerFilter}>
                <SelectTrigger className='h-8 w-28 text-xs'>
                  <SelectValue placeholder='分层' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>全部分层</SelectItem>
                  <SelectItem value='DWD'>DWD 层</SelectItem>
                  <SelectItem value='DWS'>DWS 层</SelectItem>
                  <SelectItem value='ADS'>ADS 层</SelectItem>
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
                  <SelectItem value='ALL'>全部脱敏等级</SelectItem>
                  <SelectItem value='L1 公开'>L1 公开</SelectItem>
                  <SelectItem value='L2 内部'>L2 内部</SelectItem>
                  <SelectItem value='L3 敏感脱敏'>L3 敏感脱敏</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className='rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-[220px]'>表名 / 中文名称</TableHead>
                  <TableHead className='w-[76px]'>分层</TableHead>
                  <TableHead>一行代表什么（表粒度）</TableHead>
                  <TableHead className='w-[190px]'>主键（PK）</TableHead>
                  <TableHead className='w-[165px]'>更新策略</TableHead>
                  <TableHead className='w-[115px]'>脱敏等级</TableHead>
                  <TableHead className='w-[68px] text-right'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTables.map((tbl) => (
                  <TableRow
                    key={tbl.id}
                    className='cursor-pointer hover:bg-muted/50'
                    onClick={() => setActiveTable(tbl)}
                  >
                    <TableCell>
                      <div className='flex items-center gap-1.5 font-mono text-xs font-semibold text-primary'>
                        <Database className='h-3.5 w-3.5 shrink-0' />
                        <span>{tbl.tableName}</span>
                      </div>
                      <div className='mt-0.5 text-xs text-muted-foreground'>
                        {tbl.cnName} · {tbl.domain}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant='outline' className='font-mono text-xs'>
                        {tbl.layer}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-xs font-medium'>
                      {tbl.grain}
                    </TableCell>
                    <TableCell>
                      <span className='inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]'>
                        <KeyRound className='h-3 w-3 text-amber-600 dark:text-amber-400' />
                        {tbl.primaryKey}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant='secondary'
                        className='text-[11px] font-normal'
                      >
                        {tbl.updateMode}
                      </Badge>
                      <p className='mt-0.5 text-[11px] text-muted-foreground tabular-nums'>
                        {tbl.rowEstimate}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant='outline'
                        className={cn(
                          'text-[11px]',
                          getSensitivityBadgeClass(tbl.sensitivity)
                        )}
                      >
                        {tbl.sensitivity}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className='text-right'
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8'
                            onClick={(e) => e.stopPropagation()}
                            aria-label='操作'
                          >
                            <MoreHorizontal className='h-4 w-4' />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-44'>
                          <DropdownMenuItem
                            onClick={() => setActiveTable(tbl)}
                          >
                            <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                            查看字段明细
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredTables.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className='h-24 text-center text-xs text-muted-foreground'
                    >
                      未找到符合条件的数仓表，请调整筛选条件。
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 字段详情 Sheet 抽屉 */}
      <Sheet
        open={Boolean(activeTable)}
        onOpenChange={(open) => {
          if (!open) setActiveTable(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          {activeTable && (
            <>
              <SheetHeader className='border-b px-6 py-4 pe-12'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant='outline' className='font-mono text-xs'>
                    {activeTable.layer}
                  </Badge>
                  <SheetTitle className='font-mono text-base'>
                    {activeTable.tableName}
                  </SheetTitle>
                  <Badge
                    variant='outline'
                    className={cn(
                      'text-xs',
                      getSensitivityBadgeClass(activeTable.sensitivity)
                    )}
                  >
                    <Lock className='mr-1 h-3 w-3' />
                    {activeTable.sensitivity}
                  </Badge>
                </div>
                <SheetDescription className='text-xs'>
                  {activeTable.cnName} · 负责人：{activeTable.owner} · 预估规模：
                  <span className='tabular-nums'>{activeTable.rowEstimate}</span>
                </SheetDescription>
              </SheetHeader>

              <div className='flex-1 overflow-y-auto px-6 py-5'>
                <div className='space-y-5'>
                  <div className='space-y-2.5 rounded-lg border bg-muted/30 p-3 text-xs'>
                    <div>
                      <span className='font-semibold text-foreground'>
                        表粒度（1 行代表什么）：
                      </span>
                      <span className='text-muted-foreground'>
                        {activeTable.grain}
                      </span>
                    </div>
                    <div>
                      <span className='font-semibold text-foreground'>
                        主键与更新策略：
                      </span>
                      <code className='mx-1 rounded bg-muted px-1 py-0.5 font-mono'>
                        {activeTable.primaryKey}
                      </code>
                      <span className='text-muted-foreground'>
                        · {activeTable.updateStrategy}
                      </span>
                    </div>
                    <div>
                      <span className='font-semibold text-foreground'>
                        防膨胀约束：
                      </span>
                      <span className='text-muted-foreground'>
                        {activeTable.antiInflationRule}
                      </span>
                    </div>
                  </div>

                  <Alert className='border-amber-500/40 bg-amber-500/5 py-2.5'>
                    <ShieldAlert className='h-4 w-4 text-amber-600 dark:text-amber-400' />
                    <AlertTitle className='text-xs font-semibold'>
                      财务精度红线：强制 NUMERIC(14,2) · 严禁浮点
                    </AlertTitle>
                    <AlertDescription className='text-[11px] text-muted-foreground'>
                      金额字段统一使用{' '}
                      <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
                        NUMERIC(14,2)
                      </code>
                      ，体积与分摊系数使用{' '}
                      <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
                        NUMERIC(10,4)
                      </code>
                      ，禁止使用 FLOAT / DOUBLE PRECISION。
                    </AlertDescription>
                  </Alert>

                  <Separator />

                  <div className='flex items-center justify-between text-xs'>
                    <span className='font-semibold'>
                      字段定义列表（共{' '}
                      <span className='tabular-nums'>
                        {activeTable.columns.length}
                      </span>{' '}
                      个核心字段）
                    </span>
                    <span className='text-emerald-700 dark:text-emerald-400'>
                      金额字段均已校验为 NUMERIC(14,2)
                    </span>
                  </div>

                  <div className='rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='w-[165px]'>字段名</TableHead>
                          <TableHead className='w-[125px]'>数据类型</TableHead>
                          <TableHead className='w-[92px]'>脱敏</TableHead>
                          <TableHead>业务说明与示例</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeTable.columns.map((col) => (
                          <TableRow key={col.name}>
                            <TableCell className='align-top'>
                              <div className='font-mono text-xs font-semibold'>
                                {col.name}
                              </div>
                              <div className='mt-1 flex flex-wrap gap-1'>
                                {col.isPk && (
                                  <Badge className='h-4 px-1 font-mono text-[10px]'>
                                    PK
                                  </Badge>
                                )}
                                {col.isFk && (
                                  <Badge
                                    variant='secondary'
                                    className='h-4 px-1 font-mono text-[10px]'
                                  >
                                    FK
                                  </Badge>
                                )}
                                {!col.nullable && (
                                  <Badge
                                    variant='outline'
                                    className='h-4 px-1 text-[10px] text-muted-foreground'
                                  >
                                    NOT NULL
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className='align-top'>
                              <code
                                className={cn(
                                  'rounded px-1.5 py-0.5 font-mono text-[11px]',
                                  col.isMoneyField
                                    ? 'bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300'
                                    : 'bg-muted text-foreground'
                                )}
                              >
                                {col.dataType}
                              </code>
                              {col.isMoneyField && (
                                <p className='mt-1 text-[10px] text-emerald-700 dark:text-emerald-400'>
                                  定点金额·禁浮点
                                </p>
                              )}
                            </TableCell>
                            <TableCell className='align-top'>
                              <Badge
                                variant='outline'
                                className={cn(
                                  'text-[10px]',
                                  getSensitivityBadgeClass(col.sensitivity)
                                )}
                              >
                                {col.sensitivity.split(' ')[0]}
                              </Badge>
                            </TableCell>
                            <TableCell className='align-top text-xs'>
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
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
