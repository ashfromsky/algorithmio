"""All Algorithmio sorting and searching implementations in Python."""

from __future__ import annotations

from collections.abc import Callable

TraceCallback = Callable[[str, str, list[int], int | None], None]


def _noop_trace(op: str, ref: str, indices: list[int], value: int | None = None) -> None:
    pass


# @algo:start quicksort
def quicksort_trace(values: list[int], emit: TraceCallback) -> tuple[list[int], int, int]:
    arr = list(values)
    n = len(arr)
    comparisons = 0
    swaps = 0
    emit("init", "quicksort.init", [], None)  # @ref: quicksort.init
    if n <= 1:
        if n == 1:
            emit("lock", "quicksort.base", [0], None)  # @ref: quicksort.base
        emit("done", "quicksort.done", [], None)  # @ref: quicksort.done
        return arr, comparisons, swaps

    def partition(lo: int, hi: int) -> int:
        nonlocal comparisons, swaps
        mid = (lo + hi) >> 1
        trio = sorted([(arr[lo], lo), (arr[mid], mid), (arr[hi], hi)])
        median_idx = trio[1][1]
        if median_idx != hi:
            arr[median_idx], arr[hi] = arr[hi], arr[median_idx]
            swaps += 1
            emit("swap", "quicksort.partition.pivot", [median_idx, hi], None)
        emit("pivot", "quicksort.partition.pivot", [hi], None)  # @ref: quicksort.partition.pivot
        pivot = arr[hi]
        i = lo
        for j in range(lo, hi):
            comparisons += 1
            emit("compare", "quicksort.partition.compare", [j, hi], None)  # @ref: quicksort.partition.compare
            if arr[j] < pivot:
                if i != j:
                    arr[i], arr[j] = arr[j], arr[i]
                    swaps += 1
                    emit("swap", "quicksort.partition.swap", [i, j], None)  # @ref: quicksort.partition.swap
                i += 1
        if i != hi:
            arr[i], arr[hi] = arr[hi], arr[i]
            swaps += 1
            emit("swap", "quicksort.partition.place_pivot", [i, hi], None)  # @ref: quicksort.partition.place_pivot
        emit("lock", "quicksort.partition.lock", [i], None)  # @ref: quicksort.partition.lock
        return i

    def sort_range(lo: int, hi: int) -> None:
        while lo < hi:
            p = partition(lo, hi)
            if p - lo < hi - p:
                sort_range(lo, p - 1)
                lo = p + 1
            else:
                sort_range(p + 1, hi)
                hi = p - 1
        if lo == hi:
            emit("lock", "quicksort.base", [lo], None)

    sort_range(0, n - 1)
    emit("done", "quicksort.done", [], None)
    return arr, comparisons, swaps


def quicksort_bench(arr: list[int]) -> None:
    stack = [(0, len(arr) - 1)]
    while stack:
        lo, hi = stack.pop()
        while lo < hi:
            mid = (lo + hi) >> 1
            a, b, c = arr[lo], arr[mid], arr[hi]
            if (a <= b <= c) or (c <= b <= a):
                median_idx = mid
            elif (b <= a <= c) or (c <= a <= b):
                median_idx = lo
            else:
                median_idx = hi
            if median_idx != hi:
                arr[median_idx], arr[hi] = arr[hi], arr[median_idx]
            pivot = arr[hi]
            i = lo
            for j in range(lo, hi):
                if arr[j] < pivot:
                    if i != j:
                        arr[i], arr[j] = arr[j], arr[i]
                    i += 1
            if i != hi:
                arr[i], arr[hi] = arr[hi], arr[i]
            if i - lo < hi - i:
                if lo < i - 1:
                    stack.append((lo, i - 1))
                lo = i + 1
            else:
                if i + 1 < hi:
                    stack.append((i + 1, hi))
                hi = i - 1
# @algo:end quicksort


