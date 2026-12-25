import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { StatusDot } from '@/components/ui/status-dot'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { SkuBomTab } from '@/features/config-center/components/sku-bom-tab'
import {
  INITIAL_PENDING_ORPHAN_SKU,
  INITIAL_SKU_BOM_MAPPINGS,
  type PendingOrphanSku,
  type SkuBomMapping,
} from '@/features/config-center/data'

export const Route = createFileRoute('/_authenticated/config-center/sku-bom')({
  component: ConfigCenterSkuBomPage,
})

function ConfigCenterSkuBomPage() {
  const [skuMappings, setSkuMappings] = useState<SkuBomMapping[]>(
    INITIAL_SKU_BOM_MAPPINGS
  )
  const [pendingOrphan, setPendingOrphan] = useState<PendingOrphanSku | null>(
    INITIAL_PENDING_ORPHAN_SKU
  )

  const handleBindOrphan = (newMapping: SkuBomMapping) => {
    setSkuMappings((prev) => [newMapping, ...prev])
    setPendingOrphan(null)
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

      <Main className='flex flex-1 flex-col gap-5'>
        <div className='flex items-start justify-between gap-4'>
          <div className='min-w-0'>
            <div className='flex items-center gap-3'>
              <h1 className='text-2xl font-bold tracking-tight whitespace-nowrap'>
                SKU 与拆箱 BOM
              </h1>
              {pendingOrphan ? (
                <StatusDot
                  tone='warning'
                  label='1 条待映射新品'
                  className='shrink-0'
                />
              ) : (
                <StatusDot
                  tone='success'
                  label={`已生效 ${skuMappings.length} 条`}
                  className='shrink-0 tabular-nums'
                />
              )}
            </div>
            <p className='mt-1 truncate text-sm text-muted-foreground'>
              维护各渠道外部编码（ASIN / MSKU / Part Number）与内部标准
              SKU、海外仓子箱编码及单件体积（CBM）的映射关系
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <BusinessFlowMoreButton
              flowId='sku-bom'
              currentNodeId='cfg-step-1'
            />
          </div>
        </div>

        <SkuBomTab
          mappings={skuMappings}
          pendingOrphan={pendingOrphan}
          onBindOrphan={handleBindOrphan}
        />
      </Main>
    </>
  )
}
