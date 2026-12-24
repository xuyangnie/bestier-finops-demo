import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import {
  type AllocationVersionRecord,
  type ComputedSkuProfitRow,
  type Currency,
  computeSkuProfitRows,
} from './data'

const INITIAL_VERSION_HISTORY: AllocationVersionRecord[] = [
  {
    version: 'v1',
    publishedAt: '2026-02-27 10:05',
    publisher: '业务财务 · 李静',
    ruleCode: 'FM-CBM-SOLD-v2 / AD-NETSALES-v1',
    summary: '已纳入采购、头程、佣金、尾程、广告及售后；2 月美仓 A 仓租尚未发布',
    deskProfitUsd: 11088,
    deskUnitContribution: 26.4,
    cabProfitUsd: 5508,
    cabUnitContribution: 15.3,
    diProfitUsd: 17190,
  },
]

interface SkuProfitContextValue {
  currency: Currency
  setCurrency: (c: Currency) => void
  rentPublished: boolean
  unmappedDemoEnabled: boolean
  setUnmappedDemoEnabled: (enabled: boolean) => void
  unmappedResolved: boolean
  versionHistory: AllocationVersionRecord[]
  justPublishedNotice: boolean
  setJustPublishedNotice: (show: boolean) => void
  highlightedRowId: string | null
  setHighlightedRowId: (id: string | null) => void
  compareSku: string
  setCompareSku: (sku: string) => void
  rentDrawerOpen: boolean
  setRentDrawerOpen: (open: boolean) => void
  allRows: ComputedSkuProfitRow[]
  publishRent: () => void
  resolveUnmapped: () => void
  resetDemo: () => void
}

const SkuProfitContext = createContext<SkuProfitContextValue | null>(null)

export function SkuProfitProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('USD')
  const [rentPublished, setRentPublished] = useState(false)
  const [unmappedDemoEnabled, setUnmappedDemoEnabledState] = useState(false)
  const [unmappedResolved, setUnmappedResolved] = useState(false)
  const [versionHistory, setVersionHistory] = useState<
    AllocationVersionRecord[]
  >(INITIAL_VERSION_HISTORY)
  const [justPublishedNotice, setJustPublishedNotice] = useState(false)
  const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null)
  const [compareSku, setCompareSku] = useState('BS-DESK-001')
  const [rentDrawerOpen, setRentDrawerOpen] = useState(false)

  const allRows = useMemo(
    () =>
      computeSkuProfitRows({
        rentPublished,
        unmappedResolved,
        unmappedDemoEnabled,
      }),
    [rentPublished, unmappedResolved, unmappedDemoEnabled]
  )

  const setUnmappedDemoEnabled = (enabled: boolean) => {
    setUnmappedDemoEnabledState(enabled)
    if (!enabled) setUnmappedResolved(false)
  }

  const publishRent = () => {
    if (rentPublished) return
    setRentPublished(true)
    setJustPublishedNotice(true)
    setVersionHistory((prev) => [
      {
        version: 'v2',
        publishedAt: '2026-02-28 16:40',
        publisher: '业务财务 · 聂旭阳',
        ruleCode: 'RENT-CBM-DAY-v1',
        summary:
          '发布 WH-US-202602-01 海外仓月租 $2,304（桌子 $1,512 + 边柜 $792，DI 不适用）',
        deskProfitUsd: 9576,
        deskUnitContribution: 22.8,
        cabProfitUsd: 4716,
        cabUnitContribution: 13.1,
        diProfitUsd: 17190,
      },
      ...prev,
    ])
  }

  const resolveUnmapped = () => {
    if (unmappedResolved) return
    setUnmappedResolved(true)
    setVersionHistory((prev) => [
      {
        version: 'v2.1',
        publishedAt: '2026-02-28 16:45',
        publisher: '运营主数据 + 业务财务',
        ruleCode: 'MAP-FIX-202602',
        summary:
          '修复 AMZ-DESK-63-NEW 映射至 BS-DESK-001，回补推广费 $480（守恒）',
        deskProfitUsd: rentPublished ? 9096 : 10608,
        deskUnitContribution: rentPublished ? 9096 / 420 : 10608 / 420,
        cabProfitUsd: rentPublished ? 4716 : 5508,
        cabUnitContribution: rentPublished ? 13.1 : 15.3,
        diProfitUsd: 17190,
      },
      ...prev,
    ])
  }

  const resetDemo = () => {
    setRentPublished(false)
    setUnmappedDemoEnabledState(false)
    setUnmappedResolved(false)
    setVersionHistory(INITIAL_VERSION_HISTORY)
    setJustPublishedNotice(false)
    setHighlightedRowId(null)
    toast.info('已重置 2026-02 模拟演示数据至发布前状态（v1）')
  }

  return (
    <SkuProfitContext.Provider
      value={{
        currency,
        setCurrency,
        rentPublished,
        unmappedDemoEnabled,
        setUnmappedDemoEnabled,
        unmappedResolved,
        versionHistory,
        justPublishedNotice,
        setJustPublishedNotice,
        highlightedRowId,
        setHighlightedRowId,
        compareSku,
        setCompareSku,
        rentDrawerOpen,
        setRentDrawerOpen,
        allRows,
        publishRent,
        resolveUnmapped,
        resetDemo,
      }}
    >
      {children}
    </SkuProfitContext.Provider>
  )
}

export function useSkuProfit() {
  const ctx = useContext(SkuProfitContext)
  if (!ctx) {
    throw new Error('useSkuProfit must be used within SkuProfitProvider')
  }
  return ctx
}