# @algo:start bubble_sort
def bubble_sort_trace(values: list[int], emit: TraceCallback) -> tuple[list[int], int, int]:
    arr = list(values)
    n = len(arr)
    comparisons = 0
    swaps = 0
    emit("init", "bubble_sort.init", [], None)  # @ref: bubble_sort.init
    for end in range(n - 1, 0, -1):
        swapped = False
        for j in range(end):
            comparisons += 1
            if arr[j] > arr[j + 1]:  # @ref: bubble_sort.loop.compare
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swaps += 1
                swapped = True
                emit("swap", "bubble_sort.loop.swap", [j, j + 1], None)  # @ref: bubble_sort.loop.swap
            else:
                emit("compare", "bubble_sort.loop.compare", [j, j + 1], None)
        emit("lock", "bubble_sort.loop.lock", [end], None)  # @ref: bubble_sort.loop.lock
        if not swapped:
            break
    emit("done", "bubble_sort.done", [], None)  # @ref: bubble_sort.done
    return arr, comparisons, swaps


def bubble_sort_bench(arr: list[int]) -> None:
    n = len(arr)
    for end in range(n - 1, 0, -1):
        swapped = False
        for j in range(end):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
# @algo:end bubble_sort


# @algo:start merge_sort
def merge_sort_trace(values: list[int], emit: TraceCallback) -> tuple[list[int], int, int]:
    arr = list(values)
    n = len(arr)
    comparisons = 0
    swaps = 0
    emit("init", "merge_sort.init", [], None)  # @ref: merge_sort.init

    def sort_range(lo: int, hi: int) -> None:
        nonlocal comparisons, swaps
        if lo >= hi:
            return
        mid = lo + ((hi - lo) >> 1)
        sort_range(lo, mid)
        sort_range(mid + 1, hi)
        emit("range", "merge_sort.merge.start", [lo, hi], None)  # @ref: merge_sort.merge.start
        left = arr[lo : mid + 1]
        right = arr[mid + 1 : hi + 1]
        i = 0
        j = 0
        k = lo
        while i < len(left) and j < len(right):
            comparisons += 1
            emit("compare", "merge_sort.merge.compare", [lo + i, mid + 1 + j], None)  # @ref: merge_sort.merge.compare
            if left[i] <= right[j]:
                arr[k] = left[i]
                swaps += 1
                emit("write", "merge_sort.merge.write", [k], left[i])  # @ref: merge_sort.merge.write
                i += 1
            else:
                arr[k] = right[j]
                swaps += 1
                emit("write", "merge_sort.merge.write", [k], right[j])
                j += 1
            k += 1
        while i < len(left):
            arr[k] = left[i]
            swaps += 1
            emit("write", "merge_sort.merge.copy_rest", [k], left[i])  # @ref: merge_sort.merge.copy_rest
            i += 1
            k += 1
        while j < len(right):
            arr[k] = right[j]
            swaps += 1
            emit("write", "merge_sort.merge.copy_rest", [k], right[j])
            j += 1
            k += 1

    if n > 0:
        sort_range(0, n - 1)
    emit("done", "merge_sort.done", [], None)  # @ref: merge_sort.done
    return arr, comparisons, swaps


def merge_sort_bench(arr: list[int]) -> None:
    n = len(arr)
    if n <= 1:
        return
    tmp = [0] * n

    def sort_range(lo: int, hi: int) -> None:
        if lo >= hi:
            return
        mid = lo + ((hi - lo) >> 1)
        sort_range(lo, mid)
        sort_range(mid + 1, hi)
        if arr[mid] <= arr[mid + 1]:
            return
        tmp[lo : hi + 1] = arr[lo : hi + 1]
        i = lo
        j = mid + 1
        k = lo
        while i <= mid and j <= hi:
            if tmp[i] <= tmp[j]:
                arr[k] = tmp[i]
                i += 1
            else:
                arr[k] = tmp[j]
                j += 1
            k += 1
        while i <= mid:
            arr[k] = tmp[i]
            i += 1
            k += 1

    sort_range(0, n - 1)
