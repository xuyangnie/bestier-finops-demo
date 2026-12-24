export type PeriodKey = '2026-02' | '2026-01'
export type WarehouseCode = 'LA-01' | 'NJ-02'
export type WarehouseFilter = 'ALL' | WarehouseCode

export interface BoxStock {
  boxCode: string
  label: string
  qty: number
}

export interface SkuWarehouseRecord {
  sku: string
  name: string
  unitCbm: number
  bomType: 'split-2' | 'single'
  bomLabel: string
  warehouse: WarehouseCode
  boxes: BoxStock[]
  sellableSets: number
  unkitBoxes: number
  unkitNote?: string
  inTransitSets: number
  dailySalesRate: number
  dos: number
  agedOver90Pct: number
  cbmDays: number
  allocatedRentUsd: number
}

export interface WarehouseRentBill {
  billNo: string
  period: PeriodKey
  warehouse: WarehouseCode
  warehouseName: string
  provider: string
  totalBillUsd: number
  totalCbmDays: number
  unitRatePerCbmDay: number
  unallocatedUsd: number
  items: {
    sku: string
    name: string
    unitCbm: number
    cbmDays: number
    sharePct: number
    allocatedUsd: number
  }[]
}

export interface InventoryKpiSummary {
  avgDos: number
  safetyDosThreshold: number
  itoOpsSpotDays: number
  itoFinanceTotalDays: number
  kittingLossRatePct: number
  totalUnkitBoxes: number
  kittingHighlight: string
  agedOver90Pct: number
  agedOver90OpsQtyPct: number
}

export interface AggregatedSkuRow {
  sku: string
  name: string
  unitCbm: number
  bomType: 'split-2' | 'single'
  bomLabel: string
  boxes: BoxStock[]
  boxSummaryText: string
  sellableSets: number
  unkitBoxes: number
  unkitNote?: string
  inTransitSets: number
  dos: number
  agedOver90Pct: number
  cbmDays: number
  allocatedRentUsd: number
  primaryWarehouse: WarehouseCode
  warehouseHint?: string
}

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: '2026-02', label: '2026-02（当前账期）' },
  { value: '2026-01', label: '2026-01（上月账期）' },
]

export const WAREHOUSE_OPTIONS: { value: WarehouseFilter; label: string }[] = [
  { value: 'ALL', label: '全部海外仓' },
  { value: 'LA-01', label: '美西仓 LA-01' },
  { value: 'NJ-02', label: '美东仓 NJ-02' },
]

