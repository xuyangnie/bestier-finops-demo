import type {
  AdsViewDefinition,
  ChatMessage,
  PromptChip,
  RoleKey,
  RoleProfile,
} from './types'

export const DEFAULT_PERIOD = '2026-02'
export const DEFAULT_FX_RATE = '1 USD = 7.20 RMB'

export const ROLE_PROFILES: Record<RoleKey, RoleProfile> = {
  cfo: {
    key: 'cfo',
    label: '财务总监',
    subtitle: '全渠道经营归因与总账复核视角',
    scopeSummary: '授权访问全部 3 张 ADS 只读视图，支持跨模式毛利、回款账期与凭证摘要查询。',
    badgeText: '全口径只读 · 已脱敏',
  },
  store_ops: {
    key: 'store_ops',
    label: '店铺运营',
    subtitle: '3P / DTC 站点经营与异常协同视角',
    scopeSummary: '仅授权 3P/DTC 运营指标与异常单据，屏蔽公司级净利绝对值、工厂成本及资金账期。',
    badgeText: '受限脱敏 · 仅只读',
  },
}

export const ADS_VIEWS: AdsViewDefinition[] = [
  {
    id: 'ads_sku_profit_monthly',
    title: '月度 SKU 利润归因宽表',
    granularity: '月度 × 渠道模式 × 内部标准 SKU',
    description:
      '按统一会计口径预计算净销售额（已剔除 Sales Tax/VAT）、拆箱尾程、售后补发与跨月退款，防止 AI 自行 Join 算错。',
    openFields: [
      'period',
      'mode',
      'channel',
      'sku_code',
      'bom_boxes',
      'net_sales_usd',
      'last_mile_usd',
      'after_sales_usd',
      'gross_margin_pct',
      'net_margin_pct',
    ],
    maskedRules: [
      '屏蔽工厂原始采购底价与供应商合同价，统一以加权标准成本聚合',
      '屏蔽订单维度客户 PII（姓名、收货地址、电话、邮箱）',
    ],
    roleAccess: {
      cfo: {
        level: 'full',
        label: '全量只读',
        note: '可查询全部 3P/DSV/DI/DTC 渠道与毛利/净利率明细',
      },
      store_ops: {
        level: 'partial',
        label: '受限脱敏',
        note: '仅开放负责站点的履约与售后归因，隐藏标准采购成本与公司净利绝对值',
      },
    },
    suggestedPromptId: 'desk-margin-drop',
    rowCountLabel: '1,240 行汇总',
    updatedAt: '2026-02-28 06:00',
  },
  {
    id: 'ads_channel_cashflow_summary',
    title: '全渠道营收与回款账期汇总',
    granularity: '月度 × 渠道模式（3P / DSV / DI / DTC）',
    description:
      '统一汇总四大跨境模式的净销售额、综合毛利率、已结算打款、期末未结应收账款及平均回款账期（DSO）。',
    openFields: [
      'period',
      'mode',
      'channels',
      'net_sales_usd',
      'gross_margin_pct',
      'settled_usd',
      'ar_ending_usd',
      'avg_dso_days',
      'fx_rate_rmb',
    ],
    maskedRules: [
      '屏蔽法人收款银行账号、开户行明细及 B2B 客户联系人 PII',
      '锁定月度统一记账汇率（1 USD = 7.20 RMB），防止币种口径漂移',
    ],
    roleAccess: {
      cfo: {
        level: 'full',
        label: '全量只读',
        note: '可对比四大模式综合毛利、回款账期与结算单凭证摘要',
      },
      store_ops: {
        level: 'denied',
        label: '无权访问',
        note: '资金回款、DI 合同账期与总账凭证属于财务敏感域，已自动拦截',
      },
    },
    suggestedPromptId: 'channel-mode-compare',
    rowCountLabel: '48 行汇总',
    updatedAt: '2026-02-28 06:05',
  },
  {
    id: 'ads_reconciliation_diff',
    title: '未闭环对账差异与调度异常视图',
    granularity: '异常单据 / 失败同步 Job 实时快照',
    description:
      '聚合跨月对账差异单、质量校验拦截的孤儿 SKU 单据及同步失败的调度 Job 摘要，支持 AI 一键巡检定位。',
    openFields: [
      'doc_no',
      'mode',
      'channel',
      'diff_type',
      'diff_amount_usd',
      'status',
      'job_name',
      'error_summary',
    ],
    maskedRules: [
      '屏蔽买家收货信息与原始报文明细，仅暴露脱敏单号与差异原因',
      '只读接口隔离，禁止 AI 直接修改对账状态或触发重跑任务',
    ],
    roleAccess: {
      cfo: {
        level: 'full',
        label: '全量只读',
        note: '可查看全部未闭环差异单、索赔金额及失败调度 Job 详情',
      },
      store_ops: {
        level: 'partial',
        label: '受限脱敏',
        note: '仅展示需运营协同处理的 SKU 映射缺失与破损索赔工单，隐藏总账调节项',
      },
    },
    suggestedPromptId: 'open-diff-and-jobs',
    rowCountLabel: '19 条待处理',
    updatedAt: '2026-02-28 10:15',
  },
]

