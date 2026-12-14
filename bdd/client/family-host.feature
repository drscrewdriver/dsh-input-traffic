# @bdd-source: src/client/family-host.ts
# @bdd-anchor: FamilyTabEntry
# @bdd-anchor: FamilyHostSlots
# @bdd-anchor: FAMILY_CLAIM_RANK
# @bdd-anchor: FAMILY_CLAIM_DELAY_MS
# @bdd-anchor: FamilyHostSectionProps
# @bdd-anchor: FamilyHostSection
# @bdd-hash: 7d78dd33ac24

Feature: client/family-host
  作为本仓维护者
  我需要 src/client/family-host.ts 的对外行为被规格化描述
  以便版本切片发布时复核该文件的外部契约是否被无意破坏

  Scenario: 【现状】client/family-host 的导出面与锚点一致
    Given 源码文件 "src/client/family-host.ts" 存在于当前工作树
    And 其导出面包含 `FamilyTabEntry`、`FamilyHostSlots`、`FAMILY_CLAIM_RANK`、`FAMILY_CLAIM_DELAY_MS`、`FamilyHostSectionProps`、`FamilyHostSection`
    When 运行本仓门禁测试（含 bdd-anchors 核对）
    Then 镜像 bdd/client/family-host.feature 的锚点与源码导出一一对应

  Scenario: 【现状】client/family-host 的外部契约未被无意破坏
    Given 镜像指纹对应源码内容（STAR_VERSION 字面量归一化后计算）
    When 该文件所属版本切片发布
    Then 镜像随同一 commit 进入发布物，且 bdd-anchors 门禁保持全绿
