import { useState } from 'react'
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Link2,
  PackageCheck,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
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
        <Alert className='border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-200'>
          <AlertTriangle className='h-4 w-4 text-amber-600 dark:text-amber-400' />
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <AlertTitle className='flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300'>
                <span>检测到 1 条待映射新品编码，质量校验已拦截</span>
                <Badge
                  variant='outline'
                  className='border-amber-500/50 bg-amber-500/15 font-mono text-xs text-amber-800 dark:text-amber-300'
                >
                  {pendingOrphan.externalCode}
                </Badge>
              </AlertTitle>
              <AlertDescription className='mt-1 text-xs text-amber-900/90 dark:text-amber-200/90'>
                关联异常单据：
                <span className='mx-1 font-mono font-semibold'>
                  {pendingOrphan.relatedOrderNo}
                </span>
                （{pendingOrphan.platform} · {pendingOrphan.channelMode}，发现时间{' '}
                <span className='tabular-nums'>{pendingOrphan.detectedAt}</span>
                ）。补录内部标准 SKU 与海外仓拆箱 BOM 后即可自动触发重算。
              </AlertDescription>
            </div>
            <Button
              size='sm'
              className='gap-1.5 bg-amber-600 text-white hover:bg-amber-700'
              onClick={() => setBindDialogOpen(true)}
            >
              <Link2 className='h-4 w-4' />
              快速绑定 SKU
            </Button>
          </div>
        </Alert>
      ) : (
        <Alert className='border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200'>
          <CheckCircle2 className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
          <AlertTitle className='font-semibold text-emerald-800 dark:text-emerald-300'>
            当前账期所有外部平台 SKU 均已完成映射
          </AlertTitle>
          <AlertDescription className='text-xs text-emerald-900/90 dark:text-emerald-200/90'>
            原待映射新品 <span className='font-mono font-medium'>B0D9NEW88X</span>
            （关联订单 <span className='font-mono font-medium'>AMZ-202602-9102</span>
            ）已补录完成并进入 DWD 核算重算队列。
          </AlertDescription>
        </Alert>
      )}

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='relative w-full sm:w-72'>
          <Search className='absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder='搜索 ASIN / 标准 SKU / 子箱编码...'
            className='pl-8'
          />
        </div>
        <div className='flex items-center gap-3'>
          <span className='text-xs text-muted-foreground tabular-nums'>
            共 {filteredMappings.length} 条映射
          </span>
          <Select value={platformFilter} onValueChange={setPlatformFilter}>
            <SelectTrigger className='w-36'>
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
                  <TableHead>外部平台与编码</TableHead>
                  <TableHead>内部标准 SKU 与商品</TableHead>
                  <TableHead>海外仓拆箱 BOM（子箱编码）</TableHead>
                  <TableHead className='text-right'>单件体积 (CBM)</TableHead>
                  <TableHead>状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMappings.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className='flex flex-col gap-1'>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-xs font-medium text-muted-foreground'>
                            {item.platform}
                          </span>
                          <Badge variant='outline' className='text-[10px]'>
                            {item.channelMode}
                          </Badge>
                        </div>
                        <span className='font-mono text-xs font-medium'>
                          {item.externalCode}
                        </span>
                        <span className='text-[11px] text-muted-foreground'>
                          {item.externalCodeType}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-col gap-0.5'>
                        <span className='font-mono text-sm font-semibold'>
                          {item.internalSku}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {item.productName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className='flex flex-col gap-1.5'>
                        <div className='flex items-center gap-1.5 text-xs'>
                          <Box className='h-3.5 w-3.5 text-muted-foreground' />
                          <span className='font-medium tabular-nums'>
                            {item.boxCount > 1 ? `拆 ${item.boxCount} 箱` : '单箱直发'}
                          </span>
                        </div>
                        <div className='flex flex-wrap gap-1'>
                          {item.wmsBoxCodes.map((box) => (
                            <Badge
                              key={box}
                              variant='secondary'
                              className='font-mono text-[11px] font-normal'
                            >
                              {box}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className='text-right font-mono text-sm font-medium tabular-nums'>
                      {item.volumeCbm.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {item.status === 'newly_bound' ? (
                        <Badge className='gap-1 bg-emerald-600 text-white hover:bg-emerald-600'>
                          <PackageCheck className='h-3 w-3' />
                          刚补录生效
                        </Badge>
                      ) : (
                        <Badge
                          variant='outline'
                          className='border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        >
                          已生效
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
        </Table>
      </div>

      <Sheet open={bindDialogOpen} onOpenChange={setBindDialogOpen}>
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Link2 className='h-4 w-4 text-primary' />
              快速绑定待映射新品 SKU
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
              ）映射至内部标准 SKU 与海外仓拆箱 BOM。
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 overflow-y-auto px-6 py-5'>
            <div className='flex flex-col gap-4'>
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