export const GUARDRAIL_RULES = [
  {
    title: '强制只读视图路由',
    detail: '禁用 ODS/DWD 明细表直连，所有查询仅允许命中白名单 ADS 视图。',
  },
  {
    title: '客户 PII 自动脱敏',
    detail: '姓名、收货地址、电话、邮箱在视图层硬剥离，永不进入模型上下文。',
  },
  {
    title: '工厂敏感底价屏蔽',
    detail: '隐藏供应商原始报价与返点协议，仅提供加权标准成本口径。',
  },
  {
    title: '统一指标字典防漂移',
    detail: '强约束剔除美国 Sales Tax / 欧洲 VAT 价外税，锁定 1 USD = 7.20 RMB。',
  },
]

export const PROMPT_CHIPS: PromptChip[] = [
  {
    id: 'desk-margin-drop',
    tag: 'SKU 归因',
    title: '2 月电竞桌净利率下降 3.2% 归因',
    question: '为什么 2 月电竞桌 (BS-DESK-001) 在 Amazon US 的净利率下降了 3.2%？',
    views: ['ads_sku_profit_monthly', 'ads_reconciliation_diff'],
  },
  {
    id: 'channel-mode-compare',
    tag: '模式对比',
    title: '3P / DSV / DI / DTC 毛利与账期对比',
    question: '对比 3P、DSV、DI 和 DTC 四种模式 2 月的综合毛利与回款账期',
    views: ['ads_channel_cashflow_summary'],
  },
  {
    id: 'open-diff-and-jobs',
    tag: '异常巡检',
    title: '未闭环对账差异与失败同步 Job',
    question: '当前有哪些未闭环的对账差异和失败的同步 Job？',
    views: ['ads_reconciliation_diff'],
  },
  {
    id: 'settlement-voucher',
    tag: '凭证摘要',
    title: '生成 SET-AMZ-202602-01 借贷凭证摘要',
    question: '帮我生成 SET-AMZ-202602-01 结算单的借贷凭证摘要',
    views: ['ads_channel_cashflow_summary', 'ads_reconciliation_diff'],
  },
]

function formatNowTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-msg',
    sender: 'assistant',
    timestamp: formatNowTime(),
    text: '你好，我是 Bestier FinOps AI Copilot。我的所有财务归因与指标回答均严格绑定已脱敏的受控 ADS 只读视图（当前默认账期 2026-02，统一记账汇率 1 USD = 7.20 RMB），不会越权读取客户 PII 或工厂采购底价。你可以点击下方快捷问题卡片，或直接输入你想分析的经营问题。',
    provenance: {
      views: [
        'ads_sku_profit_monthly',
        'ads_channel_cashflow_summary',
        'ads_reconciliation_diff',
      ],
      period: DEFAULT_PERIOD,
      fxRate: DEFAULT_FX_RATE,
      securityStatus: '已脱敏 · 仅只读',
      roleUsed: 'cfo',
      auditSql:
        '-- 就绪状态：已加载 3 张受控 ADS 只读视图元数据与指标口径字典（剔除价外税 Sales Tax / VAT）',
      maskedFields: ['customer_name', 'shipping_address', 'phone', 'factory_base_price_rmb'],
      latencyMs: 42,
    },
  }
}

