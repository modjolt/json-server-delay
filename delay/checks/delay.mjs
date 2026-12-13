// Checks for the json-server "delay" mod. Runs the built CLI (lib/bin.js) from the app root.
//   node delay.mjs slow       proof: --delay 400 makes API responses take >= ~400 ms, bodies unchanged
//   node delay.mjs unchanged  guard: without --delay, responses are immediate and equal the stock baseline
//   node delay.mjs record     writes stock-baseline.json (run on stock json-server)
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const BIN = join(process.cwd(), 'lib', 'bin.js')
const BASELINE = join(here, 'stock-baseline.json')
const DELAY = 400

// Obviously fake demo data
const DB = {
  posts: [
    { id: '1', title: 'Hello from a slow API', views: 120, authorId: '1' },
    { id: '2', title: 'Second test post', views: 45, authorId: '2' },
    { id: '3', title: 'Third test post', views: 300, authorId: '1' },
  ],
  comments: [
    { id: '1', text: 'First test comment', postId: '1' },
    { id: '2', text: 'Another test comment', postId: '3' },
  ],
  profile: { name: 'Demo User' },
}

function fail(msg) {
  console.error(`FAIL: ${msg}`)
  process.exit(1)
}

// json-server's default (watching) mode, as people run it; NODE_ENV=production without ./public fails in stock
function withoutNodeEnv() {
  const env = { ...process.env }
  delete env.NODE_ENV
  return env
}

function freePort(from = 47310, to = 47399) {
  return new Promise((resolve, reject) => {
    const tryPort = (p) => {
      if (p > to) return reject(new Error('no free port in 47310-47399'))
      const s = createServer()
      s.once('error', () => tryPort(p + 1))
      s.listen(p, '127.0.0.1', () => s.close(() => resolve(p)))
    }
    tryPort(from)
  })
}

