import {
  Activity,
  BookMarked,
  BookOpen,
  Bot,
  Building2,
  GitBranch,
  Globe,
  Layers,
  LayoutDashboard,
  Network,
  Scale,
  SlidersHorizontal,
  TableProperties,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: '财务数据 PM',
    email: 'finops@bestier.com',
    avatar: './avatars/shadcn.jpg',
  },
  teams: [
    {
      name: 'Bestier FinOps',
      logo: Globe,
      logoSrc: './images/bestier-icon.png',
      plan: '全球合并报表 · USD',
    },
    {
      name: 'Bestier US LLC',
      logo: Building2,
      logoSrc: './images/bestier-icon.png',
      plan: '北美主体 · 3P/DSV/DI',
    },
    {
      name: '创昕空间 (CN)',
      logo: Layers,
      logoSrc: './images/bestier-icon.png',
      plan: '国内主体 · 采购与中台',
    },
  ],
  navGroups: [
    {
      title: '业财交付',
      items: [
        {
          title: '经营分析',
          icon: LayoutDashboard,
          items: [
            {
              title: 'Overview',
              url: '/',
            },
            {
              title: '销售与广告',
              url: '/analytics/sales-ads',
            },
            {
              title: '库存与履约',
              url: '/analytics/inventory',
            },
            {
              title: '资金与回款',
              url: '/analytics/cashflow',
            },
          ],
        },
        {
          title: 'SKU 盈利',
          badge: '1',
          icon: TableProperties,
          items: [
            {
              title: 'SKU 利润表',
              url: '/sku-profit',
            },
            {
              title: '同款渠道对比',
              url: '/sku-profit/compare',
            },
            {
              title: '费用分摊',
              url: '/sku-profit/allocation',
              badge: '1',
            },
          ],
        },
        {
          title: '对账与凭证',
          badge: '7',
          icon: Scale,
          items: [
            {
              title: '对账中心',
              url: '/reconciliation/reports',
            },
            {
              title: '差异处理中心',
              url: '/reconciliation/exceptions',
              badge: '7',
            },
            {
              title: '凭证中心',
              url: '/reconciliation/vouchers',
            },
            {
              title: '原始账单管理',
              url: '/reconciliation/bills',
            },
          ],
        },
        {
          title: 'AI Copilot',
          url: '/ai-copilot',
          icon: Bot,
        },
      ],
    },
    {
      title: '数据治理',
      items: [
        {
          title: '数仓血缘',
          url: '/data-governance/lineage',
          icon: GitBranch,
        },
        {
          title: '数据字典',
          url: '/data-governance/dictionary',
          icon: BookOpen,
        },
        {
          title: '指标口径字典',
          url: '/data-governance/metrics',
          icon: BookMarked,
        },
        {
          title: '单据关系图',
          url: '/data-governance/relations',
          icon: Network,
        },
      ],
    },
    {
      title: '系统运维',
      items: [
        {
          title: '配置中心',
          icon: SlidersHorizontal,
          items: [
            {
              title: '外部系统接入',
              url: '/config-center/connectors',
            },
            {
              title: 'SKU 与拆箱 BOM',
              url: '/config-center/sku-bom',
              badge: '1',
            },
            {
              title: '汇率与分摊规则',
              url: '/config-center/rules',
            },
            {
              title: '对账规则配置',
              url: '/config-center/recon-rules',
            },
            {
              title: '制证规则配置',
              url: '/config-center/voucher-rules',
            },
            {
              title: '业务决策表',
              url: '/config-center/decisions',
            },
          ],
        },
        {
          title: '调度监控',
          badge: '1',
          icon: Activity,
          items: [
            {
              title: '上游数据同步',
              url: '/pipeline-monitor/upstream',
              badge: '1',
            },
            {
              title: '对账任务调度',
              url: '/pipeline-monitor/recon-jobs',
            },
            {
              title: '下游推送监控',
              url: '/pipeline-monitor/downstream',
            },
          ],
        },
      ],
    },
  ],
}
