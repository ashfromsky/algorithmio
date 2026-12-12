// All Algorithmio sorting and searching implementations in JavaScript (Node.js).

// @algo:start quicksort
export function quicksortTrace(values, emit) {
  const arr = [...values]
  const n = arr.length
  let comparisons = 0
  let swaps = 0
  emit('init', 'quicksort.init', [], null) // @ref: quicksort.init
  if (n <= 1) {
    if (n === 1) {
      emit('lock', 'quicksort.base', [0], null) // @ref: quicksort.base
    }
    emit('done', 'quicksort.done', [], null) // @ref: quicksort.done
    return { result: arr, comparisons, swaps }
  }

  const partition = (lo, hi) => {
    const mid = (lo + hi) >> 1
    const trio = [
      [arr[lo], lo],
      [arr[mid], mid],
      [arr[hi], hi],
    ].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]))
    const medianIdx = trio[1][1]
    if (medianIdx !== hi) {
      ;[arr[medianIdx], arr[hi]] = [arr[hi], arr[medianIdx]]
      swaps++
      emit('swap', 'quicksort.partition.pivot', [medianIdx, hi], null)
    }
    emit('pivot', 'quicksort.partition.pivot', [hi], null) // @ref: quicksort.partition.pivot
    const pivot = arr[hi]
    let i = lo
    for (let j = lo; j < hi; j++) {
      comparisons++
      emit('compare', 'quicksort.partition.compare', [j, hi], null) // @ref: quicksort.partition.compare
      if (arr[j] < pivot) {
        if (i !== j) {
          ;[arr[i], arr[j]] = [arr[j], arr[i]]
          swaps++
          emit('swap', 'quicksort.partition.swap', [i, j], null) // @ref: quicksort.partition.swap
        }
        i++
      }
    }
    if (i !== hi) {
      ;[arr[i], arr[hi]] = [arr[hi], arr[i]]
      swaps++
      emit('swap', 'quicksort.partition.place_pivot', [i, hi], null) // @ref: quicksort.partition.place_pivot
    }
    emit('lock', 'quicksort.partition.lock', [i], null) // @ref: quicksort.partition.lock
    return i
  }

  const sortRange = (lo, hi) => {
    while (lo < hi) {
      const p = partition(lo, hi)
      if (p - lo < hi - p) {
        sortRange(lo, p - 1)
        lo = p + 1
      } else {
        sortRange(p + 1, hi)
        hi = p - 1
      }
    }
    if (lo === hi) {
      emit('lock', 'quicksort.base', [lo], null)
    }
  }

  sortRange(0, n - 1)
  emit('done', 'quicksort.done', [], null)
  return { result: arr, comparisons, swaps }
}

export function quicksortBench(arr) {
  const stack = [[0, arr.length - 1]]
  while (stack.length > 0) {
    let [lo, hi] = stack.pop()
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      const a = arr[lo]
      const b = arr[mid]
      const c = arr[hi]
      let medianIdx = hi
      if ((a <= b && b <= c) || (c <= b && b <= a)) medianIdx = mid
      else if ((b <= a && a <= c) || (c <= a && a <= b)) medianIdx = lo
      if (medianIdx !== hi) {
        const tmp = arr[medianIdx]
        arr[medianIdx] = arr[hi]
        arr[hi] = tmp
      }
      const pivot = arr[hi]
      let i = lo
      for (let j = lo; j < hi; j++) {
        if (arr[j] < pivot) {
          if (i !== j) {
            const tmp = arr[i]
            arr[i] = arr[j]
            arr[j] = tmp
          }
          i++
        }
      }
      if (i !== hi) {
        const tmp = arr[i]
        arr[i] = arr[hi]
        arr[hi] = tmp
      }
      if (i - lo < hi - i) {
        if (lo < i - 1) stack.push([lo, i - 1])
        lo = i + 1
      } else {
        if (i + 1 < hi) stack.push([i + 1, hi])
        hi = i - 1
      }
    }
  }
}
// @algo:end quicksort

