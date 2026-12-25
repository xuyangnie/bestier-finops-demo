import { useState } from 'react'
import { Link2, Search } from 'lucide-react'
import { toast } from 'sonner'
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusDot } from '@/components/ui/status-dot'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  STANDARD_SKU_CATALOG,
  type PendingOrphanSku,
  type SkuBomMapping,
} from '../data'

interface SkuBomTabProps {
  mappings: SkuBomMapping[]
  pendingOrphan: PendingOrphanSku | null
  onBindOrphan: (newMapping: SkuBomMapping) => void
}

const PLATFORM_FILTERS = [
  '全部平台',
  'Amazon US',
  'Wayfair US',
  'Walmart US',
  'Shopify DTC',
] as const

export function SkuBomTab({
  mappings,
  pendingOrphan,
  onBindOrphan,
}: SkuBomTabProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [platformFilter, setPlatformFilter] = useState<string>('全部平台')
  const [bindDialogOpen, setBindDialogOpen] = useState(false)

  // Quick bind form state
  const [selectedSku, setSelectedSku] = useState<string>('BS-DESK-001')
  const [customBoxes, setCustomBoxes] = useState<string>(
    'DESK-001-BOX1, DESK-001-BOX2'
  )
  const [customCbm, setCustomCbm] = useState<string>('0.18')

  const handleSelectCatalogSku = (sku: string) => {
    setSelectedSku(sku)
    const found = STANDARD_SKU_CATALOG.find((item) => item.sku === sku)
    if (found) {
      setCustomBoxes(found.wmsBoxCodes.join(', '))
      setCustomCbm(found.volumeCbm.toFixed(2))
    }
  }

  const handleConfirmBind = () => {
    if (!pendingOrphan) return
    const found = STANDARD_SKU_CATALOG.find((item) => item.sku === selectedSku)
    const boxList = customBoxes
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const parsedCbm = Math.max(0.01, Number(customCbm) || 0.18)

    const newMapping: SkuBomMapping = {
      id: `map-orphan-${Date.now()}`,
      platform: pendingOrphan.platform,
      channelMode: pendingOrphan.channelMode,
      externalCode: `${pendingOrphan.externalCode} / AMZ-NEW-88X`,
      externalCodeType: 'ASIN / MSKU',
      internalSku: selectedSku,
      productName: found ? found.name : 'Bestier 新品家具',
      boxCount: Math.max(1, boxList.length),
      wmsBoxCodes: boxList.length > 0 ? boxList : ['NEW-88X-BOX1'],
      volumeCbm: parsedCbm,
      status: 'newly_bound',
      updatedAt: '2026-02-28',
    }

    onBindOrphan(newMapping)
    setBindDialogOpen(false)
    toast.success(
      `已完成 ${pendingOrphan.externalCode} → ${selectedSku} 绑定，关联订单 ${pendingOrphan.relatedOrderNo} 已解锁重算`
    )
  }

  const filteredMappings = mappings.filter((item) => {
    const q = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !q ||
      item.externalCode.toLowerCase().includes(q) ||
      item.internalSku.toLowerCase().includes(q) ||
      item.productName.toLowerCase().includes(q) ||
      item.wmsBoxCodes.some((box) => box.toLowerCase().includes(q))
    const matchesPlatform =
      platformFilter === '全部平台' || item.platform === platformFilter
    return matchesSearch && matchesPlatform
  })

  return (
    <div className='flex flex-col gap-4'>
      {pendingOrphan ? (
        <div className='flex items-center justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/5 px-3.5 py-2 text-xs'>
          <div className='flex min-w-0 items-center gap-2'>
            <StatusDot
              tone='warning'
              className='shrink-0'
              label='待补录'
            />
            <span className='truncate text-foreground'>
              存在 1 条待补录 SKU 映射异常单据（
              <span className='font-mono font-medium'>
                {pendingOrphan.relatedOrderNo}
              </span>
              ）
            </span>
          </div>
          <button
            type='button'
            onClick={() => setBindDialogOpen(true)}
            className='shrink-0 cursor-pointer font-medium whitespace-nowrap text-amber-700 hover:underline dark:text-amber-400'
          >
            查看异常 →
          </button>
        </div>
      ) : (
        <div className='flex items-center justify-between gap-3 rounded-md border bg-muted/30 px-3.5 py-2 text-xs'>
          <StatusDot
            tone='success'
            label='当前账期所有外部平台 SKU 均已完成映射，原异常单据 AMZ-202602-9102（B0D9NEW88X）已进入 DWD 核算重算队列'
            className='min-w-0 truncate'
          />
        </div>
      )}

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='relative w-full sm:w-72'>
          <Search className='absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder='搜索 ASIN / 标准 SKU / 子箱编码...'
            className='h-9 pl-8 text-sm'
          />
        </div>
        <div className='flex items-center gap-3'>
          <span className='text-xs text-muted-foreground tabular-nums'>
            共 {filteredMappings.length} 条映射
          </span>
          <Select value={platformFilter} onValueChange={setPlatformFilter}>
            <SelectTrigger className='h-9 w-36 text-xs'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLATFORM_FILTERS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className='rounded-lg border bg-card'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>内部标准 SKU</TableHead>
              <TableHead>外部平台</TableHead>
              <TableHead>外部编码</TableHead>
              <TableHead>拆箱方式</TableHead>
              <TableHead>海外仓子箱编码</TableHead>
              <TableHead className='text-right'>单件体积 (CBM)</TableHead>
              <TableHead>状态</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMappings.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className='flex flex-col gap-0.5'>
                    <span className='font-mono text-sm font-semibold'>
                      {item.internalSku}
                    </span>
                    <span className='max-w-[180px] truncate text-xs text-muted-foreground'>
                      {item.productName}
                    </span>
                  </div>
                </TableCell>
                <TableCell className='whitespace-nowrap'>
                  <div className='flex items-center gap-1.5 text-xs'>
                    <span className='text-foreground'>{item.platform}</span>
                    <span className='rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground'>
                      {item.channelMode}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className='flex flex-col gap-0.5'>
                    <span className='font-mono text-xs font-medium text-foreground'>
                      {item.externalCode}
                    </span>
                    <span className='text-[11px] text-muted-foreground'>
                      {item.externalCodeType}
                    </span>
                  </div>
                </TableCell>
                <TableCell className='text-xs text-muted-foreground tabular-nums whitespace-nowrap'>
                  {item.boxCount > 1 ? `拆 ${item.boxCount} 箱` : '单箱直发'}
                </TableCell>
                <TableCell>
                  <div className='flex flex-wrap gap-1'>
                    {item.wmsBoxCodes.map((box) => (
                      <span
                        key={box}
                        className='rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground'
                      >
                        {box}
                      </span>
                    ))}
                  </div>
                </TableCell>
                <TableCell className='text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap'>
                  {item.volumeCbm.toFixed(2)}
                </TableCell>
                <TableCell className='whitespace-nowrap'>
                  {item.status === 'newly_bound' ? (
                    <StatusDot tone='info' label='刚补录生效' />
                  ) : (
                    <span className='text-xs text-muted-foreground'>已生效</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Sheet open={bindDialogOpen} onOpenChange={setBindDialogOpen}>
        <SheetContent side='right' size='l2'>
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Link2 className='h-4 w-4 text-primary' />
              待补录 SKU 映射异常详情与快速绑定
            </SheetTitle>
            <SheetDescription>
              将外部编码{' '}
              <span className='font-mono font-semibold text-foreground'>
                {pendingOrphan?.externalCode}
              </span>
              （关联订单{' '}
              <span className='font-mono font-semibold text-foreground'>
                {pendingOrphan?.relatedOrderNo}
              </span>
              ）映射至内部标准 SKU 与海外仓拆箱 BOM，补录后自动触发 DWD 核算重算。
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='flex flex-col gap-5'>
              {pendingOrphan && (
                <div className='grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-4 text-xs sm:grid-cols-4'>
                  <div>
                    <div className='text-muted-foreground'>关联异常单据</div>
                    <div className='mt-1 font-mono font-medium text-foreground'>
                      {pendingOrphan.relatedOrderNo}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>外部新品编码</div>
                    <div className='mt-1 font-mono font-medium text-foreground'>
                      {pendingOrphan.externalCode}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>渠道与模式</div>
                    <div className='mt-1 font-medium text-foreground'>
                      {pendingOrphan.platform} · {pendingOrphan.channelMode}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>拦截发现时间</div>
                    <div className='mt-1 font-mono text-foreground tabular-nums'>
                      {pendingOrphan.detectedAt}
                    </div>
                  </div>
                </div>
              )}

              <div className='space-y-2'>
                <Label htmlFor='bind-internal-sku'>目标内部标准 SKU</Label>
                <Select
                  value={selectedSku}
                  onValueChange={handleSelectCatalogSku}
                >
                  <SelectTrigger id='bind-internal-sku'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STANDARD_SKU_CATALOG.map((item) => (
                      <SelectItem key={item.sku} value={item.sku}>
                        {item.sku} · {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='bind-box-codes'>
                  海外仓拆箱子箱编码（多个子箱用逗号分隔）
                </Label>
                <Input
                  id='bind-box-codes'
                  value={customBoxes}
                  onChange={(e) => setCustomBoxes(e.target.value)}
                  className='font-mono text-xs'
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='bind-cbm'>单件体积（CBM）</Label>
                <Input
                  id='bind-cbm'
                  type='number'
                  step='0.01'
                  min='0.01'
                  value={customCbm}
                  onChange={(e) => setCustomCbm(e.target.value)}
                  className='tabular-nums'
                />
                <p className='text-xs text-muted-foreground'>
                  用于头程海运与海外仓月租分摊权重计算。
                </p>
              </div>
            </div>
          </div>

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setBindDialogOpen(false)}>
                取消
              </Button>
              <Button onClick={handleConfirmBind}>确认绑定并重算单据</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
