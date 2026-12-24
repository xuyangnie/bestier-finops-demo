# Bestier FinOps · 核心系统时序图（Job 失败阻断 → 修复重跑 → 对账与凭证闭环）

> 代表性场景：串联 `job_wayfair_dsv_settlement_sync` 失败阻断与 `WFR-202602-3319`（单件电视柜供货 `$220` − 折让 `$17.60` − 破损索赔争议 `$45` = 净额 `$157.40`），展示**确定性的调度阻断、配置修复、幂等重跑、自动对账与财务风控拦截**全链路系统交互。

---

## 一、全链路系统时序图

```mermaid
sequenceDiagram
    autonumber
    participant DAG as DAG 调度引擎
    participant WFR as Wayfair 采集子模块
    participant PG as PostgreSQL 数仓与配置库
    participant OPS as 飞书告警 / 维护者(数据PM)
    participant FIN as 自动对账与凭证规则引擎
    participant ACC as 财务人员

    DAG->>WFR: 02:00 定时触发 job_wayfair_dsv_settlement_sync
    WFR->>WFR: 拉取 SFTP 账单 wfr_set_202602.csv 并执行 Schema 强校验
    WFR-->>DAG: 返回失败 (SchemaDrift: 检出未注册列 damage_allowance_usd)

    Note over DAG,PG: 上游失败自动触发确定性安全门禁
    DAG->>PG: 阻断下游 DSV 正式出表 (首页降级为 02-23 暂估快照)
    DAG->>OPS: 推送飞书告警 (附报错堆栈、文件名与新增列名比对)

    OPS->>PG: 查看结构化日志并核对账单，在 PG Meta 补充字段映射配置
    OPS->>DAG: 触发「一键重试 Job」 (开启幂等保护)
    DAG->>WFR: 重新拉取并解析 wfr_set_202602.csv
    WFR->>PG: Upsert 幂等写入 ODS -> 按依赖跑通 DWD -> DWS -> ADS
    PG-->>DAG: 跑批成功 (校验二次重跑金额增量为 $0)

    DAG->>FIN: 触发 2026-02 业财自动对账校验
    FIN->>PG: 逐单比对 WFR-202602-3319 (预期应收 $202.40 vs 账单净额 $157.40)
    FIN-->>FIN: 按规则归类为「争议破损索赔 -$45.00」 -> 生成差异单 EXC-002
    FIN-->>FIN: 按科目映射规则生成凭证草稿 VCH-002 (存在未闭环差异, 锁定禁止批量过账)

    Note over FIN,ACC: 数据解析成功 ≠ 财务确认承担索赔
    ACC->>FIN: 核查 WFR-202602-3319 原始账单与商超合同条款
    ACC->>FIN: 裁决「发起平台申诉 (暂挂其他应收款 $45.00)」
    FIN->>PG: 差异单状态流转并解除凭证过账风控锁
    ACC->>FIN: 复核借贷平衡 ($220.00) 并执行审核过账
    FIN->>PG: 凭证入账 · 解除 2026-02 暂估门禁并发布正式版
```

---

## 二、时序图体现的 3 个确定性工程机制

1. **Schema 强校验与暂估降级**：采集层遇到上游账单新增未知列时直接熔断，DAG 自动阻断下游 DSV 正式出表并将首页降级为「暂估快照」，杜绝静默丢列或把残缺账单混入正式报表。
2. **配置驱动与幂等重跑**：维护者在 `PG Meta` 补充字段映射配置后直接触发幂等重跑（Upsert / 事务先删后插），确保重复执行两次金额增量为 `$0.00`。
3. **工程解析与财务裁决解耦**：修好文件解析只代表“原始数据完整入库”，绝不自动替财务认下 `$45` 破损赔款——凭证被风控锁严格拦截，必须由财务核查合同后明确裁决（申诉暂挂或确认承担）才可过账。
