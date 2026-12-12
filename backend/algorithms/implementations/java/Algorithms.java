// All Algorithmio sorting and searching implementations in Java.
import java.util.Arrays;

public final class Algorithms {
    private Algorithms() {}

    @FunctionalInterface
    public interface TraceEmitter {
        void emit(String op, String codeRef, int[] indices, Long value);
    }

    public static final class TraceOutput {
        public final long[] result;
        public final long comparisons;
        public final long swaps;

        public TraceOutput(long[] result, long comparisons, long swaps) {
            this.result = result;
            this.comparisons = comparisons;
            this.swaps = swaps;
        }
    }

    // @algo:start quicksort
    public static TraceOutput quicksortTrace(long[] values, TraceEmitter emit) {
        long[] arr = Arrays.copyOf(values, values.length);
        int n = arr.length;
        long[] stats = new long[2]; // [comparisons, swaps]
        emit.emit("init", "quicksort.init", new int[] {}, null); // @ref: quicksort.init
        if (n <= 1) {
            if (n == 1) {
                emit.emit("lock", "quicksort.base", new int[] {0}, null); // @ref: quicksort.base
            }
            emit.emit("done", "quicksort.done", new int[] {}, null); // @ref: quicksort.done
            return new TraceOutput(arr, 0, 0);
        }
        quicksortRange(arr, 0, n - 1, stats, emit);
        emit.emit("done", "quicksort.done", new int[] {}, null);
        return new TraceOutput(arr, stats[0], stats[1]);
    }

    private static void quicksortRange(long[] arr, int lo, int hi, long[] stats, TraceEmitter emit) {
        while (lo < hi) {
            int p = quicksortPartition(arr, lo, hi, stats, emit);
            if (p - lo < hi - p) {
                quicksortRange(arr, lo, p - 1, stats, emit);
                lo = p + 1;
            } else {
                quicksortRange(arr, p + 1, hi, stats, emit);
                hi = p - 1;
            }
        }
        if (lo == hi) {
            emit.emit("lock", "quicksort.base", new int[] {lo}, null);
        }
    }

    private static int quicksortPartition(long[] arr, int lo, int hi, long[] stats, TraceEmitter emit) {
        int mid = (lo + hi) >>> 1;
        long[] v = new long[] {arr[lo], arr[mid], arr[hi]};
        int[] idx = new int[] {lo, mid, hi};
        for (int p = 0; p < 2; p++) {
            for (int q = p + 1; q < 3; q++) {
                if (v[q] < v[p] || (v[q] == v[p] && idx[q] < idx[p])) {
                    long tv = v[p]; v[p] = v[q]; v[q] = tv;
                    int ti = idx[p]; idx[p] = idx[q]; idx[q] = ti;
                }
            }
        }
        int medianIdx = idx[1];
        if (medianIdx != hi) {
            long tmp = arr[medianIdx];
            arr[medianIdx] = arr[hi];
            arr[hi] = tmp;
            stats[1]++;
            emit.emit("swap", "quicksort.partition.pivot", new int[] {medianIdx, hi}, null);
        }
        emit.emit("pivot", "quicksort.partition.pivot", new int[] {hi}, null); // @ref: quicksort.partition.pivot
        long pivot = arr[hi];
        int i = lo;
        for (int j = lo; j < hi; j++) {
            stats[0]++;
            emit.emit("compare", "quicksort.partition.compare", new int[] {j, hi}, null); // @ref: quicksort.partition.compare
            if (arr[j] < pivot) {
                if (i != j) {
                    long tmp = arr[i];
                    arr[i] = arr[j];
                    arr[j] = tmp;
                    stats[1]++;
                    emit.emit("swap", "quicksort.partition.swap", new int[] {i, j}, null); // @ref: quicksort.partition.swap
                }
                i++;
            }
        }
        if (i != hi) {
            long tmp = arr[i];
            arr[i] = arr[hi];
            arr[hi] = tmp;
            stats[1]++;
            emit.emit("swap", "quicksort.partition.place_pivot", new int[] {i, hi}, null); // @ref: quicksort.partition.place_pivot
        }
        emit.emit("lock", "quicksort.partition.lock", new int[] {i}, null); // @ref: quicksort.partition.lock
        return i;
    }

