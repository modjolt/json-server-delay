# typicode/json-server: Bring back json-server's --delay <ms> option to simulate a slow API

_In the author's words:_ Bring back the --delay option (json-server issue #1545 'Please, bring back the `--delay` option', duplicate #1534 'Has the --delay option been removed?'): json-server db.json --delay <ms> (short -d) waits that many milliseconds before answering each API request, to simulate a slow API for one service without throttling the whole browser. Without --delay nothing changes: responses are immediate and identical to stock. An invalid value (not a non-negative whole number) is rejected with an error. Follows the design of upstream PR #1513 (CLI option plus one middleware).

## What it does

**Benefit:** `json-server db.json --delay 400` answers every API request about 400 ms late, so you can see loading states, spinners and race conditions in your front end against **one slow API**, without throttling the whole browser in DevTools.

- `--delay <ms>` (short `-d <ms>`): wait that many milliseconds before handling each request: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, filters, sorting, pagination and `_embed` alike. The JSON that comes back is unchanged.
- Requests are delayed side by side, not queued: three parallel requests with `--delay 400` all finish after about 400 ms.
- `--help` lists the option, and the start-up banner shows `Delay: 400 ms before each response` when it is set.
- An invalid value (`--delay soon`, `--delay 1.5`, `--delay=-5`) stops with `Invalid --delay value: ...` instead of being silently ignored.
- Without `--delay` (or with `--delay 0`), json-server behaves exactly as stock: no extra middleware is added at all.

**Please note:** json-server's author removed `--delay` on purpose in v1; the README's migration notes suggest the browser's DevTools network throttling instead. This mod does not argue with that decision. It is for people who want the option back in **their own copy** of json-server. It is not part of json-server and not supported by its author.

Answers [typicode/json-server#1545 "Please, bring back the `--delay` option"](https://github.com/typicode/json-server/issues/1545) and its duplicate [#1534 "Has the --delay option been removed?"](https://github.com/typicode/json-server/issues/1534).

![The same request against json-server without --delay (0.009 s) and with --delay 400 (0.411 s); the body is the same](images/delay-vs-no-delay.png)

![With --delay 400, a POST and a filtered query are delayed too, and their JSON is unchanged](images/post-and-query.png)

![--help lists -d, --delay <ms>; an invalid value is rejected](images/help.png)

- **Verified on:** json-server **v1.0.0-beta.15** (commit `89a34a44b7a6`, released 2026-03-23; this is what `npm install json-server` installs today, npm's `latest` tag, and `main` has no newer commits), macOS (darwin-arm64), **Node 22.22.1** (json-server needs Node 22.12 or newer). Installed from the repository's own `pnpm-lock.yaml`. This changes your own copy of json-server (the `json-server` command that `modjolt use --link` gives you), not a json-server installed with npm elsewhere.

**Checks** (the built CLI, `lib/bin.js`, started on a free port in the 47310-47399 range with a small fake `db.json`):

- `delay-applied` (proof, fails without the mod: stock stops with `Unknown option '--delay'`): with `--delay 400`, `GET /posts`, `GET /posts/1` and `POST /posts` each take at least about 400 ms (and not seconds more), and return the expected status and JSON; three parallel `GET`s finish in about 400 ms in total, not 1200; `-d 250` works as the short form; `--delay soon` exits with code 1 and a message naming `--delay`.
- `stock-unchanged` (guard): without `--delay`, 15 requests (`GET` lists, items, `views_gt` filter, `_sort`, `_page`/`_per_page`, `_embed`, a singular resource, two 404s, `POST`, `PATCH`, `DELETE` and the lists afterwards) each answer in under 150 ms, and their status, content type and body equal a baseline recorded from stock v1.0.0-beta.15 (`checks/stock-baseline.json`, recorded twice and byte-identical; the random id of the created post is normalised).
- The app's own tests (`modjolt test`, `node --test src/*.test.ts`): untouched v1.0.0-beta.15 passes (127 tests) and so does the mod (128 tests: the mod adds one to `src/app.test.ts` checking that `createApp(db, { delay: 200 })` answers after at least 200 ms with the same JSON). `tsc --noEmit` and `oxlint src` are clean.

**Limits**

- The delay is fixed: no random range, and no per-route or per-request delay such as v0's old `_delay` query.
- It applies to the API and the index page (`/`). Static files from `./public` or `--static`, and CORS preflight (`OPTIONS`) requests, are answered without delay, as in upstream PR #1513.
- It only delays; it does not throttle bandwidth or simulate errors.
- `--delay -5` (with a space) stops with Node's own argument-parser error, as stock does for other options given a value starting with `-`; `--delay=-5` gets the clear message. Values above Node's timer limit (about 24.8 days) are not capped.
- Verified on v1.0.0-beta.15 only. json-server v1 is still in beta, and `src/bin.ts` and `src/app.ts` may change in later releases.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export delay --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/app.ts` (+9): an optional `delay` in `AppOptions`; when it is above 0, one middleware after the body parser waits that long before passing the request on
- `src/bin.ts` (+17/-2): the `--delay <ms>` / `-d` option (default 0), its validation, the help line, the banner line, and passing it to `createApp`
- `src/app.test.ts` (+18): one test for the delayed app

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/typicode/json-server.git |
| Base / mod version | v1.0.0-beta.15 (`89a34a44b7a6`) / mod `8fe2e43161a5` |
| Last tested | VERIFIED on v1.0.0-beta.15 · darwin-arm64 · Node 22.22.1 · 2026-12-12 |
| Behavioral checks | `delay-applied` (fail without the mod, pass with it); guards: `stock-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: `node --test src/*.test.ts` passes on untouched v1.0.0-beta.15 (127 tests) and with the mod (128 tests), no failures added |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts; install scripts then run in the sandbox without network, including json-server's own `prepare`, which sets up git hooks inside the app copy). The app then runs with your own rights |
| Dependencies | none added (the install command `corepack pnpm install --frozen-lockfile` fetches pnpm itself through Node's corepack) |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep delay as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update typicode/json-server or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- json-server is made by typicode and its contributors (MIT). The request is #1545 by posti85 (2024, 14 thumbs-up), with the duplicate #1534 by itshahad (2024, 18 thumbs-up, 49 comments).
- Prior work: [typicode/json-server#1513](https://github.com/typicode/json-server/pull/1513) "feat(cli): add --delay/-d option" by nashashibi, open since 2024-02-07 with no review from the maintainer, is the upstream path. This mod follows its design: a `--delay`/`-d` CLI option passed to `createApp` as `delay`, and one middleware after the body parser that waits before calling `next`. It differs in adding the middleware only when a delay is set (so runs without it are exactly stock), rejecting invalid values instead of treating them as 0, showing `<ms>` in the help, printing the delay in the banner, and adding a test.
- Alex-Paris published a copy of json-server 1.0.0-beta.3 with this option in the #1545 thread.
- Upstream: [typicode/json-server](https://github.com/typicode/json-server.git), MIT; its licence: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of typicode/json-server and is shared under its licence; the modified files are listed under "What changes".
- This mod: ModJolt
- Independent mod, not endorsed by the typicode/json-server project. Made with ModJolt (this line may be removed; licence notices stay).
