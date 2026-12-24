export type RoleKey = 'cfo' | 'store_ops'

export type AdsViewId =
  | 'ads_sku_profit_monthly'
  | 'ads_channel_cashflow_summary'
  | 'ads_reconciliation_diff'

export type AccessLevel = 'full' | 'partial' | 'denied'

export interface RoleProfile {
  key: RoleKey
  label: string
  subtitle: string
  scopeSummary: string
  badgeText: string
}

export interface AdsViewAccess {
  level: AccessLevel
  label: string
  note: string
}

export interface AdsViewDefinition {
  id: AdsViewId
  title: string
  granularity: string
  description: string
  openFields: string[]
  maskedRules: string[]
  roleAccess: Record<RoleKey, AdsViewAccess>
  suggestedPromptId: string
  rowCountLabel: string
  updatedAt: string
}

export interface PromptChip {
  id: string
  tag: string
  title: string
  question: string
  views: AdsViewId[]
}

export interface AnswerMetric {
  label: string
  value: string
  delta?: string
  tone?: 'neutral' | 'positive' | 'negative' | 'warning'
}

export interface AnswerTableColumn {
  key: string
  label: string
  align?: 'left' | 'right'
}

export interface AnswerTableRow {
  cells: Record<string, string>
  tone?: 'neutral' | 'positive' | 'negative' | 'warning'
  highlight?: boolean
}

export interface AnswerTable {
  title: string
  columns: AnswerTableColumn[]
  rows: AnswerTableRow[]
  footnote?: string
}

export interface MessageProvenance {
  views: AdsViewId[]
  period: string
  fxRate: string
  securityStatus: string
  roleUsed: RoleKey
  auditSql: string
  maskedFields: string[]
  latencyMs: number
  guardTriggered?: boolean
}

export interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  timestamp: string
  text: string
  guardAlert?: {
    title: string
    description: string
    tone: 'warning' | 'info'
  }
  metrics?: AnswerMetric[]
  bullets?: string[]
  table?: AnswerTable
  provenance?: MessageProvenance
}