// @algo:start bubble_sort
export function bubbleSortTrace(values, emit) {
  const arr = [...values]
  const n = arr.length
  let comparisons = 0
  let swaps = 0
  emit('init', 'bubble_sort.init', [], null) // @ref: bubble_sort.init
  for (let end = n - 1; end > 0; end--) {
    let swapped = false
    for (let j = 0; j < end; j++) {
      comparisons++
      if (arr[j] > arr[j + 1]) { // @ref: bubble_sort.loop.compare
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        swaps++
        swapped = true
        emit('swap', 'bubble_sort.loop.swap', [j, j + 1], null) // @ref: bubble_sort.loop.swap
      } else {
        emit('compare', 'bubble_sort.loop.compare', [j, j + 1], null)
      }
    }
    emit('lock', 'bubble_sort.loop.lock', [end], null) // @ref: bubble_sort.loop.lock
    if (!swapped) break
  }
  emit('done', 'bubble_sort.done', [], null) // @ref: bubble_sort.done
  return { result: arr, comparisons, swaps }
}

export function bubbleSortBench(arr) {
  for (let end = arr.length - 1; end > 0; end--) {
    let swapped = false
    for (let j = 0; j < end; j++) {
      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j]
        arr[j] = arr[j + 1]
        arr[j + 1] = tmp
        swapped = true
      }
    }
    if (!swapped) break
  }
}
// @algo:end bubble_sort

// @algo:start merge_sort
export function mergeSortTrace(values, emit) {
  const arr = [...values]
  const n = arr.length
  let comparisons = 0
  let swaps = 0
  emit('init', 'merge_sort.init', [], null) // @ref: merge_sort.init

  const sortRange = (lo, hi) => {
    if (lo >= hi) return
    const mid = lo + ((hi - lo) >> 1)
    sortRange(lo, mid)
    sortRange(mid + 1, hi)
    emit('range', 'merge_sort.merge.start', [lo, hi], null) // @ref: merge_sort.merge.start
    const left = arr.slice(lo, mid + 1)
    const right = arr.slice(mid + 1, hi + 1)
    let i = 0
    let j = 0
    let k = lo
    while (i < left.length && j < right.length) {
      comparisons++
      emit('compare', 'merge_sort.merge.compare', [lo + i, mid + 1 + j], null) // @ref: merge_sort.merge.compare
      if (left[i] <= right[j]) {
        arr[k] = left[i]
        swaps++
        emit('write', 'merge_sort.merge.write', [k], left[i]) // @ref: merge_sort.merge.write
        i++
      } else {
        arr[k] = right[j]
        swaps++
        emit('write', 'merge_sort.merge.write', [k], right[j])
        j++
      }
      k++
    }
    while (i < left.length) {
      arr[k] = left[i]
      swaps++
      emit('write', 'merge_sort.merge.copy_rest', [k], left[i]) // @ref: merge_sort.merge.copy_rest
      i++
      k++
    }
    while (j < right.length) {
      arr[k] = right[j]
      swaps++
      emit('write', 'merge_sort.merge.copy_rest', [k], right[j])
      j++
      k++
    }
  }

  if (n > 0) sortRange(0, n - 1)
  emit('done', 'merge_sort.done', [], null) // @ref: merge_sort.done
  return { result: arr, comparisons, swaps }
}

export function mergeSortBench(arr) {
  const n = arr.length
  if (n <= 1) return
  const tmp = new Array(n)
  const sortRange = (lo, hi) => {
    if (lo >= hi) return
    const mid = lo + ((hi - lo) >> 1)
    sortRange(lo, mid)
    sortRange(mid + 1, hi)
    if (arr[mid] <= arr[mid + 1]) return
    for (let idx = lo; idx <= hi; idx++) tmp[idx] = arr[idx]
    let i = lo
    let j = mid + 1
    let k = lo
    while (i <= mid && j <= hi) {
      if (tmp[i] <= tmp[j]) arr[k++] = tmp[i++]
      else arr[k++] = tmp[j++]
    }
    while (i <= mid) arr[k++] = tmp[i++]
  }
  sortRange(0, n - 1)
}
// @algo:end merge_sort

// @algo:start insertion_sort
export function insertionSortTrace(values, emit) {
  const arr = [...values]
  const n = arr.length
  let comparisons = 0
  let swaps = 0
  emit('init', 'insertion_sort.init', [], null) // @ref: insertion_sort.init
  if (n > 0) {
    emit('lock', 'insertion_sort.loop.outer', [0], null) // @ref: insertion_sort.loop.outer
  }
  for (let i = 1; i < n; i++) {
    const key = arr[i]
    let j = i - 1
    emit('pivot', 'insertion_sort.loop.key', [i], null) // @ref: insertion_sort.loop.key
    while (j >= 0) {
      comparisons++
      emit('compare', 'insertion_sort.loop.compare', [j, j + 1], null) // @ref: insertion_sort.loop.compare
      if (arr[j] > key) {
        arr[j + 1] = arr[j]
        swaps++
        emit('write', 'insertion_sort.loop.shift', [j + 1], arr[j]) // @ref: insertion_sort.loop.shift
        j--
      } else {
        break
      }
    }
    arr[j + 1] = key
    if (j + 1 !== i) {
      swaps++
      emit('write', 'insertion_sort.loop.insert', [j + 1], key) // @ref: insertion_sort.loop.insert
    }
    emit('lock', 'insertion_sort.loop.lock', [i], null) // @ref: insertion_sort.loop.lock
  }
  emit('done', 'insertion_sort.done', [], null) // @ref: insertion_sort.done
  return { result: arr, comparisons, swaps }
}