    public static void quicksortBench(long[] arr) {
        if (arr.length <= 1) return;
        int[] stackLo = new int[64];
        int[] stackHi = new int[64];
        int sp = 0;
        stackLo[sp] = 0;
        stackHi[sp] = arr.length - 1;
        sp++;
        while (sp > 0) {
            sp--;
            int lo = stackLo[sp];
            int hi = stackHi[sp];
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                long a = arr[lo], b = arr[mid], c = arr[hi];
                int medianIdx = hi;
                if ((a <= b && b <= c) || (c <= b && b <= a)) medianIdx = mid;
                else if ((b <= a && a <= c) || (c <= a && a <= b)) medianIdx = lo;
                if (medianIdx != hi) {
                    long tmp = arr[medianIdx];
                    arr[medianIdx] = arr[hi];
                    arr[hi] = tmp;
                }
                long pivot = arr[hi];
                int i = lo;
                for (int j = lo; j < hi; j++) {
                    if (arr[j] < pivot) {
                        if (i != j) {
                            long tmp = arr[i];
                            arr[i] = arr[j];
                            arr[j] = tmp;
                        }
                        i++;
                    }
                }
                if (i != hi) {
                    long tmp = arr[i];
                    arr[i] = arr[hi];
                    arr[hi] = tmp;
                }
                if (i - lo < hi - i) {
                    if (lo < i - 1) {
                        stackLo[sp] = lo;
                        stackHi[sp] = i - 1;
                        sp++;
                    }
                    lo = i + 1;
                } else {
                    if (i + 1 < hi) {
                        stackLo[sp] = i + 1;
                        stackHi[sp] = hi;
                        sp++;
                    }
                    hi = i - 1;
                }
            }
        }
    }
    // @algo:end quicksort

    // @algo:start bubble_sort
    public static TraceOutput bubbleSortTrace(long[] values, TraceEmitter emit) {
        long[] arr = Arrays.copyOf(values, values.length);
        int n = arr.length;
        long comparisons = 0;
        long swaps = 0;
        emit.emit("init", "bubble_sort.init", new int[] {}, null); // @ref: bubble_sort.init
        for (int end = n - 1; end > 0; end--) {
            boolean swapped = false;
            for (int j = 0; j < end; j++) {
                comparisons++;
                if (arr[j] > arr[j + 1]) { // @ref: bubble_sort.loop.compare
                    long tmp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = tmp;
                    swaps++;
                    swapped = true;
                    emit.emit("swap", "bubble_sort.loop.swap", new int[] {j, j + 1}, null); // @ref: bubble_sort.loop.swap
                } else {
                    emit.emit("compare", "bubble_sort.loop.compare", new int[] {j, j + 1}, null);
                }
            }
            emit.emit("lock", "bubble_sort.loop.lock", new int[] {end}, null); // @ref: bubble_sort.loop.lock
            if (!swapped) break;
        }
        emit.emit("done", "bubble_sort.done", new int[] {}, null); // @ref: bubble_sort.done
        return new TraceOutput(arr, comparisons, swaps);
    }

    public static void bubbleSortBench(long[] arr) {
        int n = arr.length;
        for (int end = n - 1; end > 0; end--) {
            boolean swapped = false;
            for (int j = 0; j < end; j++) {
                if (arr[j] > arr[j + 1]) {
                    long tmp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = tmp;
                    swapped = true;
                }
            }
            if (!swapped) break;
        }
    }
    // @algo:end bubble_sort

    // @algo:start merge_sort
    public static TraceOutput mergeSortTrace(long[] values, TraceEmitter emit) {
        long[] arr = Arrays.copyOf(values, values.length);
        long[] stats = new long[2];
        emit.emit("init", "merge_sort.init", new int[] {}, null); // @ref: merge_sort.init
        if (arr.length > 0) {
            mergeSortTraceRange(arr, 0, arr.length - 1, stats, emit);
        }
        emit.emit("done", "merge_sort.done", new int[] {}, null); // @ref: merge_sort.done
        return new TraceOutput(arr, stats[0], stats[1]);
    }

    private static void mergeSortTraceRange(long[] arr, int lo, int hi, long[] stats, TraceEmitter emit) {
        if (lo >= hi) return;
        int mid = lo + ((hi - lo) >>> 1);
        mergeSortTraceRange(arr, lo, mid, stats, emit);
        mergeSortTraceRange(arr, mid + 1, hi, stats, emit);
        emit.emit("range", "merge_sort.merge.start", new int[] {lo, hi}, null); // @ref: merge_sort.merge.start
        long[] left = Arrays.copyOfRange(arr, lo, mid + 1);
        long[] right = Arrays.copyOfRange(arr, mid + 1, hi + 1);
        int i = 0, j = 0, k = lo;
        while (i < left.length && j < right.length) {
            stats[0]++;
            emit.emit("compare", "merge_sort.merge.compare", new int[] {lo + i, mid + 1 + j}, null); // @ref: merge_sort.merge.compare
            if (left[i] <= right[j]) {
                arr[k] = left[i];
                stats[1]++;
                emit.emit("write", "merge_sort.merge.write", new int[] {k}, left[i]); // @ref: merge_sort.merge.write
                i++;
            } else {
                arr[k] = right[j];
                stats[1]++;
                emit.emit("write", "merge_sort.merge.write", new int[] {k}, right[j]);
                j++;
            }
            k++;
        }
        while (i < left.length) {
            arr[k] = left[i];
            stats[1]++;
            emit.emit("write", "merge_sort.merge.copy_rest", new int[] {k}, left[i]); // @ref: merge_sort.merge.copy_rest
            i++;
            k++;
        }
        while (j < right.length) {
            arr[k] = right[j];
            stats[1]++;
            emit.emit("write", "merge_sort.merge.copy_rest", new int[] {k}, right[j]);
            j++;
            k++;
        }
    }

    public static void mergeSortBench(long[] arr) {
        if (arr.length <= 1) return;
        long[] tmp = new long[arr.length];
        mergeSortBenchRange(arr, tmp, 0, arr.length - 1);
    }

    private static void mergeSortBenchRange(long[] arr, long[] tmp, int lo, int hi) {
        if (lo >= hi) return;
        int mid = lo + ((hi - lo) >>> 1);
        mergeSortBenchRange(arr, tmp, lo, mid);
        mergeSortBenchRange(arr, tmp, mid + 1, hi);
        if (arr[mid] <= arr[mid + 1]) return;
        System.arraycopy(arr, lo, tmp, lo, hi - lo + 1);
        int i = lo, j = mid + 1, k = lo;
        while (i <= mid && j <= hi) {
            if (tmp[i] <= tmp[j]) arr[k++] = tmp[i++];
            else arr[k++] = tmp[j++];
        }
        while (i <= mid) arr[k++] = tmp[i++];
    }
    // @algo:end merge_sort

    // @algo:start insertion_sort
    public static TraceOutput insertionSortTrace(long[] values, TraceEmitter emit) {
        long[] arr = Arrays.copyOf(values, values.length);
        int n = arr.length;
        long comparisons = 0;
        long swaps = 0;
        emit.emit("init", "insertion_sort.init", new int[] {}, null); // @ref: insertion_sort.init
        if (n > 0) {
            emit.emit("lock", "insertion_sort.loop.outer", new int[] {0}, null); // @ref: insertion_sort.loop.outer
        }
        for (int i = 1; i < n; i++) {
            long key = arr[i];
            int j = i - 1;
            emit.emit("pivot", "insertion_sort.loop.key", new int[] {i}, null); // @ref: insertion_sort.loop.key
            while (j >= 0) {
                comparisons++;
                emit.emit("compare", "insertion_sort.loop.compare", new int[] {j, j + 1}, null); // @ref: insertion_sort.loop.compare
                if (arr[j] > key) {
                    arr[j + 1] = arr[j];
                    swaps++;
                    emit.emit("write", "insertion_sort.loop.shift", new int[] {j + 1}, arr[j]); // @ref: insertion_sort.loop.shift
                    j--;
                } else {
                    break;
                }
            }
            arr[j + 1] = key;
            if (j + 1 != i) {
                swaps++;
                emit.emit("write", "insertion_sort.loop.insert", new int[] {j + 1}, key); // @ref: insertion_sort.loop.insert
            }
            emit.emit("lock", "insertion_sort.loop.lock", new int[] {i}, null); // @ref: insertion_sort.loop.lock
        }
        emit.emit("done", "insertion_sort.done", new int[] {}, null); // @ref: insertion_sort.done
        return new TraceOutput(arr, comparisons, swaps);
    }

    public static void insertionSortBench(long[] arr) {
        for (int i = 1; i < arr.length; i++) {
            long key = arr[i];
            int j = i - 1;
            while (j >= 0 && arr[j] > key) {
                arr[j + 1] = arr[j];
                j--;
            }
            arr[j + 1] = key;
        }
    }
    // @algo:end insertion_sort

    // @algo:start counting_sort
    public static TraceOutput countingSortTrace(long[] values, TraceEmitter emit) {
        long[] arr = Arrays.copyOf(values, values.length);
        int n = arr.length;
        long swaps = 0;
        emit.emit("init", "counting_sort.init", new int[] {}, null); // @ref: counting_sort.init
        if (n <= 1) {
            emit.emit("done", "counting_sort.done", new int[] {}, null); // @ref: counting_sort.done
            return new TraceOutput(arr, 0, 0);
        }
        long minVal = arr[0], maxVal = arr[0];
        for (int i = 1; i < n; i++) {
            if (arr[i] < minVal) minVal = arr[i];
            if (arr[i] > maxVal) maxVal = arr[i];
        }
        long spanLong = maxVal - minVal + 1;
        if (spanLong > 2_000_000L || spanLong <= 0) {
            throw new IllegalArgumentException("counting_sort range exceeds 2,000,000");
        }
        int span = (int) spanLong;
        emit.emit("range", "counting_sort.minmax", new int[] {0, n - 1}, null); // @ref: counting_sort.minmax
        int[] counts = new int[span];
        for (long x : arr) {
            counts[(int) (x - minVal)]++; // @ref: counting_sort.count
        }
        for (int i = 1; i < span; i++) {
            counts[i] += counts[i - 1]; // @ref: counting_sort.prefix_sum
        }
        long[] out = new long[n];
        for (int i = n - 1; i >= 0; i--) {
            int idx = (int) (arr[i] - minVal);
            counts[idx]--;
            out[counts[idx]] = arr[i];
        }
        for (int i = 0; i < n; i++) {
            arr[i] = out[i];
            swaps++;
            emit.emit("write", "counting_sort.write", new int[] {i}, out[i]); // @ref: counting_sort.write
            emit.emit("lock", "counting_sort.write", new int[] {i}, null);
        }
        emit.emit("done", "counting_sort.done", new int[] {}, null);
        return new TraceOutput(arr, 0, swaps);
    }

    public static void countingSortBench(long[] arr) {
        int n = arr.length;
        if (n <= 1) return;
        long minVal = arr[0], maxVal = arr[0];
        for (int i = 1; i < n; i++) {
            if (arr[i] < minVal) minVal = arr[i];
            if (arr[i] > maxVal) maxVal = arr[i];
        }
        long spanLong = maxVal - minVal + 1;
        if (spanLong > 2_000_000L || spanLong <= 0) {
            throw new IllegalArgumentException("counting_sort range exceeds 2,000,000");
        }
        int span = (int) spanLong;
        int[] counts = new int[span];
        for (long x : arr) counts[(int) (x - minVal)]++;
        int pos = 0;
        for (int offset = 0; offset < span; offset++) {
            int cnt = counts[offset];
            long val = minVal + offset;
            for (int k = 0; k < cnt; k++) arr[pos++] = val;
        }
    }
    // @algo:end counting_sort

    // @algo:start radix_sort
    public static TraceOutput radixSortTrace(long[] values, TraceEmitter emit) {
        long[] arr = Arrays.copyOf(values, values.length);
        int n = arr.length;
        long swaps = 0;
        emit.emit("init", "radix_sort.init", new int[] {}, null); // @ref: radix_sort.init
        if (n <= 1) {
            emit.emit("done", "radix_sort.done", new int[] {}, null); // @ref: radix_sort.done
            return new TraceOutput(arr, 0, 0);
        }
        long minVal = arr[0];
        for (int i = 1; i < n; i++) {
            if (arr[i] < minVal) minVal = arr[i];
        }
        long[] shifted = new long[n];
        long maxVal = 0;
        for (int i = 0; i < n; i++) {
            long u = arr[i] - minVal;
            shifted[i] = u;
            if (Long.compareUnsigned(u, maxVal) > 0) maxVal = u;
        }
        long[] out = new long[n];
        for (int shift = 0; shift < 64 && (maxVal >>> shift) != 0; shift += 8) {
            int[] buckets = new int[256];
            for (long v : shifted) {
                buckets[(int) ((v >>> shift) & 0xFFL)]++; // @ref: radix_sort.pass.bucket
            }
            for (int i = 1; i < 256; i++) {
                buckets[i] += buckets[i - 1]; // @ref: radix_sort.pass.prefix
            }
            for (int i = n - 1; i >= 0; i--) {
                long v = shifted[i];
                int b = (int) ((v >>> shift) & 0xFFL);
                out[--buckets[b]] = v;
            }
            System.arraycopy(out, 0, shifted, 0, n);
            for (int i = 0; i < n; i++) {
                long val = shifted[i] + minVal;
                arr[i] = val;
                swaps++;
                emit.emit("write", "radix_sort.pass.write", new int[] {i}, val); // @ref: radix_sort.pass.write
            }
        }
        emit.emit("done", "radix_sort.done", new int[] {}, null);
        return new TraceOutput(arr, 0, swaps);
    }

    public static void radixSortBench(long[] arr) {
        int n = arr.length;
        if (n <= 1) return;
        long minVal = arr[0];
        for (int i = 1; i < n; i++) {
            if (arr[i] < minVal) minVal = arr[i];
        }
        long[] shifted = new long[n];
        long maxVal = 0;
        for (int i = 0; i < n; i++) {
            long u = arr[i] - minVal;
            shifted[i] = u;
            if (Long.compareUnsigned(u, maxVal) > 0) maxVal = u;
        }
        long[] out = new long[n];
        int[] buckets = new int[256];
        for (int shift = 0; shift < 64 && (maxVal >>> shift) != 0; shift += 8) {
            Arrays.fill(buckets, 0);
            for (long v : shifted) buckets[(int) ((v >>> shift) & 0xFFL)]++;
            for (int i = 1; i < 256; i++) buckets[i] += buckets[i - 1];
            for (int i = n - 1; i >= 0; i--) {
                long v = shifted[i];
                out[--buckets[(int) ((v >>> shift) & 0xFFL)]] = v;
            }
            long[] tmp = shifted;
            shifted = out;
            out = tmp;
        }
        for (int i = 0; i < n; i++) arr[i] = shifted[i] + minVal;
    }
    // @algo:end radix_sort

    // @algo:start binary_search
    public static TraceOutput binarySearchTrace(long[] values, long target, TraceEmitter emit) {
        int n = values.length;
        long comparisons = 0;
        emit.emit("init", "binary_search.init", new int[] {}, null); // @ref: binary_search.init
        if (n == 0) {
            emit.emit("not_found", "binary_search.not_found", new int[] {}, null); // @ref: binary_search.not_found
            emit.emit("done", "binary_search.done", new int[] {}, null); // @ref: binary_search.done
            return new TraceOutput(new long[] {-1}, comparisons, 0);
        }
        int lo = -1;
        int hi = n;
        while (hi - lo > 1) {
            int mid = lo + ((hi - lo) >> 1);
            emit.emit("range", "binary_search.loop.range", new int[] {lo + 1, hi - 1}, null); // @ref: binary_search.loop.range
            comparisons++;
            emit.emit("compare", "binary_search.loop.compare", new int[] {mid}, null); // @ref: binary_search.loop.compare
            if (values[mid] >= target) {
                hi = mid; // @ref: binary_search.loop.left
            } else {
                lo = mid; // @ref: binary_search.loop.right
            }
        }
        if (hi < n) {
            comparisons++;
            emit.emit("compare", "binary_search.check", new int[] {hi}, null); // @ref: binary_search.check
            if (values[hi] == target) {
                emit.emit("found", "binary_search.found", new int[] {hi}, null); // @ref: binary_search.found
                emit.emit("done", "binary_search.done", new int[] {}, null);
                return new TraceOutput(new long[] {hi}, comparisons, 0);
            }
        }
        emit.emit("not_found", "binary_search.not_found", new int[] {}, null);
        emit.emit("done", "binary_search.done", new int[] {}, null);
        return new TraceOutput(new long[] {-1}, comparisons, 0);
    }

    public static int binarySearchBench(long[] arr, long target) {
        int lo = -1;
        int hi = arr.length;
        while (hi - lo > 1) {
            int mid = lo + ((hi - lo) >> 1);
            if (arr[mid] >= target) hi = mid;
            else lo = mid;
        }
        if (hi < arr.length && arr[hi] == target) return hi;
        return -1;
    }
    // @algo:end binary_search

    // @algo:start ternary_search
    public static TraceOutput ternarySearchTrace(long[] values, long target, TraceEmitter emit) {
        int n = values.length;
        long comparisons = 0;
        emit.emit("init", "ternary_search.init", new int[] {}, null); // @ref: ternary_search.init
        int lo = 0;
        int hi = n - 1;
        int ans = -1;
        while (lo <= hi) {
            emit.emit("range", "ternary_search.loop.range", new int[] {lo, hi}, null); // @ref: ternary_search.loop.range
            int third = (hi - lo) / 3;
            int m1 = lo + third;
            int m2 = hi - third;
            comparisons++;
            emit.emit("compare", "ternary_search.loop.compare_left", new int[] {m1}, null); // @ref: ternary_search.loop.compare_left
            if (target <= values[m1]) {
                if (values[m1] == target) ans = m1;
                hi = m1 - 1; // @ref: ternary_search.loop.narrow_left
            } else {
                comparisons++;
                emit.emit("compare", "ternary_search.loop.compare_right", new int[] {m2}, null); // @ref: ternary_search.loop.compare_right
                if (target <= values[m2]) {
                    if (values[m2] == target) ans = m2;
                    lo = m1 + 1; // @ref: ternary_search.loop.narrow_mid
                    hi = m2 - 1;
                } else {
                    lo = m2 + 1; // @ref: ternary_search.loop.narrow_right
                }
            }
        }
        if (ans != -1) {
            emit.emit("found", "ternary_search.found", new int[] {ans}, null); // @ref: ternary_search.found
            emit.emit("done", "ternary_search.done", new int[] {}, null); // @ref: ternary_search.done
            return new TraceOutput(new long[] {ans}, comparisons, 0);
        }
        emit.emit("not_found", "ternary_search.not_found", new int[] {}, null); // @ref: ternary_search.not_found
        emit.emit("done", "ternary_search.done", new int[] {}, null);
        return new TraceOutput(new long[] {-1}, comparisons, 0);
    }

    public static int ternarySearchBench(long[] arr, long target) {
        int lo = 0;
        int hi = arr.length - 1;
        int ans = -1;
        while (lo <= hi) {
            int third = (hi - lo) / 3;
            int m1 = lo + third;
            int m2 = hi - third;
            if (target <= arr[m1]) {
                if (arr[m1] == target) ans = m1;
                hi = m1 - 1;
            } else if (target <= arr[m2]) {
                if (arr[m2] == target) ans = m2;
                lo = m1 + 1;
                hi = m2 - 1;
            } else {
                lo = m2 + 1;
            }
        }
        return ans;
    }
    // @algo:end ternary_search

    // @algo:start linear_search
    public static TraceOutput linearSearchTrace(long[] values, long target, TraceEmitter emit) {
        long comparisons = 0;
        emit.emit("init", "linear_search.init", new int[] {}, null); // @ref: linear_search.init
        for (int i = 0; i < values.length; i++) {
            comparisons++;
            emit.emit("compare", "linear_search.loop.compare", new int[] {i}, null); // @ref: linear_search.loop.compare
            if (values[i] == target) {
                emit.emit("found", "linear_search.found", new int[] {i}, null); // @ref: linear_search.found
                emit.emit("done", "linear_search.done", new int[] {}, null); // @ref: linear_search.done
                return new TraceOutput(new long[] {i}, comparisons, 0);
            }
        }
        emit.emit("not_found", "linear_search.not_found", new int[] {}, null); // @ref: linear_search.not_found
        emit.emit("done", "linear_search.done", new int[] {}, null);
        return new TraceOutput(new long[] {-1}, comparisons, 0);
    }

    public static int linearSearchBench(long[] arr, long target) {
        for (int i = 0; i < arr.length; i++) {
            if (arr[i] == target) return i;
        }
        return -1;
    }
    // @algo:end linear_search
}
