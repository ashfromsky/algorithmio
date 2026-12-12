import catalogBundle from './catalog_bundle.js'
import {
  SEARCH_ALGORITHMS,
  SORT_ALGORITHMS,
} from '../../backend/algorithms/implementations/javascript/algorithms.mjs'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const DEFAULT_BENCHMARK_SIZES = [100, 250, 500, 1000, 2000, 3000]
const BENCHMARK_RUNS_PER_SIZE = 5
const MAX_TRACE_SIZE = 60
const MAX_BENCHMARK_SIZE = 3000

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  })
}

function errorDetail(message, status = 422) {
  return jsonResponse({ detail: String(message) }, status)
}

function seededRandom(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generateArray(size, distribution, seed) {
  if (size <= 0) return []
  const rand = seededRandom(seed)
  const scale = Math.max(84, size * 2)
  const arr = Array.from({ length: size }, (_, i) => Math.round(12 + ((i + 1) / size) * scale))

  if (distribution === 'sorted') return arr
  if (distribution === 'reversed') return arr.reverse()
  if (distribution === 'nearly-sorted') {
    const swaps = Math.max(2, Math.floor(size * 0.14))
    if (size > 1) {
      for (let k = 0; k < swaps; k++) {
        const idx = Math.floor(rand() * (size - 1))
        ;[arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]]
      }
    }
    return arr
  }
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function prepareSearchInput(values, scenario, seed, explicitTarget = null) {
  const sorted = [...values].sort((a, b) => a - b)
  if (explicitTarget !== null && explicitTarget !== undefined) {
    return { sorted, target: Math.trunc(Number(explicitTarget)) }
  }
  if (sorted.length === 0) return { sorted: [], target: 0 }
  const rand = seededRandom(seed)
  if (scenario === 'found') {
    return { sorted, target: sorted[Math.floor(rand() * sorted.length)] }
  }
  let candidate = sorted[sorted.length - 1] + 1
  const existing = new Set(sorted)
  if (sorted.length >= 3) {
    for (let i = 0; i < sorted.length - 1; i++) {
      if (sorted[i + 1] - sorted[i] > 1) {
        const probe = Math.floor((sorted[i] + sorted[i + 1]) / 2)
        if (!existing.has(probe) && rand() < 0.35) {
          candidate = probe
          break
        }
      }
    }
  }
  return { sorted, target: candidate }
}

function normalizeAlgorithmId(id) {
  if (id === 'quick') return 'quicksort'
  if (id === 'bubble') return 'bubble_sort'
  return String(id)
}

function getAlgorithmMeta(algoId) {
  return (catalogBundle.algorithms || []).find((a) => a.id === algoId) || null
}

function resolveLine(algoMeta, language, codeRef) {
  const bundle = algoMeta?.sources?.[language] || algoMeta?.sources?.javascript
  const refs = bundle?.code_refs || {}
  if (codeRef && Object.hasOwn(refs, codeRef)) return refs[codeRef]
  if (codeRef) {
    const parts = codeRef.split('.')
    while (parts.length > 1) {
      parts.pop()
      const prefix = parts.join('.')
      if (Object.hasOwn(refs, prefix)) return refs[prefix]
    }
  }
  return 1
}

function runTracePass(algoId, language, arr, target) {
  const meta = getAlgorithmMeta(algoId)
  const isSort = Object.hasOwn(SORT_ALGORITHMS, algoId)
  const isSearch = Object.hasOwn(SEARCH_ALGORITHMS, algoId)
  if (!isSort && !isSearch) {
    throw new Error(`Unsupported algorithm: ${algoId}`)
  }

  const trace = []
  const emit = (operation, codeRef, indices, value) => {
    const step = {
      sequence: trace.length,
      operation,
      code_ref: codeRef,
      line: resolveLine(meta, language, codeRef),
      indices: [...indices],
    }
    if (value !== null && value !== undefined) step.value = value
    trace.push(step)
  }

  const out = isSort
    ? SORT_ALGORITHMS[algoId][0](arr, emit)
    : SEARCH_ALGORITHMS[algoId][0](arr, target, emit)

  const srcBundle = meta?.sources?.[language] || meta?.sources?.javascript
  return {
    algorithm: algoId,
    language,
    category: meta?.category || (isSearch ? 'searching' : 'sorting'),
    duration_ms: 0,
    result: out.result,
    comparisons: out.comparisons,
    swaps: out.swaps,
    target: isSearch ? target : null,
    filename: srcBundle?.filename || `${algoId}.${language}`,
    code_lines: srcBundle?.lines || [],
    trace,
  }
}

function noopEmit() {}

function runBenchmarkPass(algoId, language, category, distribution, seed, scenario, sizes) {
  const isSort = Object.hasOwn(SORT_ALGORITHMS, algoId)
  const points = []

  const benchInputs = sizes.map((size) => {
    const runs = []
    const targets = []
    for (let r = 0; r < BENCHMARK_RUNS_PER_SIZE; r++) {
      const runSeed = seed + size * 1009 + r * 97
      const arr = generateArray(size, distribution, runSeed)
      if (category === 'searching') {
        const prep = prepareSearchInput(arr, scenario, runSeed + 13)
        runs.push(prep.sorted)
        targets.push(prep.target)
      } else {
        runs.push(arr)
      }
    }
    return { size, runs, targets }
  })

  if (isSort) {
    const [traceFn, benchFn] = SORT_ALGORITHMS[algoId]
    const sample = benchInputs[0]?.runs?.[0]?.slice(0, 100) ?? [5, 3, 1, 4, 2]
    for (let w = 0; w < 15; w++) benchFn([...sample])

    for (const entry of benchInputs) {
      const times = []
      for (const runArr of entry.runs) {
        const copy = [...runArr]
        const t0 = performance.now()
        benchFn(copy)
        const t1 = performance.now()
        times.push(Math.max(0.0005, t1 - t0))
      }
      const stats = entry.runs.length > 0 ? traceFn(entry.runs[0], noopEmit) : { comparisons: 0, swaps: 0 }
      const minMs = Math.min(...times)
      const maxMs = Math.max(...times)
      const avgMs = times.reduce((a, b) => a + b, 0) / times.length
      points.push({
        algorithm: algoId,
        language,
        input_size: entry.size,
        duration_ms: Number(avgMs.toFixed(6)),
        min_ms: Number(minMs.toFixed(6)),
        avg_ms: Number(avgMs.toFixed(6)),
        max_ms: Number(maxMs.toFixed(6)),
        ops_per_sec: Number((1000 / Math.max(avgMs, 1e-6)).toFixed(2)),
        comparisons: stats.comparisons,
        swaps: stats.swaps,
      })
    }
  } else {
    const [traceFn, benchFn] = SEARCH_ALGORITHMS[algoId]
    const sample = benchInputs[0]?.runs?.[0] ?? [1, 2, 3, 4, 5]
    const sampleTarget = benchInputs[0]?.targets?.[0] ?? 0
    let sink = 0
    for (let w = 0; w < 200; w++) sink ^= benchFn(sample, sampleTarget)

    const batch = 200
    for (const entry of benchInputs) {
      const times = []
      for (let i = 0; i < entry.runs.length; i++) {
        const runArr = entry.runs[i]
        const tgt = entry.targets[i] ?? 0
        const t0 = performance.now()
        for (let b = 0; b < batch; b++) sink ^= benchFn(runArr, tgt)
        const t1 = performance.now()
        times.push(Math.max(0.0001, (t1 - t0) / batch))
      }
      const stats =
        entry.runs.length > 0 ? traceFn(entry.runs[0], entry.targets[0] ?? 0, noopEmit) : { comparisons: 0, swaps: 0 }
      const minMs = Math.min(...times)
      const maxMs = Math.max(...times)
      const avgMs = times.reduce((a, b) => a + b, 0) / times.length
      points.push({
        algorithm: algoId,
        language,
        input_size: entry.size,
        duration_ms: Number(avgMs.toFixed(6)),
        min_ms: Number(minMs.toFixed(6)),
        avg_ms: Number(avgMs.toFixed(6)),
        max_ms: Number(maxMs.toFixed(6)),
        ops_per_sec: Number((1000 / Math.max(avgMs, 1e-6)).toFixed(2)),
        comparisons: stats.comparisons,
        swaps: stats.swaps,
      })
    }
    if (sink === 0x7fffffff) console.log('')
  }
  return points
}

function executeCompare(body) {
  const arraySize = Math.max(0, Math.min(MAX_TRACE_SIZE, Number.isInteger(body?.array_size) ? body.array_size : 25))
  const distribution = ['random', 'reversed', 'nearly-sorted', 'sorted'].includes(body?.distribution)
    ? body.distribution
    : 'reversed'
  const seed = Number.isInteger(body?.seed) && body.seed >= 0 ? body.seed : 42
  const options = body?.options && typeof body.options === 'object' ? body.options : {}
  const searchScenario = options.search_scenario === 'not_found' ? 'not_found' : 'found'
  const explicitTarget = options.target ?? null

  let traceTargets = []
  if (Array.isArray(body?.runs) && body.runs.length > 0) {
    traceTargets = body.runs.slice(0, 6).map((r) => ({
      algorithm: normalizeAlgorithmId(r.algorithm),
      language: String(r.language || 'javascript'),
    }))
  } else {
    const algos =
      Array.isArray(body?.algorithms) && body.algorithms.length > 0
        ? body.algorithms.map(normalizeAlgorithmId)
        : ['quicksort', 'bubble_sort']
    const langs = Array.isArray(body?.languages) ? body.languages.map(String) : null
    const defLang = String(body?.language || 'javascript')
    traceTargets = algos.map((algo, idx) => ({
      algorithm: algo,
      language: langs && langs[idx] ? langs[idx] : defLang,
    }))
  }

  for (const tgt of traceTargets) {
    if (!Object.hasOwn(SORT_ALGORITHMS, tgt.algorithm) && !Object.hasOwn(SEARCH_ALGORITHMS, tgt.algorithm)) {
      return { error: errorDetail(`Unsupported algorithm: ${tgt.algorithm}`, 422) }
    }
  }

  let rawValues
  if (Array.isArray(body?.values)) {
    if (body.values.length > MAX_TRACE_SIZE || body.values.some((v) => !Number.isInteger(v))) {
      return { error: errorDetail(`values must contain at most ${MAX_TRACE_SIZE} integers`, 422) }
    }
    rawValues = body.values.map((v) => Math.trunc(v))
  } else {
    rawValues = generateArray(arraySize, distribution, seed)
  }

  const primaryMeta = getAlgorithmMeta(traceTargets[0].algorithm)
  const primaryCategory = primaryMeta?.category || 'sorting'

  let inputValues = rawValues
  let resolvedTarget = explicitTarget
  if (primaryCategory === 'searching') {
    const prep = prepareSearchInput(rawValues, searchScenario, seed + 17, explicitTarget)
    inputValues = prep.sorted
    resolvedTarget = prep.target
  }

  const includeTrace = body?.include_trace !== false
  const runs = includeTrace
    ? traceTargets.map((tgt) => {
        const meta = getAlgorithmMeta(tgt.algorithm)
        const cat = meta?.category || 'sorting'
        const arr =
          cat === 'searching'
            ? prepareSearchInput(rawValues, searchScenario, seed + 17, explicitTarget).sorted
            : rawValues
        const targetVal =
          cat === 'searching'
            ? prepareSearchInput(rawValues, searchScenario, seed + 17, explicitTarget).target
            : 0
        return runTracePass(tgt.algorithm, tgt.language, arr, targetVal)
      })
    : []

  const includeBenchmark = body?.include_benchmark !== false
  const benchmarkMode = body?.benchmark_mode === 'language' ? 'language' : 'algorithm'
  const sizes =
    Array.isArray(body?.benchmark_sizes) && body.benchmark_sizes.length > 0
      ? body.benchmark_sizes.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= MAX_BENCHMARK_SIZE)
      : DEFAULT_BENCHMARK_SIZES

  const benchmarks = []
  if (includeBenchmark) {
    if (benchmarkMode === 'language') {
      const algo = normalizeAlgorithmId(body?.benchmark_algorithm || traceTargets[0].algorithm)
      const meta = getAlgorithmMeta(algo)
      const cat = meta?.category || 'sorting'
      const langs =
        Array.isArray(body?.benchmark_languages) && body.benchmark_languages.length > 0
          ? body.benchmark_languages.map(String)
          : (catalogBundle.languages || []).map((l) => l.id)
      for (const lang of langs) {
        benchmarks.push(...runBenchmarkPass(algo, lang, cat, distribution, seed, searchScenario, sizes))
      }
    } else {
      const algos =
        Array.isArray(body?.benchmark_algorithms) && body.benchmark_algorithms.length > 0
          ? Array.from(new Set(body.benchmark_algorithms.map(normalizeAlgorithmId)))
          : Array.from(new Set(traceTargets.map((t) => t.algorithm)))
      const lang = String(body?.benchmark_language || traceTargets[0].language)
      for (const algo of algos) {
        const meta = getAlgorithmMeta(algo)
        const cat = meta?.category || 'sorting'
        benchmarks.push(...runBenchmarkPass(algo, lang, cat, distribution, seed, searchScenario, sizes))
      }
    }
  }

  for (const run of runs) {
    const match = benchmarks.find((b) => b.algorithm === run.algorithm && b.language === run.language)
    if (match) run.duration_ms = Number(match.avg_ms.toFixed(4))
  }

  return {
    data: {
      seed,
      distribution,
      input_values: inputValues,
      target: primaryCategory === 'searching' ? resolvedTarget : null,
      search_scenario: primaryCategory === 'searching' ? searchScenario : null,
      benchmark_mode: benchmarkMode,
      runs,
      benchmarks,
    },
  }
}