function buildDeskMarginReply(role: RoleKey): ChatMessage {
  const isOps = role === 'store_ops'

  return {
    id: `reply-${Date.now()}`,
    sender: 'assistant',
    timestamp: formatNowTime(),
    text: isOps
      ? '2026-02 账期 Bestier 63" L 型电竞桌（BS-DESK-001）在 Amazon US (3P) 净利率环比下降 3.2 pct。受当前「店铺运营」角色护栏限制，已自动隐藏公司级净利润绝对值与标准采购成本明细，以下严格区分「全月汇总变化」与「典型单据样本」呈现履约与售后归因：'
      : '2026-02 账期 Bestier 63" L 型电竞桌（BS-DESK-001，单件 0.18 CBM）在 Amazon US (3P) 全月净销售额 $84,000，净利率由上月 16.4% 降至 13.2%（环比下降 3.2 pct）。该变动主要由全月大件尾程附加费上涨（约 -1.8 pct）与全月破损补发及部分退款汇总（约 -1.4 pct，累计 $1,176）共同驱动；其中 AMZ-202601-8801 为典型代表样本，而非唯一原因：',
    guardAlert: isOps
      ? {
          title: '角色权限脱敏已生效（店铺运营视角）',
          description:
            '已自动隐藏 ads_sku_profit_monthly 中的标准采购成本（cogs_std_usd）与公司净利绝对金额，仅保留履约尾程与售后异常归因。',
          tone: 'info',
        }
      : undefined,
    metrics: isOps
      ? [
          { label: '净利率环比变动', value: '-3.2 pct', delta: '全月汇总预警', tone: 'negative' },
          { label: '全月大件尾程上涨', value: '-1.8 pct', delta: '2 箱附加费上浮', tone: 'warning' },
          { label: '全月补发与退款汇总', value: '-1.4 pct', delta: '典型样本 -$55 (0.065 pct)', tone: 'negative' },
        ]
      : [
          { label: '2 月净利率', value: '13.2%', delta: '环比 -3.2 pct（销售 $84,000）', tone: 'negative' },
          { label: '全月大件尾程上涨', value: '-1.8 pct', delta: '全月约 -$1,512', tone: 'warning' },
          { label: '全月补发与退款汇总', value: '-1.4 pct', delta: '累计 -$1,176（样本 -$55）', tone: 'negative' },
        ],
    bullets: [
      '全月大件尾程附加费上涨（约 -1.8 pct）：BS-DESK-001 全月销售 $84,000，采用拆 2 箱履约（DESK-001-BOX1 + DESK-001-BOX2），2 月海外仓大件尾程体积重与住宅派送附加费上调，全月拉低净利率约 1.8 pct（约 -$1,512，单套平均上涨约 $3.60）。',
      '全月破损补发与部分退款汇总（约 -1.4 pct，累计 $1,176）：2 月该 SKU 破损补发配件及跨月部分退款合计发生 $1,176，对应拉低全月净利率约 1.4 pct。',
      '典型代表样本 AMZ-202601-8801（合计 $55，约占当月销售 0.065 pct，非唯一原因）：该单 2026-01-28 下单（含 BS-DESK-001 $200 + BS-CAB-002 $100，价外销售税 $24 已剔除，正常发 3 包裹 PKG-8801-A $25 / PKG-8801-B $20 / PKG-8801-C $18），于 2 月 3 日因桌板破损免费补发配件箱 PKG-8801-D（运费 $15 + 配件 $10，计 $25），并于 2 月 4 日产生部分退款 REF-202602-104（-$30，退货数量 0），在 2 月结算单 SET-AMZ-202602-01 中跨月勾稽扣减。',
    ],
    table: {
      title: 'BS-DESK-001 (Amazon US) 2 月净利率下降 3.2 pct 归因拆解（全月汇总 vs 典型样本）',
      columns: [
        { key: 'factor', label: '归因因子 / 层级' },
        { key: 'impact', label: '净利率影响', align: 'right' },
        { key: 'evidence', label: '全月汇总口径 / 典型单据样本依据' },
      ],
      rows: [
        {
          cells: {
            factor: '全月大件尾程附加费上涨（汇总）',
            impact: '-1.8 pct',
            evidence: '全月销售 $84,000 口径下约 -$1,512（DESK-001-BOX1 + BOX2 双箱附加费上调）',
          },
          tone: 'warning',
        },
        {
          cells: {
            factor: '全月破损补发与部分退款（汇总）',
            impact: '-1.4 pct',
            evidence: '全月累计 -$1,176（含多笔大件破损配件补发及跨月质量折让退款）',
          },
          tone: 'negative',
        },
        {
          cells: {
            factor: '└ 其中典型样本：AMZ-202601-8801',
            impact: '约 -0.065 pct',
            evidence:
              '单笔合计 -$55（非唯一原因）：2 月 3 日补发 PKG-8801-D（运费 $15 + 配件 $10）+ 2 月 4 日部分退款 REF-202602-104（-$30，退货数量 0）',
          },
          tone: 'neutral',
        },
        {
          cells: {
            factor: '全月合计净利率变动',
            impact: '-3.2 pct',
            evidence: isOps
              ? '标准采购成本已按角色规则脱敏（样本行已包含在全月汇总中，不重复加总）'
              : '全月销售 $84,000，净利率由 16.4% 降至 13.2%（已剔除价外税，样本行不重复加总）',
          },
          tone: 'negative',
          highlight: true,
        },
      ],
      footnote:
        '口径说明：净销售额已剔除美国 Sales Tax 价外税；全月归因按 $84,000 销售基数汇总，AMZ-202601-8801（$55，约 0.065 pct）仅为其中典型代表样本。',
    },
    provenance: {
      views: ['ads_sku_profit_monthly', 'ads_reconciliation_diff'],
      period: DEFAULT_PERIOD,
      fxRate: DEFAULT_FX_RATE,
      securityStatus: isOps ? '已脱敏 · 角色受限只读' : '已脱敏 · 仅只读',
      roleUsed: role,
      auditSql: isOps
        ? "SELECT sku_code, last_mile_var_pct, after_sales_var_pct, net_margin_delta_pct FROM ads_sku_profit_monthly WHERE period = '2026-02' AND channel = 'Amazon US' AND sku_code = 'BS-DESK-001' /* MASKED: cogs_std_usd, net_profit_usd */;"
        : "SELECT sku_code, net_sales_usd, last_mile_usd, after_sales_usd, net_margin_pct, mom_delta_pct FROM ads_sku_profit_monthly WHERE period = '2026-02' AND channel = 'Amazon US' AND sku_code = 'BS-DESK-001';",
      maskedFields: isOps
        ? ['customer_pii', 'factory_base_price_rmb', 'cogs_std_usd', 'net_profit_usd']
        : ['customer_pii', 'factory_base_price_rmb'],
      latencyMs: 318,
      guardTriggered: isOps,
    },
  }
}

