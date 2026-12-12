// All Algorithmio sorting and searching implementations in Rust.

pub type TraceEmitter<'a> = &'a mut dyn FnMut(&str, &str, &[usize], Option<i64>);

// @algo:start quicksort
pub fn quicksort_trace(values: &[i64], emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut arr = values.to_vec();
    let n = arr.len();
    let mut comparisons = 0usize;
    let mut swaps = 0usize;
    emit("init", "quicksort.init", &[], None); // @ref: quicksort.init
    if n <= 1 {
        if n == 1 {
            emit("lock", "quicksort.base", &[0], None); // @ref: quicksort.base
        }
        emit("done", "quicksort.done", &[], None); // @ref: quicksort.done
        return (arr, comparisons, swaps);
    }

    fn partition(
        arr: &mut [i64],
        lo: usize,
        hi: usize,
        comparisons: &mut usize,
        swaps: &mut usize,
        emit: TraceEmitter<'_>,
    ) -> usize {
        let mid = (lo + hi) >> 1;
        let mut trio = [(arr[lo], lo), (arr[mid], mid), (arr[hi], hi)];
        trio.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.cmp(&b.1)));
        let median_idx = trio[1].1;
        if median_idx != hi {
            arr.swap(median_idx, hi);
            *swaps += 1;
            emit("swap", "quicksort.partition.pivot", &[median_idx, hi], None);
        }
        emit("pivot", "quicksort.partition.pivot", &[hi], None); // @ref: quicksort.partition.pivot
        let pivot = arr[hi];
        let mut i = lo;
        for j in lo..hi {
            *comparisons += 1;
            emit("compare", "quicksort.partition.compare", &[j, hi], None); // @ref: quicksort.partition.compare
            if arr[j] < pivot {
                if i != j {
                    arr.swap(i, j);
                    *swaps += 1;
                    emit("swap", "quicksort.partition.swap", &[i, j], None); // @ref: quicksort.partition.swap
                }
                i += 1;
            }
        }
        if i != hi {
            arr.swap(i, hi);
            *swaps += 1;
            emit("swap", "quicksort.partition.place_pivot", &[i, hi], None); // @ref: quicksort.partition.place_pivot
        }
        emit("lock", "quicksort.partition.lock", &[i], None); // @ref: quicksort.partition.lock
        i
    }

    fn sort_range(
        arr: &mut [i64],
        mut lo: usize,
        mut hi: usize,
        comparisons: &mut usize,
        swaps: &mut usize,
        emit: TraceEmitter<'_>,
    ) {
        while lo < hi {
            let p = partition(arr, lo, hi, comparisons, swaps, emit);
            if p - lo < hi - p {
                if p > 0 {
                    sort_range(arr, lo, p - 1, comparisons, swaps, emit);
                }
                lo = p + 1;
            } else {
                sort_range(arr, p + 1, hi, comparisons, swaps, emit);
                if p == 0 {
                    return;
                }
                hi = p - 1;
            }
        }
        if lo == hi {
            emit("lock", "quicksort.base", &[lo], None);
        }
    }

    sort_range(&mut arr, 0, n - 1, &mut comparisons, &mut swaps, emit);
    emit("done", "quicksort.done", &[], None);
    (arr, comparisons, swaps)
}

