import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { DAILY_REPORT_ROWS, MONTHLY_REPORT_ROWS } from './data'
import { formatUsd, getChannelBadgeClass } from './utils'

type ReportPeriodType = 'monthly' | 'daily'

export function ReportsPage() {
  const [reportType, setReportType] = useState<ReportPeriodType>('monthly')

  const rows =
    reportType === 'monthly' ? MONTHLY_REPORT_ROWS : DAILY_REPORT_ROWS

  const summary = useMemo(() => {
    const totalBusiness = rows.reduce((acc, r) => acc + r.businessAmountUsd, 0)
    const totalExternal = rows.reduce((acc, r) => acc + r.externalAmountUsd, 0)
    const netDiff = rows.reduce((acc, r) => acc + r.diffAmountUsd, 0)
    const aging0to7 = rows.reduce((acc, r) => acc + r.aging0to7, 0)
    const aging8to30 = rows.reduce((acc, r) => acc + r.aging8to30, 0)
    const agingOver30 = rows.reduce((acc, r) => acc + r.agingOver30, 0)
    const overallMatchRate = reportType === 'monthly' ? 99.4 : 99.8
    return {
      totalBusiness,
      totalExternal,
      netDiff,
      aging0to7,
      aging8to30,
      agingOver30,
      totalOpenCount: aging0to7 + aging8to30 + agingOver30,
      overallMatchRate,
    }
  }, [rows, reportType])

  const periodLabel =
    reportType === 'monthly' ? '月度对账单 2026-02' : '日对账单 2026-02-28'

  const handleExport = () => {
    toast.success(`已导出 ${periodLabel}（Excel / PDF）`, {
      description:
        '包含各渠道与场景对账汇总、未平差异账龄分布及关账签核附表。',
    })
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
        {/* Page Header */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>对账报表</h1>
              <Badge variant='secondary'>{periodLabel}</Badge>
              {reportType === 'monthly' && (
                <Badge
                  variant='outline'
                  className='text-xs font-normal tabular-nums'
                >
                  GMV $1,692,000 · Net Sales $1,480,000
                </Badge>
              )}
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>
              按渠道与对账场景汇总业务账与外部平台账的对平进度及未平差异账龄，支持月度关账与日度监控。
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2.5'>
            <div className='flex items-center rounded-md border p-0.5'>
              <Button
                size='sm'
                variant={reportType === 'monthly' ? 'secondary' : 'ghost'}
                className='h-7 px-3 text-xs'
                onClick={() => setReportType('monthly')}
              >
                <Calendar className='mr-1.5 h-3.5 w-3.5' />
                月度对账单 2026-02
              </Button>
              <Button
                size='sm'
                variant={reportType === 'daily' ? 'secondary' : 'ghost'}
                className='h-7 px-3 text-xs'
                onClick={() => setReportType('daily')}
              >
                日对账单 2026-02-28
              </Button>
            </div>

            <Button size='sm' variant='outline' onClick={handleExport}>
              <Download className='mr-2 h-4 w-4' />
              导出对账单
            </Button>
          </div>
        </div>

        {/* Compact KPI Strip */}
        <div className='flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border bg-muted/30 px-4 py-3 text-sm'>
          <div className='flex items-center gap-2'>
            <Scale className='h-4 w-4 text-primary' />
            <span className='text-muted-foreground'>总对账金额</span>
            <span className='font-mono font-semibold tabular-nums'>
              {formatUsd(summary.totalBusiness)}
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-2'>
            <ShieldCheck className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>综合对平率</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              {summary.overallMatchRate.toFixed(1)}%
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-2'>
            <span className='text-muted-foreground'>未平差异净额</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                summary.netDiff === 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {formatUsd(summary.netDiff, true)}
            </span>
            <span className='text-xs text-muted-foreground tabular-nums'>
              （{summary.totalOpenCount} 笔未平）
            </span>
          </div>

          <Separator orientation='vertical' className='hidden h-4 sm:block' />

          <div className='flex items-center gap-2'>
            <Clock className='h-4 w-4 text-emerald-600 dark:text-emerald-400' />
            <span className='text-muted-foreground'>30 天以上长账龄未平</span>
            <span className='font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
              {summary.agingOver30} 笔
            </span>
          </div>

          <div className='ms-auto hidden items-center lg:flex'>
            <Button variant='link' size='sm' className='h-auto p-0 text-xs' asChild>
              <Link to='/reconciliation/exceptions'>
                前往差异处理中心
                <ArrowUpRight className='ml-1 h-3.5 w-3.5' />
              </Link>
            </Button>
          </div>
        </div>

        {/* Main Reconciliation Summary & Aging Table */}
        <div className='rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>渠道与场景</TableHead>
                <TableHead className='text-right'>业务账金额 (USD)</TableHead>
                <TableHead className='text-right'>
                  平台/外部账金额 (USD)
                </TableHead>
                <TableHead className='w-[150px]'>自动对平率</TableHead>
                <TableHead className='text-right'>当前差异金额</TableHead>
                <TableHead>未平账龄分布 (0-7天 / 8-30天 / &gt;30天)</TableHead>
                <TableHead className='text-right'>状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className='flex items-center gap-1.5'>
                      <span className='text-sm font-medium'>
                        {row.channelName}
                      </span>
                      <Badge
                        variant='outline'
                        className={`text-[11px] ${getChannelBadgeClass(row.channelMode)}`}
                      >
                        {row.channelMode}
                      </Badge>
                      <Badge variant='secondary' className='text-[11px] font-normal'>
                        {row.scenario}
                      </Badge>
                    </div>
                    <div className='mt-0.5 text-xs text-muted-foreground'>
                      {row.note}
                    </div>
                  </TableCell>
                  <TableCell className='text-right font-mono text-sm tabular-nums'>
                    {formatUsd(row.businessAmountUsd)}
                  </TableCell>
                  <TableCell className='text-right font-mono text-sm tabular-nums'>
                    {formatUsd(row.externalAmountUsd)}
                  </TableCell>
                  <TableCell>
                    <div className='space-y-1'>
                      <div className='flex items-center justify-between text-xs'>
                        <span className='font-mono font-medium tabular-nums'>
                          {row.autoMatchRate.toFixed(1)}%
                        </span>
                      </div>
                      <div className='h-1.5 w-full overflow-hidden rounded-full bg-muted'>
                        <div
                          className={`h-full rounded-full ${
                            row.autoMatchRate >= 99.5
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${row.autoMatchRate}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className='text-right font-mono text-sm font-semibold tabular-nums'>
                    <span
                      className={
                        row.diffAmountUsd === 0
                          ? 'text-muted-foreground'
                          : row.diffAmountUsd < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }
                    >
                      {formatUsd(row.diffAmountUsd, true)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1.5 font-mono text-xs tabular-nums'>
                      <Badge
                        variant='outline'
                        className={
                          row.aging0to7 > 0
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'text-muted-foreground'
                        }
                      >
                        {row.aging0to7}
                      </Badge>
                      <span className='text-muted-foreground'>/</span>
                      <Badge
                        variant='outline'
                        className={
                          row.aging8to30 > 0
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'text-muted-foreground'
                        }
                      >
                        {row.aging8to30}
                      </Badge>
                      <span className='text-muted-foreground'>/</span>
                      <Badge
                        variant='outline'
                        className={
                          row.agingOver30 > 0
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        }
                      >
                        {row.agingOver30}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className='text-right'>
                    {row.status === '已对平' ? (
                      <Badge
                        variant='outline'
                        className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      >
                        <CheckCircle2 className='mr-1 h-3 w-3' />
                        已对平
                      </Badge>
                    ) : row.status === '待申诉' ? (
                      <Badge
                        variant='outline'
                        className='border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
                      >
                        待申诉
                      </Badge>
                    ) : (
                      <Badge
                        variant='outline'
                        className='border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      >
                        存在未平
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className='font-semibold'>
                  合计（{rows.length} 组渠道与场景）
                </TableCell>
                <TableCell className='text-right font-mono font-semibold tabular-nums'>
                  {formatUsd(summary.totalBusiness)}
                </TableCell>
                <TableCell className='text-right font-mono font-semibold tabular-nums'>
                  {formatUsd(summary.totalExternal)}
                </TableCell>
                <TableCell className='font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
                  综合 {summary.overallMatchRate.toFixed(1)}%
                </TableCell>
                <TableCell className='text-right font-mono font-semibold tabular-nums'>
                  {formatUsd(summary.netDiff, true)}
                </TableCell>
                <TableCell className='font-mono text-xs tabular-nums'>
                  {summary.aging0to7} / {summary.aging8to30} /{' '}
                  {summary.agingOver30}（共 {summary.totalOpenCount} 笔）
                </TableCell>
                <TableCell className='text-right text-xs text-muted-foreground'>
                  {summary.agingOver30 === 0 ? '无超期账龄' : '需重点跟进'}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </Main>
    </>
  )
}
