import {
  type ChannelMode,
  EXCHANGE_RATE_USD_TO_RMB,
  type ExceptionWorkflowStatus,
  type VarianceNature,
  type VoucherStatus,
} from './data'

export function formatUsd(amount: number, withSign = false): string {
  const absFormatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (amount < 0) return `-$${absFormatted}`
  if (withSign && amount > 0) return `+$${absFormatted}`
  return `$${absFormatted}`
}

export function formatRmb(amountUsd: number): string {
  const rmb = amountUsd * EXCHANGE_RATE_USD_TO_RMB
  return `¥${rmb.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function getChannelBadgeClass(mode: ChannelMode): string {
  switch (mode) {
    case '3P':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case 'DSV':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
    case 'DI':
      return 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
    case 'DTC':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
  }
}

export function getVarianceNatureBadgeClass(nature: VarianceNature): string {
  switch (nature) {
    case '短款':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '长款':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '渠道单边':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '尾差':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
  }
}

export function getWorkflowStatusBadgeClass(
  status: ExceptionWorkflowStatus
): string {
  switch (status) {
    case '待处理':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '跨日挂账 (7天)':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '外部申诉中':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
    case '调账审批中':
      return 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
    case '已闭环':
    case '已自动核销':
    case '已关闭':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
  }
}

export function getVoucherStatusMeta(status: VoucherStatus) {
  switch (status) {
    case 'posted':
      return {
        label: '已过账',
        className:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      }
    case 'needs_attention':
      return {
        label: '需人工复核',
        className:
          'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      }
    case 'manual_adjust':
      return {
        label: '待人工调整',
        className:
          'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      }
    case 'pending_review':
      return {
        label: '待复核',
        className:
          'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
      }
  }
}
