package algorithms

import (
	"fmt"
	"sort"
)

type TraceEmitter func(op string, codeRef string, indices []int, value *int)

type SortPair struct {
	Trace func([]int, TraceEmitter) ([]int, int, int)
	Bench func([]int)
}

type SearchPair struct {
	Trace func([]int, int, TraceEmitter) ([]int, int, int)
	Bench func([]int, int) int
}

// @algo:start quicksort
func QuicksortTrace(values []int, emit TraceEmitter) ([]int, int, int) {
	arr := append([]int(nil), values...)
	n := len(arr)
	comparisons := 0
	swaps := 0
	emit("init", "quicksort.init", []int{}, nil) // @ref: quicksort.init
	if n <= 1 {
		if n == 1 {
			emit("lock", "quicksort.base", []int{0}, nil) // @ref: quicksort.base
		}
		emit("done", "quicksort.done", []int{}, nil) // @ref: quicksort.done
		return arr, comparisons, swaps
	}

	partition := func(lo, hi int) int {
		mid := (lo + hi) >> 1
		trio := [3][2]int{{arr[lo], lo}, {arr[mid], mid}, {arr[hi], hi}}
		sort.Slice(trio[:], func(a, b int) bool {
			if trio[a][0] != trio[b][0] {
				return trio[a][0] < trio[b][0]
			}
			return trio[a][1] < trio[b][1]
		})
		medianIdx := trio[1][1]
		if medianIdx != hi {
			arr[medianIdx], arr[hi] = arr[hi], arr[medianIdx]
			swaps++
			emit("swap", "quicksort.partition.pivot", []int{medianIdx, hi}, nil)
		}
		emit("pivot", "quicksort.partition.pivot", []int{hi}, nil) // @ref: quicksort.partition.pivot
		pivot := arr[hi]
		i := lo
		for j := lo; j < hi; j++ {
			comparisons++
			emit("compare", "quicksort.partition.compare", []int{j, hi}, nil) // @ref: quicksort.partition.compare
			if arr[j] < pivot {
				if i != j {
					arr[i], arr[j] = arr[j], arr[i]
					swaps++
					emit("swap", "quicksort.partition.swap", []int{i, j}, nil) // @ref: quicksort.partition.swap
				}
				i++
			}
		}
		if i != hi {
			arr[i], arr[hi] = arr[hi], arr[i]
			swaps++
			emit("swap", "quicksort.partition.place_pivot", []int{i, hi}, nil) // @ref: quicksort.partition.place_pivot
		}
		emit("lock", "quicksort.partition.lock", []int{i}, nil) // @ref: quicksort.partition.lock
		return i
	}

	var sortRange func(lo, hi int)
	sortRange = func(lo, hi int) {
		for lo < hi {
			p := partition(lo, hi)
			if p-lo < hi-p {
				sortRange(lo, p-1)
				lo = p + 1
			} else {
				sortRange(p+1, hi)
				hi = p - 1
			}
		}
		if lo == hi {
			emit("lock", "quicksort.base", []int{lo}, nil)
		}
	}

	sortRange(0, n-1)
	emit("done", "quicksort.done", []int{}, nil)
	return arr, comparisons, swaps
}

func QuicksortBench(arr []int) {
	type span struct{ lo, hi int }
	stack := make([]span, 0, 64)
	stack = append(stack, span{0, len(arr) - 1})
	for len(stack) > 0 {
		top := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		lo, hi := top.lo, top.hi
		for lo < hi {
			mid := (lo + hi) >> 1
			a, b, c := arr[lo], arr[mid], arr[hi]
			medianIdx := hi
			if (a <= b && b <= c) || (c <= b && b <= a) {
				medianIdx = mid
			} else if (b <= a && a <= c) || (c <= a && a <= b) {
				medianIdx = lo
			}
			if medianIdx != hi {
				arr[medianIdx], arr[hi] = arr[hi], arr[medianIdx]
			}
			pivot := arr[hi]
			i := lo
			for j := lo; j < hi; j++ {
				if arr[j] < pivot {
					if i != j {
						arr[i], arr[j] = arr[j], arr[i]
					}
					i++
				}
			}
			if i != hi {
				arr[i], arr[hi] = arr[hi], arr[i]
			}
			if i-lo < hi-i {
				if lo < i-1 {
					stack = append(stack, span{lo, i - 1})
				}
				lo = i + 1
			} else {
				if i+1 < hi {
					stack = append(stack, span{i + 1, hi})
				}
				hi = i - 1
			}
		}
	}
}
// @algo:end quicksort