export function insertionSortBench(arr) {
  for (let i = 1; i < arr.length; i++) {
    const key = arr[i]
    let j = i - 1
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j]
      j--
    }
    arr[j + 1] = key
  }
}
// @algo:end insertion_sort

// @algo:start counting_sort
export function countingSortTrace(values, emit) {
  const arr = [...values]
  const n = arr.length
  let swaps = 0
  emit('init', 'counting_sort.init', [], null) // @ref: counting_sort.init
  if (n <= 1) {
    emit('done', 'counting_sort.done', [], null) // @ref: counting_sort.done
    return { result: arr, comparisons: 0, swaps: 0 }
  }
  let minVal = arr[0]
  let maxVal = arr[0]
  for (let i = 1; i < n; i++) {
    if (arr[i] < minVal) minVal = arr[i]
    if (arr[i] > maxVal) maxVal = arr[i]
  }
  const span = maxVal - minVal + 1
  if (span > 2_000_000) throw new Error('counting_sort range exceeds 2,000,000')
  emit('range', 'counting_sort.minmax', [0, n - 1], null) // @ref: counting_sort.minmax
  const counts = new Int32Array(span)
  for (let i = 0; i < n; i++) {
    counts[arr[i] - minVal]++ // @ref: counting_sort.count
  }
  for (let i = 1; i < span; i++) {
    counts[i] += counts[i - 1] // @ref: counting_sort.prefix_sum
  }
  const out = new Array(n)
  for (let i = n - 1; i >= 0; i--) {
    const idx = arr[i] - minVal
    counts[idx]--
    out[counts[idx]] = arr[i]
  }
  for (let i = 0; i < n; i++) {
    arr[i] = out[i]
    swaps++
    emit('write', 'counting_sort.write', [i], out[i]) // @ref: counting_sort.write
    emit('lock', 'counting_sort.write', [i], null)
  }
  emit('done', 'counting_sort.done', [], null)
  return { result: arr, comparisons: 0, swaps }
}

export function countingSortBench(arr) {
  const n = arr.length
  if (n <= 1) return
  let minVal = arr[0]
  let maxVal = arr[0]
  for (let i = 1; i < n; i++) {
    if (arr[i] < minVal) minVal = arr[i]
    if (arr[i] > maxVal) maxVal = arr[i]
  }
  const span = maxVal - minVal + 1
  if (span > 2_000_000) throw new Error('counting_sort range exceeds 2,000,000')
  const counts = new Int32Array(span)
  for (let i = 0; i < n; i++) counts[arr[i] - minVal]++
  let pos = 0
  for (let offset = 0; offset < span; offset++) {
    const cnt = counts[offset]
    const val = minVal + offset
    for (let k = 0; k < cnt; k++) arr[pos++] = val
  }
}
// @algo:end counting_sort

// @algo:start radix_sort
export function radixSortTrace(values, emit) {
  const arr = [...values]
  const n = arr.length
  let swaps = 0
  emit('init', 'radix_sort.init', [], null) // @ref: radix_sort.init
  if (n <= 1) {
    emit('done', 'radix_sort.done', [], null) // @ref: radix_sort.done
    return { result: arr, comparisons: 0, swaps: 0 }
  }
  let minVal = BigInt(arr[0])
  for (let i = 1; i < n; i++) {
    const v = BigInt(arr[i])
    if (v < minVal) minVal = v
  }
  let shifted = arr.map((x) => BigInt(x) - minVal)
  let maxVal = 0n
  for (const v of shifted) if (v > maxVal) maxVal = v
  let shift = 0n
  while ((maxVal >> shift) > 0n) {
    const buckets = new Int32Array(256)
    for (let i = 0; i < n; i++) {
      buckets[Number((shifted[i] >> shift) & 0xffn)]++ // @ref: radix_sort.pass.bucket
    }
    for (let i = 1; i < 256; i++) {
      buckets[i] += buckets[i - 1] // @ref: radix_sort.pass.prefix
    }
    const out = new Array(n)
    for (let i = n - 1; i >= 0; i--) {
      const b = Number((shifted[i] >> shift) & 0xffn)
      buckets[b]--
      out[buckets[b]] = shifted[i]
    }
    shifted = out
    for (let i = 0; i < n; i++) {
      const val = Number(shifted[i] + minVal)
      arr[i] = val
      swaps++
      emit('write', 'radix_sort.pass.write', [i], val) // @ref: radix_sort.pass.write
    }
    shift += 8n
  }
  emit('done', 'radix_sort.done', [], null)
  return { result: arr, comparisons: 0, swaps }
}

