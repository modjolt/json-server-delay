# json-server: bring back --delay

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the json-server project.

![Terminal: the same GET request to json-server answering in about 400 ms with --delay 400 and in a few milliseconds without it (demo data)](images/delay-vs-no-delay.png)

**Install it in your project:**

```bash
npm i -D "json-server@https://github.com/modjolt/json-server-delay/releases/download/v1.0.0-beta.15-1/json-server.tgz"
npx json-server db.json --delay 700
```

A `--delay <ms>` option (short `-d`) for [json-server](https://github.com/typicode/json-server) **v1.0.0-beta.15**, the version `npm install json-server` gives today: every API answer waits that long, so you can see how your front end behaves against a slow API without throttling the whole browser.

**Asked for in** [json-server #1545](https://github.com/typicode/json-server/issues/1545) ([our answer](https://github.com/typicode/json-server/issues/1545#issuecomment-7657372190)), [json-server #1534](https://github.com/typicode/json-server/issues/1534).

## Install

**Runs on macOS.** It also runs on Linux. Checked on Debian, in a virtual machine.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me typicode/json-server with this exact mod: https://github.com/modjolt/json-server-delay/tree/9f611c38fc6241fb3a274f8b84bf1296a15449e3/delay and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the json-server version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `9f611c38fc6241fb3a274f8b84bf1296a15449e3`.

## What it does and does not do

`json-server db.json --delay 400` waits 400 ms before answering each API request (GET, POST, PATCH, DELETE, filters, `_embed`); the JSON is unchanged, and parallel requests are delayed side by side, not queued. Without `--delay`, nothing is added: a check compares 15 requests (queries, writes, 404s) with stock output, and they answer immediately. An invalid value (`--delay soon`) is rejected with a message. One fixed delay for every request (no random range or per-route delay); static files and CORS preflight requests are not delayed. json-server's own tests pass (128/128 with the mod's new test). typicode removed `--delay` on purpose in v1 and suggests DevTools throttling; this mod is for people who want it back in their own copy. It answers [json-server#1545](https://github.com/typicode/json-server/issues/1545) and its duplicate [#1534](https://github.com/typicode/json-server/issues/1534); the upstream path is PR [#1513](https://github.com/typicode/json-server/pull/1513) by nashashibi, whose design it follows.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. | 2026-12-12, on a Mac. Code: json-server v1.0.0-beta.15, mod tree `9f611c38fc6241fb3a274f8b84bf1296a15449e3`. Evidence: `delay/images/delay-vs-no-delay.png` in that tree. Checks: `delay-applied` and `stock-unchanged`. |
| Linux | The app runs on Linux. | Debian 13 virtual machine. Code: json-server v1.0.0-beta.15, mod tree `9f611c38fc6241fb3a274f8b84bf1296a15449e3`. |

Checked with Node.js 22. pnpm: on macOS use pnpm 10 or 11 (pnpm 12 cannot install isolated). Builds the app before its checks.

## Licence

Independent mod, not endorsed by the json-server project; the code change follows json-server's MIT licence ([UPSTREAM-LICENSE](delay/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