export const INVENTORY_RECORDS: Record<PeriodKey, SkuWarehouseRecord[]> = {
  '2026-02': [
    // 美西仓 LA-01（2026-02 账单 $1,000.00 / 600 CBM·天）
    {
      sku: 'BS-DESK-001',
      name: 'Bestier 63" L 型电竞桌',
      unitCbm: 0.18,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'LA-01',
      boxes: [
        { boxCode: 'DESK-001-BOX1', label: 'BOX1', qty: 10 },
        { boxCode: 'DESK-001-BOX2', label: 'BOX2', qty: 8 },
      ],
      sellableSets: 8,
      unkitBoxes: 2,
      unkitNote: 'DESK-001-BOX1 多余 2 箱',
      inTransitSets: 24,
      dailySalesRate: 0.29,
      dos: 28,
      agedOver90Pct: 4.2,
      cbmDays: 120,
      allocatedRentUsd: 200,
    },
    {
      sku: 'BS-CAB-002',
      name: 'Bestier 工业风储物边柜',
      unitCbm: 0.11,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'LA-01',
      boxes: [{ boxCode: 'CAB-002-BOX1', label: 'BOX1', qty: 42 }],
      sellableSets: 42,
      unkitBoxes: 0,
      inTransitSets: 30,
      dailySalesRate: 0.66,
      dos: 64,
      agedOver90Pct: 6.5,
      cbmDays: 90,
      allocatedRentUsd: 150,
    },
    {
      sku: 'BS-TV-003',
      name: 'Bestier 70" LED 电视柜',
      unitCbm: 0.24,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'LA-01',
      boxes: [
        { boxCode: 'TV-003-BOX1', label: 'BOX1', qty: 14 },
        { boxCode: 'TV-003-BOX2', label: 'BOX2', qty: 11 },
      ],
      sellableSets: 11,
      unkitBoxes: 3,
      unkitNote: 'TV-003-BOX1 多余 3 箱',
      inTransitSets: 15,
      dailySalesRate: 0.27,
      dos: 41,
      agedOver90Pct: 19.8,
      cbmDays: 180,
      allocatedRentUsd: 300,
    },
    {
      sku: 'BS-SHELF-004',
      name: 'Bestier 5 层客厅书架',
      unitCbm: 0.09,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'LA-01',
      boxes: [{ boxCode: 'SHELF-004-BOX1', label: 'BOX1', qty: 68 }],
      sellableSets: 68,
      unkitBoxes: 0,
      inTransitSets: 20,
      dailySalesRate: 0.83,
      dos: 82,
      agedOver90Pct: 5.1,
      cbmDays: 60,
      allocatedRentUsd: 100,
    },
    {
      sku: 'BS-BAR-005',
      name: 'Bestier 家庭吧台酒柜',
      unitCbm: 0.16,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'LA-01',
      boxes: [
        { boxCode: 'BAR-005-BOX1', label: 'BOX1', qty: 19 },
        { boxCode: 'BAR-005-BOX2', label: 'BOX2', qty: 19 },
      ],
      sellableSets: 19,
      unkitBoxes: 0,
      inTransitSets: 12,
      dailySalesRate: 0.37,
      dos: 52,
      agedOver90Pct: 16.4,
      cbmDays: 150,
      allocatedRentUsd: 250,
    },

    // 美东仓 NJ-02（2026-02 账单 $800.00 / 400 CBM·天）
    {
      sku: 'BS-DESK-001',
      name: 'Bestier 63" L 型电竞桌',
      unitCbm: 0.18,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'NJ-02',
      boxes: [
        { boxCode: 'DESK-001-BOX1', label: 'BOX1', qty: 0 },
        { boxCode: 'DESK-001-BOX2', label: 'BOX2', qty: 0 },
      ],
      sellableSets: 0,
      unkitBoxes: 0,
      inTransitSets: 20,
      dailySalesRate: 0.22,
      dos: 0,
      agedOver90Pct: 0.0,
      cbmDays: 100,
      allocatedRentUsd: 200,
    },
    {
      sku: 'BS-CAB-002',
      name: 'Bestier 工业风储物边柜',
      unitCbm: 0.11,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'NJ-02',
      boxes: [{ boxCode: 'CAB-002-BOX1', label: 'BOX1', qty: 30 }],
      sellableSets: 30,
      unkitBoxes: 0,
      inTransitSets: 18,
      dailySalesRate: 0.52,
      dos: 58,
      agedOver90Pct: 7.8,
      cbmDays: 60,
      allocatedRentUsd: 120,
    },
    {
      sku: 'BS-TV-003',
      name: 'Bestier 70" LED 电视柜',
      unitCbm: 0.24,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'NJ-02',
      boxes: [
        { boxCode: 'TV-003-BOX1', label: 'BOX1', qty: 9 },
        { boxCode: 'TV-003-BOX2', label: 'BOX2', qty: 8 },
      ],
      sellableSets: 8,
      unkitBoxes: 1,
      unkitNote: 'TV-003-BOX1 多余 1 箱',
      inTransitSets: 12,
      dailySalesRate: 0.17,
      dos: 46,
      agedOver90Pct: 21.5,
      cbmDays: 120,
      allocatedRentUsd: 240,
    },
    {
      sku: 'BS-SHELF-004',
      name: 'Bestier 5 层客厅书架',
      unitCbm: 0.09,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'NJ-02',
      boxes: [{ boxCode: 'SHELF-004-BOX1', label: 'BOX1', qty: 45 }],
      sellableSets: 45,
      unkitBoxes: 0,
      inTransitSets: 15,
      dailySalesRate: 0.59,
      dos: 76,
      agedOver90Pct: 4.6,
      cbmDays: 40,
      allocatedRentUsd: 80,
    },
    {
      sku: 'BS-BAR-005',
      name: 'Bestier 家庭吧台酒柜',
      unitCbm: 0.16,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'NJ-02',
      boxes: [
        { boxCode: 'BAR-005-BOX1', label: 'BOX1', qty: 14 },
        { boxCode: 'BAR-005-BOX2', label: 'BOX2', qty: 16 },
      ],
      sellableSets: 14,
      unkitBoxes: 2,
      unkitNote: 'BAR-005-BOX2 多余 2 箱',
      inTransitSets: 10,
      dailySalesRate: 0.29,
      dos: 49,
      agedOver90Pct: 14.2,
      cbmDays: 80,
      allocatedRentUsd: 160,
    },
  ],

  '2026-01': [
    // 美西仓 LA-01（2026-01 账单 $960.00 / 600 CBM·天）
    {
      sku: 'BS-DESK-001',
      name: 'Bestier 63" L 型电竞桌',
      unitCbm: 0.18,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'LA-01',
      boxes: [
        { boxCode: 'DESK-001-BOX1', label: 'BOX1', qty: 16 },
        { boxCode: 'DESK-001-BOX2', label: 'BOX2', qty: 15 },
      ],
      sellableSets: 15,
      unkitBoxes: 1,
      unkitNote: 'DESK-001-BOX1 多余 1 箱',
      inTransitSets: 18,
      dailySalesRate: 0.3,
      dos: 50,
      agedOver90Pct: 3.5,
      cbmDays: 120,
      allocatedRentUsd: 192,
    },
    {
      sku: 'BS-CAB-002',
      name: 'Bestier 工业风储物边柜',
      unitCbm: 0.11,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'LA-01',
      boxes: [{ boxCode: 'CAB-002-BOX1', label: 'BOX1', qty: 50 }],
      sellableSets: 50,
      unkitBoxes: 0,
      inTransitSets: 20,
      dailySalesRate: 0.68,
      dos: 74,
      agedOver90Pct: 5.8,
      cbmDays: 90,
      allocatedRentUsd: 144,
    },
    {
      sku: 'BS-TV-003',
      name: 'Bestier 70" LED 电视柜',
      unitCbm: 0.24,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'LA-01',
      boxes: [
        { boxCode: 'TV-003-BOX1', label: 'BOX1', qty: 18 },
        { boxCode: 'TV-003-BOX2', label: 'BOX2', qty: 16 },
      ],
      sellableSets: 16,
      unkitBoxes: 2,
      unkitNote: 'TV-003-BOX1 多余 2 箱',
      inTransitSets: 10,
      dailySalesRate: 0.26,
      dos: 62,
      agedOver90Pct: 16.5,
      cbmDays: 180,
      allocatedRentUsd: 288,
    },
    {
      sku: 'BS-SHELF-004',
      name: 'Bestier 5 层客厅书架',
      unitCbm: 0.09,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'LA-01',
      boxes: [{ boxCode: 'SHELF-004-BOX1', label: 'BOX1', qty: 75 }],
      sellableSets: 75,
      unkitBoxes: 0,
      inTransitSets: 15,
      dailySalesRate: 0.85,
      dos: 88,
      agedOver90Pct: 4.4,
      cbmDays: 60,
      allocatedRentUsd: 96,
    },
    {
      sku: 'BS-BAR-005',
      name: 'Bestier 家庭吧台酒柜',
      unitCbm: 0.16,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'LA-01',
      boxes: [
        { boxCode: 'BAR-005-BOX1', label: 'BOX1', qty: 24 },
        { boxCode: 'BAR-005-BOX2', label: 'BOX2', qty: 24 },
      ],
      sellableSets: 24,
      unkitBoxes: 0,
      inTransitSets: 10,
      dailySalesRate: 0.36,
      dos: 67,
      agedOver90Pct: 13.8,
      cbmDays: 150,
      allocatedRentUsd: 240,
    },

    // 美东仓 NJ-02（2026-01 账单 $760.00 / 400 CBM·天）
    {
      sku: 'BS-DESK-001',
      name: 'Bestier 63" L 型电竞桌',
      unitCbm: 0.18,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'NJ-02',
      boxes: [
        { boxCode: 'DESK-001-BOX1', label: 'BOX1', qty: 6 },
        { boxCode: 'DESK-001-BOX2', label: 'BOX2', qty: 6 },
      ],
      sellableSets: 6,
      unkitBoxes: 0,
      inTransitSets: 20,
      dailySalesRate: 0.21,
      dos: 29,
      agedOver90Pct: 2.1,
      cbmDays: 100,
      allocatedRentUsd: 190,
    },
    {
      sku: 'BS-CAB-002',
      name: 'Bestier 工业风储物边柜',
      unitCbm: 0.11,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'NJ-02',
      boxes: [{ boxCode: 'CAB-002-BOX1', label: 'BOX1', qty: 36 }],
      sellableSets: 36,
      unkitBoxes: 0,
      inTransitSets: 14,
      dailySalesRate: 0.5,
      dos: 72,
      agedOver90Pct: 6.2,
      cbmDays: 60,
      allocatedRentUsd: 114,
    },
    {
      sku: 'BS-TV-003',
      name: 'Bestier 70" LED 电视柜',
      unitCbm: 0.24,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'NJ-02',
      boxes: [
        { boxCode: 'TV-003-BOX1', label: 'BOX1', qty: 12 },
        { boxCode: 'TV-003-BOX2', label: 'BOX2', qty: 11 },
      ],
      sellableSets: 11,
      unkitBoxes: 1,
      unkitNote: 'TV-003-BOX1 多余 1 箱',
      inTransitSets: 10,
      dailySalesRate: 0.18,
      dos: 61,
      agedOver90Pct: 18.2,
      cbmDays: 120,
      allocatedRentUsd: 228,
    },
    {
      sku: 'BS-SHELF-004',
      name: 'Bestier 5 层客厅书架',
      unitCbm: 0.09,
      bomType: 'single',
      bomLabel: '单箱',
      warehouse: 'NJ-02',
      boxes: [{ boxCode: 'SHELF-004-BOX1', label: 'BOX1', qty: 52 }],
      sellableSets: 52,
      unkitBoxes: 0,
      inTransitSets: 12,
      dailySalesRate: 0.61,
      dos: 85,
      agedOver90Pct: 4.1,
      cbmDays: 40,
      allocatedRentUsd: 76,
    },
    {
      sku: 'BS-BAR-005',
      name: 'Bestier 家庭吧台酒柜',
      unitCbm: 0.16,
      bomType: 'split-2',
      bomLabel: '拆 2 箱',
      warehouse: 'NJ-02',
      boxes: [
        { boxCode: 'BAR-005-BOX1', label: 'BOX1', qty: 18 },
        { boxCode: 'BAR-005-BOX2', label: 'BOX2', qty: 19 },
      ],
      sellableSets: 18,
      unkitBoxes: 1,
      unkitNote: 'BAR-005-BOX2 多余 1 箱',
      inTransitSets: 8,
      dailySalesRate: 0.28,
      dos: 64,
      agedOver90Pct: 12.1,
      cbmDays: 80,
      allocatedRentUsd: 152,
    },
  ],
}

