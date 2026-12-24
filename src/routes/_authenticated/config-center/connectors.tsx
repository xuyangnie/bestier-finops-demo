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
import {
  INITIAL_CONNECTORS,
  type ConnectorItem,
} from '@/features/config-center/data'

export const Route = createFileRoute(
  '/_authenticated/config-center/connectors'
)({
  component: ConfigCenterConnectorsPage,
})

function ConfigCenterConnectorsPage() {
  const [connectors, setConnectors] =
    useState<ConnectorItem[]>(INITIAL_CONNECTORS)

  const enabledCount = connectors.filter((c) => c.enabled).length
  const warningCount = connectors.filter((c) => c.status === 'warning').length

  const handleToggleConnector = (id: string, enabled: boolean) => {
    setConnectors((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled } : item))
    )
  }

  const handleUpdateConnector = (updated: ConnectorItem) => {
    setConnectors((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    )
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
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>渠道连接器</h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              管理 3P / DSV / DI / DTC 平台及内部 ERP、海外仓 WMS
              的数据接入凭据、同步频率与增量滑动窗口
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal tabular-nums'
            >
              已启用 {enabledCount} / {connectors.length}
            </Badge>
            {warningCount > 0 && (
              <Badge
                variant='outline'
                className='border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs text-amber-700 tabular-nums dark:text-amber-300'
              >
                {warningCount} 个字段变更告警
              </Badge>
            )}
          </div>
        </div>

        <ConnectorsTab
          connectors={connectors}
          onToggleConnector={handleToggleConnector}
          onUpdateConnector={handleUpdateConnector}
        />
      </Main>
    </>
  )
}