function buildChannelCompareReply(role: RoleKey): ChatMessage {
  if (role === 'store_ops') {
    return {
      id: `reply-${Date.now()}`,
      sender: 'assistant',
      timestamp: formatNowTime(),
      text: '当前会话处于「店铺运营」视角，无法访问全渠道资金回款与 DI 合同账期视图（ads_channel_cashflow_summary）。为避免越权泄露公司级资金池及 B2B 合同账期，AI 安全护栏已拦截跨模式回款数据，仅返回你负责范围（3P / DTC）的经营毛利摘要：',
      guardAlert: {
        title: '权限护栏已拦截受限视图：ads_channel_cashflow_summary',
        description:
          '「店铺运营」角色无权查看 DSV/DI 全渠道回款账期与公司应收账款。如需完整四大模式对比，请在右上角切换为「财务总监」视角。',
        tone: 'warning',
      },
      metrics: [
        { label: '3P 综合毛利率', value: '34.8%', delta: '已授权可见', tone: 'positive' },
        { label: 'DTC 综合毛利率', value: '41.5%', delta: '已授权可见', tone: 'positive' },
        { label: 'DSV / DI 账期数据', value: '已脱敏隐藏', delta: '权限受限', tone: 'warning' },
      ],
      bullets: [
        'Amazon US / Walmart US (3P) 2 月综合毛利率 34.8%，主要受大件拆箱尾程与售后补发影响。',
        'Shopify 独立站 (DTC) 综合毛利率 41.5%，毛利空间最高，但需重点关注 Google Ads 获客费率。',
      ],
      provenance: {
        views: ['ads_sku_profit_monthly'],
        period: DEFAULT_PERIOD,
        fxRate: DEFAULT_FX_RATE,
        securityStatus: '已脱敏 · 权限拦截降级',
        roleUsed: role,
        auditSql:
          "SELECT mode, gross_margin_pct FROM ads_sku_profit_monthly WHERE period = '2026-02' AND mode IN ('3P', 'DTC') /* DENIED: ads_channel_cashflow_summary */;",
        maskedFields: ['ar_ending_usd', 'avg_dso_days', 'settled_usd', 'di_contract_terms'],
        latencyMs: 145,
        guardTriggered: true,
      },
    }
  }

  return {
    id: `reply-${Date.now()}`,
    sender: 'assistant',
    timestamp: formatNowTime(),
    text: '2026-02 账期 Bestier 四大跨境模式（3P / DSV / DI / DTC）在毛利结构与资金回款周期上差异显著：DTC 毛利率最高但广告投入大；DI 直采毛利率偏低但无海外仓尾程与站内广告，需匹配 Net 60 应收账期管理。注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。',
    guardAlert: {
      title: '数据完整性预警：2026-02 DSV 处于暂估快照状态',
      description:
        '注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。',
      tone: 'warning',
    },
    metrics: [
      { label: '2 月总净销售额', value: '$1,842,500', delta: '¥13,266,000（含 DSV 暂估）', tone: 'neutral' },
      { label: '最高综合毛利模式', value: 'DTC 41.5%', delta: 'Shopify + Google Ads', tone: 'positive' },
      { label: '最长回款账期', value: 'DI 60 天', delta: 'Net 60 整柜直采', tone: 'warning' },
    ],
    table: {
      title: '2026-02 四大跨境渠道模式综合毛利与回款账期对比',
      columns: [
        { key: 'mode', label: '渠道模式' },
        { key: 'channels', label: '代表渠道' },
        { key: 'sales', label: '净销售额 (USD)', align: 'right' },
        { key: 'gm', label: '综合毛利率', align: 'right' },
        { key: 'dso', label: '平均回款账期', align: 'right' },
      ],
      rows: [
        {
          cells: {
            mode: '3P 平台零售',
            channels: 'Amazon US/EU · Walmart US',
            sales: '$985,000',
            gm: '34.8%',
            dso: '14 天',
          },
          tone: 'positive',
        },
        {
          cells: {
            mode: 'DSV 商超代发（暂估）',
            channels: 'Wayfair · Home Depot · Walmart DSV',
            sales: '$412,500',
            gm: '29.4%',
            dso: '32 天',
          },
          tone: 'warning',
        },
        {
          cells: {
            mode: 'DI 商超直采',
            channels: 'Walmart DI Vendor · Office Depot',
            sales: '$285,000',
            gm: '24.6%',
            dso: '60 天 (Net 60)',
          },
          tone: 'warning',
        },
        {
          cells: {
            mode: 'DTC 品牌独立站',
            channels: 'Shopify + Google Ads',
            sales: '$160,000',
            gm: '41.5%',
            dso: '3 天',
          },
          tone: 'positive',
        },
      ],
      footnote:
        '注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。净销售额已剔除 Sales Tax/VAT；统一记账汇率 1 USD = 7.20 RMB。',
    },
    bullets: [
      '3P 模式体量最大（占比 53.5%），平台每 14 天滚动结算，现金流健康，但需严控大件拆箱尾程与售后率。',
      'DSV 模式回款约 32 天，当前受 job_wayfair_dsv_settlement_sync 失败阻断沿用 02-23 暂估快照；同时需重点监控 Wayfair 争议破损索赔预扣（如 WFR-202602-3319 单件 BS-TV-003 电视柜：供货价 $220.00、协议折让 $17.60、预期应收 $202.40，预扣争议破损索赔 $45.00 后账单净额 $157.40）。',
      'DI 模式（如 WMT-DI-202602-007）虽毛利率 24.6% 且账期 Net 60，但省去海外仓尾程与站内广告，净利率表现稳健。',
      'DTC 模式回款最快（T+3）且毛利率达 41.5%，适合作为新品测试与高客单主推阵地。',
    ],
    provenance: {
      views: ['ads_channel_cashflow_summary'],
      period: DEFAULT_PERIOD,
      fxRate: DEFAULT_FX_RATE,
      securityStatus: '已脱敏 · 仅只读',
      roleUsed: role,
      auditSql:
        "SELECT mode, channels, net_sales_usd, gross_margin_pct, avg_dso_days FROM ads_channel_cashflow_summary WHERE period = '2026-02' ORDER BY net_sales_usd DESC;",
      maskedFields: ['bank_account_no', 'b2b_contact_email', 'factory_base_price_rmb'],
      latencyMs: 264,
    },
  }
}