// @algo:start bubble_sort
func BubbleSortTrace(values []int, emit TraceEmitter) ([]int, int, int) {
	arr := append([]int(nil), values...)
	n := len(arr)
	comparisons := 0
	swaps := 0
	emit("init", "bubble_sort.init", []int{}, nil) // @ref: bubble_sort.init
	for end := n - 1; end > 0; end-- {
		swapped := false
		for j := 0; j < end; j++ {
			comparisons++
			if arr[j] > arr[j+1] { // @ref: bubble_sort.loop.compare
				arr[j], arr[j+1] = arr[j+1], arr[j]
				swaps++
				swapped = true
				emit("swap", "bubble_sort.loop.swap", []int{j, j + 1}, nil) // @ref: bubble_sort.loop.swap
			} else {
				emit("compare", "bubble_sort.loop.compare", []int{j, j + 1}, nil)
			}
		}
		emit("lock", "bubble_sort.loop.lock", []int{end}, nil) // @ref: bubble_sort.loop.lock
		if !swapped {
			break
		}
	}
	emit("done", "bubble_sort.done", []int{}, nil) // @ref: bubble_sort.done
	return arr, comparisons, swaps
}

func BubbleSortBench(arr []int) {
	n := len(arr)
	for end := n - 1; end > 0; end-- {
		swapped := false
		for j := 0; j < end; j++ {
			if arr[j] > arr[j+1] {
				arr[j], arr[j+1] = arr[j+1], arr[j]
				swapped = true
			}
		}
		if !swapped {
			break
		}
	}
}
// @algo:end bubble_sort

// @algo:start merge_sort
func MergeSortTrace(values []int, emit TraceEmitter) ([]int, int, int) {
	arr := append([]int(nil), values...)
	n := len(arr)
	comparisons := 0
	swaps := 0
	emit("init", "merge_sort.init", []int{}, nil) // @ref: merge_sort.init

	var sortRange func(lo, hi int)
	sortRange = func(lo, hi int) {
		if lo >= hi {
			return
		}
		mid := lo + ((hi - lo) >> 1)
		sortRange(lo, mid)
		sortRange(mid+1, hi)
		emit("range", "merge_sort.merge.start", []int{lo, hi}, nil) // @ref: merge_sort.merge.start
		left := append([]int(nil), arr[lo:mid+1]...)
		right := append([]int(nil), arr[mid+1:hi+1]...)
		i, j, k := 0, 0, lo
		for i < len(left) && j < len(right) {
			comparisons++
			emit("compare", "merge_sort.merge.compare", []int{lo + i, mid + 1 + j}, nil) // @ref: merge_sort.merge.compare
			if left[i] <= right[j] {
				v := left[i]
				arr[k] = v
				swaps++
				emit("write", "merge_sort.merge.write", []int{k}, &v) // @ref: merge_sort.merge.write
				i++
			} else {
				v := right[j]
				arr[k] = v
				swaps++
				emit("write", "merge_sort.merge.write", []int{k}, &v)
				j++
			}
			k++
		}
		for i < len(left) {
			v := left[i]
			arr[k] = v
			swaps++
			emit("write", "merge_sort.merge.copy_rest", []int{k}, &v) // @ref: merge_sort.merge.copy_rest
			i++
			k++
		}
		for j < len(right) {
			v := right[j]
			arr[k] = v
			swaps++
			emit("write", "merge_sort.merge.copy_rest", []int{k}, &v)
			j++
			k++
		}
	}

	if n > 0 {
		sortRange(0, n-1)
	}
	emit("done", "merge_sort.done", []int{}, nil) // @ref: merge_sort.done
	return arr, comparisons, swaps
}

func MergeSortBench(arr []int) {
	n := len(arr)
	if n <= 1 {
		return
	}
	tmp := make([]int, n)
	var sortRange func(lo, hi int)
	sortRange = func(lo, hi int) {
		if lo >= hi {
			return
		}
		mid := lo + ((hi - lo) >> 1)
		sortRange(lo, mid)
		sortRange(mid+1, hi)
		if arr[mid] <= arr[mid+1] {
			return
		}
		copy(tmp[lo:hi+1], arr[lo:hi+1])
		i, j, k := lo, mid+1, lo
		for i <= mid && j <= hi {
			if tmp[i] <= tmp[j] {
				arr[k] = tmp[i]
				i++
			} else {
				arr[k] = tmp[j]
				j++
			}
			k++
		}
		for i <= mid {
			arr[k] = tmp[i]
			i++
			k++
		}
	}
	sortRange(0, n-1)
}
// @algo:end merge_sort

