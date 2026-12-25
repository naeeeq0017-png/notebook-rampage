# 《草稿本大暴走》Phase 2 统一生产规范（V1 冻结契约）

> 本文由三路 AI 圆桌互评收敛并经制作人与主人确认，作为 Phase 2 三线并行生产的**唯一契约基准**。
> 任何线不得私自改动本文约定的稳定 ID、目录归属与文件名。

---

## 1. 世界规格与视觉硬红线
- **网格与世界**：`32px = 1 格`，世界尺寸 `1792 × 1152`（`56 × 36` 格），`paper-tile.jpg`（512×512 = 16×16 格）原比例无缝平铺，纸层相机对齐设备像素，物理与碰撞保持浮点。
- **视觉红线（零容忍）**：严禁深黑赛博底、霓虹渐变、`backdrop-filter` 毛玻璃、`box-shadow` 发光光晕、**任何系统 Emoji 字符**（源码、JSON 文案、UI DOM、Canvas 均由构建脚本正则拦截）。
- **核心文具色板**：底纸 `#F4EDDE` · 格线 `#B5CFD9` · 页边红线 `#DF8A8A` · 精灵纸心 `#FAF8F2` · 蓝黑圆珠笔 `#1F2A48` · 宝蓝笔 `#3B5284` · 批改红 `#CE3B34` · 荧光黄 `#F2E44C` · 绿彩铅 `#3F8E5B` · 便利贴浅黄/淡粉/薄荷 `#FFF3A8 / #FFD6DA / #D6F5E3`。
- **手绘沸腾感**：高清单帧位图 + `8fps`（每 125ms）按实体 ID 错相微抖（旋转 `±1.5°`、缩放 `1±0.02`），位移/碰撞保持 `60Hz` 连续；下垫 `(+3px, +4px)` 浅石墨斜投影；左侧双红竖线由 Canvas 独立绘制。

---

## 2. 三线独占目录边界（严禁越界）

