# Bestier FinOps · 平台整体工程架构设计

> 本文档从**确定性工程与业财严谨性视角**描述跨境家居财务数据平台的整体系统架构：涵盖多源账单采集子模块、PostgreSQL 四层数仓与配置元库、确定性业财计算与对账规则中台、任务调度与监控底座，以及前台应用与外部系统对接的完整串联关系。

---

## 一、整体系统工程架构图

```mermaid
flowchart TB
    subgraph L1["一、内外部数据源层 (Data Sources)"]
        DS1["3P 电商平台\nAmazon US/EU/JP · Walmart US · eBay"]
        DS2["商超 DSV & DI\nWayfair · Home Depot · Walmart DSV/DI"]
        DS3["DTC & 投流支付\nShopify · Google Ads · Stripe/PayPal"]
        DS4["内部履约与财务\n国内 ERP · 海外仓 WMS · 头程/银行流水"]
    end

    subgraph L2["二、多源数据采集层 (Python Ingestion Engine)"]
        ING_CORE["采集公共底座\n凭据脱敏 · 限流重试 · 滑动窗口增量 · Schema漂移检测"]
        C1["Amazon 采集子模块\nSP-API 订单 / Settlement / 广告"]
        C2["Wayfair & 商超子模块\nEDI / SFTP CSV 账单解析"]
        C3["Walmart & Shopify 子模块\nDSV/DI Portal · DTC API"]
        C4["ERP & WMS 同步子模块\nDB 增量抽取 / 文件导入"]
        C1 & C2 & C3 & C4 --- ING_CORE
    end

    subgraph L3["三、PostgreSQL 数仓与配置基座 (Data Foundation)"]
        subgraph PG_DW["PostgreSQL 四层数仓"]
            ODS["ODS 贴源原始层\n原样留底 · JSONB/原始表"]
            DWD["DWD 清洗明细层\n去重 · SKU/BOM映射 · 汇率/时区/剔税"]
            DWS["DWS 业财主题宽表层\n先按(order_id,sku)聚合再Join防膨胀"]
            ADS["ADS 应用交付层\nSKU利润表 · 对账差异表 · 脱敏只读视图"]
            ODS --> DWD --> DWS --> ADS
        end
        PG_META["配置与主数据元库 (PG Meta)\n连接器参数 · SKU拆箱BOM · 汇率维表\n分摊规则版本 · 科目映射 · 数据字典与血缘"]
        PG_META -.->|"驱动清洗与分摊口径"| DWD
        PG_META -.->|"驱动宽表与利润计算"| DWS
    end

    subgraph L4["四、核心业财规则中台 (FinOps Core Services)"]
        SVC1["费用分摊计算引擎\n头程CBM · 海外仓库龄体积 · 公共广告占比"]
        SVC2["业财自动对账与质量引擎\n总量守恒 · 防重复计数 · 孤儿SKU拦截 · 幂等回补"]
        SVC3["规则凭证生成引擎\n按科目映射规则生成借贷分录 · 风控锁 · 人工复核过账"]
    end

    subgraph L5["五、任务调度与运维监控底座 (Orchestration & Ops)"]
        OPS1["DAG 任务调度引擎\n依赖编排 · 上游失败自动阻断下游 · 幂等重跑"]
        OPS2["日志追踪与故障恢复控制台\n结构化报错日志 · Schema变更比对 · 按账期回补"]
        OPS3["告警与性能监控\n飞书实时告警 · PG慢SQL监控 · 运维审计日志"]
        OPS1 -->|"任务失败记录"| OPS2
        OPS1 & SVC2 -->|"异常推送"| OPS3
    end

    subgraph L6["六、平台应用与下游消费层 (Apps & Consumers)"]
        APP1["Bestier FinOps 业财交付前台\n经营分析 · SKU利润穿透 · 对账差异 · 凭证复核"]
        APP2["Bestier FinOps 运维治理前台\n配置中心 · 调度监控 · 血缘/字典/口径"]
        APP3["外部报表与财务系统对接\nPower BI · 财务ERP凭证导出(用友/金蝶)"]
    end

    DS1 --> C1
    DS2 --> C2
    DS3 --> C3
    DS4 --> C4

    C1 & C2 & C3 & C4 -->|"幂等写入"| ODS

    DWD & DWS <--> SVC1
    ODS & ADS --> SVC2
    ADS & PG_META --> SVC3

    OPS1 -.->|"定时驱动采集/跑批/对账"| L2
    OPS1 -.->|"按层触发SQL跑批"| PG_DW
    OPS1 -.->|"触发质量校验"| SVC2

    ADS --> APP1
    SVC2 & SVC3 --> APP1
    PG_META & OPS1 & OPS2 --> APP2
    ADS & SVC3 --> APP3
```

---

## 二、核心工程设计原则

1. **采集层解耦**：公共底座统一处理鉴权脱敏、限流重试、滑动窗口增量与 CSV 列名漂移检测；各渠道（Amazon、Wayfair、Walmart、ERP/WMS）独立封装子模块，便于横向扩展。
2. **PostgreSQL 同库双核心**：四层数仓（`ODS → DWD → DWS → ADS`）与配置元库（`PG Meta`）分离 Schema 管理，所有清洗规则、SKU 拆箱 BOM、汇率维表、费用分摊版本与会计科目映射全部参数化沉淀在 `PG Meta`，确保每一次计算确定、可复算、可追溯。
3. **确定性门禁与风控**：DAG 上游失败立刻阻断下游出表并降级为暂估快照；自动对账发现差异后自动锁定关联凭证禁止批量过账，必须经人工核验闭环后方可入账。
