import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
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

      <Main className='flex flex-1 flex-col gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>
              SKU 与拆箱 BOM
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              维护各渠道外部编码（ASIN / MSKU / Part Number）与内部标准
              SKU、海外仓子箱编码及单件体积（CBM）的映射关系
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='outline'
              className='px-3 py-1 text-xs font-normal tabular-nums'
            >
              已生效 {skuMappings.length} 条
            </Badge>
            {pendingOrphan ? (
              <Badge
                variant='outline'
                className='border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs text-amber-700 tabular-nums dark:text-amber-300'
              >
                1 条待映射新品
              </Badge>
            ) : (
              <Badge
                variant='outline'
                className='border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-700 dark:text-emerald-300'
              >
                待映射已清零
              </Badge>
            )}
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
