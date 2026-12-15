# Local data and privacy

## Demo

Opening `docs/index.html` directly runs an example timeline inside the browser. All assets and scripts are relative files. The demo does not probe local ports, read agent data or call external services.

## Live reader

The Node.js process runs as your local user and listens on IPv4 loopback. Use it on a trusted computer. Other processes on that computer can access the port. The browser origin and host checks do not authenticate local users. Keep the service off public networks and shared reverse proxies.

| Input | Scope | Data used |
| --- | --- | --- |
| Codex | `CODEX_HOME` or `~/.codex` | Session headers identify the working directory and source. The reader parses local JSONL records to extract start, stop, activity type, plan counts and timestamps. It checks today's and yesterday's folders and watches for older chats that receive new writes. |
| Hermes | `HERMES_HOME`, otherwise `%LOCALAPPDATA%\hermes` on Windows or `~/.hermes` elsewhere | A read-only SQLite connection queries up to 3,000 active, uncompacted message records in visible, unarchived sessions. It uses roles, times, finish reasons, tool counts and known input requests. Turn leases and a recent gateway heartbeat can contribute profile-wide activity. |
| Claude Code | `CLAUDE_CONFIG_DIR` or `~/.claude` | Up to 2 MiB from each of the 12 most recently modified top-level JSONL sessions in the project's encoded directory. Records are checked against the working directory. Older events, subagent files and custom storage layouts can be missed. |
| OpenCode | `ZIFEIYU_OPENCODE_DB` or `$XDG_DATA_HOME/opencode/opencode.db` with `~/.local/share` as the data root fallback | Read-only queries inspect up to 20 unarchived sessions in the directory, 1,200 recent message records and 2,000 tool parts. Schema changes can disable the reader. |
| Cursor, Gemini CLI and GitHub Copilot CLI | Optional local hooks | Per-project event types and timestamps. The observer matches the host working directory or Cursor's first workspace root. It ignores invalid input and events over 2 MiB. |
| Titles | On inspection | The reader can return a Codex, Hermes or OpenCode title, or an explicit Claude Code custom title. Some recognizable secrets are masked. Masking is incomplete. Use `--hide-titles` to skip title lookups. |

Session records and hook input can contain sensitive text during parsing. The browser receives state, counts, timing, replay markers, optional native titles and available quota readings on inspection. Chat message bodies, command arguments, tool outputs and database files are excluded from the HTTP responses. The app has no telemetry, account system or cloud relay. Use `--agents` to limit which readers run.

Command hooks run independently of the viewer until removed from the host settings. They store the source, event kind, local receipt time and SHA-256 digests of the project and session in `~/.zifeiyu/activity.db` or `$ZIFEIYU_HOME/activity.db`. Digests can be correlated. The reader looks at the last 24 hours with a cap of 4,096 events per source and project. Each write removes older rows. Without further writes old rows can remain on disk. Closing the viewer does not uninstall hooks. To clear stored activity, remove the hook entries, stop the viewer and delete the aquarium's own activity database.

## Quota snapshots

Only the live inspection response can include a quota snapshot. It contains the observation time and, for each supported window, its length, remaining percentage and optional reset time. The event stream and replays omit quotas. Use `--hide-quotas` to suppress them during inspection too.

Codex reports usage in local `token_count` events. The reader matches 300 and 10,080 minute windows by duration and subtracts the reported percentage from 100. It drops account details, credits and unrelated limits. Windows disappear at reset or 30 minutes after observation, whichever comes first.

Hermes token counts alone cannot establish a provider's remaining quota. If your provider already exports this data, point `--hermes-quota` at a local JSON file outside the repository. Use UTC Unix timestamps in milliseconds for `at` (observation time) and optional `reset`. The following example uses synthetic timestamps. Refresh the file from your provider when new readings arrive. Keep it under 4 KiB and omit credentials.

```json
{
  "at": 1800000000000,
  "entries": [
    { "minutes": 300, "remaining": 74, "reset": 1800009000000 },
    { "minutes": 10080, "remaining": 51, "reset": 1800345600000 }
  ]
}
```

## Interpretation limits

- Multiple active tasks trigger a three-way visual split. The number of fish does not measure workload.
- Waiting requires a recognizable pending input or approval event. A quiet agent can still be working.
- A task with no updates for 30 minutes is considered stale. Late writes can change the result.
- Completion reflects an observed end event. It cannot validate the quality of an agent's output.
- A replay reconstructs timing from recent records. It cannot restore old positions or all concurrent tasks.
- These are local file adapters. Different agent versions and storage formats may require changes.

When reporting a problem, share a minimal synthetic example. Never attach a real transcript, session database, token or private screenshot.
