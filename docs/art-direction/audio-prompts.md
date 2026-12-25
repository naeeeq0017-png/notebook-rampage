# 《草稿本大暴走》音频与语音资产制作指南（Flow Music + Azure TTS）

> 目标：彻底脱离廉价 8-bit 电子嗡鸣，打造**校园课桌手拍 × 涂鸦朋克木吉他 × 爽快中文播报**的真实独立游戏听感。
> 落盘约定：主人通过 Google AI Pro（Flow Music）与 Azure TTS 生成后，统一导入 `public/audio/`（mp3 128kbps 单/双声道压缩，总音频控制在 1.5–2.2 MB 内）。

---

## 一、Google AI Pro · Flow Music 实录 BGM 提示词（可直接复制）

### 曲目 1：常态战斗曲 ——《课间草稿本暴走》（Normal Wave BGM）
- **目标文件**：`public/audio/bgm-normal.mp3`（建议生成 45–60 秒，取工整 32 小节无缝循环）
- **听觉定位**：126 BPM · 大调校园独立朋克 · 轻快上头不吵耳，突出**原声木吉他急促扫弦 + 课桌敲击/圆珠笔按动节奏**，像课间十分钟在作业本上疯狂涂鸦打怪。
- **直接复制到 Flow Music 的 Prompt**：

```text
Upbeat indie schoolyard punk-folk instrumental video game background music, 126 BPM, bright major key, energetic and playful hand-crafted DIY vibe. Driving crisp acoustic guitar strumming riffs paired with bouncy melodic electric bass and quirky classroom foley percussion: rhythmic wooden desk knocks, crisp ballpoint pen clicks on the off-beats, subtle pencil-on-paper scratch shakers, and tight punchy indie garage drums. Catchy whistling-friendly lead guitar hook that feels mischievous, fast-paced, and joyful without being harsh or noisy. Strictly instrumental, NO vocals, NO singing, NO synthwave, NO cyberpunk electronic drops. Clean studio live-band mix, steady energy throughout with a tight 16-bar seamless loopable structure suitable for a top-down action roguelite game.
```

- **制作人导入微调建议**：截取首尾鼓点对齐的 32 小节（约 60.95 秒 @126 BPM），两端做 15ms 交叉淡化即可零接缝循环；音量标准化至 `-14 LUFS`。

---

### 曲目 2：Boss 战燃曲 ——《收卷倒计时：纸箱魔王》（Boss Battle BGM）
- **目标文件**：`public/audio/bgm-boss.mp3`（建议生成 45–60 秒，取工整 32 小节无缝循环）
- **听觉定位**：144 BPM · 疾走校园车库摇滚 · 紧迫感拉满但不走暗黑重金属，融入**下课/交卷铃声节奏切入 + 失真电吉他疾走 Riff + 急促军鼓与拍桌强拍**，让人瞬间肾上腺素飙升。
- **直接复制到 Flow Music 的 Prompt**：

```text
High-octane fast-paced indie garage rock and pop-punk boss battle instrumental track for a quirky hand-drawn video game, 144 BPM, urgent minor-to-heroic key shifts. Aggressive crunchy rhythm electric guitar power chords, blazing melodic lead guitar riff, frantic driving snare rolls and tom fills, pounding bassline, accented with crisp metallic school bell chimes on section transitions and frantic mechanical metronome ticks. High adrenaline, chaotic, rebellious classroom showdown energy—thrilling and heroic rather than dark horror or EDM dubstep. Strictly instrumental, NO vocals, NO lyrics, NO orchestral choir, NO sci-fi synths. Tight punchy live-band production with consistent peak intensity and a clean seamlessly loopable 16-bar arrangement.
```

- **制作人导入微调建议**：进 Boss 战时由程序做 400ms 交叉切歌（`bgm-normal` 淡出 → `bgm-boss` 强拍进场）；Boss 击杀瞬间切回常态曲并叠加下课铃音效。