| 负责线 | 独占写入路径 | 交付核心 |
| :--- | :--- | :--- |
| **Codex** | `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `scripts/`, `src/main.ts`, `src/contracts/`, `src/core/`, `src/game/`, `src/render/`, `src/ui/`, `src/audio/`, `src/platform/`, `src/data/`, `src/styles/` | Vite+TS+Canvas 2D 工程、稳定契约与校验脚本、完整玩法引擎（含草稿本 5 大新机制+圆规/秃铅笔/盲盒假空奖保底/批卷单+检讨书渲染）、纸笔拟音与 BGM/VO 音频管理器、Web 与微信首包守门 |
| **Antigravity** | `public/art/`（含最终 `paper-tile.jpg`、`sprites-atlas.png`、`icons-atlas.png` 及必要散图）, `src/skin/sprites.json`, `src/skin/icons.json`, `src/skin/theme.json`, `assets-src/icons-svg/`（源稿，不入运行包） | 6 主角(192px) + 秃铅笔短态、6 常规/精英怪(128px)、W5 红蓝课代表双子(256–320px)、W10 纸箱王 4 件拆装(320px: 箱体/弱点芯/胶带头/可平铺胶带身 + 破防态)、红章空底/橡皮屑/留白块透明件，合入单张 ≤2048² 图集；60 枚手绘 SVG 离线烘 `icons-atlas.png` (64px+2px 护边) + JSON |
| **DeepSeek (dsh)** | `src/locales/zh-CN/`（`catalog.json`, `ui.json`, `exam.json`, `audio.json`） | 全量校验通过的零 Emoji 中文文案、全部占位符对齐、批卷单 S/A/B/C/F 毒舌评语、按死因定制的第一人称「死亡检讨书」模板、10 句播报字幕与局内短提示 |

> 说明：Codex 在 `src/data/fallbackSkin.ts` 与 `src/data/fallbackLocale.ts` 提供极简代码内置兜底，保证独立运行与测试绿灯；当 `src/skin/*.json` 与 `src/locales/zh-CN/*.json` 并入后直接无缝接管生效，零冲突！

---

## 3. 冻结稳定 ID 总表（全线严格一致）

### 3.1 六位主角（`hero.<id>`）
- `ranger`（纸飞机） · `blade`（圆规小子：冲刺起点留针眼伤害圈，每冲单次伤害，不写地墨防自触发） · `storm`（黑板擦） · `queen`（课代表） · `berserker`（秃铅笔：残血笔杆缩至最低 70%+加重红线，碰撞不变） · `tycoon`（小卖部老板）

### 3.2 十把武器与 5 级觉醒（`weapon.<id>` / `evo.<id>`）
- `pulse`（蓝圆珠笔 → 笔芯暴走）
- `orbit`（回形针 → 回形针旋风）
- `lightning`（红笔连划 → 红笔改全场）
- `missile`（粉笔头 → 粉笔头暴雨）
- `frost`（涂改带 → 满屏涂改带）
- `laser`（三角尺 → 三角尺射线）
- `drone`（自动铅笔 → 铅笔头军团）
- `venom`（打翻墨水 → 整瓶泼黑板）
- `boomerang`（胶带圈 → 胶带满天飞）
- `blackhole`（订书机 → 一按全订住）

### 3.3 五个被动（`passive.<id>`）
- `haste` · `might` · `magnet` · `vamp` · `boots`

### 3.4 六组羁绊（`synergy.<id>`）
- `shatter`（冻住挨红叉） · `detonate`（墨里点火） · `bladeStorm`（笔尖刮风） · `swarmArc`（铅笔带电） · `voidInferno`（订书机起火） · `omniBlade`（针圈回马枪）

### 3.5 八件史诗遗物（`relic.<id>`）
- `corpse`（爆炸墨点） · `dashZap`（闪避留雷） · `berserk`（笔越短越猛） · `critEye`（老师盯上你） · `cryoArm`（被撞就冻场） · `chrono`（下课铃） · `midas`（捡钱同学） · `phoenix`（重写一遍）

### 3.6 六件小卖部局内强化（`shop.<id>`）
- `m_atk` · `m_spd` · `m_crit` · `m_area` · `m_armor` · `m_ult`

### 3.7 六条下一波路线门（`route.<id>`）
- `gold`（零钱关） · `elite`（去办公室） · `obelisk`（占黑板） · `overclk`（发卷时刻） · `barrels`（墨水瓶堆） · `discount`（熟人价）

### 3.8 六项局外工坊（`meta.<id>`）
- `atk` · `hp` · `haste` · `gold` · `reroll` · `greed`

### 3.9 九项成就（`ach.<id>`）
- `streak80` · `kill200` · `kill500` · `evo1` · `evo3` · `syn2` · `obelisk3` · `win0` · `daily`

### 3.10 八种敌怪与首领（`enemy.<id>`）
- `chaser`（墨水蜘蛛）
- `dasher`（纸飞镖）
- `bomber`（涂改液史莱姆 — 死亡铺 3×3 涂改带白块，冲刺揭飞扫普通敌弹）
- `shooter`（红笔批改 — 虚线瞄准预警，避免与友方实心红叉混色）
- `tank`（暴躁橡皮 — 追擦蓝线，连擦 4 格卡顿 0.6s 吐橡皮屑可冲刺弹射反打）
- `elite`（皱纸团小组长 — 带词缀：抄小抄/开小差/请假条，必掉盲盒文具袋）
- `twin`（W5 中 Boss：课代表双子 — 红笔语文款 `enemy.twin_red` + 三角尺数学款 `enemy.twin_blue`，同 ID 两套皮肤变体）
- `boss`（W10 终极 Boss：胶带纸箱王 — 70%/35% 甩黄胶带预告扫射，横冲斩断露芯增伤）

### 3.11 精灵图集键名（`src/skin/sprites.json`）
- 6 主角：`hero.ranger`, `hero.blade`, `hero.storm`, `hero.queen`, `hero.berserker`, `hero.berserker_short`（可选短铅笔态）, `hero.tycoon`
- 敌怪与首领：`enemy.chaser`, `enemy.dasher`, `enemy.bomber`, `enemy.shooter`, `enemy.tank`, `enemy.elite`, `enemy.twin_red`, `enemy.twin_blue`, `enemy.boss_body`, `enemy.boss_body_broken`, `enemy.boss_core`, `enemy.boss_tape_head`, `enemy.boss_tape_strip`
- 场内贴图小件：`prop.eraser_shaving`（橡皮屑）, `prop.whiteout_patch`（涂改带白块）, `prop.red_stamp_ring`（红章空底）, `prop.ink_barrel`（墨水瓶油桶）, `prop.blackboard_zone`（占领黑板标记）, `prop.lucky_bag`（盲盒文具袋掉落）
- 全部遵循朝右 `0°`、锚点 `[0.5, 0.5]`；`src/skin/sprites.json` 结构：
```json
{
  "version": 1,
  "atlas": "art/sprites-atlas.png",
  "paperTile": "art/paper-tile.jpg",
  "frames": {
    "hero.ranger": { "x": 0, "y": 0, "w": 192, "h": 192, "anchor": [0.5, 0.5] }
  }
}
```

### 3.12 60 枚图标图集键名（`src/skin/icons.json`）
- 10 武器 `weapon.<id>` + 10 超武 `evo.<id>`（20）
- 5 被动 `passive.<id>`（5）
- 6 羁绊 `synergy.<id>`（6）
- 8 遗物 `relic.<id>`（8）
- 6 路线 `route.<id>` + 6 工坊 `meta.<id>`（12）
- 9 成就与通用 HUD/动作图标：`ui.coin`, `ui.flower`（小红花/晶核）, `ui.heart`, `ui.staple`（锁货订书钉）, `ui.dice`（重骰）, `ui.wheel`（盲盒转盘）, `ui.sound_on`, `ui.sound_off`, `ui.trophy`（9）
- 共计 **60 枚**，每枚 64×64（含 2px 透明护边），结构同 `sprites.json`：`{ "version": 1, "atlas": "art/icons-atlas.png", "frames": { "weapon.pulse": { "x": 0, "y": 0, "w": 64, "h": 64 } } }`。

### 3.13 统一音频路径与 10 句播报（`public/audio/`）
- 背景音乐（由主人用 Flow Music 生成后放入，缺失时自动降级纸笔节奏）：
  - `public/audio/bgm-normal.mp3`
  - `public/audio/bgm-boss.mp3`
- 10 句中文热场播报（Azure 免费 F0 已合成落盘，每句 ≤1.2 秒，单通道抢占 Boss > 觉醒 > 连杀，压低 BGM 6 dB）：
  - `vo-wave-start.mp3`：下课，开冲！
  - `vo-level-up.mp3`：火力加满！
  - `vo-streak-30.mp3`：满分连杀！
  - `vo-streak-80.mp3`：直接保送！
  - `vo-evo-weapon.mp3`：草稿着火啦！
  - `vo-elite-warn.mp3`：课代表查卷！
  - `vo-boss-box.mp3`：纸箱王收卷！
  - `vo-lucky-wheel.mp3`：转盘拉满！
  - `vo-low-hp.mp3`：残血快闪！
  - `vo-victory.mp3`：一百分，放学！

---

## 4. 关键玩法与结算细节（防歧义）
- **连杀红笔批注档位**：统一 `30 / 80 / 150`（2.8 秒断连；跨档在最近红叉处盖红章吸附近经验与金币，无红叉盖机尾，每波每档一次）。
- **打叉消题**：移速留 2 秒细蓝线，冲刺（0.17s）斜穿自己 ≥0.35s 前的蓝线（夹角 ≥30°）即在交点盖红叉，半径 80 单位（2.5 格）AOE，每冲限一次。
- **盲盒文具袋**：开箱先锁定 3 项奖励；极低概率触发整活假空奖“谢谢惠顾……老板请你再来一发！”自动免费重转演出，跳过动画也只发放原锁定三奖一次，绝不真给空奖。
- **结算页「批卷打分单 + 检讨书」**：确认不复活后再按最终结算快照静态绘制测验卷，右上大红圈分与印章（`100 分` / `98 分` / `家长签字` / `罚抄十遍`），中左 65% 红笔打勾统计 + ≤14 字毒舌总评，右下 35% 斜贴 `+4°` 浅黄可撕第一人称「死亡检讨书」便签，底部主按钮「错题重做」。
- **文案长度硬红线（dsh 与构建校验同步）**：卡名 ≤6 字、觉醒名 ≤8 字、卡片描述替换数值后 ≤24 字（最多两行）、按钮 ≤5 字、批卷总评 ≤14 字、零 Emoji、血契明确标注扣血量。