// @algo:start insertion_sort
func InsertionSortTrace(values []int, emit TraceEmitter) ([]int, int, int) {
	arr := append([]int(nil), values...)
	n := len(arr)
	comparisons := 0
	swaps := 0
	emit("init", "insertion_sort.init", []int{}, nil) // @ref: insertion_sort.init
	if n > 0 {
		emit("lock", "insertion_sort.loop.outer", []int{0}, nil) // @ref: insertion_sort.loop.outer
	}
	for i := 1; i < n; i++ {
		key := arr[i]
		j := i - 1
		emit("pivot", "insertion_sort.loop.key", []int{i}, nil) // @ref: insertion_sort.loop.key
		for j >= 0 {
			comparisons++
			emit("compare", "insertion_sort.loop.compare", []int{j, j + 1}, nil) // @ref: insertion_sort.loop.compare
			if arr[j] > key {
				v := arr[j]
				arr[j+1] = v
				swaps++
				emit("write", "insertion_sort.loop.shift", []int{j + 1}, &v) // @ref: insertion_sort.loop.shift
				j--
			} else {
				break
			}
		}
		arr[j+1] = key
		if j+1 != i {
			swaps++
			emit("write", "insertion_sort.loop.insert", []int{j + 1}, &key) // @ref: insertion_sort.loop.insert
		}
		emit("lock", "insertion_sort.loop.lock", []int{i}, nil) // @ref: insertion_sort.loop.lock
	}
	emit("done", "insertion_sort.done", []int{}, nil) // @ref: insertion_sort.done
	return arr, comparisons, swaps
}

func InsertionSortBench(arr []int) {
	for i := 1; i < len(arr); i++ {
		key := arr[i]
		j := i - 1
		for j >= 0 && arr[j] > key {
			arr[j+1] = arr[j]
			j--
		}
		arr[j+1] = key
	}
}
// @algo:end insertion_sort

// @algo:start counting_sort
func CountingSortTrace(values []int, emit TraceEmitter) ([]int, int, int) {
	arr := append([]int(nil), values...)
	n := len(arr)
	swaps := 0
	emit("init", "counting_sort.init", []int{}, nil) // @ref: counting_sort.init
	if n <= 1 {
		emit("done", "counting_sort.done", []int{}, nil) // @ref: counting_sort.done
		return arr, 0, 0
	}
	minVal, maxVal := arr[0], arr[0]
	for _, x := range arr[1:] {
		if x < minVal {
			minVal = x
		}
		if x > maxVal {
			maxVal = x
		}
	}
	span := maxVal - minVal + 1
	if span > 2_000_000 || span <= 0 {
		panic(fmt.Sprintf("counting_sort range exceeds 2,000,000: %d", span))
	}
	emit("range", "counting_sort.minmax", []int{0, n - 1}, nil) // @ref: counting_sort.minmax
	counts := make([]int, span)
	for _, x := range arr {
		counts[x-minVal]++ // @ref: counting_sort.count
	}
	for i := 1; i < span; i++ {
		counts[i] += counts[i-1] // @ref: counting_sort.prefix_sum
	}
	out := make([]int, n)
	for i := n - 1; i >= 0; i-- {
		idx := arr[i] - minVal
		counts[idx]--
		out[counts[idx]] = arr[i]
	}
	for i, val := range out {
		v := val
		arr[i] = v
		swaps++
		emit("write", "counting_sort.write", []int{i}, &v) // @ref: counting_sort.write
		emit("lock", "counting_sort.write", []int{i}, nil)
	}
	emit("done", "counting_sort.done", []int{}, nil)
	return arr, 0, swaps
}

func CountingSortBench(arr []int) {
	n := len(arr)
	if n <= 1 {
		return
	}
	minVal, maxVal := arr[0], arr[0]
	for _, x := range arr[1:] {
		if x < minVal {
			minVal = x
		}
		if x > maxVal {
			maxVal = x
		}
	}
	span := maxVal - minVal + 1
	if span > 2_000_000 || span <= 0 {
		panic("counting_sort range exceeds 2,000,000")
	}
	counts := make([]int, span)
	for _, x := range arr {
		counts[x-minVal]++
	}
	pos := 0
	for offset, cnt := range counts {
		val := minVal + offset
		for k := 0; k < cnt; k++ {
			arr[pos] = val
			pos++
		}
	}
}
// @algo:end counting_sort