export const KPI_SUMMARIES: Record<
  PeriodKey,
  Record<WarehouseFilter, InventoryKpiSummary>
> = {
  '2026-02': {
    ALL: {
      avgDos: 54,
      safetyDosThreshold: 60,
      itoOpsSpotDays: 48,
      itoFinanceTotalDays: 79,
      kittingLossRatePct: 6.8,
      totalUnkitBoxes: 8,
      kittingHighlight: '美西仓 BS-DESK-001：A 箱 10 / B 箱 8 → 仅可售 8 套',
      agedOver90Pct: 11.4,
      agedOver90OpsQtyPct: 8.2,
    },
    'LA-01': {
      avgDos: 56,
      safetyDosThreshold: 60,
      itoOpsSpotDays: 46,
      itoFinanceTotalDays: 77,
      kittingLossRatePct: 5.9,
      totalUnkitBoxes: 5,
      kittingHighlight: 'BS-DESK-001 A 箱 10 / B 箱 8 → 2 箱呆滞',
      agedOver90Pct: 10.9,
      agedOver90OpsQtyPct: 7.9,
    },
    'NJ-02': {
      avgDos: 51,
      safetyDosThreshold: 60,
      itoOpsSpotDays: 52,
      itoFinanceTotalDays: 83,
      kittingLossRatePct: 8.1,
      totalUnkitBoxes: 3,
      kittingHighlight: 'BS-DESK-001 现货断货，BS-BAR-005 多余 2 个 B 箱',
      agedOver90Pct: 12.2,
      agedOver90OpsQtyPct: 8.8,
    },
  },
  '2026-01': {
    ALL: {
      avgDos: 66,
      safetyDosThreshold: 60,
      itoOpsSpotDays: 44,
      itoFinanceTotalDays: 73,
      kittingLossRatePct: 3.9,
      totalUnkitBoxes: 5,
      kittingHighlight: '拆箱齐套率良好，仅 5 个单箱待调拨配对',
      agedOver90Pct: 9.6,
      agedOver90OpsQtyPct: 7.1,
    },
    'LA-01': {
      avgDos: 68,
      safetyDosThreshold: 60,
      itoOpsSpotDays: 42,
      itoFinanceTotalDays: 71,
      kittingLossRatePct: 3.4,
      totalUnkitBoxes: 3,
      kittingHighlight: '美西仓齐套率 96.6%，补货节奏健康',
      agedOver90Pct: 9.2,
      agedOver90OpsQtyPct: 6.8,
    },
    'NJ-02': {
      avgDos: 63,
      safetyDosThreshold: 60,
      itoOpsSpotDays: 47,
      itoFinanceTotalDays: 76,
      kittingLossRatePct: 4.7,
      totalUnkitBoxes: 2,
      kittingHighlight: '美东仓 BS-DESK-001 低于 30 天预警线',
      agedOver90Pct: 10.3,
      agedOver90OpsQtyPct: 7.5,
    },
  },
}

