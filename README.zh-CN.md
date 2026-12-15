# 子非鱼

> 子非鱼，安知鱼之乐？　—— [《庄子·秋水》](https://zh.wikisource.org/zh-hans/%E8%8E%8A%E5%AD%90/%E7%A7%8B%E6%B0%B4)

我近来颇清闲。代码已经有机器替我写了。

**我只须坐在一旁，替它着急。**

屏幕上有一个小圈子，转起来，便是说它正在做事。它做了一夜的事，我也看了一夜的圈子。到天快亮的时候，我忽而想，横竖是看，何不看几尾鱼呢？

于是有了《子非鱼》。每个 AI 编程助手各有一小群鱼。看鱼群的动静，便知道那一头的工作到了哪一步。

![一群小鱼在深蓝的水里转身。镜头跟上一尾长江刀鱼，鳞片在光里若隐若现。](media/zifeiyu.webp)

有一回，一群白条鱼聚在一小块亮处，许久不走。我很有些不耐烦，便把鼠标移过去，预备催它一催。

上面写着四个字。

**等待确认。**

原来是等我。

我赶忙回到终端里，按了一下。它们便游开了。过了一会儿，水里亮了一亮，像是谁将一枚小银钱，沿着鱼背一路滚了过去。

事情做完了。

先前那小圈子，我是巴不得它早些停下来的。至于这几尾鱼，我却又看了半夜。

[先看鱼](#先看鱼) · [连接自己的 Agent](#连接自己的-agent) · [鱼种图鉴](#鱼种图鉴) · [English](README.md)

## 先看鱼

下载[离线演示包](https://github.com/MUMA2023/zifeiyu/releases/download/v0.1.0/zifeiyu-0.1.0-demo.zip)，解压后用浏览器打开 **index.html**。如果下载的是源码，请打开 **[docs/index.html](docs/index.html)**。按 **F** 全屏。演示用的是虚构任务，断网也能看，无需安装、注册或提供 API 密钥。

把鼠标停在一尾鱼身上，或用手指轻点它，便能看见任务卡片。滚动滚轮，或在触屏上用两指拉开，镜头就会跟着它游近。拖动调整构图，按 **Esc** 回到远景。

### 读懂鱼群

| 按键 | 工作状态 | 水里发生的事 |
| --- | --- | --- |
| **1** | 空闲 | 鱼群松散开来，随水漂一会儿。 |
| **2** | 工作 | 小鱼陆续转向，朝同一个方向游。调用工具时，偶尔有几尾离队。 |
| **3** | 并行 | 一群鱼分成三小群，各自游开。 |
| **4** | 等待确认 | 它们在一束光里聚拢，等你回来。 |
| **5** | 完成 | 一道银光掠过鱼群。 |

按 **A** 恢复自动演示。按 **H** 展开控制栏，点一个 Agent 的名字，跟随它的鱼群。按 **L** 切换中英文。演示默认有七群鱼，想只看两群，可以在网址后加 `?agents=claude,cursor`。

## 鱼种图鉴

我起初很疑心，大银鱼是没有画上去的。凑近了看，才见一线细细的脊骨，带着两只黑眼睛，游过去了。

长江刀鱼却好认。银亮的一笔，写到末了，笔锋轻轻一收。

在[动态图鉴](docs/species.html)里先选 Agent，再从「银光」「浅滩」「深潭」里挑一条喜欢的鱼。每个 Agent 都能选全部 21 种，也可以和别的 Agent 选同一种。

搭配好以后，点「进入水族箱」看全景，或点「跟随」看近景。收藏当前网址，就能再见到这一群鱼。按 **H** 可重新打开图鉴。「应用整组」会按下表一次替换七群鱼。

<details>
<summary>展开 21 种鱼的学名、代表水域和三组预设</summary>

表中每种鱼各列一处代表水域。长江刀鱼又称长颌鲚、刀鲚。纹理由 AI 生成，体型比例、群游和游速均为艺术化处理。

### 银光

| 预设 Agent | 鱼种 | 学名 | 代表水域 |
| --- | --- | --- | --- |
| Codex | 翘嘴鲌 | *Culter alburnus* | 太湖 |
| Hermes | 长江刀鱼 | *Coilia nasus* | 长江口 |
| Claude Code | 白条鱼 | *Hemiculter leucisculus* | 白洋淀 |
| OpenCode | 大银鱼 | *Protosalanx chinensis* | 洪泽湖 |
| Cursor | 鳡鱼 | *Elopichthys bambusa* | 洞庭湖 |
| Gemini CLI | 马口鱼 | *Opsariichthys bidens* | 汉江支流 · 旬河 |
| GitHub Copilot CLI | 赤眼鳟 | *Squaliobarbus curriculus* | 珠江水系 · 西江 |

### 浅滩

| 预设 Agent | 鱼种 | 学名 | 代表水域 |
| --- | --- | --- | --- |
| Codex | 草鱼 | *Ctenopharyngodon idella* | 毛里湖 |
| Hermes | 鯮 | *Luciobrama macrocephalus* | 毛里湖 |
| Claude Code | 红鳍原鲌 | *Chanodichthys erythropterus* | 长江中游 |
| OpenCode | 银飘鱼 | *Pseudolaubuca sinensis* | 长江中游 |
| Cursor | 鳤 | *Ochetobius elongatus* | 长江中游 |
| Gemini CLI | 华鳈 | *Sarcocheilichthys sinensis* | 毛里湖 |
| GitHub Copilot CLI | 细鳞斜颌鲴 | *Plagiognathops microlepis* | 毛里湖 |

### 深潭

| 预设 Agent | 鱼种 | 学名 | 代表水域 |
| --- | --- | --- | --- |
| Codex | 青鱼 | *Mylopharyngodon piceus* | 长江中游 |
| Hermes | 长吻鮠 | *Leiocassis longirostris* | 长江中游 |
| Claude Code | 黑尾近红鲌 | *Ancherythroculter nigrocauda* | 长江中游 |
| OpenCode | 长江银鱼 | *Hemisalanx brachyrostralis* | 毛里湖 |
| Cursor | 蒙古鲌 | *Culter mongolicus* | 长江中游 |
| Gemini CLI | 吻鮈 | *Rhinogobio typus* | 长江中游 |
| GitHub Copilot CLI | 川陕哲罗鲑 | *Hucho bleekeri* | 长江上游 |

</details>

## 连接自己的 Agent

安装 **Node.js 24** 后，在仓库目录执行以下命令。将路径换成你的项目工作目录。

```powershell
node src/server.cjs --project "D:\Projects\my-app"
```

打开 [本机水族箱](http://127.0.0.1:17865/)，像平时一样给 Agent 下任务。终端按 **Ctrl+C** 停止服务。无需安装第三方运行库。

| 参数 | 作用 |
| --- | --- |
| `--project 路径` | 按工作目录精确匹配，默认使用启动命令所在的目录。**Hermes 按本机配置目录读取**，不受该路径限制。 |
| `--agents claude,opencode` | 仅启用指定的读取器。使用 `--agents all` 可同时显示全部鱼群，包括离线来源。 |
| `--no-hermes` | 跳过 Hermes 本地数据库和网关。 |
| `--no-codex` | 跳过 Codex 会话读取器。 |
| `--hide-titles` | 不向浏览器返回会话标题，适合录屏或共享屏幕。 |
| `--hide-quotas` | 隐藏剩余额度和重置时间。 |
| `--hermes-quota 路径` | 为 Hermes 指定服务商导出的[本地额度文件](PRIVACY.md#quota-snapshots)。 |
| `--port 18080` | 更换本机监听端口。 |

默认检查全部七个来源，优先显示匹配到会话的鱼群；若没有匹配，则显示可用来源或默认一对。想让水面清净些，可用 `--agents` 限定来源。可通过 `CODEX_HOME`、`HERMES_HOME`、`CLAUDE_CONFIG_DIR` 或 `ZIFEIYU_OPENCODE_DB` 覆盖本机路径。

| Agent | 参数名 | 接入方式 | 本版验证范围 |
| --- | --- | --- | --- |
| Codex | `codex` | 会话 JSONL | 本机实时读取、回放 |
| Hermes | `hermes` | 本地数据库和网关 | 本机实时读取、回放 |
| Claude Code | `claude` | 项目 JSONL，可指定 `CLAUDE_CONFIG_DIR` | 本机历史记录、模拟事件 |
| OpenCode | `opencode` | 只读数据库，可指定 `ZIFEIYU_OPENCODE_DB` 文件 | 本机历史记录、模拟事件 |
| Cursor | `cursor` | 命令钩子 | 实验性，仅模拟事件 |
| Gemini CLI | `gemini` | 命令钩子 | 实验性，仅模拟事件 |
| GitHub Copilot CLI | `copilot` | 命令钩子 | 实验性，仅模拟事件 |

### 配置命令钩子

只需为后三种工具配置。在仓库目录选一条运行，项目路径与水族箱启动时保持一致。命令只打印 JSON 配置，不改动本机设置。

```powershell
node src/hooks.cjs --config cursor "D:\Projects\my-app"
node src/hooks.cjs --config gemini "D:\Projects\my-app"
node src/hooks.cjs --config copilot "D:\Projects\my-app"
```

将输出合并到用户目录下的 [Cursor](https://cursor.com/docs/agent/hooks) `.cursor/hooks.json`、[Gemini CLI](https://geminicli.com/docs/hooks/reference/) `.gemini/settings.json`，或单独保存为 [Copilot CLI](https://docs.github.com/en/copilot/reference/hooks-reference) 的 `.copilot/hooks/zifeiyu.json`。保留已有配置，重启对应工具，在目标项目中发起任务。移除新增配置即可断开。移动本仓库或 Node 后需要重新生成配置。

钩子只保存事件类型、时间、来源和经过哈希处理的项目与会话标识。不会从提示词生成标题，也不提供额度。缺少结束事件时，任务可能持续到超时。[隐私与数据保留](PRIVACY.md)

## 操作与回看

反向滚动滚轮、双指捏合或在控制栏选「回到远景」都能拉远镜头。也可以用 **+** 和 **−** 缩放。支持 WebGL 2 的浏览器会显示立体鱼身，不支持时使用简化绘制。

| 功能 | 操作 |
| --- | --- |
| 显示或隐藏控制栏 | H 或长按水面 |
| 查看鱼群任务 | 悬停查看，单击固定；触屏轻点 |
| 关闭任务卡片 | Esc 或点击空白水面 |
| 暂停或继续游动 | 空格 |
| 全屏 | F 或双击 |
| 调整速度或恢复原速 | ↑ / ↓ 或 0 |
| 切换中英文 | L |
| 回看最近完成的任务 | 按 H 后点击「回看」，按钮旁的快捷键可切换对应 Agent 的回看 |

有明确计划时，卡片按完成步骤显示进度。没有计划时显示工具调用数和返回数。空闲时显示最近的任务。回看最多保留最后 60 秒的事件间隔，百分比只表示回看时间进度，其他鱼群继续实时游动。

悬停可看 5 小时和每周剩余额度，固定卡片可看本地重置时间。演示页使用示例数字。实时版读取当前 Codex 会话上报的额度或为 Hermes 指定的额度文件。多个任务可能共享同一份账户额度。没有上报、已到重置时间、超过 30 分钟未更新或正在回看的额度会自动隐藏。

## 留在本机的数据

查看鱼群时，浏览器会按需读取会话标题。录屏或分享屏幕前，可以用 `--hide-titles --hide-quotas` 隐藏标题和额度。[查看隐私与数据范围](PRIVACY.md)。

本机服务只监听 127.0.0.1。若 Agent 改变事件格式、延迟写入或没有记录等待事件，鱼群可能无法准确反映当前状态。鱼的数量和分组数量是视觉设计，不表示实际任务数。

## 一起养鱼

这水里已有二十一种鱼。倘使你在故乡的河里认得一尾，翻遍图鉴却找不着，也请你把它带来。

[参与开发](CONTRIBUTING.md) · [开发计划](ROADMAP.md)

## 末了

鱼究竟快活不快活，我至今不知道。

给鱼编排那五种状态的时候，头一个写的是「空闲」。这两个字，给鱼写上去很容易。

**给自己写上去，倒颇费了一点工夫。**

---

《子非鱼》使用 OpenAI 图像生成工具制作水体底图和近景鱼体纹理。鱼群运动、近景模型和光照由代码实时计算。项目独立开发，与各 Agent 的开发者没有隶属关系。

## 许可证

[MIT](LICENSE) · Copyright (c) 2026 MUMA2023