pub fn quicksort_bench(arr: &mut [i64]) {
    if arr.len() <= 1 {
        return;
    }
    let mut stack: Vec<(usize, usize)> = Vec::with_capacity(64);
    stack.push((0, arr.len() - 1));
    while let Some((mut lo, mut hi)) = stack.pop() {
        while lo < hi {
            let mid = (lo + hi) >> 1;
            let (a, b, c) = (arr[lo], arr[mid], arr[hi]);
            let median_idx = if (a <= b && b <= c) || (c <= b && b <= a) {
                mid
            } else if (b <= a && a <= c) || (c <= a && a <= b) {
                lo
            } else {
                hi
            };
            if median_idx != hi {
                arr.swap(median_idx, hi);
            }
            let pivot = arr[hi];
            let mut i = lo;
            for j in lo..hi {
                if arr[j] < pivot {
                    if i != j {
                        arr.swap(i, j);
                    }
                    i += 1;
                }
            }
            if i != hi {
                arr.swap(i, hi);
            }
            if i - lo < hi - i {
                if lo + 1 < i {
                    stack.push((lo, i - 1));
                }
                lo = i + 1;
            } else {
                if i + 1 < hi {
                    stack.push((i + 1, hi));
                }
                if i == 0 {
                    break;
                }
                hi = i - 1;
            }
        }
    }
}
// @algo:end quicksort

// @algo:start bubble_sort
pub fn bubble_sort_trace(values: &[i64], emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut arr = values.to_vec();
    let n = arr.len();
    let mut comparisons = 0usize;
    let mut swaps = 0usize;
    emit("init", "bubble_sort.init", &[], None); // @ref: bubble_sort.init
    for end in (1..n).rev() {
        let mut swapped = false;
        for j in 0..end {
            comparisons += 1;
            if arr[j] > arr[j + 1] { // @ref: bubble_sort.loop.compare
                arr.swap(j, j + 1);
                swaps += 1;
                swapped = true;
                emit("swap", "bubble_sort.loop.swap", &[j, j + 1], None); // @ref: bubble_sort.loop.swap
            } else {
                emit("compare", "bubble_sort.loop.compare", &[j, j + 1], None);
            }
        }
        emit("lock", "bubble_sort.loop.lock", &[end], None); // @ref: bubble_sort.loop.lock
        if !swapped {
            break;
        }
    }
    emit("done", "bubble_sort.done", &[], None); // @ref: bubble_sort.done
    (arr, comparisons, swaps)
}

pub fn bubble_sort_bench(arr: &mut [i64]) {
    let n = arr.len();
    for end in (1..n).rev() {
        let mut swapped = false;
        for j in 0..end {
            if arr[j] > arr[j + 1] {
                arr.swap(j, j + 1);
                swapped = true;
            }
        }
        if !swapped {
            break;
        }
    }
}
// @algo:end bubble_sort

// @algo:start merge_sort
pub fn merge_sort_trace(values: &[i64], emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut arr = values.to_vec();
    let n = arr.len();
    let mut comparisons = 0usize;
    let mut swaps = 0usize;
    emit("init", "merge_sort.init", &[], None); // @ref: merge_sort.init

    fn sort_range(
        arr: &mut [i64],
        lo: usize,
        hi: usize,
        comparisons: &mut usize,
        swaps: &mut usize,
        emit: TraceEmitter<'_>,
    ) {
        if lo >= hi {
            return;
        }
        let mid = lo + ((hi - lo) >> 1);
        sort_range(arr, lo, mid, comparisons, swaps, emit);
        sort_range(arr, mid + 1, hi, comparisons, swaps, emit);
        emit("range", "merge_sort.merge.start", &[lo, hi], None); // @ref: merge_sort.merge.start
        let left = arr[lo..=mid].to_vec();
        let right = arr[mid + 1..=hi].to_vec();
        let (mut i, mut j, mut k) = (0usize, 0usize, lo);
        while i < left.len() && j < right.len() {
            *comparisons += 1;
            emit("compare", "merge_sort.merge.compare", &[lo + i, mid + 1 + j], None); // @ref: merge_sort.merge.compare
            if left[i] <= right[j] {
                let v = left[i];
                arr[k] = v;
                *swaps += 1;
                emit("write", "merge_sort.merge.write", &[k], Some(v)); // @ref: merge_sort.merge.write
                i += 1;
            } else {
                let v = right[j];
                arr[k] = v;
                *swaps += 1;
                emit("write", "merge_sort.merge.write", &[k], Some(v));
                j += 1;
            }
            k += 1;
        }
        while i < left.len() {
            let v = left[i];
            arr[k] = v;
            *swaps += 1;
            emit("write", "merge_sort.merge.copy_rest", &[k], Some(v)); // @ref: merge_sort.merge.copy_rest
            i += 1;
            k += 1;
        }
        while j < right.len() {
            let v = right[j];
            arr[k] = v;
            *swaps += 1;
            emit("write", "merge_sort.merge.copy_rest", &[k], Some(v));
            j += 1;
            k += 1;
        }
    }

    if n > 0 {
        sort_range(&mut arr, 0, n - 1, &mut comparisons, &mut swaps, emit);
    }
    emit("done", "merge_sort.done", &[], None); // @ref: merge_sort.done
    (arr, comparisons, swaps)
}