async function start(extraArgs) {
  const dir = mkdtempSync(join(tmpdir(), 'json-server-delay-'))
  const file = join(dir, 'db.json')
  writeFileSync(file, JSON.stringify(DB, null, 2))
  const port = await freePort()
  const child = spawn(process.execPath, [BIN, file, '--port', String(port), '--host', '127.0.0.1', ...extraArgs], {
    cwd: dir,
    env: { ...withoutNodeEnv(), FORCE_COLOR: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  child.stdout.on('data', (d) => (output += d))
  child.stderr.on('data', (d) => (output += d))
  let exited = null
  child.on('exit', (code) => (exited = code))
  const base = `http://127.0.0.1:${port}`
  const stop = () => {
    if (exited === null) child.kill('SIGTERM')
    rmSync(dir, { recursive: true, force: true })
  }
  // Ready = the real API answers with the posts (not just an open port)
  const deadline = Date.now() + 30000
  while (true) {
    if (exited !== null) {
      stop()
      fail(`json-server ${extraArgs.join(' ')} exited with code ${exited} before serving: ${output.trim().split('\n').slice(0, 3).join(' | ')}`)
    }
    try {
      const r = await fetch(`${base}/posts`)
      if (r.status === 200) break
    } catch {}
    if (Date.now() > deadline) {
      stop()
      fail(`json-server did not answer GET /posts within 30 s. Output: ${output.trim()}`)
    }
    await new Promise((r) => setTimeout(r, 100))
  }
  return { base, stop, output: () => output }
}

async function timed(base, method, path, body) {
  const t0 = performance.now()
  const r = await fetch(base + path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await r.text()
  const ms = performance.now() - t0
  return { ms, status: r.status, type: r.headers.get('content-type'), text }
}

// The API exchanges compared against stock. POST ids are random, so they are normalised.
const EXCHANGES = [
  ['GET', '/posts'],
  ['GET', '/posts/1'],
  ['GET', '/posts?views_gt=100'],
  ['GET', '/posts?_sort=-views'],
  ['GET', '/posts?_page=1&_per_page=2'],
  ['GET', '/posts?_embed=comments'],
  ['GET', '/comments?postId=1'],
  ['GET', '/profile'],
  ['GET', '/posts/999'],
  ['GET', '/nothing-here'],
  ['POST', '/posts', { title: 'Posted by the check', views: 1 }],
  ['PATCH', '/posts/2', { views: 46 }],
  ['DELETE', '/comments/2'],
  ['GET', '/posts'],
  ['GET', '/comments'],
]

function normalise(text, ids) {
  let out = text
  for (const [id, i] of ids) out = out.split(`"${id}"`).join(`"<new-id-${i}>"`)
  return out
}

async function runExchanges(base) {
  const results = []
  const ids = new Map()
  for (const [method, path, body] of EXCHANGES) {
    const r = await timed(base, method, path, body)
    if (method === 'POST') {
      try {
        const id = JSON.parse(r.text).id
        if (typeof id === 'string' && !ids.has(id)) ids.set(id, ids.size + 1)
      } catch {}
    }
    results.push({ request: `${method} ${path}${body ? ' ' + JSON.stringify(body) : ''}`, status: r.status, type: r.type, body: normalise(r.text, ids), ms: r.ms })
  }
  return results
}

const mode = process.argv[2]

if (mode === 'record' || mode === 'unchanged') {
  const srv = await start([])
  let results
  try {
    results = await runExchanges(srv.base)
  } finally {
    srv.stop()
  }
  const comparable = results.map(({ ms, ...rest }) => rest)
  if (mode === 'record') {
    writeFileSync(BASELINE, JSON.stringify(comparable, null, 2) + '\n')
    console.log(`recorded ${comparable.length} exchanges to stock-baseline.json`)
    process.exit(0)
  }
  const slow = results.filter((r) => r.ms >= 150)
  if (slow.length) fail(`without --delay these were not immediate: ${slow.map((r) => `${r.request} ${Math.round(r.ms)} ms`).join(', ')}`)
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'))
  if (baseline.length !== comparable.length) fail(`baseline has ${baseline.length} exchanges, run has ${comparable.length}`)
  for (let i = 0; i < baseline.length; i++) {
    const a = JSON.stringify(baseline[i])
    const b = JSON.stringify(comparable[i])
    if (a !== b) fail(`${comparable[i].request} differs from stock.\n  stock: ${a}\n  now:   ${b}`)
  }
  console.log(`ok: ${comparable.length} exchanges equal stock, slowest ${Math.round(Math.max(...results.map((r) => r.ms)))} ms`)
  process.exit(0)
}

if (mode === 'slow') {
  const srv = await start(['--delay', String(DELAY)])
  const expectList = JSON.stringify(DB.posts)
  const expectOne = JSON.stringify(DB.posts[0])
  try {
    for (const [path, expected] of [['/posts', expectList], ['/posts/1', expectOne]]) {
      const r = await timed(srv.base, 'GET', path)
      console.log(`GET ${path} with --delay ${DELAY}: ${r.status} in ${Math.round(r.ms)} ms`)
      if (r.ms < DELAY - 5) fail(`GET ${path} took ${Math.round(r.ms)} ms with --delay ${DELAY}; expected at least ~${DELAY} ms (no delay applied)`)
      if (r.ms > DELAY + 3000) fail(`GET ${path} took ${Math.round(r.ms)} ms, far more than --delay ${DELAY}`)
      if (r.status !== 200) fail(`GET ${path} status ${r.status}`)
      if (JSON.stringify(JSON.parse(r.text)) !== expected) fail(`GET ${path} body changed: ${r.text}`)
    }
    const p = await timed(srv.base, 'POST', '/posts', { title: 'Posted slowly', views: 0 })
    console.log(`POST /posts with --delay ${DELAY}: ${p.status} in ${Math.round(p.ms)} ms`)
    if (p.ms < DELAY - 5) fail(`POST /posts took ${Math.round(p.ms)} ms; expected at least ~${DELAY} ms`)
    if (p.status !== 201 || JSON.parse(p.text).title !== 'Posted slowly') fail(`POST /posts gave ${p.status} ${p.text}`)
    // Concurrent requests are delayed in parallel, not queued
    const t0 = performance.now()
    await Promise.all([1, 2, 3].map(() => fetch(srv.base + '/posts').then((r) => r.text())))
    const par = performance.now() - t0
    console.log(`3 parallel GETs: ${Math.round(par)} ms`)
    if (par > DELAY * 2.5) fail(`3 parallel GETs took ${Math.round(par)} ms; the delay should not queue requests`)
  } finally {
    srv.stop()
  }
  // The short form -d works too
  const s2 = await start(['-d', '250'])
  try {
    const r = await timed(s2.base, 'GET', '/profile')
    console.log(`GET /profile with -d 250: ${r.status} in ${Math.round(r.ms)} ms`)
    if (r.ms < 245) fail(`-d 250 gave ${Math.round(r.ms)} ms`)
    if (JSON.stringify(JSON.parse(r.text)) !== JSON.stringify(DB.profile)) fail(`GET /profile body changed: ${r.text}`)
  } finally {
    s2.stop()
  }
  // An invalid value is rejected, not silently ignored
  const bad = spawn(process.execPath, [BIN, 'db.json', '--delay', 'soon'], { env: { ...process.env, FORCE_COLOR: '0' } })
  let out = ''
  bad.stdout.on('data', (d) => (out += d))
  bad.stderr.on('data', (d) => (out += d))
  const code = await new Promise((r) => bad.on('exit', r))
  if (code !== 1 || !/delay/i.test(out)) fail(`--delay soon should exit 1 with a message about --delay; got code ${code}: ${out.trim()}`)
  console.log(`--delay soon is rejected: ${out.trim().split('\n')[0]}`)
  console.log('ok')
  process.exit(0)
}

fail(`unknown mode ${mode}; use slow, unchanged or record`)
