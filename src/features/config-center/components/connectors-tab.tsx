import { useCallback, useState } from 'react'
import {
  Building2,
  Columns3,
  Database,
  DatabaseZap,
  Landmark,
  Megaphone,
  MoreHorizontal,
  PlugZap,
  Settings2,
  Store,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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
import { StatusDot } from '@/components/ui/status-dot'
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

type ConnectorTabKey = 'ecommerce' | 'payment-bank' | 'erp-mid' | 'ads'

interface ExtraColumnsState {
  // ecommerce
  ecomAuthMethod: boolean
  ecomCycle: boolean
  // payment-bank
  paySyncMethod: boolean
  payGlAccount: boolean
  payFrequency: boolean
  // erp-mid
  erpConnectionMethod: boolean
  erpLedgerCode: boolean
  erpEndpoint: boolean
  // ads
  adProfileId: boolean
  adAllocationBasis: boolean
}

const DEFAULT_EXTRA_COLUMNS: ExtraColumnsState = {
  ecomAuthMethod: false,
  ecomCycle: false,
  paySyncMethod: false,
  payGlAccount: false,
  payFrequency: false,
  erpConnectionMethod: false,
  erpLedgerCode: false,
  erpEndpoint: false,
  adProfileId: false,
  adAllocationBasis: false,
}

const EXTRA_COLUMN_CONFIG: Record<
  ConnectorTabKey,
  Array<{ key: keyof ExtraColumnsState; label: string }>
> = {
  ecommerce: [
    { key: 'ecomAuthMethod', label: '授权 / 拉取方式' },
    { key: 'ecomCycle', label: '结算周期与税口径' },
  ],
  'payment-bank': [
    { key: 'paySyncMethod', label: '流水同步方式' },
    { key: 'payGlAccount', label: '绑定总账科目' },
    { key: 'payFrequency', label: '同步频率' },
  ],
  'erp-mid': [
    { key: 'erpConnectionMethod', label: '连接方式' },
    { key: 'erpLedgerCode', label: '账套 / 主体编码' },
    { key: 'erpEndpoint', label: '接口端点' },
  ],
  ads: [
    { key: 'adProfileId', label: 'Profile ID' },
    { key: 'adAllocationBasis', label: '品牌广告分摊口径' },
  ],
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
  const [activeTab, setActiveTab] = useState<ConnectorTabKey>('ecommerce')
  const [testingId, setTestingId] = useState<string | null>(null)
  const [extraColumns, setExtraColumns] = useState<ExtraColumnsState>(
    DEFAULT_EXTRA_COLUMNS
  )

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

  const toggleExtraColumn = (key: keyof ExtraColumnsState) => {
    setExtraColumns((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const activeExtraOptions = EXTRA_COLUMN_CONFIG[activeTab]
  const activeExtraCount = activeExtraOptions.filter(
    (opt) => extraColumns[opt.key]
  ).length

  const renderConnectivityCell = (
    status: 'healthy' | 'warning',
    lastSyncAt: string,
    statusNote?: string
  ) => {
    if (status === 'warning') {
      return (
        <StatusDot
          tone='warning'
          label={`告警 · ${lastSyncAt}`}
          title={statusNote ?? '存在解析告警'}
          className='tabular-nums'
        />
      )
    }
    return (
      <StatusDot
        tone='success'
        label={`正常 · ${lastSyncAt}`}
        className='tabular-nums'
      />
    )
  }

  const renderValidationCell = (connectorId: string) => {
    const meta = getConnectorDatasetMeta(connectorId)
    const override = validationOverrides[connectorId]
    const health = override?.health ?? meta.validationHealth
    const summary = override?.summary ?? meta.validationSummary

    const tone =
      health === 'blocked'
        ? 'danger'
        : health === 'warning'
          ? 'warning'
          : 'success'

    return (
      <StatusDot
        tone={tone}
        className='max-w-[210px]'
        title={summary}
        label={<span className='block max-w-[190px] truncate'>{summary}</span>}
      />
    )
  }

  const renderModeAndDatasets = (modeLabel: string, connectorId: string) => {
    const meta = getConnectorDatasetMeta(connectorId)
    return (
      <div
        className='flex flex-col gap-0.5 text-xs'
        title={`挂接数据集：${meta.datasetNames.join(' · ')}`}
      >
        <span className='font-medium text-foreground'>{modeLabel}</span>
        <span className='text-muted-foreground tabular-nums'>
          {meta.datasetCount} 个数据集
        </span>
      </div>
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
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as ConnectorTabKey)}
      className='space-y-4'
    >
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <TabsList className='grid w-full grid-cols-2 sm:inline-grid sm:w-auto sm:grid-cols-4'>
          <TabsTrigger value='ecommerce' className='gap-1.5 text-xs'>
            <Store className='h-3.5 w-3.5' />
            电商平台
            <span className='text-[11px] text-muted-foreground tabular-nums'>
              {ecommerceList.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value='payment-bank' className='gap-1.5 text-xs'>
            <Landmark className='h-3.5 w-3.5' />
            支付与银行
            <span className='text-[11px] text-muted-foreground tabular-nums'>
              {paymentBankList.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value='erp-mid' className='gap-1.5 text-xs'>
            <Database className='h-3.5 w-3.5' />
            ERP 与中台
            <span className='text-[11px] text-muted-foreground tabular-nums'>
              {erpMidList.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value='ads' className='gap-1.5 text-xs'>
            <Megaphone className='h-3.5 w-3.5' />
            广告平台
            <span className='text-[11px] text-muted-foreground tabular-nums'>
              {adPlatformList.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='h-8 gap-1.5 text-xs'
            >
              <Columns3 className='h-3.5 w-3.5' />
              列设置
              {activeExtraCount > 0 && (
                <span className='rounded bg-muted px-1 text-[10px] tabular-nums'>
                  +{activeExtraCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align='end' className='w-56 p-3'>
            <div className='mb-2 text-xs font-medium text-foreground'>
              展开辅助列
            </div>
            <div className='space-y-2'>
              {activeExtraOptions.map((opt) => (
                <label
                  key={opt.key}
                  className='flex cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground'
                >
                  <Checkbox
                    checked={extraColumns[opt.key]}
                    onCheckedChange={() => toggleExtraColumn(opt.key)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
            <p className='mt-2.5 border-t pt-2 text-[11px] text-muted-foreground'>
              所有协议、频次与端点明细也可在点击行或编辑抽屉中查看。
            </p>
          </PopoverContent>
        </Popover>
      </div>

      {/* Tab 1: 电商平台 (6 default columns) */}
      <TabsContent value='ecommerce' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[260px]'>平台与站点</TableHead>
                <TableHead className='w-[150px]'>接入模式 / 数据集</TableHead>
                {extraColumns.ecomAuthMethod && (
                  <TableHead>授权 / 拉取方式</TableHead>
                )}
                {extraColumns.ecomCycle && (
                  <TableHead>结算周期与税口径</TableHead>
                )}
                <TableHead className='w-[150px]'>连通性</TableHead>
                <TableHead className='w-[220px]'>数据校验</TableHead>
                <TableHead className='w-[68px] text-center'>启用</TableHead>
                <TableHead className='w-[56px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ecommerceList.map((item) => (
                <TableRow
                  key={item.id}
                  className='cursor-pointer'
                  onClick={() => openDatasetCleaning(item.id, item.name)}
                >
                  <TableCell>
                    <div className='flex max-w-[250px] flex-col gap-0.5'>
                      <span className='truncate font-medium' title={item.name}>
                        {item.name}
                      </span>
                      <span
                        className='truncate text-xs text-muted-foreground'
                        title={`站点：${item.sites} · ID：${item.sellerOrVendorId}`}
                      >
                        {item.sites} ·{' '}
                        <span className='font-mono'>
                          {item.sellerOrVendorId}
                        </span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {renderModeAndDatasets(item.settlementMode, item.id)}
                  </TableCell>
                  {extraColumns.ecomAuthMethod && (
                    <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap'>
                      {item.authMethod}
                    </TableCell>
                  )}
                  {extraColumns.ecomCycle && (
                    <TableCell>
                      <div className='flex flex-col gap-0.5 text-xs'>
                        <span className='tabular-nums'>
                          {item.settlementCycle}
                        </span>
                        <span className='text-muted-foreground'>
                          {item.excludeSalesTax ? '已剔除价外税' : '含价外税'}
                        </span>
                      </div>
                    </TableCell>
                  )}
                  <TableCell>
                    {renderConnectivityCell(
                      item.status,
                      item.lastSyncAt,
                      item.statusNote
                    )}
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell
                    className='text-center'
                    onClick={(e) => e.stopPropagation()}
                  >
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

      {/* Tab 2: 支付与银行 (6 default columns) */}
      <TabsContent value='payment-bank' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[260px]'>机构与账户名</TableHead>
                <TableHead className='w-[150px]'>币种 / 数据集</TableHead>
                {extraColumns.paySyncMethod && (
                  <TableHead>流水同步方式</TableHead>
                )}
                {extraColumns.payGlAccount && (
                  <TableHead>绑定总账科目</TableHead>
                )}
                {extraColumns.payFrequency && <TableHead>同步频率</TableHead>}
                <TableHead className='w-[150px]'>连通性</TableHead>
                <TableHead className='w-[220px]'>数据校验</TableHead>
                <TableHead className='w-[68px] text-center'>启用</TableHead>
                <TableHead className='w-[56px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentBankList.map((item) => (
                <TableRow
                  key={item.id}
                  className='cursor-pointer'
                  onClick={() => openDatasetCleaning(item.id, item.accountName)}
                >
                  <TableCell>
                    <div className='flex max-w-[250px] flex-col gap-0.5'>
                      <div className='flex items-center gap-1.5'>
                        <span
                          className='truncate font-medium'
                          title={item.accountName}
                        >
                          {item.accountName}
                        </span>
                        <span className='shrink-0 font-mono text-xs text-muted-foreground'>
                          ****{item.accountSuffix}
                        </span>
                      </div>
                      <span
                        className='truncate text-xs text-muted-foreground'
                        title={item.institution}
                      >
                        {item.institution}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {renderModeAndDatasets(item.currency, item.id)}
                  </TableCell>
                  {extraColumns.paySyncMethod && (
                    <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                      {item.syncMethod}
                    </TableCell>
                  )}
                  {extraColumns.payGlAccount && (
                    <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap'>
                      {item.glAccount}
                    </TableCell>
                  )}
                  {extraColumns.payFrequency && (
                    <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                      {item.syncFrequency}
                    </TableCell>
                  )}
                  <TableCell>
                    {renderConnectivityCell(item.status, item.lastSyncAt)}
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell
                    className='text-center'
                    onClick={(e) => e.stopPropagation()}
                  >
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

      {/* Tab 3: ERP 与中台 (6 default columns) */}
      <TabsContent value='erp-mid' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[260px]'>系统名称</TableHead>
                <TableHead className='w-[160px]'>接入方向 / 数据集</TableHead>
                {extraColumns.erpConnectionMethod && (
                  <TableHead>连接方式</TableHead>
                )}
                {extraColumns.erpLedgerCode && (
                  <TableHead>账套 / 主体编码</TableHead>
                )}
                {extraColumns.erpEndpoint && <TableHead>接口端点</TableHead>}
                <TableHead className='w-[150px]'>连通性</TableHead>
                <TableHead className='w-[220px]'>数据校验</TableHead>
                <TableHead className='w-[68px] text-center'>启用</TableHead>
                <TableHead className='w-[56px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {erpMidList.map((item) => (
                <TableRow
                  key={item.id}
                  className='cursor-pointer'
                  onClick={() => openDatasetCleaning(item.id, item.name)}
                >
                  <TableCell>
                    <div className='flex max-w-[250px] flex-col gap-0.5'>
                      <span className='truncate font-medium' title={item.name}>
                        {item.name}
                      </span>
                      <span
                        className='truncate font-mono text-xs text-muted-foreground'
                        title={item.ledgerOrEntityCode}
                      >
                        {item.ledgerOrEntityCode}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {renderModeAndDatasets(item.direction, item.id)}
                  </TableCell>
                  {extraColumns.erpConnectionMethod && (
                    <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap'>
                      {item.connectionMethod}
                    </TableCell>
                  )}
                  {extraColumns.erpLedgerCode && (
                    <TableCell>
                      <div className='flex flex-col gap-0.5 text-xs'>
                        <span className='font-mono'>
                          {item.ledgerOrEntityCode}
                        </span>
                        {item.direction === '下游凭证推送' && (
                          <span className='text-[11px] text-muted-foreground'>
                            自动推凭证：{item.voucherPushEnabled ? '开启' : '关闭'}
                          </span>
                        )}
                      </div>
                    </TableCell>
                  )}
                  {extraColumns.erpEndpoint && (
                    <TableCell className='max-w-[220px] truncate font-mono text-xs text-muted-foreground'>
                      <span title={item.endpoint}>{item.endpoint}</span>
                    </TableCell>
                  )}
                  <TableCell>
                    {renderConnectivityCell(item.status, item.lastSyncAt)}
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell
                    className='text-center'
                    onClick={(e) => e.stopPropagation()}
                  >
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

      {/* Tab 4: 广告平台 (6 default columns) */}
      <TabsContent value='ads' className='m-0'>
        <div className='rounded-lg border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[260px]'>广告平台</TableHead>
                <TableHead className='w-[150px]'>归因窗口 / 数据集</TableHead>
                {extraColumns.adProfileId && <TableHead>Profile ID</TableHead>}
                {extraColumns.adAllocationBasis && (
                  <TableHead>品牌广告分摊口径</TableHead>
                )}
                <TableHead className='w-[150px]'>连通性</TableHead>
                <TableHead className='w-[220px]'>数据校验</TableHead>
                <TableHead className='w-[68px] text-center'>启用</TableHead>
                <TableHead className='w-[56px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adPlatformList.map((item) => (
                <TableRow
                  key={item.id}
                  className='cursor-pointer'
                  onClick={() => openDatasetCleaning(item.id, item.platform)}
                >
                  <TableCell>
                    <div className='flex max-w-[250px] flex-col gap-0.5'>
                      <span
                        className='truncate font-medium'
                        title={item.platform}
                      >
                        {item.platform}
                      </span>
                      <span
                        className='truncate font-mono text-xs text-muted-foreground'
                        title={item.profileId}
                      >
                        {item.profileId}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {renderModeAndDatasets(
                      `归因 ${item.attributionWindow}`,
                      item.id
                    )}
                  </TableCell>
                  {extraColumns.adProfileId && (
                    <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap'>
                      {item.profileId}
                    </TableCell>
                  )}
                  {extraColumns.adAllocationBasis && (
                    <TableCell className='max-w-[240px] truncate text-xs text-muted-foreground'>
                      <span title={item.brandAllocationBasis}>
                        {item.brandAllocationBasis}
                      </span>
                    </TableCell>
                  )}
                  <TableCell>
                    {renderConnectivityCell(item.status, item.lastSyncAt)}
                  </TableCell>
                  <TableCell>{renderValidationCell(item.id)}</TableCell>
                  <TableCell
                    className='text-center'
                    onClick={(e) => e.stopPropagation()}
                  >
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
        <SheetContent side='right' size='l2'>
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
                <div className='grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3.5 text-xs sm:grid-cols-3'>
                  <div>
                    <div className='text-muted-foreground'>授权 / 协议</div>
                    <div className='mt-0.5 font-mono font-medium'>
                      {editingEcom.authMethod}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>最近同步</div>
                    <div className='mt-0.5 tabular-nums font-medium'>
                      {editingEcom.lastSyncAt}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>挂接数据集</div>
                    <div className='mt-0.5 font-medium'>
                      {getConnectorDatasetMeta(editingEcom.id).datasetNames.join(
                        ' · '
                      )}
                    </div>
                  </div>
                </div>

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
                      开启后，平台代收代缴的美国各州销售税与欧洲 VAT
                      不计入净销售额与毛利基数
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
        <SheetContent side='right' size='l2'>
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
                <div className='grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3.5 text-xs sm:grid-cols-3'>
                  <div>
                    <div className='text-muted-foreground'>同步方式</div>
                    <div className='mt-0.5 font-medium'>
                      {editingPay.syncMethod}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>最近同步</div>
                    <div className='mt-0.5 tabular-nums font-medium'>
                      {editingPay.lastSyncAt}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>挂接数据集</div>
                    <div className='mt-0.5 font-medium'>
                      {getConnectorDatasetMeta(editingPay.id).datasetNames.join(
                        ' · '
                      )}
                    </div>
                  </div>
                </div>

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
        <SheetContent side='right' size='l2'>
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
                <div className='grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3.5 text-xs sm:grid-cols-3'>
                  <div>
                    <div className='text-muted-foreground'>连接协议</div>
                    <div className='mt-0.5 font-mono font-medium'>
                      {editingErp.connectionMethod}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>最近同步</div>
                    <div className='mt-0.5 tabular-nums font-medium'>
                      {editingErp.lastSyncAt}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>挂接数据集</div>
                    <div className='mt-0.5 font-medium'>
                      {getConnectorDatasetMeta(editingErp.id).datasetNames.join(
                        ' · '
                      )}
                    </div>
                  </div>
                </div>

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
        <SheetContent side='right' size='l2'>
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
                <div className='grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3.5 text-xs sm:grid-cols-2'>
                  <div>
                    <div className='text-muted-foreground'>最近同步</div>
                    <div className='mt-0.5 tabular-nums font-medium'>
                      {editingAd.lastSyncAt}
                    </div>
                  </div>
                  <div>
                    <div className='text-muted-foreground'>挂接数据集</div>
                    <div className='mt-0.5 font-medium'>
                      {getConnectorDatasetMeta(editingAd.id).datasetNames.join(
                        ' · '
                      )}
                    </div>
                  </div>
                </div>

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
                    无法直归单品的品牌词与店铺级广告花费将按此规则分摊至 SKU
                    损益表。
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