pub fn merge_sort_bench(arr: &mut [i64]) {
    let n = arr.len();
    if n <= 1 {
        return;
    }
    let mut tmp = vec![0i64; n];
    fn sort_range(arr: &mut [i64], tmp: &mut [i64], lo: usize, hi: usize) {
        if lo >= hi {
            return;
        }
        let mid = lo + ((hi - lo) >> 1);
        sort_range(arr, tmp, lo, mid);
        sort_range(arr, tmp, mid + 1, hi);
        if arr[mid] <= arr[mid + 1] {
            return;
        }
        tmp[lo..=hi].copy_from_slice(&arr[lo..=hi]);
        let (mut i, mut j, mut k) = (lo, mid + 1, lo);
        while i <= mid && j <= hi {
            if tmp[i] <= tmp[j] {
                arr[k] = tmp[i];
                i += 1;
            } else {
                arr[k] = tmp[j];
                j += 1;
            }
            k += 1;
        }
        while i <= mid {
            arr[k] = tmp[i];
            i += 1;
            k += 1;
        }
    }
    sort_range(arr, &mut tmp, 0, n - 1);
}
// @algo:end merge_sort

// @algo:start insertion_sort
pub fn insertion_sort_trace(values: &[i64], emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut arr = values.to_vec();
    let n = arr.len();
    let mut comparisons = 0usize;
    let mut swaps = 0usize;
    emit("init", "insertion_sort.init", &[], None); // @ref: insertion_sort.init
    if n > 0 {
        emit("lock", "insertion_sort.loop.outer", &[0], None); // @ref: insertion_sort.loop.outer
    }
    for i in 1..n {
        let key = arr[i];
        let mut j = i as isize - 1;
        emit("pivot", "insertion_sort.loop.key", &[i], None); // @ref: insertion_sort.loop.key
        while j >= 0 {
            let ju = j as usize;
            comparisons += 1;
            emit("compare", "insertion_sort.loop.compare", &[ju, ju + 1], None); // @ref: insertion_sort.loop.compare
            if arr[ju] > key {
                let v = arr[ju];
                arr[ju + 1] = v;
                swaps += 1;
                emit("write", "insertion_sort.loop.shift", &[ju + 1], Some(v)); // @ref: insertion_sort.loop.shift
                j -= 1;
            } else {
                break;
            }
        }
        let pos = (j + 1) as usize;
        arr[pos] = key;
        if pos != i {
            swaps += 1;
            emit("write", "insertion_sort.loop.insert", &[pos], Some(key)); // @ref: insertion_sort.loop.insert
        }
        emit("lock", "insertion_sort.loop.lock", &[i], None); // @ref: insertion_sort.loop.lock
    }
    emit("done", "insertion_sort.done", &[], None); // @ref: insertion_sort.done
    (arr, comparisons, swaps)
}

pub fn insertion_sort_bench(arr: &mut [i64]) {
    for i in 1..arr.len() {
        let key = arr[i];
        let mut j = i;
        while j > 0 && arr[j - 1] > key {
            arr[j] = arr[j - 1];
            j -= 1;
        }
        arr[j] = key;
    }
}
// @algo:end insertion_sort