// @algo:start radix_sort
func RadixSortTrace(values []int, emit TraceEmitter) ([]int, int, int) {
	arr := append([]int(nil), values...)
	n := len(arr)
	swaps := 0
	emit("init", "radix_sort.init", []int{}, nil) // @ref: radix_sort.init
	if n <= 1 {
		emit("done", "radix_sort.done", []int{}, nil) // @ref: radix_sort.done
		return arr, 0, 0
	}
	minVal := arr[0]
	for _, x := range arr[1:] {
		if x < minVal {
			minVal = x
		}
	}
	shifted := make([]uint64, n)
	var maxVal uint64
	for i, x := range arr {
		u := uint64(x - minVal)
		shifted[i] = u
		if u > maxVal {
			maxVal = u
		}
	}
	out := make([]uint64, n)
	for shift := uint(0); (maxVal >> shift) > 0; shift += 8 {
		var buckets [256]int
		for _, v := range shifted {
			buckets[(v>>shift)&0xFF]++ // @ref: radix_sort.pass.bucket
		}
		for i := 1; i < 256; i++ {
			buckets[i] += buckets[i-1] // @ref: radix_sort.pass.prefix
		}
		for i := n - 1; i >= 0; i-- {
			b := (shifted[i] >> shift) & 0xFF
			buckets[b]--
			out[buckets[b]] = shifted[i]
		}
		copy(shifted, out)
		for i, v := range shifted {
			val := int(v) + minVal
			arr[i] = val
			swaps++
			emit("write", "radix_sort.pass.write", []int{i}, &val) // @ref: radix_sort.pass.write
		}
	}
	emit("done", "radix_sort.done", []int{}, nil)
	return arr, 0, swaps
}

func RadixSortBench(arr []int) {
	n := len(arr)
	if n <= 1 {
		return
	}
	minVal := arr[0]
	for _, x := range arr[1:] {
		if x < minVal {
			minVal = x
		}
	}
	shifted := make([]uint64, n)
	var maxVal uint64
	for i, x := range arr {
		u := uint64(x - minVal)
		shifted[i] = u
		if u > maxVal {
			maxVal = u
		}
	}
	out := make([]uint64, n)
	for shift := uint(0); (maxVal >> shift) > 0; shift += 8 {
		var buckets [256]int
		for _, v := range shifted {
			buckets[(v>>shift)&0xFF]++
		}
		for i := 1; i < 256; i++ {
			buckets[i] += buckets[i-1]
		}
		for i := n - 1; i >= 0; i-- {
			b := (shifted[i] >> shift) & 0xFF
			buckets[b]--
			out[buckets[b]] = shifted[i]
		}
		shifted, out = out, shifted
	}
	for i, v := range shifted {
		arr[i] = int(v) + minVal
	}
}
// @algo:end radix_sort

// @algo:start binary_search
func BinarySearchTrace(values []int, target int, emit TraceEmitter) ([]int, int, int) {
	n := len(values)
	comparisons := 0
	emit("init", "binary_search.init", []int{}, nil) // @ref: binary_search.init
	if n == 0 {
		emit("not_found", "binary_search.not_found", []int{}, nil) // @ref: binary_search.not_found
		emit("done", "binary_search.done", []int{}, nil)           // @ref: binary_search.done
		return []int{-1}, comparisons, 0
	}
	lo, hi := -1, n
	for hi-lo > 1 {
		mid := lo + ((hi - lo) >> 1)
		emit("range", "binary_search.loop.range", []int{lo + 1, hi - 1}, nil) // @ref: binary_search.loop.range
		comparisons++
		emit("compare", "binary_search.loop.compare", []int{mid}, nil) // @ref: binary_search.loop.compare
		if values[mid] >= target {
			hi = mid // @ref: binary_search.loop.left
		} else {
			lo = mid // @ref: binary_search.loop.right
		}
	}
	if hi < n {
		comparisons++
		emit("compare", "binary_search.check", []int{hi}, nil) // @ref: binary_search.check
		if values[hi] == target {
			emit("found", "binary_search.found", []int{hi}, nil) // @ref: binary_search.found
			emit("done", "binary_search.done", []int{}, nil)
			return []int{hi}, comparisons, 0
		}
	}
	emit("not_found", "binary_search.not_found", []int{}, nil)
	emit("done", "binary_search.done", []int{}, nil)
	return []int{-1}, comparisons, 0
}

