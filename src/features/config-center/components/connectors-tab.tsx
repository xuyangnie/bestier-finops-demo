import { useCallback, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Database,
  DatabaseZap,
  Landmark,
  Megaphone,
  MoreHorizontal,
  PlugZap,
  Settings2,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  AdPlatformConnector,
  EcommercePlatformConnector,
  ErpMidPlatformConnector,
  PaymentBankConnector,
} from '../data'
import {
  getConnectorDatasetMeta,
  type ValidationHealth,
} from '../ingestion-cleaning-data'
import {
  DatasetCleaningSheet,
  type DatasetCleaningTarget,
} from './dataset-cleaning-sheet'

interface ConnectorsTabProps {
  ecommerceList: EcommercePlatformConnector[]
  paymentBankList: PaymentBankConnector[]
  erpMidList: ErpMidPlatformConnector[]
  adPlatformList: AdPlatformConnector[]
  onUpdateEcommerce: (updated: EcommercePlatformConnector) => void
  onUpdatePaymentBank: (updated: PaymentBankConnector) => void
  onUpdateErpMid: (updated: ErpMidPlatformConnector) => void
  onUpdateAdPlatform: (updated: AdPlatformConnector) => void
}

const SYNC_FREQ_OPTIONS = [
  '每 1 小时',
  '每 2 小时',
  '每 4 小时',
  '每日 06:00',
  '每日 08:00',
]

const ATTRIBUTION_WINDOW_OPTIONS: Array<'7天' | '14天' | '30天'> = [
  '7天',
  '14天',
  '30天',
]

const AD_ALLOCATION_OPTIONS = [
  '按同店铺净销售额占比（剔除价外税）',
  '按独立站着陆页 SKU 成交额占比',
  '按曝光点击归因权重分摊',
  '按当期出库件数占比分摊',
]