const WAREHOUSE_META: Record<
  WarehouseCode,
  { name: string; provider: string }
> = {
  'LA-01': {
    name: '美西仓 LA-01（洛杉矶）',
    provider: 'Winit US West 3PL',
  },
  'NJ-02': {
    name: '美东仓 NJ-02（新泽西）',
    provider: 'Goodcang US East 3PL',
  },
}

export function getWarehouseRentBill(
  period: PeriodKey,
  warehouse: WarehouseCode
): WarehouseRentBill {
  const records = INVENTORY_RECORDS[period].filter(
    (r) => r.warehouse === warehouse
  )
  const totalBillUsd = records.reduce((sum, r) => sum + r.allocatedRentUsd, 0)
  const totalCbmDays = records.reduce((sum, r) => sum + r.cbmDays, 0)
  const items = records.map((r) => ({
    sku: r.sku,
    name: r.name,
    unitCbm: r.unitCbm,
    cbmDays: r.cbmDays,
    sharePct: totalCbmDays > 0 ? (r.cbmDays / totalCbmDays) * 100 : 0,
    allocatedUsd: r.allocatedRentUsd,
  }))
  const allocatedSum = items.reduce((sum, item) => sum + item.allocatedUsd, 0)
  const meta = WAREHOUSE_META[warehouse]

  return {
    billNo: `RENT-${warehouse.replace('-', '')}-${period.replace('-', '')}`,
    period,
    warehouse,
    warehouseName: meta.name,
    provider: meta.provider,
    totalBillUsd,
    totalCbmDays,
    unitRatePerCbmDay: totalCbmDays > 0 ? totalBillUsd / totalCbmDays : 0,
    unallocatedUsd: Number((totalBillUsd - allocatedSum).toFixed(2)),
    items,
  }
}