// @algo:start counting_sort
pub fn counting_sort_trace(values: &[i64], emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut arr = values.to_vec();
    let n = arr.len();
    let mut swaps = 0usize;
    emit("init", "counting_sort.init", &[], None); // @ref: counting_sort.init
    if n <= 1 {
        emit("done", "counting_sort.done", &[], None); // @ref: counting_sort.done
        return (arr, 0, 0);
    }
    let min_val = *arr.iter().min().unwrap();
    let max_val = *arr.iter().max().unwrap();
    let span_i128 = (max_val as i128) - (min_val as i128) + 1;
    if span_i128 > 2_000_000 || span_i128 <= 0 {
        panic!("counting_sort range exceeds 2,000,000");
    }
    let span = span_i128 as usize;
    emit("range", "counting_sort.minmax", &[0, n - 1], None); // @ref: counting_sort.minmax
    let mut counts = vec![0usize; span];
    for &x in &arr {
        counts[(x - min_val) as usize] += 1; // @ref: counting_sort.count
    }
    for i in 1..span {
        counts[i] += counts[i - 1]; // @ref: counting_sort.prefix_sum
    }
    let mut out = vec![0i64; n];
    for &x in arr.iter().rev() {
        let idx = (x - min_val) as usize;
        counts[idx] -= 1;
        out[counts[idx]] = x;
    }
    for (i, &val) in out.iter().enumerate() {
        arr[i] = val;
        swaps += 1;
        emit("write", "counting_sort.write", &[i], Some(val)); // @ref: counting_sort.write
        emit("lock", "counting_sort.write", &[i], None);
    }
    emit("done", "counting_sort.done", &[], None);
    (arr, 0, swaps)
}

pub fn counting_sort_bench(arr: &mut [i64]) {
    if arr.len() <= 1 {
        return;
    }
    let mut min_val = arr[0];
    let mut max_val = arr[0];
    for &x in &arr[1..] {
        if x < min_val {
            min_val = x;
        }
        if x > max_val {
            max_val = x;
        }
    }
    let span_i128 = (max_val as i128) - (min_val as i128) + 1;
    if span_i128 > 2_000_000 || span_i128 <= 0 {
        panic!("counting_sort range exceeds 2,000,000");
    }
    let span = span_i128 as usize;
    let mut counts = vec![0usize; span];
    for &x in arr.iter() {
        counts[(x - min_val) as usize] += 1;
    }
    let mut pos = 0usize;
    for (offset, &cnt) in counts.iter().enumerate() {
        let val = min_val + offset as i64;
        for _ in 0..cnt {
            arr[pos] = val;
            pos += 1;
        }
    }
}
// @algo:end counting_sort

// @algo:start radix_sort
pub fn radix_sort_trace(values: &[i64], emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut arr = values.to_vec();
    let n = arr.len();
    let mut swaps = 0usize;
    emit("init", "radix_sort.init", &[], None); // @ref: radix_sort.init
    if n <= 1 {
        emit("done", "radix_sort.done", &[], None); // @ref: radix_sort.done
        return (arr, 0, 0);
    }
    let min_val = *arr.iter().min().unwrap();
    let mut shifted: Vec<u64> = arr.iter().map(|&x| (x as u64).wrapping_sub(min_val as u64)).collect();
    let max_val = *shifted.iter().max().unwrap();
    let mut out = vec![0u64; n];
    let mut shift = 0u32;
    while shift < 64 && (max_val >> shift) > 0 {
        let mut buckets = [0usize; 256];
        for &v in &shifted {
            buckets[((v >> shift) & 0xFF) as usize] += 1; // @ref: radix_sort.pass.bucket
        }
        for i in 1..256 {
            buckets[i] += buckets[i - 1]; // @ref: radix_sort.pass.prefix
        }
        for &v in shifted.iter().rev() {
            let b = ((v >> shift) & 0xFF) as usize;
            buckets[b] -= 1;
            out[buckets[b]] = v;
        }
        shifted.copy_from_slice(&out);
        for (i, &v) in shifted.iter().enumerate() {
            let val = (v.wrapping_add(min_val as u64)) as i64;
            arr[i] = val;
            swaps += 1;
            emit("write", "radix_sort.pass.write", &[i], Some(val)); // @ref: radix_sort.pass.write
        }
        shift += 8;
    }
    emit("done", "radix_sort.done", &[], None);
    (arr, 0, swaps)
}