export function ConnectorsTab({
  ecommerceList,
  paymentBankList,
  erpMidList,
  adPlatformList,
  onUpdateEcommerce,
  onUpdatePaymentBank,
  onUpdateErpMid,
  onUpdateAdPlatform,
}: ConnectorsTabProps) {
  const [activeTab, setActiveTab] = useState('ecommerce')
  const [testingId, setTestingId] = useState<string | null>(null)

  // 1. Ecommerce Sheet state
  const [editingEcom, setEditingEcom] =
    useState<EcommercePlatformConnector | null>(null)
  const [ecomSellerId, setEcomSellerId] = useState('')
  const [ecomSites, setEcomSites] = useState('')
  const [ecomCycle, setEcomCycle] = useState('')
  const [ecomExcludeTax, setEcomExcludeTax] = useState(true)

  // 2. Payment & Bank Sheet state
  const [editingPay, setEditingPay] = useState<PaymentBankConnector | null>(
    null
  )
  const [paySuffix, setPaySuffix] = useState('')
  const [payCurrency, setPayCurrency] = useState('')
  const [payFreq, setPayFreq] = useState('')
  const [payGlAccount, setPayGlAccount] = useState('')

  // 3. ERP & Mid-Platform Sheet state
  const [editingErp, setEditingErp] = useState<ErpMidPlatformConnector | null>(
    null
  )
  const [erpEndpoint, setErpEndpoint] = useState('')
  const [erpLedgerCode, setErpLedgerCode] = useState('')
  const [erpVoucherPush, setErpVoucherPush] = useState(false)

  // 4. Ad Platform Sheet state
  const [editingAd, setEditingAd] = useState<AdPlatformConnector | null>(null)
  const [adProfileId, setAdProfileId] = useState('')
  const [adWindow, setAdWindow] = useState<'7天' | '14天' | '30天'>('14天')
  const [adAllocationBasis, setAdAllocationBasis] = useState('')

  // 5. Dataset & Cleaning Sheet state
  const [cleaningTarget, setCleaningTarget] =
    useState<DatasetCleaningTarget | null>(null)
  const [validationOverrides, setValidationOverrides] = useState<
    Record<string, { health: ValidationHealth; summary: string }>
  >({})

  const handleValidationSync = useCallback(
    (connectorId: string, health: ValidationHealth, summary: string) => {
      setValidationOverrides((prev) => {
        const current = prev[connectorId]
        if (current?.health === health && current?.summary === summary) {
          return prev
        }
        return {
          ...prev,
          [connectorId]: { health, summary },
        }
      })
    },
    []
  )

  const openDatasetCleaning = (connectorId: string, connectorName: string) => {
    const meta = getConnectorDatasetMeta(connectorId)
    setCleaningTarget({
      connectorId,
      connectorName,
      defaultPresetId: meta.defaultPresetId,
    })
  }

  const renderValidationCell = (connectorId: string) => {
    const meta = getConnectorDatasetMeta(connectorId)
    const override = validationOverrides[connectorId]
    const health = override?.health ?? meta.validationHealth
    const summary = override?.summary ?? meta.validationSummary

    if (health === 'blocked') {
      return (
        <div className='flex items-center gap-1 text-xs text-destructive'>
          <AlertCircle className='h-3.5 w-3.5 shrink-0' />
          <span className='line-clamp-1' title={summary}>
            {summary}
          </span>
        </div>
      )
    }

    if (health === 'warning') {
      return (
        <div className='flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400'>
          <AlertTriangle className='h-3.5 w-3.5 shrink-0' />
          <span className='line-clamp-1' title={summary}>
            {summary}
          </span>
        </div>
      )
    }

    return (
      <div className='flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400'>
        <ShieldCheck className='h-3.5 w-3.5 shrink-0' />
        <span className='line-clamp-1' title={summary}>
          {summary}
        </span>
      </div>
    )
  }

  const renderDatasetBadge = (connectorId: string) => {
    const meta = getConnectorDatasetMeta(connectorId)
    return (
      <span
        className='inline-flex items-center gap-1 text-[11px] text-muted-foreground'
        title={meta.datasetNames.join(' · ')}
      >
        <Badge
          variant='outline'
          className='h-4 px-1.5 text-[10px] font-normal tabular-nums'
        >
          {meta.datasetCount} 个数据集
        </Badge>
        <span className='truncate'>{meta.datasetNames.join(' · ')}</span>
      </span>
    )
  }

  const handleTestConnection = (
    id: string,
    name: string,
    status: 'healthy' | 'warning',
    statusNote?: string
  ) => {
    setTestingId(id)
    window.setTimeout(() => {
      setTestingId(null)
      if (status === 'warning') {
        toast.warning(
          `「${name}」通道连通正常（164ms），但存在解析告警：${statusNote ?? '请检查字段映射'}`
        )
      } else {
        toast.success(`「${name}」连接测试通过（延迟 108ms，授权有效）`)
      }
    }, 400)
  }

  // Open handlers
  const openEditEcom = (item: EcommercePlatformConnector) => {
    setEditingEcom(item)
    setEcomSellerId(item.sellerOrVendorId)
    setEcomSites(item.sites)
    setEcomCycle(item.settlementCycle)
    setEcomExcludeTax(item.excludeSalesTax)
  }

  const openEditPay = (item: PaymentBankConnector) => {
    setEditingPay(item)
    setPaySuffix(item.accountSuffix)
    setPayCurrency(item.currency)
    setPayFreq(item.syncFrequency)
    setPayGlAccount(item.glAccount)
  }

  const openEditErp = (item: ErpMidPlatformConnector) => {
    setEditingErp(item)
    setErpEndpoint(item.endpoint)
    setErpLedgerCode(item.ledgerOrEntityCode)
    setErpVoucherPush(item.voucherPushEnabled)
  }

  const openEditAd = (item: AdPlatformConnector) => {
    setEditingAd(item)
    setAdProfileId(item.profileId)
    setAdWindow(item.attributionWindow)
    setAdAllocationBasis(item.brandAllocationBasis)
  }

  // Save handlers
  const saveEditEcom = () => {
    if (!editingEcom) return
    onUpdateEcommerce({
      ...editingEcom,
      sellerOrVendorId: ecomSellerId.trim() || editingEcom.sellerOrVendorId,
      sites: ecomSites.trim() || editingEcom.sites,
      settlementCycle: ecomCycle.trim() || editingEcom.settlementCycle,
      excludeSalesTax: ecomExcludeTax,
    })
    toast.success(`已保存「${editingEcom.name}」平台接入配置`)
    setEditingEcom(null)
  }

  const saveEditPay = () => {
    if (!editingPay) return
    onUpdatePaymentBank({
      ...editingPay,
      accountSuffix: paySuffix.trim() || editingPay.accountSuffix,
      currency: payCurrency.trim() || editingPay.currency,
      syncFrequency: payFreq || editingPay.syncFrequency,
      glAccount: payGlAccount.trim() || editingPay.glAccount,
    })
    toast.success(`已保存「${editingPay.accountName}」资金账户配置`)
    setEditingPay(null)
  }

  const saveEditErp = () => {
    if (!editingErp) return
    onUpdateErpMid({
      ...editingErp,
      endpoint: erpEndpoint.trim() || editingErp.endpoint,
      ledgerOrEntityCode: erpLedgerCode.trim() || editingErp.ledgerOrEntityCode,
      voucherPushEnabled: erpVoucherPush,
    })
    toast.success(`已保存「${editingErp.name}」系统集成配置`)
    setEditingErp(null)
  }

  const saveEditAd = () => {
    if (!editingAd) return
    onUpdateAdPlatform({
      ...editingAd,
      profileId: adProfileId.trim() || editingAd.profileId,
      attributionWindow: adWindow,
      brandAllocationBasis:
        adAllocationBasis.trim() || editingAd.brandAllocationBasis,
    })
    toast.success(`已保存「${editingAd.platform}」广告归因与分摊配置`)
    setEditingAd(null)
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className='space-y-4'>
      <TabsList className='grid w-full grid-cols-2 sm:w-auto sm:inline-grid sm:grid-cols-4'>
        <TabsTrigger value='ecommerce' className='gap-1.5 text-xs'>
          <Store className='h-3.5 w-3.5' />
          电商平台
          <Badge variant='secondary' className='ml-0.5 h-4 px-1.5 text-[10px] tabular-nums'>
            {ecommerceList.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value='payment-bank' className='gap-1.5 text-xs'>
          <Landmark className='h-3.5 w-3.5' />
          支付与银行
          <Badge variant='secondary' className='ml-0.5 h-4 px-1.5 text-[10px] tabular-nums'>
            {paymentBankList.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value='erp-mid' className='gap-1.5 text-xs'>
          <Database className='h-3.5 w-3.5' />
          ERP 与中台
          <Badge variant='secondary' className='ml-0.5 h-4 px-1.5 text-[10px] tabular-nums'>
            {erpMidList.length}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value='ads' className='gap-1.5 text-xs'>
          <Megaphone className='h-3.5 w-3.5' />
          广告平台
          <Badge variant='secondary' className='ml-0.5 h-4 px-1.5 text-[10px] tabular-nums'>
            {adPlatformList.length}
          </Badge>
        </TabsTrigger>
      </TabsList>

      {/* Tab 1: 电商平台 */}
      <TabsContent value='ecommerce' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[250px]'>平台与站点 / 挂接数据集</TableHead>
                <TableHead>结算模式</TableHead>
                <TableHead>授权 / 拉取方式</TableHead>
                <TableHead>结算周期</TableHead>
                <TableHead>连通性</TableHead>
                <TableHead>数据校验</TableHead>
                <TableHead className='text-center'>启用</TableHead>
                <TableHead className='text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ecommerceList.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className='flex flex-col gap-0.5'>
                      <span className='font-medium'>{item.name}</span>
                      <span className='text-xs text-muted-foreground'>
                        站点：{item.sites} · ID：
                        <span className='font-mono'>{item.sellerOrVendorId}</span>
                      </span>
                      {renderDatasetBadge(item.id)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant='secondary' className='text-xs'>
                      {item.settlementMode}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant='outline' className='font-mono text-xs font-normal'>
                      {item.authMethod}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col gap-0.5 text-xs'>
                      <span className='font-medium tabular-nums'>
                        {item.settlementCycle}
                      </span>
                      <span className='text-muted-foreground'>
                        {item.excludeSalesTax ? '已剔除价外税' : '含价外税口径'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400'>
                      <CheckCircle2 className='h-3.5 w-3.5 shrink-0' />
                      <span className='tabular-nums'>
                        连通正常 · {item.lastSyncAt}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell className='text-center'>
                    <Switch
                      checked={item.enabled}
                      onCheckedChange={(checked) => {
                        onUpdateEcommerce({ ...item, enabled: checked })
                        toast.success(
                          `已${checked ? '启用' : '暂停'}「${item.name}」同步`
                        )
                      }}
                      aria-label={`切换 ${item.name} 状态`}
                    />
                  </TableCell>
                  <TableCell className='text-right'>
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
                          onClick={() => openDatasetCleaning(item.id, item.name)}
                        >
                          <DatabaseZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          数据集与清洗
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditEcom(item)}>
                          <Settings2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          编辑接入配置
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={testingId === item.id}
                          onClick={() =>
                            handleTestConnection(
                              item.id,
                              item.name,
                              item.status,
                              item.statusNote
                            )
                          }
                        >
                          <PlugZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          测试连通性
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      {/* Tab 2: 支付与银行 */}
      <TabsContent value='payment-bank' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[240px]'>机构与账户名 / 挂接数据集</TableHead>
                <TableHead>币种</TableHead>
                <TableHead>流水同步方式</TableHead>
                <TableHead>绑定总账科目</TableHead>
                <TableHead>连通性</TableHead>
                <TableHead>数据校验</TableHead>
                <TableHead className='text-center'>启用</TableHead>
                <TableHead className='text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentBankList.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className='flex flex-col gap-0.5'>
                      <div className='flex items-center gap-2'>
                        <span className='font-medium'>{item.accountName}</span>
                        <span className='font-mono text-xs text-muted-foreground'>
                          ****{item.accountSuffix}
                        </span>
                      </div>
                      <span className='text-xs text-muted-foreground'>
                        机构：{item.institution} · {item.syncFrequency}
                      </span>
                      {renderDatasetBadge(item.id)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant='secondary' className='font-mono text-xs'>
                      {item.currency}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant='outline' className='font-normal'>
                      {item.syncMethod}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <code className='rounded bg-muted px-2 py-0.5 font-mono text-xs'>
                      {item.glAccount}
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400'>
                      <CheckCircle2 className='h-3.5 w-3.5 shrink-0' />
                      <span className='tabular-nums'>
                        连通正常 · {item.lastSyncAt}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell className='text-center'>
                    <Switch
                      checked={item.enabled}
                      onCheckedChange={(checked) => {
                        onUpdatePaymentBank({ ...item, enabled: checked })
                        toast.success(
                          `已${checked ? '启用' : '暂停'}「${item.accountName}」流水拉取`
                        )
                      }}
                      aria-label={`切换 ${item.accountName} 状态`}
                    />
                  </TableCell>
                  <TableCell className='text-right'>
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
                          onClick={() =>
                            openDatasetCleaning(item.id, item.accountName)
                          }
                        >
                          <DatabaseZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          数据集与清洗
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditPay(item)}>
                          <Settings2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          编辑接入配置
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={testingId === item.id}
                          onClick={() =>
                            handleTestConnection(
                              item.id,
                              item.accountName,
                              item.status
                            )
                          }
                        >
                          <PlugZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          测试连通性
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      {/* Tab 3: ERP 与中台 */}
      <TabsContent value='erp-mid' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[240px]'>系统名称 / 挂接数据集</TableHead>
                <TableHead>接入方向</TableHead>
                <TableHead>连接方式</TableHead>
                <TableHead>账套 / 主体编码</TableHead>
                <TableHead>连通性</TableHead>
                <TableHead>数据校验</TableHead>
                <TableHead className='text-center'>启用</TableHead>
                <TableHead className='text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {erpMidList.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className='flex flex-col gap-0.5'>
                      <span className='font-medium'>{item.name}</span>
                      <span className='line-clamp-1 font-mono text-[11px] text-muted-foreground'>
                        {item.endpoint}
                      </span>
                      {renderDatasetBadge(item.id)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        item.direction === '下游凭证推送'
                          ? 'secondary'
                          : 'outline'
                      }
                      className='text-xs font-normal'
                    >
                      {item.direction}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant='outline' className='font-mono text-xs font-normal'>
                      {item.connectionMethod}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col gap-0.5 text-xs'>
                      <span className='font-mono'>{item.ledgerOrEntityCode}</span>
                      {item.direction === '下游凭证推送' && (
                        <span className='text-[11px] text-muted-foreground'>
                          凭证自动推送：{item.voucherPushEnabled ? '已开启' : '已关闭'}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400'>
                      <CheckCircle2 className='h-3.5 w-3.5 shrink-0' />
                      <span className='tabular-nums'>
                        连通正常 · {item.lastSyncAt}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell className='text-center'>
                    <Switch
                      checked={item.enabled}
                      onCheckedChange={(checked) => {
                        onUpdateErpMid({ ...item, enabled: checked })
                        toast.success(
                          `已${checked ? '启用' : '暂停'}「${item.name}」连接`
                        )
                      }}
                      aria-label={`切换 ${item.name} 状态`}
                    />
                  </TableCell>
                  <TableCell className='text-right'>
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
                          onClick={() => openDatasetCleaning(item.id, item.name)}
                        >
                          <DatabaseZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          数据集与清洗
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditErp(item)}>
                          <Settings2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          编辑接入配置
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={testingId === item.id}
                          onClick={() =>
                            handleTestConnection(item.id, item.name, item.status)
                          }
                        >
                          <PlugZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          测试连通性
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      {/* Tab 4: 广告平台 */}
      <TabsContent value='ads' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[220px]'>广告平台 / 挂接数据集</TableHead>
                <TableHead>广告账户 Profile ID</TableHead>
                <TableHead>归因窗口</TableHead>
                <TableHead>品牌广告分摊口径</TableHead>
                <TableHead>连通性</TableHead>
                <TableHead>数据校验</TableHead>
                <TableHead className='text-center'>启用</TableHead>
                <TableHead className='text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adPlatformList.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className='flex flex-col gap-0.5'>
                      <span className='font-medium'>{item.platform}</span>
                      {renderDatasetBadge(item.id)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <code className='rounded bg-muted px-2 py-0.5 font-mono text-xs'>
                      {item.profileId}
                    </code>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant='outline'
                      className='border-sky-500/30 bg-sky-500/5 text-xs font-normal text-sky-700 tabular-nums dark:text-sky-300'
                    >
                      {item.attributionWindow}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-xs text-muted-foreground'>
                    {item.brandAllocationBasis}
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400'>
                      <CheckCircle2 className='h-3.5 w-3.5 shrink-0' />
                      <span className='tabular-nums'>
                        连通正常 · {item.lastSyncAt}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell className='text-center'>
                    <Switch
                      checked={item.enabled}
                      onCheckedChange={(checked) => {
                        onUpdateAdPlatform({ ...item, enabled: checked })
                        toast.success(
                          `已${checked ? '启用' : '暂停'}「${item.platform}」花费同步`
                        )
                      }}
                      aria-label={`切换 ${item.platform} 状态`}
                    />
                  </TableCell>
                  <TableCell className='text-right'>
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
                          onClick={() =>
                            openDatasetCleaning(item.id, item.platform)
                          }
                        >
                          <DatabaseZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          数据集与清洗
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditAd(item)}>
                          <Settings2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          编辑接入配置
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={testingId === item.id}
                          onClick={() =>
                            handleTestConnection(
                              item.id,
                              item.platform,
                              item.status
                            )
                          }
                        >
                          <PlugZap className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                          测试连通性
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      {/* Sheet 1: 电商平台配置 */}
      <Sheet
        open={Boolean(editingEcom)}
        onOpenChange={(open) => {
          if (!open) setEditingEcom(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Store className='h-4 w-4 text-primary' />
              电商平台接入配置
            </SheetTitle>
            <SheetDescription>
              {editingEcom?.name} · {editingEcom?.settlementMode} ·{' '}
              {editingEcom?.authMethod}
            </SheetDescription>
          </SheetHeader>

          {editingEcom && (
            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <div className='flex flex-col gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='ecom-seller-id'>Seller / Vendor ID</Label>
                  <Input
                    id='ecom-seller-id'
                    value={ecomSellerId}
                    onChange={(e) => setEcomSellerId(e.target.value)}
                    className='font-mono text-xs'
                  />
                </div>

                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label htmlFor='ecom-sites'>覆盖站点</Label>
                    <Input
                      id='ecom-sites'
                      value={ecomSites}
                      onChange={(e) => setEcomSites(e.target.value)}
                      placeholder='例如：US / DE / UK'
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='ecom-cycle'>平台结算周期</Label>
                    <Input
                      id='ecom-cycle'
                      value={ecomCycle}
                      onChange={(e) => setEcomCycle(e.target.value)}
                      placeholder='例如：每 14 天结算 / Net 30'
                    />
                  </div>
                </div>

                <Separator />

                <div className='flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3'>
                  <div className='space-y-0.5'>
                    <Label htmlFor='ecom-exclude-tax' className='text-sm'>
                      价外税自动剔除（Sales Tax / VAT）
                    </Label>
                    <p className='text-xs text-muted-foreground'>
                      开启后，平台代收代缴的美国各州销售税与欧洲 VAT 不计入净销售额与毛利基数
                    </p>
                  </div>
                  <Switch
                    id='ecom-exclude-tax'
                    checked={ecomExcludeTax}
                    onCheckedChange={setEcomExcludeTax}
                  />
                </div>
              </div>
            </div>
          )}

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setEditingEcom(null)}>
                取消
              </Button>
              <Button onClick={saveEditEcom}>保存配置</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Sheet 2: 支付与银行配置 */}
      <Sheet
        open={Boolean(editingPay)}
        onOpenChange={(open) => {
          if (!open) setEditingPay(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Landmark className='h-4 w-4 text-primary' />
              支付与银行账户配置
            </SheetTitle>
            <SheetDescription>
              {editingPay?.accountName} · {editingPay?.institution} ·{' '}
              {editingPay?.syncMethod}
            </SheetDescription>
          </SheetHeader>

          {editingPay && (
            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <div className='flex flex-col gap-4'>
                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label htmlFor='pay-suffix'>账户后缀（后 4 位）</Label>
                    <Input
                      id='pay-suffix'
                      value={paySuffix}
                      onChange={(e) => setPaySuffix(e.target.value)}
                      className='font-mono tabular-nums'
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='pay-currency'>账户币种</Label>
                    <Input
                      id='pay-currency'
                      value={payCurrency}
                      onChange={(e) => setPayCurrency(e.target.value)}
                      placeholder='例如：USD 或 EUR / USD'
                      className='font-mono'
                    />
                  </div>
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='pay-freq'>流水同步频率</Label>
                  <Select value={payFreq} onValueChange={setPayFreq}>
                    <SelectTrigger id='pay-freq'>
                      <SelectValue placeholder='选择同步频率' />
                    </SelectTrigger>
                    <SelectContent>
                      {SYNC_FREQ_OPTIONS.map((freq) => (
                        <SelectItem key={freq} value={freq}>
                          {freq}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className='space-y-2'>
                  <Label htmlFor='pay-gl'>对应会计总账科目</Label>
                  <Input
                    id='pay-gl'
                    value={payGlAccount}
                    onChange={(e) => setPayGlAccount(e.target.value)}
                    placeholder='例如：1002-01 银行存款-美元户'
                    className='font-mono text-xs'
                  />
                  <p className='text-xs text-muted-foreground'>
                    该资金账户同步的收付款流水在生成总账凭证时将自动映射至上述会计科目。
                  </p>
                </div>
              </div>
            </div>
          )}

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setEditingPay(null)}>
                取消
              </Button>
              <Button onClick={saveEditPay}>保存配置</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Sheet 3: ERP 与中台配置 */}
      <Sheet
        open={Boolean(editingErp)}
        onOpenChange={(open) => {
          if (!open) setEditingErp(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Building2 className='h-4 w-4 text-primary' />
              ERP 与中台系统配置
            </SheetTitle>
            <SheetDescription>
              {editingErp?.name} · {editingErp?.direction} ·{' '}
              {editingErp?.connectionMethod}
            </SheetDescription>
          </SheetHeader>

          {editingErp && (
            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <div className='flex flex-col gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='erp-endpoint'>接口 Endpoint / 连接串</Label>
                  <Input
                    id='erp-endpoint'
                    value={erpEndpoint}
                    onChange={(e) => setErpEndpoint(e.target.value)}
                    className='font-mono text-xs'
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='erp-ledger'>账套 / 核算主体编码</Label>
                  <Input
                    id='erp-ledger'
                    value={erpLedgerCode}
                    onChange={(e) => setErpLedgerCode(e.target.value)}
                    className='font-mono text-xs'
                  />
                </div>

                <Separator />

                <div className='flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3'>
                  <div className='space-y-0.5'>
                    <Label htmlFor='erp-voucher-push' className='text-sm'>
                      自动凭证推送开关
                    </Label>
                    <p className='text-xs text-muted-foreground'>
                      月结审批通过后自动向该财务总账系统推送汇总凭证与辅助核算明细
                    </p>
                  </div>
                  <Switch
                    id='erp-voucher-push'
                    checked={erpVoucherPush}
                    onCheckedChange={setErpVoucherPush}
                  />
                </div>
              </div>
            </div>
          )}

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setEditingErp(null)}>
                取消
              </Button>
              <Button onClick={saveEditErp}>保存配置</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Sheet 4: 广告平台配置 */}
      <Sheet
        open={Boolean(editingAd)}
        onOpenChange={(open) => {
          if (!open) setEditingAd(null)
        }}
      >
        <SheetContent
          side='right'
          className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
        >
          <SheetHeader className='border-b px-6 py-4 pe-12'>
            <SheetTitle className='flex items-center gap-2'>
              <Megaphone className='h-4 w-4 text-primary' />
              广告平台接入配置
            </SheetTitle>
            <SheetDescription>
              {editingAd?.platform} · 归因窗口与品牌广告分摊策略
            </SheetDescription>
          </SheetHeader>

          {editingAd && (
            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <div className='flex flex-col gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='ad-profile-id'>广告账户 Profile ID</Label>
                  <Input
                    id='ad-profile-id'
                    value={adProfileId}
                    onChange={(e) => setAdProfileId(e.target.value)}
                    className='font-mono text-xs'
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='ad-window'>广告归因回刷窗口</Label>
                  <Select
                    value={adWindow}
                    onValueChange={(v) =>
                      setAdWindow(v as '7天' | '14天' | '30天')
                    }
                  >
                    <SelectTrigger id='ad-window'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ATTRIBUTION_WINDOW_OPTIONS.map((w) => (
                        <SelectItem key={w} value={w}>
                          {w}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className='space-y-2'>
                  <Label htmlFor='ad-allocation'>品牌 / 公共广告分摊规则</Label>
                  <Select
                    value={adAllocationBasis}
                    onValueChange={setAdAllocationBasis}
                  >
                    <SelectTrigger id='ad-allocation'>
                      <SelectValue placeholder='选择分摊口径' />
                    </SelectTrigger>
                    <SelectContent>
                      {AD_ALLOCATION_OPTIONS.map((opt) => (
                        <SelectItem key={opt} value={opt}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className='text-xs text-muted-foreground'>
                    无法直归单品的品牌词与店铺级广告花费将按此规则分摊至 SKU 损益表。
                  </p>
                </div>
              </div>
            </div>
          )}

          <SheetFooter className='border-t px-6 py-4'>
            <div className='flex w-full items-center justify-end gap-2'>
              <Button variant='outline' onClick={() => setEditingAd(null)}>
                取消
              </Button>
              <Button onClick={saveEditAd}>保存配置</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Sheet 5: 数据集与清洗配置（75vw 宽抽屉） */}
      <DatasetCleaningSheet
        open={Boolean(cleaningTarget)}
        target={cleaningTarget}
        onOpenChange={(open) => {
          if (!open) setCleaningTarget(null)
        }}
        onValidationSync={handleValidationSync}
      />
    </Tabs>
  )
}