export function radixSortBench(arr) {
  const n = arr.length
  if (n <= 1) return
  let minVal = arr[0]
  let maxVal = arr[0]
  for (let i = 1; i < n; i++) {
    if (arr[i] < minVal) minVal = arr[i]
    if (arr[i] > maxVal) maxVal = arr[i]
  }
  // Fast 32-bit safe path when range fits in unsigned 32-bit integer
  const diff = maxVal - minVal
  if (diff <= 0xffffffff && minVal >= -2147483648 && maxVal <= 2147483647) {
    let shifted = new Uint32Array(n)
    for (let i = 0; i < n; i++) shifted[i] = (arr[i] - minVal) >>> 0
    let out = new Uint32Array(n)
    const buckets = new Int32Array(256)
    for (let shift = 0; shift < 32 && (diff >>> shift) > 0; shift += 8) {
      buckets.fill(0)
      for (let i = 0; i < n; i++) buckets[(shifted[i] >>> shift) & 0xff]++
      for (let i = 1; i < 256; i++) buckets[i] += buckets[i - 1]
      for (let i = n - 1; i >= 0; i--) {
        const b = (shifted[i] >>> shift) & 0xff
        buckets[b]--
        out[buckets[b]] = shifted[i]
      }
      const tmp = shifted
      shifted = out
      out = tmp
    }
    for (let i = 0; i < n; i++) arr[i] = shifted[i] + minVal
    return
  }
  const minB = BigInt(minVal)
  let shifted = arr.map((x) => BigInt(x) - minB)
  const maxB = BigInt(maxVal) - minB
  let shift = 0n
  while ((maxB >> shift) > 0n) {
    const buckets = new Int32Array(256)
    for (let i = 0; i < n; i++) buckets[Number((shifted[i] >> shift) & 0xffn)]++
    for (let i = 1; i < 256; i++) buckets[i] += buckets[i - 1]
    const out = new Array(n)
    for (let i = n - 1; i >= 0; i--) {
      const b = Number((shifted[i] >> shift) & 0xffn)
      buckets[b]--
      out[buckets[b]] = shifted[i]
    }
    shifted = out
    shift += 8n
  }
  for (let i = 0; i < n; i++) arr[i] = Number(shifted[i] + minB)
}
// @algo:end radix_sort

// @algo:start binary_search
export function binarySearchTrace(values, target, emit) {
  const n = values.length
  let comparisons = 0
  emit('init', 'binary_search.init', [], null) // @ref: binary_search.init
  if (n === 0) {
    emit('not_found', 'binary_search.not_found', [], null) // @ref: binary_search.not_found
    emit('done', 'binary_search.done', [], null) // @ref: binary_search.done
    return { result: [-1], comparisons, swaps: 0 }
  }
  let lo = -1
  let hi = n
  while (hi - lo > 1) {
    const mid = lo + ((hi - lo) >> 1)
    emit('range', 'binary_search.loop.range', [lo + 1, hi - 1], null) // @ref: binary_search.loop.range
    comparisons++
    emit('compare', 'binary_search.loop.compare', [mid], null) // @ref: binary_search.loop.compare
    if (values[mid] >= target) {
      hi = mid // @ref: binary_search.loop.left
    } else {
      lo = mid // @ref: binary_search.loop.right
    }
  }
  if (hi < n) {
    comparisons++
    emit('compare', 'binary_search.check', [hi], null) // @ref: binary_search.check
    if (values[hi] === target) {
      emit('found', 'binary_search.found', [hi], null) // @ref: binary_search.found
      emit('done', 'binary_search.done', [], null)
      return { result: [hi], comparisons, swaps: 0 }
    }
  }
  emit('not_found', 'binary_search.not_found', [], null)
  emit('done', 'binary_search.done', [], null)
  return { result: [-1], comparisons, swaps: 0 }
}