---

## 二、Azure 免费中文神经语音 TTS 播报台词（10 句）

- **推荐音色**：优先 `zh-CN-YunxiNeural`（元气热血少年，style=`excited` / `cheerful`，语速 `+10% ~ +15%`，音高 `+4%`），或由 `zh-CN-XiaoxiaoNeural`（古灵精怪同桌，style=`excited`）混搭“幸运转盘/满分放学”两句更有校园感。
- **压缩规范**：单声道 MP3 64kbps（每句约 0.8–1.6 秒，单文件仅 8–14 KB，10 句合计 < 120 KB），去头尾静音（Trim Silence）。

| 序号 | 文件名（`public/audio/`） | 中文播报台词 | 触发时机 | 建议 Azure 音色与情绪参数 |
| :---: | :--- | :--- | :--- | :--- |
| 01 | `vo-wave-start.mp3` | **下课铃响，作业暴走！** | 开局第 1 波 / 新一轮远征开始 | `YunxiNeural` · `excited` · 语速 `+12%` |
| 02 | `vo-level-up.mp3` | **涂鸦火力全开！** | 升级选卡完成 / 新武器装填 | `YunxiNeural` · `cheerful` · 语速 `+15%` |
| 03 | `vo-streak-30.mp3` | **满分连杀！** | 达成 30 连杀（触发红笔批注） | `YunxiNeural` · `excited` · 语速 `+15%` |
| 04 | `vo-streak-80.mp3` | **全班第一，直接保送！** | 达成 80+ 狂暴连杀光环 | `YunxiNeural` · `excited` · 语速 `+12%` · 音高 `+6%` |
| 05 | `vo-evo-weapon.mp3` | **草稿纸要烧起来啦！** | 武器满级觉醒超武瞬间 | `XiaoxiaoNeural` · `excited` · 语速 `+12%` |
| 06 | `vo-elite-warn.mp3` | **红笔警告，大块头来了！** | 精英怪 / W5 中 Boss 登场 | `YunjianNeural` · `sports-commentary` · 语速 `+10%` |
| 07 | `vo-boss-box.mp3` | **纸箱魔王来收作业啦！** | W10 终极纸箱 Boss 登场 | `YunjianNeural` · `excited` · 语速 `+8%` · 音高 `-4%` |
| 08 | `vo-lucky-wheel.mp3` | **课间大转盘，手气拉满！** | 拾取精英/Boss 掉落幸运三连转盘 | `XiaoxiaoNeural` · `cheerful` · 语速 `+14%` |
| 09 | `vo-low-hp.mp3` | **快用橡皮擦救命！** | 玩家血量首次跌破 25% 警戒 | `YunxiNeural` · `fearful` / `excited` · 语速 `+18%` |
| 10 | `vo-victory.mp3` | **一百分，放学！** | 击败 W10 纸箱魔王弹出批卷打分单 | `XiaoxiaoNeural` · `cheerful` · 语速 `+8%` · 音高 `+5%` |

---

## 三、Web Audio 纸笔拟音兜底建议（供主程 Codex 对接）
在玩家未解锁音频、离线或作为真实 BGM 之上的高频交互反馈时，保留轻量 Web Audio 合成层，风格统一改为**真实文具拟音**（淘汰老式科幻激光 `pew-pew`）：
- **按钮/锁货**：短促高频白噪脉冲（18ms + 2.4kHz 带通）模拟 **圆珠笔咔哒 / 订书机咔嚓**；
- **开卡/翻页/结算批卷**：120ms 扫频带通粉噪模拟 **作业纸翻页沙沙声**；
- **暴击/红笔批注**：上扬短促滑音（80ms 摩擦噪 + 清脆叮铃）模拟 **红笔一挥打大勾**；
- **橡皮擦受击/击杀**：低闷带通摩擦波模拟 **橡皮擦蹭纸啾啾声**。