function buildOpenDiffAndJobsReply(role: RoleKey): ChatMessage {
  const isOps = role === 'store_ops'

  return {
    id: `reply-${Date.now()}`,
    sender: 'assistant',
    timestamp: formatNowTime(),
    text: '截至当前实时快照，受控视图 ads_reconciliation_diff 共检出 2 笔高优先级未闭环对账/治理异常单据，以及 1 个同步失败待 AI Check 的调度 Job，均影响 2026-02 账期月结关账进度。注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。',
    guardAlert: isOps
      ? {
          title: '角色过滤与 DSV 暂估快照提示（店铺运营视角）',
          description:
            '已展示需运营协同确认的异常单号与同步报错摘要，总账调节科目标识已自动脱敏隐藏。注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。',
          tone: 'warning',
        }
      : {
          title: '月结阻断预警：Wayfair DSV 同步失败',
          description:
            '注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。',
          tone: 'warning',
        },
    metrics: [
      { label: '未闭环高优单据', value: '2 笔', delta: '待确认 / 拦截', tone: 'warning' },
      { label: '失败调度 Job', value: '1 个', delta: 'DSV 正式出表已暂停', tone: 'negative' },
      { label: '待确认争议预扣', value: '-$45.00', delta: '-¥324.00（WFR-202602-3319）', tone: 'negative' },
    ],
    table: {
      title: '当前未闭环对账差异与失败同步 Job 清单',
      columns: [
        { key: 'id', label: '单号 / Job 名称' },
        { key: 'channel', label: '渠道 / 模块' },
        { key: 'type', label: '异常类型' },
        { key: 'impact', label: '差异 / 状态', align: 'right' },
      ],
      rows: [
        {
          cells: {
            id: 'WFR-202602-3319',
            channel: 'Wayfair US · DSV',
            type: '单件 BS-TV-003 争议破损索赔预扣（预期应收 $202.40 → 账单净额 $157.40）',
            impact: '-$45.00 · 待确认',
          },
          tone: 'warning',
        },
        {
          cells: {
            id: 'AMZ-202602-9102',
            channel: 'Amazon US · 3P',
            type: '外部 ASIN B0D9NEW88X 缺失内部 SKU 映射',
            impact: '质量校验拦截',
          },
          tone: 'negative',
        },
        {
          cells: {
            id: 'job_wayfair_dsv_settlement_sync',
            channel: '调度管道 · DSV',
            type: 'Wayfair CSV 新增字段 damage_allowance_usd 解析失败（沿用 02-23 暂估快照）',
            impact: '运行失败 · 正式出表暂停',
          },
          tone: 'negative',
        },
      ],
      footnote:
        '注：当前 job_wayfair_dsv_settlement_sync 失败阻断，2026-02 DSV 数据为暂估快照（沿用 02-23 快照），正式出表已暂停。需先修复该 Job 的字段映射 Schema，再统一核销 Wayfair 争议破损索赔预扣。',
    },
    bullets: [
      'WFR-202602-3319（Wayfair US · DSV）：单件 BS-TV-003 电视柜，供货价 $220.00、协议折让 $17.60、预期应收 $202.40，平台账单预扣争议破损索赔 $45.00 后账单净额 $157.40，需核对海外仓签收破损证明后决定申诉或确认入账。',
      'AMZ-202602-9102（Amazon US · 3P）：外部新品 ASIN B0D9NEW88X 尚未在主数据维护与 Bestier 内部标准 SKU 的映射，已被 DWD 质量规则自动拦截，防止落入无主利润表。',
      'job_wayfair_dsv_settlement_sync：因 Wayfair 结算 CSV 新增字段 damage_allowance_usd 导致 Schema 强校验报错，目前 2026-02 DSV 数据仅沿用 02-23 暂估快照且正式出表已暂停，建议前往「管道监控」执行 AI Check 生成兼容解析补丁。',
    ],
    provenance: {
      views: ['ads_reconciliation_diff'],
      period: DEFAULT_PERIOD,
      fxRate: DEFAULT_FX_RATE,
      securityStatus: isOps ? '已脱敏 · 角色受限只读' : '已脱敏 · 仅只读',
      roleUsed: role,
      auditSql:
        "SELECT doc_no, channel, diff_type, diff_amount_usd, job_name, status FROM ads_reconciliation_diff WHERE status IN ('OPEN', 'BLOCKED', 'FAILED') ORDER BY severity DESC;",
      maskedFields: isOps
        ? ['customer_pii', 'raw_csv_payload', 'gl_adjustment_account']
        : ['customer_pii', 'raw_csv_payload'],
      latencyMs: 189,
    },
  }
}

