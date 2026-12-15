# Zifeiyu · 子非鱼

> “You’re not a fish. How do you know what makes a fish happy?” — [*Zhuangzi*, Autumn Floods](https://zh.wikisource.org/zh-hans/%E8%8E%8A%E5%AD%90/%E7%A7%8B%E6%B0%B4)

I have a great deal of leisure these days. A machine writes my code for me.

**All I have to do is sit beside it and do the worrying.**

A little circle spins on the screen to let me know the machine is at work. It worked all night. I watched the circle all night. Towards dawn it occurred to me that if I was going to sit up watching something, I might as well watch fish.

So I made Zifeiyu. Each AI coding agent has a school of fish. The way they swim tells you how the work is going.

![Tiny schools turn in deep blue water. The camera follows a Yangtze tapertail anchovy close enough to see its scales.](media/zifeiyu.webp)

One night a school of sharpbellies gathered in a patch of light and stayed there. At last I lost patience and moved the pointer over them, meaning to hurry them along.

**Waiting.**

For me, as it turned out.

I hurried back to the terminal and pressed a key. The fish went on their way. A little later the water lit up, as if someone had rolled a silver coin along their backs.

The work was done.

I could never get that little circle to stop spinning soon enough. With the fish, though, I sat up half the night.

[Watch the fish](#watch-the-fish) · [Connect your agents](#connect-your-agents) · [Field guide](#field-guide) · [简体中文](README.zh-CN.md)

## Watch the fish

Download the [offline demo](https://github.com/MUMA2023/zifeiyu/releases/download/v0.1.0/zifeiyu-0.1.0-demo.zip), unzip it and open **index.html**. From a source checkout, open **[docs/index.html](docs/index.html)**. Press **F** for full screen. The demo runs offline with sample tasks. It needs no account, API key or build step.

Pick a fish. Hover or tap to see what it's working on. Scroll or spread two fingers to follow it closer. Drag to reframe, then press **Esc** to drift back to the wide view.

### How to read the water

| Key | State | What you'll see |
| --- | --- | --- |
| **1** | Idle | The school loosens and drifts. |
| **2** | Working | One by one, the fish turn to face the same way. A few peel off during a tool call. |
| **3** | Parallel | The school splits into three smaller groups. |
| **4** | Waiting | The fish gather in a pool of light and wait for you. |
| **5** | Complete | A glint of silver passes through the school. |

Press **A** to let the demo run on its own again. Press **H** and choose an agent's name to follow its school. The demo starts with seven schools. Add `?agents=claude,cursor` to the URL to watch just two.

## Field guide

At first I suspected I had left the clearhead icefish out altogether. Then I leaned in and saw a fine thread of backbone swim past, taking two black eyes along with it.

The Yangtze tapertail anchovy is easier to spot. One stroke of silver, the brush lifted lightly at the end.

In the [animated field guide](docs/species.html), choose an agent and pick any of the 21 species across **Silver**, **Shallows** and **Deep pool**. Two agents can share a species and still swim in separate schools.

Choose **All schools** to see them together or **Follow** to swim alongside one. Bookmark the URL to find your way back to these particular waters. Press **H** to reopen the guide. **Use this set** replaces all seven selections with the preset shown below.

<details>
<summary>Explore all 21 species, their habitats and the three presets</summary>

Each row lists one example habitat. The textures are AI-generated. Relative sizes, schooling and movements are artistic choices.

### Silver

| Preset agent | Species | Scientific name | Example habitat |
| --- | --- | --- | --- |
| Codex | Topmouth culter | *Culter alburnus* | Lake Taihu |
| Hermes | Yangtze tapertail anchovy | *Coilia nasus* | Yangtze Estuary |
| Claude Code | Sharpbelly | *Hemiculter leucisculus* | Baiyangdian Lake |
| OpenCode | Clearhead icefish | *Protosalanx chinensis* | Lake Hongze |
| Cursor | Yellowcheek | *Elopichthys bambusa* | Lake Dongting |
| Gemini CLI | Hooksnout carp | *Opsariichthys bidens* | Xun River · Han basin |
| GitHub Copilot CLI | Barbel chub | *Squaliobarbus curriculus* | Xi River · Pearl basin |

### Shallows

| Preset agent | Species | Scientific name | Example habitat |
| --- | --- | --- | --- |
| Codex | Grass carp | *Ctenopharyngodon idella* | Lake Maoli |
| Hermes | Pike cyprinid | *Luciobrama macrocephalus* | Lake Maoli |
| Claude Code | Redfin culter | *Chanodichthys erythropterus* | Middle Yangtze |
| OpenCode | Silver bleak | *Pseudolaubuca sinensis* | Middle Yangtze |
| Cursor | Ochetobius | *Ochetobius elongatus* | Middle Yangtze |
| Gemini CLI | Lake gudgeon | *Sarcocheilichthys sinensis* | Lake Maoli |
| GitHub Copilot CLI | Smallscale yellowfin | *Plagiognathops microlepis* | Lake Maoli |

### Deep pool

| Preset agent | Species | Scientific name | Example habitat |
| --- | --- | --- | --- |
| Codex | Black carp | *Mylopharyngodon piceus* | Middle Yangtze |
| Hermes | Longsnout catfish | *Leiocassis longirostris* | Middle Yangtze |
| Claude Code | Blacktail culter | *Ancherythroculter nigrocauda* | Middle Yangtze |
| OpenCode | Yangtze icefish | *Hemisalanx brachyrostralis* | Lake Maoli |
| Cursor | Mongolian culter | *Culter mongolicus* | Middle Yangtze |
| Gemini CLI | Longnose gudgeon | *Rhinogobio typus* | Middle Yangtze |
| GitHub Copilot CLI | Sichuan taimen | *Hucho bleekeri* | Upper Yangtze |

</details>

## Connect your agents

Use **Node.js 24**. From the repository directory, point the reader at your project's working directory.

```sh
node src/server.cjs --project "/path/to/your/project"
```

Open [127.0.0.1:17865](http://127.0.0.1:17865/) on the same computer. Start a task in your usual agent app. Press **Ctrl+C** in the terminal to stop the reader. There are no runtime packages to install.

| Option | Effect |
| --- | --- |
| `--project PATH` | Match the working directory exactly. Defaults to the directory where you run the command. Hermes is profile-wide. |
| `--agents claude,opencode` | Enable only the named readers. Use `--agents all` to show every school, even when offline. |
| `--no-hermes` | Skip the Hermes database and gateway. |
| `--no-codex` | Skip the Codex session reader. |
| `--hide-titles` | Keep native session titles out of the browser. Useful when sharing a screen. |
| `--hide-quotas` | Hide remaining percentages and reset times. |
| `--hermes-quota PATH` | Read a provider's local [quota export](PRIVACY.md#quota-snapshots) for Hermes. |
| `--port 18080` | Use another loopback port. |

By default, the reader checks all seven sources and displays matching schools first. Without a match, it shows available sources or a starter pair. Limit the readers with `--agents` for a quieter view. Set `CODEX_HOME`, `HERMES_HOME`, `CLAUDE_CONFIG_DIR` or `ZIFEIYU_OPENCODE_DB` to override local paths.

| Agent | ID | Connection | Tested in v0.1.0 |
| --- | --- | --- | --- |
| Codex | `codex` | Session JSONL | Live reader and replay |
| Hermes | `hermes` | Profile SQLite and gateway | Live reader and replay |
| Claude Code | `claude` | Project JSONL | Local history and fixtures |
| OpenCode | `opencode` | Read-only SQLite | Local history and fixtures |
| Cursor | `cursor` | Command hooks | Experimental, synthetic events |
| Gemini CLI | `gemini` | Command hooks | Experimental, synthetic events |
| GitHub Copilot CLI | `copilot` | Command hooks | Experimental, synthetic events |

### Optional command hooks

Run one of these commands from this checkout with the same project path as the reader. Each prints a JSON configuration for your machine. It changes no agent settings.

```sh
node src/hooks.cjs --config cursor "/path/to/your/project"
node src/hooks.cjs --config gemini "/path/to/your/project"
node src/hooks.cjs --config copilot "/path/to/your/project"
```

Merge the generated entries into [Cursor](https://cursor.com/docs/agent/hooks) `~/.cursor/hooks.json`, [Gemini CLI](https://geminicli.com/docs/hooks/reference/) `~/.gemini/settings.json`, or a new [Copilot CLI](https://docs.github.com/en/copilot/reference/hooks-reference) `~/.copilot/hooks/zifeiyu.json`. Preserve existing hooks. Restart the host and start a task in that project. Look for a working school, tool calls and a completion ripple. Remove the entries to disconnect. Regenerate them after moving the checkout or Node executable.

Hooks read the host's event on stdin. They store only an event type, time, source and hashes of the project and session. They cannot supply titles or quotas. A missing stop event may leave a task active until it goes stale. [Privacy and retention](PRIVACY.md)

## Controls

Scroll back, pinch inward or press **Esc** to return to the wide view. The **+** and **−** keys also zoom. Close-ups use textured 3D models on WebGL 2 browsers and a simplified view elsewhere.

| Action | Shortcut |
| --- | --- |
| Show or hide controls | H or long press |
| Inspect a school | Hover, then click to pin. Tap on touchscreens. |
| Dismiss the card | Esc or click empty water |
| Pause or resume motion | Space |
| Full screen | F or double-click |
| Adjust speed or reset | ↑ / ↓ or 0 |
| Switch English and Simplified Chinese | L |
| Replay the last completed task | Press H and choose Replay. The key beside each button toggles that agent's replay. |

Replay uses up to the final minute of a completed task. Other schools stay live. A plan bar counts reported steps. Without a plan, the card shows tool activity. Replay percentages measure playback time.

Hover to see remaining 5-hour and weekly quota when available. Pin the card to see local reset times. The demo uses sample values. Live mode shows the latest reported windows for the inspected Codex session or an explicit Hermes export. Windows that are missing, expired, more than 30 minutes stale or shown during a replay stay hidden. A shared account can cover several tasks.

## What stays local

The static demo uses invented events. Live mode reads local records and serves the animation on the loopback interface. Native titles are requested when you inspect a school. They can contain private information. Use `--hide-titles --hide-quotas` to keep both titles and quota readings out of recordings or streams.

The readers depend on local event formats. Missed events and delayed writes can affect the display. [Read about data access and limitations](PRIVACY.md).

## Build with us

There are twenty-one species in the water now. If you know a fish from the river back home and can't find it anywhere in the guide, bring it along.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the motion model, adapter contract and tests. The [roadmap](ROADMAP.md) describes the release criteria.

## A last word

Are the fish happy? I still couldn't say.

When I came to list the five states a fish could be in, the first word I wrote was *Idle*. It was easy enough to put it down beside a fish.

**It took me a good deal of work to put it beside my own name.**

---

This independent project is unaffiliated with the agent vendors. OpenAI image generation supplied the water background and the close-up fish textures. Code generates the swimming motion, 3D geometry and lighting.

## License

[MIT](LICENSE) · Copyright (c) 2026 MUMA2023
