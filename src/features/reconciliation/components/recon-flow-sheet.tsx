import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface ReconFlowSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ReconFlowSheet({ open, onOpenChange }: ReconFlowSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant='secondary' className='text-xs'>
              权责发生制 · 分节点触发
            </Badge>
            <Badge variant='outline' className='text-xs text-muted-foreground'>
              确定性主流程
            </Badge>
          </div>
          <SheetTitle className='mt-1 text-lg'>
            三层对账与分节点制证主流程图
          </SheetTitle>
          <SheetDescription className='text-xs'>
            业务、结算、资金三层按各自时间节奏独立核对并触发对应凭证，通过「应收账款」等往来科目在总账内衔接闭环
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          <div className='space-y-5'>
            {/* 高清矢量主流程图（自适应浅色/深色主题） */}
            <div className='overflow-x-auto rounded-lg border bg-card p-5'>
              <svg
                viewBox='0 0 1120 340'
                className='mx-auto h-auto w-full min-w-[820px]'
                role='img'
                aria-label='三层对账与分节点制证主流程图'
              >
                <defs>
                  <marker
                    id='recon-flow-arrow'
                    viewBox='0 0 10 10'
                    refX='9'
                    refY='5'
                    markerWidth='7'
                    markerHeight='7'
                    orient='auto-start-reverse'
                  >
                    <path
                      d='M 0 1 L 10 5 L 0 9 z'
                      className='fill-slate-400 dark:fill-slate-500'
                    />
                  </marker>
                </defs>

                {/* 连线：上游 -> 三层对账 */}
                <path
                  d='M 200 170 L 245 170 L 245 55 L 285 55'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />
                <path
                  d='M 200 170 L 285 170'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />
                <path
                  d='M 200 170 L 245 170 L 245 285 L 285 285'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />

                {/* 连线：三层对账 -> 三类凭证 */}
                <path
                  d='M 465 55 L 605 55'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />
                <path
                  d='M 465 170 L 605 170'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />
                <path
                  d='M 465 285 L 605 285'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />

                {/* 连线：三类凭证 -> 汇聚到 ERP 记账 */}
                <path
                  d='M 815 55 L 855 55 L 855 170 L 895 170'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />
                <path
                  d='M 815 170 L 895 170'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />
                <path
                  d='M 815 285 L 855 285 L 855 170 L 895 170'
                  fill='none'
                  strokeWidth='1.5'
                  className='stroke-slate-400 dark:stroke-slate-500'
                  markerEnd='url(#recon-flow-arrow)'
                />

                {/* 节点 0：上游取数 + 完整性门禁 */}
                <g>
                  <rect
                    x='12'
                    y='136'
                    width='188'
                    height='68'
                    rx='6'
                    className='fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700'
                    strokeWidth='1.2'
                  />
                  <text
                    x='106'
                    y='165'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    上游取数 + 完整性门禁
                  </text>
                  <text
                    x='106'
                    y='186'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11.5px]'
                  >
                    (原始账单入仓 · 4 项校验)
                  </text>
                </g>

                {/* 节点 1：业务对账 */}
                <g>
                  <rect
                    x='288'
                    y='21'
                    width='177'
                    height='68'
                    rx='6'
                    className='fill-blue-50/70 stroke-blue-300 dark:fill-blue-950/40 dark:stroke-blue-800'
                    strokeWidth='1.2'
                  />
                  <text
                    x='376.5'
                    y='50'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    ① 业务对账 (T+1 日清)
                  </text>
                  <text
                    x='376.5'
                    y='71'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11.5px]'
                  >
                    中台订单 vs 平台交易
                  </text>
                </g>

                {/* 节点 2：结算对账 */}
                <g>
                  <rect
                    x='288'
                    y='136'
                    width='177'
                    height='68'
                    rx='6'
                    className='fill-purple-50/70 stroke-purple-300 dark:fill-purple-950/40 dark:stroke-purple-800'
                    strokeWidth='1.2'
                  />
                  <text
                    x='376.5'
                    y='165'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    ② 结算对账 (双周/月结)
                  </text>
                  <text
                    x='376.5'
                    y='186'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11.5px]'
                  >
                    交易+费率 vs 平台结算单
                  </text>
                </g>

                {/* 节点 3：资金对账 */}
                <g>
                  <rect
                    x='288'
                    y='251'
                    width='177'
                    height='68'
                    rx='6'
                    className='fill-emerald-50/70 stroke-emerald-300 dark:fill-emerald-950/40 dark:stroke-emerald-800'
                    strokeWidth='1.2'
                  />
                  <text
                    x='376.5'
                    y='280'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    ③ 资金对账 (到账日)
                  </text>
                  <text
                    x='376.5'
                    y='301'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11.5px]'
                  >
                    平台打款 vs 银行流水
                  </text>
                </g>

                {/* 中间条件标签 */}
                <g>
                  <rect
                    x='485'
                    y='41'
                    width='98'
                    height='28'
                    rx='4'
                    className='fill-background stroke-border'
                    strokeWidth='1'
                  />
                  <text
                    x='534'
                    y='59'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11px]'
                  >
                    确认销售/退款
                  </text>

                  <rect
                    x='478'
                    y='156'
                    width='112'
                    height='28'
                    rx='4'
                    className='fill-background stroke-border'
                    strokeWidth='1'
                  />
                  <text
                    x='534'
                    y='174'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11px]'
                  >
                    确认佣金/广告/扣费
                  </text>

                  <rect
                    x='485'
                    y='271'
                    width='98'
                    height='28'
                    rx='4'
                    className='fill-background stroke-border'
                    strokeWidth='1'
                  />
                  <text
                    x='534'
                    y='289'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11px]'
                  >
                    确认银行实收
                  </text>
                </g>

                {/* 凭证 1：销售/退款凭证 */}
                <g>
                  <rect
                    x='608'
                    y='12'
                    width='207'
                    height='86'
                    rx='6'
                    className='fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700'
                    strokeWidth='1.2'
                  />
                  <text
                    x='711.5'
                    y='38'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    生成【销售/退款凭证】
                  </text>
                  <text
                    x='711.5'
                    y='60'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[12px]'
                  >
                    借：应收账款—渠道
                  </text>
                  <text
                    x='711.5'
                    y='80'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[12px]'
                  >
                    贷：主营业务收入
                  </text>
                </g>

                {/* 凭证 2：平台费用凭证 */}
                <g>
                  <rect
                    x='608'
                    y='127'
                    width='207'
                    height='86'
                    rx='6'
                    className='fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700'
                    strokeWidth='1.2'
                  />
                  <text
                    x='711.5'
                    y='153'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    生成【平台费用凭证】
                  </text>
                  <text
                    x='711.5'
                    y='175'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[12px]'
                  >
                    借：销售费用—佣金/广告
                  </text>
                  <text
                    x='711.5'
                    y='195'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[12px]'
                  >
                    贷：应收账款—渠道
                  </text>
                </g>

                {/* 凭证 3：收款核销凭证 */}
                <g>
                  <rect
                    x='608'
                    y='236'
                    width='207'
                    height='98'
                    rx='6'
                    className='fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700'
                    strokeWidth='1.2'
                  />
                  <text
                    x='711.5'
                    y='260'
                    textAnchor='middle'
                    className='fill-foreground text-[13px] font-medium'
                  >
                    生成【收款核销凭证】
                  </text>
                  <text
                    x='711.5'
                    y='281'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[12px]'
                  >
                    借：银行存款
                  </text>
                  <text
                    x='711.5'
                    y='301'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[12px]'
                  >
                    贷：应收账款—渠道
                  </text>
                  <text
                    x='711.5'
                    y='321'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11px]'
                  >
                    (长款拆暂收 / 短款留应收)
                  </text>
                </g>

                {/* 终点：凭证台账复核 -> ERP 正式记账 */}
                <g>
                  <rect
                    x='898'
                    y='136'
                    width='210'
                    height='68'
                    rx='6'
                    className='fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700'
                    strokeWidth='1.2'
                  />
                  <text
                    x='1003'
                    y='165'
                    textAnchor='middle'
                    className='fill-foreground text-[12.5px] font-medium'
                  >
                    凭证台账复核 → 异步推送 ERP
                  </text>
                  <text
                    x='1003'
                    y='186'
                    textAnchor='middle'
                    className='fill-muted-foreground text-[11.5px]'
                  >
                    → ERP 正式记账 (回写凭证号)
                  </text>
                </g>
              </svg>
            </div>

            {/* 极简三层差异处理原则速查 */}
            <div className='grid gap-3 sm:grid-cols-3'>
              <div className='rounded-lg border bg-muted/20 p-3.5 text-xs'>
                <div className='font-semibold text-blue-700 dark:text-blue-400'>
                  ① 业务对账差异：先拦截复核
                </div>
                <p className='mt-1.5 leading-relaxed text-muted-foreground'>
                  信息流核对未动资金。对平的正常单照常制证；单边/金额不符单先拦截查漏单或跨日，核实补齐后再补证，不凭单边记录虚增收入。
                </p>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3.5 text-xs'>
                <div className='font-semibold text-purple-700 dark:text-purple-400'>
                  ② 结算对账差异：争议挂账申诉
                </div>
                <p className='mt-1.5 leading-relaxed text-muted-foreground'>
                  无争议佣金/广告照常入账；平台多扣佣金或争议索赔保留差异单跟踪申诉（状态「申诉中」），不自动记成损失，也不篡改为已对平。
                </p>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3.5 text-xs'>
                <div className='font-semibold text-emerald-700 dark:text-emerald-400'>
                  ③ 资金对账差异：按实收如实入账
                </div>
                <p className='mt-1.5 leading-relaxed text-muted-foreground'>
                  银行流水已真实变动。长款按批准方案拆进「待查暂收款」，短款实收冲减应收、余款留原应收继续追偿，绝不净额抵消关单。
                </p>
              </div>
            </div>
          </div>
        </div>

        <SheetFooter className='border-t px-6 py-4'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