export function getAggregatedSkuRows(
  period: PeriodKey,
  warehouseFilter: WarehouseFilter
): AggregatedSkuRow[] {
  const periodRecords = INVENTORY_RECORDS[period]

  if (warehouseFilter !== 'ALL') {
    return periodRecords
      .filter((r) => r.warehouse === warehouseFilter)
      .map((r) => ({
        sku: r.sku,
        name: r.name,
        unitCbm: r.unitCbm,
        bomType: r.bomType,
        bomLabel: r.bomLabel,
        boxes: r.boxes,
        boxSummaryText: r.boxes.map((b) => `${b.label}: ${b.qty}`).join(' / '),
        sellableSets: r.sellableSets,
        unkitBoxes: r.unkitBoxes,
        unkitNote: r.unkitNote,
        inTransitSets: r.inTransitSets,
        dos: r.dos,
        agedOver90Pct: r.agedOver90Pct,
        cbmDays: r.cbmDays,
        allocatedRentUsd: r.allocatedRentUsd,
        primaryWarehouse: r.warehouse,
      }))
  }

  const skuOrder = [
    'BS-DESK-001',
    'BS-CAB-002',
    'BS-TV-003',
    'BS-SHELF-004',
    'BS-BAR-005',
  ]

  return skuOrder.map((sku) => {
    const rows = periodRecords.filter((r) => r.sku === sku)
    const first = rows[0]
    const boxTotals: BoxStock[] = first.boxes.map((box, idx) => ({
      boxCode: box.boxCode,
      label: box.label,
      qty: rows.reduce((sum, r) => sum + (r.boxes[idx]?.qty ?? 0), 0),
    }))
    const sellableSets = rows.reduce((sum, r) => sum + r.sellableSets, 0)
    const unkitBoxes = rows.reduce((sum, r) => sum + r.unkitBoxes, 0)
    const inTransitSets = rows.reduce((sum, r) => sum + r.inTransitSets, 0)
    const totalDailyRate = rows.reduce((sum, r) => sum + r.dailySalesRate, 0)
    const cbmDays = rows.reduce((sum, r) => sum + r.cbmDays, 0)
    const allocatedRentUsd = rows.reduce(
      (sum, r) => sum + r.allocatedRentUsd,
      0
    )
    const weightedAged =
      cbmDays > 0
        ? rows.reduce((sum, r) => sum + r.agedOver90Pct * r.cbmDays, 0) /
          cbmDays
        : 0

    const laRow = rows.find((r) => r.warehouse === 'LA-01')
    const njRow = rows.find((r) => r.warehouse === 'NJ-02')

    const notes = rows
      .filter((r) => r.unkitBoxes > 0 && r.unkitNote)
      .map((r) => `${r.warehouse} ${r.unkitNote}`)

    let warehouseHint: string | undefined
    if (njRow && njRow.sellableSets === 0 && laRow && laRow.sellableSets > 0) {
      warehouseHint = '现货全在 LA-01（NJ-02 已断货）'
    }

    return {
      sku: first.sku,
      name: first.name,
      unitCbm: first.unitCbm,
      bomType: first.bomType,
      bomLabel: first.bomLabel,
      boxes: boxTotals,
      boxSummaryText: boxTotals.map((b) => `${b.label}: ${b.qty}`).join(' / '),
      sellableSets,
      unkitBoxes,
      unkitNote: notes.length > 0 ? notes.join('；') : undefined,
      inTransitSets,
      dos:
        totalDailyRate > 0
          ? Math.round(sellableSets / totalDailyRate)
          : (laRow?.dos ?? 0),
      agedOver90Pct: Number(weightedAged.toFixed(1)),
      cbmDays,
      allocatedRentUsd,
      primaryWarehouse: 'LA-01',
      warehouseHint,
    }
  })
}