export function binarySearchBench(arr, target) {
  let lo = -1
  let hi = arr.length
  while (hi - lo > 1) {
    const mid = lo + ((hi - lo) >> 1)
    if (arr[mid] >= target) hi = mid
    else lo = mid
  }
  if (hi < arr.length && arr[hi] === target) return hi
  return -1
}
// @algo:end binary_search

// @algo:start ternary_search
export function ternarySearchTrace(values, target, emit) {
  const n = values.length
  let comparisons = 0
  emit('init', 'ternary_search.init', [], null) // @ref: ternary_search.init
  let lo = 0
  let hi = n - 1
  let ans = -1
  while (lo <= hi) {
    emit('range', 'ternary_search.loop.range', [lo, hi], null) // @ref: ternary_search.loop.range
    const third = Math.floor((hi - lo) / 3)
    const m1 = lo + third
    const m2 = hi - third
    comparisons++
    emit('compare', 'ternary_search.loop.compare_left', [m1], null) // @ref: ternary_search.loop.compare_left
    if (target <= values[m1]) {
      if (values[m1] === target) ans = m1
      hi = m1 - 1 // @ref: ternary_search.loop.narrow_left
    } else {
      comparisons++
      emit('compare', 'ternary_search.loop.compare_right', [m2], null) // @ref: ternary_search.loop.compare_right
      if (target <= values[m2]) {
        if (values[m2] === target) ans = m2
        lo = m1 + 1 // @ref: ternary_search.loop.narrow_mid
        hi = m2 - 1
      } else {
        lo = m2 + 1 // @ref: ternary_search.loop.narrow_right
      }
    }
  }
  if (ans !== -1) {
    emit('found', 'ternary_search.found', [ans], null) // @ref: ternary_search.found
    emit('done', 'ternary_search.done', [], null) // @ref: ternary_search.done
    return { result: [ans], comparisons, swaps: 0 }
  }
  emit('not_found', 'ternary_search.not_found', [], null) // @ref: ternary_search.not_found
  emit('done', 'ternary_search.done', [], null)
  return { result: [-1], comparisons, swaps: 0 }
}

export function ternarySearchBench(arr, target) {
  let lo = 0
  let hi = arr.length - 1
  let ans = -1
  while (lo <= hi) {
    const third = ((hi - lo) / 3) | 0
    const m1 = lo + third
    const m2 = hi - third
    if (target <= arr[m1]) {
      if (arr[m1] === target) ans = m1
      hi = m1 - 1
    } else if (target <= arr[m2]) {
      if (arr[m2] === target) ans = m2
      lo = m1 + 1
      hi = m2 - 1
    } else {
      lo = m2 + 1
    }
  }
  return ans
}
// @algo:end ternary_search

// @algo:start linear_search
export function linearSearchTrace(values, target, emit) {
  let comparisons = 0
  emit('init', 'linear_search.init', [], null) // @ref: linear_search.init
  for (let i = 0; i < values.length; i++) {
    comparisons++
    emit('compare', 'linear_search.loop.compare', [i], null) // @ref: linear_search.loop.compare
    if (values[i] === target) {
      emit('found', 'linear_search.found', [i], null) // @ref: linear_search.found
      emit('done', 'linear_search.done', [], null) // @ref: linear_search.done
      return { result: [i], comparisons, swaps: 0 }
    }
  }
  emit('not_found', 'linear_search.not_found', [], null) // @ref: linear_search.not_found
  emit('done', 'linear_search.done', [], null)
  return { result: [-1], comparisons, swaps: 0 }
}

export function linearSearchBench(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) return i
  }
  return -1
}
// @algo:end linear_search

export const SORT_ALGORITHMS = {
  quicksort: [quicksortTrace, quicksortBench],
  bubble_sort: [bubbleSortTrace, bubbleSortBench],
  merge_sort: [mergeSortTrace, mergeSortBench],
  insertion_sort: [insertionSortTrace, insertionSortBench],
  counting_sort: [countingSortTrace, countingSortBench],
  radix_sort: [radixSortTrace, radixSortBench],
}

export const SEARCH_ALGORITHMS = {
  binary_search: [binarySearchTrace, binarySearchBench],
  ternary_search: [ternarySearchTrace, ternarySearchBench],
  linear_search: [linearSearchTrace, linearSearchBench],
}