function buildVoucherReply(role: RoleKey): ChatMessage {
  if (role === 'store_ops') {
    return {
      id: `reply-${Date.now()}`,
      sender: 'assistant',
      timestamp: formatNowTime(),
      text: '当前会话为「店铺运营」视角，无法生成结算单借贷会计凭证摘要。凭证科目映射、银行结汇户金额及应收账款核销属于总账财务受控域，AI 安全护栏已自动拦截本次请求。',
      guardAlert: {
        title: '操作已拦截：总账凭证摘要仅限财务角色调用',
        description:
          '结算单 SET-AMZ-202602-01 涉及 ads_channel_cashflow_summary 敏感资金科目。请在右上角切换至「财务总监」视角后重试。',
        tone: 'warning',
      },
      bullets: [
        '若需核对 SET-AMZ-202602-01 中涉及的订单售后退款（如 AMZ-202601-8801 于 2 月 4 日产生的部分退款 REF-202602-104 -$30.00，退货数量 0），可直接询问单据售后归因。',
      ],
      provenance: {
        views: ['ads_reconciliation_diff'],
        period: DEFAULT_PERIOD,
        fxRate: DEFAULT_FX_RATE,
        securityStatus: '已脱敏 · 权限拦截',
        roleUsed: role,
        auditSql:
          "-- BLOCKED BY RBAC GUARDRAIL: role='store_ops' lacks SELECT privilege on ads_channel_cashflow_summary (voucher_summary)",
        maskedFields: ['bank_account_no', 'gl_account_code', 'settled_usd', 'ar_ending_usd'],
        latencyMs: 92,
        guardTriggered: true,
      },
    }
  }

  return {
    id: `reply-${Date.now()}`,
    sender: 'assistant',
    timestamp: formatNowTime(),
    text: '已基于受控视图生成 Amazon US (3P) 结算单 SET-AMZ-202602-01（结算日 2026-02-10，与自动对账模块口径完全一致）的标准借贷凭证摘要：订单 AMZ-202601-8801 已于 1 月确认收入 $300.00，2 月勾稽 2 月 4 日跨月部分退款 REF-202602-104（$30.00）及 15% 平台佣金（$45.00）后预期结算 $225.00（待核到账），并包含 $24.00 平台代收代缴销售税的收扣抵销，按 1 USD = 7.20 RMB 折算借贷严格平衡（合计 $324.00）：',
    metrics: [
      { label: '预期结算净额', value: '$225.00', delta: '¥1,620.00 · 待核到账', tone: 'positive' },
      { label: '跨月部分退款', value: '$30.00', delta: '2 月 4 日 REF-202602-104', tone: 'negative' },
      { label: '借贷试算校验', value: '平衡', delta: '$324.00 / ¥2,332.80', tone: 'positive' },
    ],
    table: {
      title: 'SET-AMZ-202602-01 会计凭证摘要（汇率 1 USD = 7.20 RMB）',
      columns: [
        { key: 'dir', label: '借/贷' },
        { key: 'account', label: '会计科目与辅助核算' },
        { key: 'usd', label: '原币 (USD)', align: 'right' },
        { key: 'rmb', label: '本位币 (RMB)', align: 'right' },
      ],
      rows: [
        {
          cells: {
            dir: '借',
            account: '应收结算款 - Amazon US（预期结算净额，待核到账）',
            usd: '$225.00',
            rmb: '¥1,620.00',
          },
          tone: 'positive',
        },
        {
          cells: {
            dir: '借',
            account: '销售费用 - 平台佣金（Amazon US 3P，15%）',
            usd: '$45.00',
            rmb: '¥324.00',
          },
          tone: 'neutral',
        },
        {
          cells: {
            dir: '借',
            account: '销售退回 - 跨月部分退款（AMZ-202601-8801 / REF-202602-104，2 月 4 日）',
            usd: '$30.00',
            rmb: '¥216.00',
          },
          tone: 'negative',
        },
        {
          cells: {
            dir: '借',
            account: '应交税费 - 平台代扣代缴销售税（代缴抵销）',
            usd: '$24.00',
            rmb: '¥172.80',
          },
          tone: 'neutral',
        },
        {
          cells: {
            dir: '贷',
            account: '应收账款 - Amazon US（核销 1 月已确认收入 $300.00 对应应收）',
            usd: '$300.00',
            rmb: '¥2,160.00',
          },
          tone: 'neutral',
        },
        {
          cells: {
            dir: '贷',
            account: '应交税费 - 平台代扣代缴销售税（代收挂账抵销）',
            usd: '$24.00',
            rmb: '¥172.80',
          },
          tone: 'neutral',
        },
        {
          cells: {
            dir: '校验',
            account: '借方合计 = 贷方合计（试算平衡）',
            usd: '$324.00',
            rmb: '¥2,332.80',
          },
          tone: 'positive',
          highlight: true,
        },
      ],
      footnote:
        '口径说明：AMZ-202601-8801 已于 2026-01 确认主营业务收入 $300.00（BS-DESK-001 $200 + BS-CAB-002 $100），2 月结算仅核销对应应收并勾稽 2 月 4 日跨月部分退款 $30.00，预期结算 $225.00 待核到账；$24.00 美国价外销售税由平台代收代缴并在凭证内借贷收扣抵销，不计入主营业务收入。',
    },
    bullets: [
      '本凭证与「业财对账」模块 SET-AMZ-202602-01 凭证口径完全一致，为只读预览摘要，需经总账会计复核后推送至 ERP（如金蝶/用友）。',
      '银行账户脱敏策略已生效，待实际银行流水回单匹配后再将 $225.00 预期结算款转入银行存款科目。',
    ],
    provenance: {
      views: ['ads_channel_cashflow_summary', 'ads_reconciliation_diff'],
      period: DEFAULT_PERIOD,
      fxRate: DEFAULT_FX_RATE,
      securityStatus: '已脱敏 · 仅只读',
      roleUsed: role,
      auditSql:
        "SELECT settlement_no, expected_payout_usd, commission_usd, cross_month_refund_usd, facilitator_tax_usd, ar_clear_usd FROM ads_channel_cashflow_summary WHERE settlement_no = 'SET-AMZ-202602-01' AND period = '2026-02';",
      maskedFields: ['bank_account_no', 'customer_pii', 'factory_base_price_rmb'],
      latencyMs: 286,
    },
  }
}