# @algo:end merge_sort


# @algo:start insertion_sort
def insertion_sort_trace(values: list[int], emit: TraceCallback) -> tuple[list[int], int, int]:
    arr = list(values)
    n = len(arr)
    comparisons = 0
    swaps = 0
    emit("init", "insertion_sort.init", [], None)  # @ref: insertion_sort.init
    if n > 0:
        emit("lock", "insertion_sort.loop.outer", [0], None)  # @ref: insertion_sort.loop.outer
    for i in range(1, n):
        key = arr[i]
        j = i - 1
        emit("pivot", "insertion_sort.loop.key", [i], None)  # @ref: insertion_sort.loop.key
        while j >= 0:
            comparisons += 1
            emit("compare", "insertion_sort.loop.compare", [j, j + 1], None)  # @ref: insertion_sort.loop.compare
            if arr[j] > key:
                arr[j + 1] = arr[j]
                swaps += 1
                emit("write", "insertion_sort.loop.shift", [j + 1], arr[j])  # @ref: insertion_sort.loop.shift
                j -= 1
            else:
                break
        arr[j + 1] = key
        if j + 1 != i:
            swaps += 1
            emit("write", "insertion_sort.loop.insert", [j + 1], key)  # @ref: insertion_sort.loop.insert
        emit("lock", "insertion_sort.loop.lock", [i], None)  # @ref: insertion_sort.loop.lock
    emit("done", "insertion_sort.done", [], None)  # @ref: insertion_sort.done
    return arr, comparisons, swaps


def insertion_sort_bench(arr: list[int]) -> None:
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
# @algo:end insertion_sort


# @algo:start counting_sort
def counting_sort_trace(values: list[int], emit: TraceCallback) -> tuple[list[int], int, int]:
    arr = list(values)
    n = len(arr)
    swaps = 0
    emit("init", "counting_sort.init", [], None)  # @ref: counting_sort.init
    if n <= 1:
        emit("done", "counting_sort.done", [], None)  # @ref: counting_sort.done
        return arr, 0, 0
    min_val = min(arr)
    max_val = max(arr)
    span = max_val - min_val + 1
    if span > 2_000_000:
        raise ValueError("counting_sort range exceeds 2,000,000")
    emit("range", "counting_sort.minmax", [0, n - 1], None)  # @ref: counting_sort.minmax
    counts = [0] * span
    for x in arr:
        counts[x - min_val] += 1  # @ref: counting_sort.count
    for i in range(1, span):
        counts[i] += counts[i - 1]  # @ref: counting_sort.prefix_sum
    out = [0] * n
    for x in reversed(arr):
        idx = x - min_val
        counts[idx] -= 1
        out[counts[idx]] = x
    for i, val in enumerate(out):
        arr[i] = val
        swaps += 1
        emit("write", "counting_sort.write", [i], val)  # @ref: counting_sort.write
        emit("lock", "counting_sort.write", [i], None)
    emit("done", "counting_sort.done", [], None)
    return arr, 0, swaps


def counting_sort_bench(arr: list[int]) -> None:
    if len(arr) <= 1:
        return
    min_val = min(arr)
    max_val = max(arr)
    span = max_val - min_val + 1
    if span > 2_000_000:
        raise ValueError("counting_sort range exceeds 2,000,000")
    counts = [0] * span
    for x in arr:
        counts[x - min_val] += 1
    pos = 0
    for offset, cnt in enumerate(counts):
        val = min_val + offset
        for _ in range(cnt):
            arr[pos] = val
            pos += 1
# @algo:end counting_sort