pub fn radix_sort_bench(arr: &mut [i64]) {
    let n = arr.len();
    if n <= 1 {
        return;
    }
    let mut min_val = arr[0];
    for &x in &arr[1..] {
        if x < min_val {
            min_val = x;
        }
    }
    let mut shifted: Vec<u64> = arr.iter().map(|&x| (x as u64).wrapping_sub(min_val as u64)).collect();
    let max_val = *shifted.iter().max().unwrap();
    let mut out = vec![0u64; n];
    let mut shift = 0u32;
    while shift < 64 && (max_val >> shift) > 0 {
        let mut buckets = [0usize; 256];
        for &v in &shifted {
            buckets[((v >> shift) & 0xFF) as usize] += 1;
        }
        for i in 1..256 {
            buckets[i] += buckets[i - 1];
        }
        for &v in shifted.iter().rev() {
            let b = ((v >> shift) & 0xFF) as usize;
            buckets[b] -= 1;
            out[buckets[b]] = v;
        }
        std::mem::swap(&mut shifted, &mut out);
        shift += 8;
    }
    for (i, &v) in shifted.iter().enumerate() {
        arr[i] = (v.wrapping_add(min_val as u64)) as i64;
    }
}
// @algo:end radix_sort

// @algo:start binary_search
pub fn binary_search_trace(values: &[i64], target: i64, emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let n = values.len();
    let mut comparisons = 0usize;
    emit("init", "binary_search.init", &[], None); // @ref: binary_search.init
    if n == 0 {
        emit("not_found", "binary_search.not_found", &[], None); // @ref: binary_search.not_found
        emit("done", "binary_search.done", &[], None); // @ref: binary_search.done
        return (vec![-1], comparisons, 0);
    }
    let mut lo: isize = -1;
    let mut hi: isize = n as isize;
    while hi - lo > 1 {
        let mid = lo + ((hi - lo) >> 1);
        emit("range", "binary_search.loop.range", &[(lo + 1) as usize, (hi - 1) as usize], None); // @ref: binary_search.loop.range
        comparisons += 1;
        emit("compare", "binary_search.loop.compare", &[mid as usize], None); // @ref: binary_search.loop.compare
        if values[mid as usize] >= target {
            hi = mid; // @ref: binary_search.loop.left
        } else {
            lo = mid; // @ref: binary_search.loop.right
        }
    }
    if (hi as usize) < n {
        let hu = hi as usize;
        comparisons += 1;
        emit("compare", "binary_search.check", &[hu], None); // @ref: binary_search.check
        if values[hu] == target {
            emit("found", "binary_search.found", &[hu], None); // @ref: binary_search.found
            emit("done", "binary_search.done", &[], None);
            return (vec![hu as i64], comparisons, 0);
        }
    }
    emit("not_found", "binary_search.not_found", &[], None);
    emit("done", "binary_search.done", &[], None);
    (vec![-1], comparisons, 0)
}

pub fn binary_search_bench(arr: &[i64], target: i64) -> isize {
    let mut lo: isize = -1;
    let mut hi: isize = arr.len() as isize;
    while hi - lo > 1 {
        let mid = lo + ((hi - lo) >> 1);
        if arr[mid as usize] >= target {
            hi = mid;
        } else {
            lo = mid;
        }
    }
    let hu = hi as usize;
    if hu < arr.len() && arr[hu] == target {
        return hi;
    }
    -1
}
// @algo:end binary_search