func BinarySearchBench(arr []int, target int) int {
	lo, hi := -1, len(arr)
	for hi-lo > 1 {
		mid := lo + ((hi - lo) >> 1)
		if arr[mid] >= target {
			hi = mid
		} else {
			lo = mid
		}
	}
	if hi < len(arr) && arr[hi] == target {
		return hi
	}
	return -1
}
// @algo:end binary_search

// @algo:start ternary_search
func TernarySearchTrace(values []int, target int, emit TraceEmitter) ([]int, int, int) {
	n := len(values)
	comparisons := 0
	emit("init", "ternary_search.init", []int{}, nil) // @ref: ternary_search.init
	lo, hi, ans := 0, n-1, -1
	for lo <= hi {
		emit("range", "ternary_search.loop.range", []int{lo, hi}, nil) // @ref: ternary_search.loop.range
		third := (hi - lo) / 3
		m1 := lo + third
		m2 := hi - third
		comparisons++
		emit("compare", "ternary_search.loop.compare_left", []int{m1}, nil) // @ref: ternary_search.loop.compare_left
		if target <= values[m1] {
			if values[m1] == target {
				ans = m1
			}
			hi = m1 - 1 // @ref: ternary_search.loop.narrow_left
		} else {
			comparisons++
			emit("compare", "ternary_search.loop.compare_right", []int{m2}, nil) // @ref: ternary_search.loop.compare_right
			if target <= values[m2] {
				if values[m2] == target {
					ans = m2
				}
				lo = m1 + 1 // @ref: ternary_search.loop.narrow_mid
				hi = m2 - 1
			} else {
				lo = m2 + 1 // @ref: ternary_search.loop.narrow_right
			}
		}
	}
	if ans != -1 {
		emit("found", "ternary_search.found", []int{ans}, nil) // @ref: ternary_search.found
		emit("done", "ternary_search.done", []int{}, nil)       // @ref: ternary_search.done
		return []int{ans}, comparisons, 0
	}
	emit("not_found", "ternary_search.not_found", []int{}, nil) // @ref: ternary_search.not_found
	emit("done", "ternary_search.done", []int{}, nil)
	return []int{-1}, comparisons, 0
}

func TernarySearchBench(arr []int, target int) int {
	lo, hi, ans := 0, len(arr)-1, -1
	for lo <= hi {
		third := (hi - lo) / 3
		m1 := lo + third
		m2 := hi - third
		if target <= arr[m1] {
			if arr[m1] == target {
				ans = m1
			}
			hi = m1 - 1
		} else if target <= arr[m2] {
			if arr[m2] == target {
				ans = m2
			}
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
func LinearSearchTrace(values []int, target int, emit TraceEmitter) ([]int, int, int) {
	comparisons := 0
	emit("init", "linear_search.init", []int{}, nil) // @ref: linear_search.init
	for i, val := range values {
		comparisons++
		emit("compare", "linear_search.loop.compare", []int{i}, nil) // @ref: linear_search.loop.compare
		if val == target {
			emit("found", "linear_search.found", []int{i}, nil) // @ref: linear_search.found
			emit("done", "linear_search.done", []int{}, nil)  // @ref: linear_search.done
			return []int{i}, comparisons, 0
		}
	}
	emit("not_found", "linear_search.not_found", []int{}, nil) // @ref: linear_search.not_found
	emit("done", "linear_search.done", []int{}, nil)
	return []int{-1}, comparisons, 0
}

func LinearSearchBench(arr []int, target int) int {
	for i, val := range arr {
		if val == target {
			return i
		}
	}
	return -1
}
// @algo:end linear_search

var SortAlgorithms = map[string]SortPair{
	"quicksort":      {Trace: QuicksortTrace, Bench: QuicksortBench},
	"bubble_sort":    {Trace: BubbleSortTrace, Bench: BubbleSortBench},
	"merge_sort":     {Trace: MergeSortTrace, Bench: MergeSortBench},
	"insertion_sort": {Trace: InsertionSortTrace, Bench: InsertionSortBench},
	"counting_sort":  {Trace: CountingSortTrace, Bench: CountingSortBench},
	"radix_sort":     {Trace: RadixSortTrace, Bench: RadixSortBench},
}

var SearchAlgorithms = map[string]SearchPair{
	"binary_search":  {Trace: BinarySearchTrace, Bench: BinarySearchBench},
	"ternary_search": {Trace: TernarySearchTrace, Bench: TernarySearchBench},
	"linear_search":  {Trace: LinearSearchTrace, Bench: LinearSearchBench},
}