# @algo:start radix_sort
def radix_sort_trace(values: list[int], emit: TraceCallback) -> tuple[list[int], int, int]:
    arr = list(values)
    n = len(arr)
    swaps = 0
    emit("init", "radix_sort.init", [], None)  # @ref: radix_sort.init
    if n <= 1:
        emit("done", "radix_sort.done", [], None)  # @ref: radix_sort.done
        return arr, 0, 0
    min_val = min(arr)
    shifted = [x - min_val for x in arr]
    max_val = max(shifted)
    shift = 0
    while (max_val >> shift) > 0:
        buckets = [0] * 256
        for v in shifted:
            buckets[(v >> shift) & 0xFF] += 1  # @ref: radix_sort.pass.bucket
        for i in range(1, 256):
            buckets[i] += buckets[i - 1]  # @ref: radix_sort.pass.prefix
        out = [0] * n
        for v in reversed(shifted):
            b = (v >> shift) & 0xFF
            buckets[b] -= 1
            out[buckets[b]] = v
        shifted = out
        for i, v in enumerate(shifted):
            val = v + min_val
            arr[i] = val
            swaps += 1
            emit("write", "radix_sort.pass.write", [i], val)  # @ref: radix_sort.pass.write
        shift += 8
    emit("done", "radix_sort.done", [], None)
    return arr, 0, swaps


def radix_sort_bench(arr: list[int]) -> None:
    n = len(arr)
    if n <= 1:
        return
    min_val = min(arr)
    shifted = [x - min_val for x in arr]
    max_val = max(shifted)
    out = [0] * n
    shift = 0
    while (max_val >> shift) > 0:
        buckets = [0] * 256
        for v in shifted:
            buckets[(v >> shift) & 0xFF] += 1
        for i in range(1, 256):
            buckets[i] += buckets[i - 1]
        for v in reversed(shifted):
            b = (v >> shift) & 0xFF
            buckets[b] -= 1
            out[buckets[b]] = v
        shifted, out = out, shifted
        shift += 8
    for i, v in enumerate(shifted):
        arr[i] = v + min_val
# @algo:end radix_sort


# @algo:start binary_search
def binary_search_trace(values: list[int], target: int, emit: TraceCallback) -> tuple[list[int], int, int]:
    n = len(values)
    comparisons = 0
    emit("init", "binary_search.init", [], None)  # @ref: binary_search.init
    if n == 0:
        emit("not_found", "binary_search.not_found", [], None)  # @ref: binary_search.not_found
        emit("done", "binary_search.done", [], None)  # @ref: binary_search.done
        return [-1], comparisons, 0
    lo = -1
    hi = n
    while hi - lo > 1:
        mid = lo + ((hi - lo) >> 1)
        emit("range", "binary_search.loop.range", [lo + 1, hi - 1], None)  # @ref: binary_search.loop.range
        comparisons += 1
        emit("compare", "binary_search.loop.compare", [mid], None)  # @ref: binary_search.loop.compare
        if values[mid] >= target:
            hi = mid  # @ref: binary_search.loop.left
        else:
            lo = mid  # @ref: binary_search.loop.right
    if hi < n:
        comparisons += 1
        emit("compare", "binary_search.check", [hi], None)  # @ref: binary_search.check
        if values[hi] == target:
            emit("found", "binary_search.found", [hi], None)  # @ref: binary_search.found
            emit("done", "binary_search.done", [], None)
            return [hi], comparisons, 0
    emit("not_found", "binary_search.not_found", [], None)
    emit("done", "binary_search.done", [], None)
    return [-1], comparisons, 0


def binary_search_bench(arr: list[int], target: int) -> int:
    lo = -1
    hi = len(arr)
    while hi - lo > 1:
        mid = lo + ((hi - lo) >> 1)
        if arr[mid] >= target:
            hi = mid
        else:
            lo = mid
    if hi < len(arr) and arr[hi] == target:
        return hi
    return -1
# @algo:end binary_search


