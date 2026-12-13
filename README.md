# json-server: bring back --delay

> **Official ModJolt catalog mod.**

A `--delay <ms>` option (short `-d`) for [json-server](https://github.com/typicode/json-server) **v1.0.0-beta.15**, the version `npm install json-server` gives today: every API answer waits that long, so you can see how your front end behaves against a slow API without throttling the whole browser.

![Terminal: the same GET request to json-server answering in about 400 ms with --delay 400 and in a few milliseconds without it (demo data)](images/delay-vs-no-delay.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.3, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Supported | No browser checks. Its checks passed on the maintainers' Mac (2026-12-12). |
| Linux | Verified | In a Debian 13 virtual machine by the maintainers: not on real hardware, not in a desktop session. |

Build notes: Node.js 22. pnpm: on macOS use pnpm 10 or 11 (pnpm 12 cannot install isolated). Builds the app before its checks.

Paste this into Claude Code on your Mac or Linux machine:

```text
Give me typicode/json-server with this exact mod: https://github.com/modjolt/json-server-delay/tree/9f611c38fc6241fb3a274f8b84bf1296a15449e3/delay and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.3 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 0157dd5af28eb511f6777d3ef3fb35b0e6e86d9928a8ddb3c059999b18410053. Use a fresh copy of the json-server version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `9f611c38fc6241fb3a274f8b84bf1296a15449e3`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap, and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** `json-server db.json --delay 400` waits 400 ms before answering each API request (GET, POST, PATCH, DELETE, filters, `_embed`); the JSON is unchanged, and parallel requests are delayed side by side, not queued. Without `--delay`, nothing is added: a check compares 15 requests (queries, writes, 404s) with stock output, and they answer immediately. An invalid value (`--delay soon`) is rejected with a message. One fixed delay for every request (no random range or per-route delay); static files and CORS preflight requests are not delayed. json-server's own tests pass (128/128 with the mod's new test). typicode removed `--delay` on purpose in v1 and suggests DevTools throttling; this mod is for people who want it back in their own copy. It answers [json-server#1545](https://github.com/typicode/json-server/issues/1545) and its duplicate [#1534](https://github.com/typicode/json-server/issues/1534); the upstream path is PR [#1513](https://github.com/typicode/json-server/pull/1513) by nashashibi, whose design it follows.

**[What it changes, its checks and evidence →](delay/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/json-server-delay%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the json-server project; the code change follows json-server's MIT licence ([UPSTREAM-LICENSE](delay/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of json-server, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