export function generateCopilotReply(
  question: string,
  role: RoleKey,
  promptId?: string
): ChatMessage {
  const normalized = question.toLowerCase()

  if (
    promptId === 'desk-margin-drop' ||
    normalized.includes('bs-desk-001') ||
    normalized.includes('电竞桌') ||
    normalized.includes('3.2%') ||
    normalized.includes('amz-202601-8801')
  ) {
    return buildDeskMarginReply(role)
  }

  if (
    promptId === 'channel-mode-compare' ||
    (normalized.includes('3p') && normalized.includes('dsv')) ||
    normalized.includes('回款账期') ||
    normalized.includes('四种模式') ||
    normalized.includes('wmt-di-202602-007')
  ) {
    return buildChannelCompareReply(role)
  }

  if (
    promptId === 'open-diff-and-jobs' ||
    normalized.includes('对账差异') ||
    normalized.includes('失败') ||
    normalized.includes('job') ||
    normalized.includes('wfr-202602-3319') ||
    normalized.includes('amz-202602-9102')
  ) {
    return buildOpenDiffAndJobsReply(role)
  }

  if (
    promptId === 'settlement-voucher' ||
    normalized.includes('set-amz-202602-01') ||
    normalized.includes('借贷凭证') ||
    normalized.includes('凭证摘要')
  ) {
    return buildVoucherReply(role)
  }

  const isOps = role === 'store_ops'

  return {
    id: `reply-${Date.now()}`,
    sender: 'assistant',
    timestamp: formatNowTime(),
    text: `已收到你的问题「${question}」。AI Copilot 已将其路由至 Bestier 2026-02 受控只读 ADS 视图，并按照统一业财口径（已剔除美国 Sales Tax / 欧洲 VAT 价外税，统一汇率 1 USD = 7.20 RMB）完成检索与脱敏校验：`,
    metrics: [
      { label: '当前查询账期', value: DEFAULT_PERIOD, delta: '月度已锁口径', tone: 'neutral' },
      { label: '标准 SKU 覆盖', value: '5 款核心家具', delta: '含拆箱 BOM 口径', tone: 'positive' },
      {
        label: '当前角色权限',
        value: ROLE_PROFILES[role].label,
        delta: isOps ? '受限脱敏' : '全口径只读',
        tone: isOps ? 'warning' : 'positive',
      },
    ],
    bullets: [
      '核心家具 SKU 池包含 BS-DESK-001（电竞桌，拆 2 箱）、BS-CAB-002（储物边柜，单箱）、BS-TV-003（70" 电视柜，拆 2 箱）、BS-SHELF-004（5 层书架，单箱）与 BS-BAR-005（吧台酒柜，拆 2 箱）。',
      '所有大件拆箱履约运费、免费补发配件成本及跨月部分退款均已按财务发生期归集到对应 SKU 利润宽表，避免单据错期失真。',
      '如需深入拆解具体单据或科目，你可以直接追问单号（如 AMZ-202601-8801、WFR-202602-3319、SET-AMZ-202602-01）或点击上方 4 个典型经营场景卡片。',
    ],
    provenance: {
      views: isOps
        ? ['ads_sku_profit_monthly', 'ads_reconciliation_diff']
        : ['ads_sku_profit_monthly', 'ads_channel_cashflow_summary'],
      period: DEFAULT_PERIOD,
      fxRate: DEFAULT_FX_RATE,
      securityStatus: isOps ? '已脱敏 · 角色受限只读' : '已脱敏 · 仅只读',
      roleUsed: role,
      auditSql: isOps
        ? "SELECT sku_code, channel, bom_boxes, gross_margin_pct FROM ads_sku_profit_monthly WHERE period = '2026-02' AND mode IN ('3P', 'DTC') /* MASKED: cogs_std_usd, net_profit_usd */;"
        : "SELECT sku_code, mode, net_sales_usd, gross_margin_pct, net_margin_pct FROM ads_sku_profit_monthly WHERE period = '2026-02' LIMIT 20;",
      maskedFields: isOps
        ? ['customer_pii', 'factory_base_price_rmb', 'cogs_std_usd', 'net_profit_usd']
        : ['customer_pii', 'factory_base_price_rmb'],
      latencyMs: 215,
    },
  }
}