function randomShareId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = new Uint8Array(10)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

async function ensureShareTable(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS shared_comparisons (id TEXT PRIMARY KEY, config TEXT NOT NULL, summary TEXT NOT NULL, created_at TEXT NOT NULL)',
    )
    .run()
}

async function proxyToBackend(request, env, url) {
  const baseUrl = String(env.BACKEND_URL || '').replace(/\/+$/, '')
  const targetUrl = `${baseUrl}${url.pathname}${url.search}`
  const headers = new Headers(request.headers)
  headers.set('X-Forwarded-Host', url.host)
  headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''))
  headers.delete('host')

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body
  }

  try {
    return await fetch(targetUrl, init)
  } catch (err) {
    return jsonResponse(
      {
        detail: `Backend upstream unreachable: ${err instanceof Error ? err.message : String(err)}`,
      },
      502,
    )
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname.startsWith('/api/') && env.BACKEND_URL) {
      return proxyToBackend(request, env, url)
    }

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      try {
        if (env.DB) await env.DB.prepare('SELECT 1 AS ok').first()
        return jsonResponse({ status: 'ok', database: env.DB ? 'd1' : 'memory' })
      } catch (err) {
        return jsonResponse(
          { status: 'error', database: 'unavailable', detail: err instanceof Error ? err.message : String(err) },
          503,
        )
      }
    }

    if (url.pathname === '/api/algorithms' && request.method === 'GET') {
      return jsonResponse(catalogBundle)
    }

    if (url.pathname === '/api/compare' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return errorDetail('Invalid JSON body', 422)
      }
      const res = executeCompare(body)
      if (res.error) return res.error
      return jsonResponse(res.data)
    }

    if (url.pathname === '/api/comparisons' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return errorDetail('Invalid JSON body', 422)
      }
      const config = body?.config && typeof body.config === 'object' ? body.config : {}
      let summary = body?.summary && typeof body.summary === 'object' ? body.summary : null
      if (!summary) {
        const res = executeCompare(config)
        if (res.error) return res.error
        summary = res.data
      }
      const id = randomShareId()
      const createdAt = new Date().toISOString()
      if (env.DB) {
        await ensureShareTable(env.DB)
        await env.DB.prepare(
          'INSERT INTO shared_comparisons (id, config, summary, created_at) VALUES (?, ?, ?, ?)',
        )
          .bind(id, JSON.stringify(config), JSON.stringify(summary), createdAt)
          .run()
      }
      return jsonResponse(
        {
          id,
          user_id: null,
          config,
          summary,
          created_at: createdAt,
          share_path: `/?c=${id}`,
        },
        201,
      )
    }

    if (url.pathname.startsWith('/api/comparisons/') && request.method === 'GET') {
      const id = decodeURIComponent(url.pathname.slice('/api/comparisons/'.length))
      if (!env.DB) return errorDetail('Comparison not found', 404)
      await ensureShareTable(env.DB)
      const row = await env.DB.prepare(
        'SELECT id, config, summary, created_at FROM shared_comparisons WHERE id = ?',
      )
        .bind(id)
        .first()
      if (!row) return errorDetail('Comparison not found', 404)
      return jsonResponse({
        id: row.id,
        user_id: null,
        config: JSON.parse(row.config),
        summary: JSON.parse(row.summary),
        created_at: row.created_at,
        share_path: `/?c=${row.id}`,
      })
    }

    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      return errorDetail('Authentication required', 401)
    }

    if (url.pathname === '/api/me/comparisons' && request.method === 'GET') {
      return errorDetail('Authentication required', 401)
    }

    if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
      return jsonResponse({ ok: true })
    }

    if (url.pathname === '/api/auth/github' && request.method === 'GET') {
      return errorDetail('GitHub OAuth requires backend server configuration', 503)
    }

    if (url.pathname.startsWith('/api/')) {
      return errorDetail('Not Found', 404)
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }

    return new Response('Not Found', { status: 404 })
  },
}