# @algo:start ternary_search
def ternary_search_trace(values: list[int], target: int, emit: TraceCallback) -> tuple[list[int], int, int]:
    n = len(values)
    comparisons = 0
    emit("init", "ternary_search.init", [], None)  # @ref: ternary_search.init
    lo = 0
    hi = n - 1
    ans = -1
    while lo <= hi:
        emit("range", "ternary_search.loop.range", [lo, hi], None)  # @ref: ternary_search.loop.range
        third = (hi - lo) // 3
        m1 = lo + third
        m2 = hi - third
        comparisons += 1
        emit("compare", "ternary_search.loop.compare_left", [m1], None)  # @ref: ternary_search.loop.compare_left
        if target <= values[m1]:
            if values[m1] == target:
                ans = m1
            hi = m1 - 1  # @ref: ternary_search.loop.narrow_left
        else:
            comparisons += 1
            emit("compare", "ternary_search.loop.compare_right", [m2], None)  # @ref: ternary_search.loop.compare_right
            if target <= values[m2]:
                if values[m2] == target:
                    ans = m2
                lo = m1 + 1  # @ref: ternary_search.loop.narrow_mid
                hi = m2 - 1
            else:
                lo = m2 + 1  # @ref: ternary_search.loop.narrow_right
    if ans != -1:
        emit("found", "ternary_search.found", [ans], None)  # @ref: ternary_search.found
        emit("done", "ternary_search.done", [], None)  # @ref: ternary_search.done
        return [ans], comparisons, 0
    emit("not_found", "ternary_search.not_found", [], None)  # @ref: ternary_search.not_found
    emit("done", "ternary_search.done", [], None)
    return [-1], comparisons, 0


def ternary_search_bench(arr: list[int], target: int) -> int:
    lo = 0
    hi = len(arr) - 1
    ans = -1
    while lo <= hi:
        third = (hi - lo) // 3
        m1 = lo + third
        m2 = hi - third
        if target <= arr[m1]:
            if arr[m1] == target:
                ans = m1
            hi = m1 - 1
        elif target <= arr[m2]:
            if arr[m2] == target:
                ans = m2
            lo = m1 + 1
            hi = m2 - 1
        else:
            lo = m2 + 1
    return ans
# @algo:end ternary_search


# @algo:start linear_search
def linear_search_trace(values: list[int], target: int, emit: TraceCallback) -> tuple[list[int], int, int]:
    comparisons = 0
    emit("init", "linear_search.init", [], None)  # @ref: linear_search.init
    for i, val in enumerate(values):
        comparisons += 1
        emit("compare", "linear_search.loop.compare", [i], None)  # @ref: linear_search.loop.compare
        if val == target:
            emit("found", "linear_search.found", [i], None)  # @ref: linear_search.found
            emit("done", "linear_search.done", [], None)  # @ref: linear_search.done
            return [i], comparisons, 0
    emit("not_found", "linear_search.not_found", [], None)  # @ref: linear_search.not_found
    emit("done", "linear_search.done", [], None)
    return [-1], comparisons, 0


def linear_search_bench(arr: list[int], target: int) -> int:
    for i, val in enumerate(arr):
        if val == target:
            return i
    return -1
# @algo:end linear_search


SORT_ALGORITHMS = {
    "quicksort": (quicksort_trace, quicksort_bench),
    "bubble_sort": (bubble_sort_trace, bubble_sort_bench),
    "merge_sort": (merge_sort_trace, merge_sort_bench),
    "insertion_sort": (insertion_sort_trace, insertion_sort_bench),
    "counting_sort": (counting_sort_trace, counting_sort_bench),
    "radix_sort": (radix_sort_trace, radix_sort_bench),
}

SEARCH_ALGORITHMS = {
    "binary_search": (binary_search_trace, binary_search_bench),
    "ternary_search": (ternary_search_trace, ternary_search_bench),
    "linear_search": (linear_search_trace, linear_search_bench),
}
