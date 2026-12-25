import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConnectorsTab } from '@/features/config-center/components/connectors-tab'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import {
  INITIAL_AD_PLATFORM_CONNECTORS,
  INITIAL_ECOMMERCE_CONNECTORS,
  INITIAL_ERP_MID_CONNECTORS,
  INITIAL_PAYMENT_BANK_CONNECTORS,
  type AdPlatformConnector,
  type EcommercePlatformConnector,
  type ErpMidPlatformConnector,
  type PaymentBankConnector,
} from '@/features/config-center/data'

export const Route = createFileRoute(
  '/_authenticated/config-center/connectors'
)({
  component: ConfigCenterConnectorsPage,
})

function ConfigCenterConnectorsPage() {
  const [ecommerceList, setEcommerceList] = useState<
    EcommercePlatformConnector[]
  >(INITIAL_ECOMMERCE_CONNECTORS)
  const [paymentBankList, setPaymentBankList] = useState<
    PaymentBankConnector[]
  >(INITIAL_PAYMENT_BANK_CONNECTORS)
  const [erpMidList, setErpMidList] = useState<ErpMidPlatformConnector[]>(
    INITIAL_ERP_MID_CONNECTORS
  )
  const [adPlatformList, setAdPlatformList] = useState<AdPlatformConnector[]>(
    INITIAL_AD_PLATFORM_CONNECTORS
  )

  const totalCount =
    ecommerceList.length +
    paymentBankList.length +
    erpMidList.length +
    adPlatformList.length
  const enabledCount =
    ecommerceList.filter((i) => i.enabled).length +
    paymentBankList.filter((i) => i.enabled).length +
    erpMidList.filter((i) => i.enabled).length +
    adPlatformList.filter((i) => i.enabled).length
  const warningCount =
    ecommerceList.filter((i) => i.status === 'warning').length +
    paymentBankList.filter((i) => i.status === 'warning').length +
    erpMidList.filter((i) => i.status === 'warning').length +
    adPlatformList.filter((i) => i.status === 'warning').length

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
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>外部系统接入</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              按业务类型分标签管理电商平台、支付与银行、ERP
              与中台及广告平台的差异化接入凭据、科目映射与归因参数
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal tabular-nums'
            >
              已启用 {enabledCount} / {totalCount}
            </Badge>
            {warningCount > 0 && (
              <Badge
                variant='outline'
                className='border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs text-amber-700 tabular-nums dark:text-amber-300'
              >
                {warningCount} 个解析告警
              </Badge>
            )}
            <BusinessFlowMoreButton
              flowId='connectors'
              currentNodeId='cfg-step-1'
            />
          </div>
        </div>

        <ConnectorsTab
          ecommerceList={ecommerceList}
          paymentBankList={paymentBankList}
          erpMidList={erpMidList}
          adPlatformList={adPlatformList}
          onUpdateEcommerce={(updated) =>
            setEcommerceList((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            )
          }
          onUpdatePaymentBank={(updated) =>
            setPaymentBankList((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            )
          }
          onUpdateErpMid={(updated) =>
            setErpMidList((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            )
          }
          onUpdateAdPlatform={(updated) =>
            setAdPlatformList((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            )
          }
        />
      </Main>
    </>
  )
}