// @algo:start ternary_search
pub fn ternary_search_trace(values: &[i64], target: i64, emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let n = values.len();
    let mut comparisons = 0usize;
    emit("init", "ternary_search.init", &[], None); // @ref: ternary_search.init
    let mut lo: isize = 0;
    let mut hi: isize = n as isize - 1;
    let mut ans: isize = -1;
    while lo <= hi {
        emit("range", "ternary_search.loop.range", &[lo as usize, hi as usize], None); // @ref: ternary_search.loop.range
        let third = (hi - lo) / 3;
        let m1 = lo + third;
        let m2 = hi - third;
        comparisons += 1;
        emit("compare", "ternary_search.loop.compare_left", &[m1 as usize], None); // @ref: ternary_search.loop.compare_left
        if target <= values[m1 as usize] {
            if values[m1 as usize] == target {
                ans = m1;
            }
            hi = m1 - 1; // @ref: ternary_search.loop.narrow_left
        } else {
            comparisons += 1;
            emit("compare", "ternary_search.loop.compare_right", &[m2 as usize], None); // @ref: ternary_search.loop.compare_right
            if target <= values[m2 as usize] {
                if values[m2 as usize] == target {
                    ans = m2;
                }
                lo = m1 + 1; // @ref: ternary_search.loop.narrow_mid
                hi = m2 - 1;
            } else {
                lo = m2 + 1; // @ref: ternary_search.loop.narrow_right
            }
        }
    }
    if ans != -1 {
        emit("found", "ternary_search.found", &[ans as usize], None); // @ref: ternary_search.found
        emit("done", "ternary_search.done", &[], None); // @ref: ternary_search.done
        return (vec![ans as i64], comparisons, 0);
    }
    emit("not_found", "ternary_search.not_found", &[], None); // @ref: ternary_search.not_found
    emit("done", "ternary_search.done", &[], None);
    (vec![-1], comparisons, 0)
}

pub fn ternary_search_bench(arr: &[i64], target: i64) -> isize {
    let mut lo: isize = 0;
    let mut hi: isize = arr.len() as isize - 1;
    let mut ans: isize = -1;
    while lo <= hi {
        let third = (hi - lo) / 3;
        let m1 = lo + third;
        let m2 = hi - third;
        if target <= arr[m1 as usize] {
            if arr[m1 as usize] == target {
                ans = m1;
            }
            hi = m1 - 1;
        } else if target <= arr[m2 as usize] {
            if arr[m2 as usize] == target {
                ans = m2;
            }
            lo = m1 + 1;
            hi = m2 - 1;
        } else {
            lo = m2 + 1;
        }
    }
    ans
}
// @algo:end ternary_search

// @algo:start linear_search
pub fn linear_search_trace(values: &[i64], target: i64, emit: TraceEmitter<'_>) -> (Vec<i64>, usize, usize) {
    let mut comparisons = 0usize;
    emit("init", "linear_search.init", &[], None); // @ref: linear_search.init
    for (i, &val) in values.iter().enumerate() {
        comparisons += 1;
        emit("compare", "linear_search.loop.compare", &[i], None); // @ref: linear_search.loop.compare
        if val == target {
            emit("found", "linear_search.found", &[i], None); // @ref: linear_search.found
            emit("done", "linear_search.done", &[], None); // @ref: linear_search.done
            return (vec![i as i64], comparisons, 0);
        }
    }
    emit("not_found", "linear_search.not_found", &[], None); // @ref: linear_search.not_found
    emit("done", "linear_search.done", &[], None);
    (vec![-1], comparisons, 0)
}

pub fn linear_search_bench(arr: &[i64], target: i64) -> isize {
    for (i, &val) in arr.iter().enumerate() {
        if val == target {
            return i as isize;
        }
    }
    -1
}
// @algo:end linear_search
