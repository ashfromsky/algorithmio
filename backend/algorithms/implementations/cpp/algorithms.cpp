// All Algorithmio sorting and searching implementations in C++.
#pragma once

#include <algorithm>
#include <cstdint>
#include <functional>
#include <optional>
#include <stdexcept>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

namespace algo {

using TraceEmit = std::function<void(
    const std::string&,
    const std::string&,
    const std::vector<size_t>&,
    std::optional<int64_t>
)>;

struct TraceOutput {
    std::vector<int64_t> result;
    size_t comparisons;
    size_t swaps;
};

// @algo:start quicksort
inline TraceOutput quicksort_trace(const std::vector<int64_t>& values, const TraceEmit& emit) {
    std::vector<int64_t> arr = values;
    size_t n = arr.size();
    size_t comparisons = 0;
    size_t swaps = 0;
    emit("init", "quicksort.init", {}, std::nullopt); // @ref: quicksort.init
    if (n <= 1) {
        if (n == 1) {
            emit("lock", "quicksort.base", {0}, std::nullopt); // @ref: quicksort.base
        }
        emit("done", "quicksort.done", {}, std::nullopt); // @ref: quicksort.done
        return {arr, comparisons, swaps};
    }

    auto partition = [&](size_t lo, size_t hi) -> size_t {
        size_t mid = (lo + hi) >> 1;
        std::vector<std::pair<int64_t, size_t>> trio = {
            {arr[lo], lo}, {arr[mid], mid}, {arr[hi], hi}
        };
        std::sort(trio.begin(), trio.end());
        size_t median_idx = trio[1].second;
        if (median_idx != hi) {
            std::swap(arr[median_idx], arr[hi]);
            swaps++;
            emit("swap", "quicksort.partition.pivot", {median_idx, hi}, std::nullopt);
        }
        emit("pivot", "quicksort.partition.pivot", {hi}, std::nullopt); // @ref: quicksort.partition.pivot
        int64_t pivot = arr[hi];
        size_t i = lo;
        for (size_t j = lo; j < hi; ++j) {
            comparisons++;
            emit("compare", "quicksort.partition.compare", {j, hi}, std::nullopt); // @ref: quicksort.partition.compare
            if (arr[j] < pivot) {
                if (i != j) {
                    std::swap(arr[i], arr[j]);
                    swaps++;
                    emit("swap", "quicksort.partition.swap", {i, j}, std::nullopt); // @ref: quicksort.partition.swap
                }
                i++;
            }
        }
        if (i != hi) {
            std::swap(arr[i], arr[hi]);
            swaps++;
            emit("swap", "quicksort.partition.place_pivot", {i, hi}, std::nullopt); // @ref: quicksort.partition.place_pivot
        }
        emit("lock", "quicksort.partition.lock", {i}, std::nullopt); // @ref: quicksort.partition.lock
        return i;
    };

    std::function<void(size_t, size_t)> sort_range = [&](size_t lo, size_t hi) {
        while (lo < hi) {
            size_t p = partition(lo, hi);
            if (p - lo < hi - p) {
                if (p > 0) sort_range(lo, p - 1);
                lo = p + 1;
            } else {
                sort_range(p + 1, hi);
                if (p == 0) return;
                hi = p - 1;
            }
        }
        if (lo == hi) {
            emit("lock", "quicksort.base", {lo}, std::nullopt);
        }
    };

    sort_range(0, n - 1);
    emit("done", "quicksort.done", {}, std::nullopt);
    return {arr, comparisons, swaps};
}

inline void quicksort_bench(std::vector<int64_t>& arr) {
    if (arr.size() <= 1) return;
    std::vector<std::pair<size_t, size_t>> stack;
    stack.reserve(64);
    stack.emplace_back(0, arr.size() - 1);
    while (!stack.empty()) {
        auto [lo, hi] = stack.back();
        stack.pop_back();
        while (lo < hi) {
            size_t mid = (lo + hi) >> 1;
            int64_t a = arr[lo], b = arr[mid], c = arr[hi];
            size_t median_idx = hi;
            if ((a <= b && b <= c) || (c <= b && b <= a)) median_idx = mid;
            else if ((b <= a && a <= c) || (c <= a && a <= b)) median_idx = lo;
            if (median_idx != hi) std::swap(arr[median_idx], arr[hi]);
            int64_t pivot = arr[hi];
            size_t i = lo;
            for (size_t j = lo; j < hi; ++j) {
                if (arr[j] < pivot) {
                    if (i != j) std::swap(arr[i], arr[j]);
                    i++;
                }
            }
            if (i != hi) std::swap(arr[i], arr[hi]);
            if (i - lo < hi - i) {
                if (lo + 1 < i) stack.emplace_back(lo, i - 1);
                lo = i + 1;
            } else {
                if (i + 1 < hi) stack.emplace_back(i + 1, hi);
                if (i == 0) break;
                hi = i - 1;
            }
        }
    }
}
// @algo:end quicksort

// @algo:start bubble_sort
inline TraceOutput bubble_sort_trace(const std::vector<int64_t>& values, const TraceEmit& emit) {
    std::vector<int64_t> arr = values;
    size_t n = arr.size();
    size_t comparisons = 0;
    size_t swaps = 0;
    emit("init", "bubble_sort.init", {}, std::nullopt); // @ref: bubble_sort.init
    for (size_t end = n > 0 ? n - 1 : 0; end > 0; --end) {
        bool swapped = false;
        for (size_t j = 0; j < end; ++j) {
            comparisons++;
            if (arr[j] > arr[j + 1]) { // @ref: bubble_sort.loop.compare
                std::swap(arr[j], arr[j + 1]);
                swaps++;
                swapped = true;
                emit("swap", "bubble_sort.loop.swap", {j, j + 1}, std::nullopt); // @ref: bubble_sort.loop.swap
            } else {
                emit("compare", "bubble_sort.loop.compare", {j, j + 1}, std::nullopt);
            }
        }
        emit("lock", "bubble_sort.loop.lock", {end}, std::nullopt); // @ref: bubble_sort.loop.lock
        if (!swapped) break;
    }
    emit("done", "bubble_sort.done", {}, std::nullopt); // @ref: bubble_sort.done
    return {arr, comparisons, swaps};
}

inline void bubble_sort_bench(std::vector<int64_t>& arr) {
    size_t n = arr.size();
    for (size_t end = n > 0 ? n - 1 : 0; end > 0; --end) {
        bool swapped = false;
        for (size_t j = 0; j < end; ++j) {
            if (arr[j] > arr[j + 1]) {
                std::swap(arr[j], arr[j + 1]);
                swapped = true;
            }
        }
        if (!swapped) break;
    }
}
// @algo:end bubble_sort

// @algo:start merge_sort
inline TraceOutput merge_sort_trace(const std::vector<int64_t>& values, const TraceEmit& emit) {
    std::vector<int64_t> arr = values;
    size_t n = arr.size();
    size_t comparisons = 0;
    size_t swaps = 0;
    emit("init", "merge_sort.init", {}, std::nullopt); // @ref: merge_sort.init

    std::function<void(size_t, size_t)> sort_range = [&](size_t lo, size_t hi) {
        if (lo >= hi) return;
        size_t mid = lo + ((hi - lo) >> 1);
        sort_range(lo, mid);
        sort_range(mid + 1, hi);
        emit("range", "merge_sort.merge.start", {lo, hi}, std::nullopt); // @ref: merge_sort.merge.start
        std::vector<int64_t> left(arr.begin() + lo, arr.begin() + mid + 1);
        std::vector<int64_t> right(arr.begin() + mid + 1, arr.begin() + hi + 1);
        size_t i = 0, j = 0, k = lo;
        while (i < left.size() && j < right.size()) {
            comparisons++;
            emit("compare", "merge_sort.merge.compare", {lo + i, mid + 1 + j}, std::nullopt); // @ref: merge_sort.merge.compare
            if (left[i] <= right[j]) {
                arr[k] = left[i];
                swaps++;
                emit("write", "merge_sort.merge.write", {k}, left[i]); // @ref: merge_sort.merge.write
                i++;
            } else {
                arr[k] = right[j];
                swaps++;
                emit("write", "merge_sort.merge.write", {k}, right[j]);
                j++;
            }
            k++;
        }
        while (i < left.size()) {
            arr[k] = left[i];
            swaps++;
            emit("write", "merge_sort.merge.copy_rest", {k}, left[i]); // @ref: merge_sort.merge.copy_rest
            i++;
            k++;
        }
        while (j < right.size()) {
            arr[k] = right[j];
            swaps++;
            emit("write", "merge_sort.merge.copy_rest", {k}, right[j]);
            j++;
            k++;
        }
    };

    if (n > 0) sort_range(0, n - 1);
    emit("done", "merge_sort.done", {}, std::nullopt); // @ref: merge_sort.done
    return {arr, comparisons, swaps};
}

inline void merge_sort_bench(std::vector<int64_t>& arr) {
    size_t n = arr.size();
    if (n <= 1) return;
    std::vector<int64_t> tmp(n);
    std::function<void(size_t, size_t)> sort_range = [&](size_t lo, size_t hi) {
        if (lo >= hi) return;
        size_t mid = lo + ((hi - lo) >> 1);
        sort_range(lo, mid);
        sort_range(mid + 1, hi);
        if (arr[mid] <= arr[mid + 1]) return;
        std::copy(arr.begin() + lo, arr.begin() + hi + 1, tmp.begin() + lo);
        size_t i = lo, j = mid + 1, k = lo;
        while (i <= mid && j <= hi) {
            if (tmp[i] <= tmp[j]) arr[k++] = tmp[i++];
            else arr[k++] = tmp[j++];
        }
        while (i <= mid) arr[k++] = tmp[i++];
    };
    sort_range(0, n - 1);
}
// @algo:end merge_sort

// @algo:start insertion_sort
inline TraceOutput insertion_sort_trace(const std::vector<int64_t>& values, const TraceEmit& emit) {
    std::vector<int64_t> arr = values;
    size_t n = arr.size();
    size_t comparisons = 0;
    size_t swaps = 0;
    emit("init", "insertion_sort.init", {}, std::nullopt); // @ref: insertion_sort.init
    if (n > 0) {
        emit("lock", "insertion_sort.loop.outer", {0}, std::nullopt); // @ref: insertion_sort.loop.outer
    }
    for (size_t i = 1; i < n; ++i) {
        int64_t key = arr[i];
        int64_t j = static_cast<int64_t>(i) - 1;
        emit("pivot", "insertion_sort.loop.key", {i}, std::nullopt); // @ref: insertion_sort.loop.key
        while (j >= 0) {
            size_t ju = static_cast<size_t>(j);
            comparisons++;
            emit("compare", "insertion_sort.loop.compare", {ju, ju + 1}, std::nullopt); // @ref: insertion_sort.loop.compare
            if (arr[ju] > key) {
                arr[ju + 1] = arr[ju];
                swaps++;
                emit("write", "insertion_sort.loop.shift", {ju + 1}, arr[ju]); // @ref: insertion_sort.loop.shift
                j--;
            } else {
                break;
            }
        }
        size_t pos = static_cast<size_t>(j + 1);
        arr[pos] = key;
        if (pos != i) {
            swaps++;
            emit("write", "insertion_sort.loop.insert", {pos}, key); // @ref: insertion_sort.loop.insert
        }
        emit("lock", "insertion_sort.loop.lock", {i}, std::nullopt); // @ref: insertion_sort.loop.lock
    }
    emit("done", "insertion_sort.done", {}, std::nullopt); // @ref: insertion_sort.done
    return {arr, comparisons, swaps};
}

inline void insertion_sort_bench(std::vector<int64_t>& arr) {
    for (size_t i = 1; i < arr.size(); ++i) {
        int64_t key = arr[i];
        size_t j = i;
        while (j > 0 && arr[j - 1] > key) {
            arr[j] = arr[j - 1];
            j--;
        }
        arr[j] = key;
    }
}
// @algo:end insertion_sort

// @algo:start counting_sort
inline TraceOutput counting_sort_trace(const std::vector<int64_t>& values, const TraceEmit& emit) {
    std::vector<int64_t> arr = values;
    size_t n = arr.size();
    size_t swaps = 0;
    emit("init", "counting_sort.init", {}, std::nullopt); // @ref: counting_sort.init
    if (n <= 1) {
        emit("done", "counting_sort.done", {}, std::nullopt); // @ref: counting_sort.done
        return {arr, 0, 0};
    }
    auto [min_it, max_it] = std::minmax_element(arr.begin(), arr.end());
    int64_t min_val = *min_it;
    int64_t max_val = *max_it;
    __int128 span128 = static_cast<__int128>(max_val) - static_cast<__int128>(min_val) + 1;
    if (span128 > 2000000 || span128 <= 0) {
        throw std::runtime_error("counting_sort range exceeds 2,000,000");
    }
    size_t span = static_cast<size_t>(span128);
    emit("range", "counting_sort.minmax", {0, n - 1}, std::nullopt); // @ref: counting_sort.minmax
    std::vector<size_t> counts(span, 0);
    for (int64_t x : arr) {
        counts[static_cast<size_t>(x - min_val)]++; // @ref: counting_sort.count
    }
    for (size_t i = 1; i < span; ++i) {
        counts[i] += counts[i - 1]; // @ref: counting_sort.prefix_sum
    }
    std::vector<int64_t> out(n);
    for (size_t i = n; i > 0; --i) {
        size_t idx = static_cast<size_t>(arr[i - 1] - min_val);
        counts[idx]--;
        out[counts[idx]] = arr[i - 1];
    }
    for (size_t i = 0; i < n; ++i) {
        arr[i] = out[i];
        swaps++;
        emit("write", "counting_sort.write", {i}, out[i]); // @ref: counting_sort.write
        emit("lock", "counting_sort.write", {i}, std::nullopt);
    }
    emit("done", "counting_sort.done", {}, std::nullopt);
    return {arr, 0, swaps};
}

inline void counting_sort_bench(std::vector<int64_t>& arr) {
    if (arr.size() <= 1) return;
    auto [min_it, max_it] = std::minmax_element(arr.begin(), arr.end());
    int64_t min_val = *min_it;
    int64_t max_val = *max_it;
    __int128 span128 = static_cast<__int128>(max_val) - static_cast<__int128>(min_val) + 1;
    if (span128 > 2000000 || span128 <= 0) {
        throw std::runtime_error("counting_sort range exceeds 2,000,000");
    }
    size_t span = static_cast<size_t>(span128);
    std::vector<size_t> counts(span, 0);
    for (int64_t x : arr) counts[static_cast<size_t>(x - min_val)]++;
    size_t pos = 0;
    for (size_t offset = 0; offset < span; ++offset) {
        size_t cnt = counts[offset];
        int64_t val = min_val + static_cast<int64_t>(offset);
        for (size_t k = 0; k < cnt; ++k) arr[pos++] = val;
    }
}
// @algo:end counting_sort

// @algo:start radix_sort
inline TraceOutput radix_sort_trace(const std::vector<int64_t>& values, const TraceEmit& emit) {
    std::vector<int64_t> arr = values;
    size_t n = arr.size();
    size_t swaps = 0;
    emit("init", "radix_sort.init", {}, std::nullopt); // @ref: radix_sort.init
    if (n <= 1) {
        emit("done", "radix_sort.done", {}, std::nullopt); // @ref: radix_sort.done
        return {arr, 0, 0};
    }
    int64_t min_val = *std::min_element(arr.begin(), arr.end());
    uint64_t min_u = static_cast<uint64_t>(min_val);
    std::vector<uint64_t> shifted(n);
    uint64_t max_val = 0;
    for (size_t i = 0; i < n; ++i) {
        uint64_t u = static_cast<uint64_t>(arr[i]) - min_u;
        shifted[i] = u;
        if (u > max_val) max_val = u;
    }
    std::vector<uint64_t> out(n);
    for (unsigned shift = 0; shift < 64 && (max_val >> shift) > 0; shift += 8) {
        size_t buckets[256] = {0};
        for (uint64_t v : shifted) {
            buckets[(v >> shift) & 0xFF]++; // @ref: radix_sort.pass.bucket
        }
        for (size_t i = 1; i < 256; ++i) {
            buckets[i] += buckets[i - 1]; // @ref: radix_sort.pass.prefix
        }
        for (size_t i = n; i > 0; --i) {
            uint64_t v = shifted[i - 1];
            size_t b = (v >> shift) & 0xFF;
            out[--buckets[b]] = v;
        }
        shifted = out;
        for (size_t i = 0; i < n; ++i) {
            int64_t val = static_cast<int64_t>(shifted[i] + min_u);
            arr[i] = val;
            swaps++;
            emit("write", "radix_sort.pass.write", {i}, val); // @ref: radix_sort.pass.write
        }
    }
    emit("done", "radix_sort.done", {}, std::nullopt);
    return {arr, 0, swaps};
}

inline void radix_sort_bench(std::vector<int64_t>& arr) {
    size_t n = arr.size();
    if (n <= 1) return;
    int64_t min_val = *std::min_element(arr.begin(), arr.end());
    uint64_t min_u = static_cast<uint64_t>(min_val);
    std::vector<uint64_t> shifted(n);
    uint64_t max_val = 0;
    for (size_t i = 0; i < n; ++i) {
        uint64_t u = static_cast<uint64_t>(arr[i]) - min_u;
        shifted[i] = u;
        if (u > max_val) max_val = u;
    }
    std::vector<uint64_t> out(n);
    for (unsigned shift = 0; shift < 64 && (max_val >> shift) > 0; shift += 8) {
        size_t buckets[256] = {0};
        for (uint64_t v : shifted) buckets[(v >> shift) & 0xFF]++;
        for (size_t i = 1; i < 256; ++i) buckets[i] += buckets[i - 1];
        for (size_t i = n; i > 0; --i) {
            uint64_t v = shifted[i - 1];
            out[--buckets[(v >> shift) & 0xFF]] = v;
        }
        shifted.swap(out);
    }
    for (size_t i = 0; i < n; ++i) arr[i] = static_cast<int64_t>(shifted[i] + min_u);
}
// @algo:end radix_sort

// @algo:start binary_search
inline TraceOutput binary_search_trace(const std::vector<int64_t>& values, int64_t target, const TraceEmit& emit) {
    size_t n = values.size();
    size_t comparisons = 0;
    emit("init", "binary_search.init", {}, std::nullopt); // @ref: binary_search.init
    if (n == 0) {
        emit("not_found", "binary_search.not_found", {}, std::nullopt); // @ref: binary_search.not_found
        emit("done", "binary_search.done", {}, std::nullopt); // @ref: binary_search.done
        return {{-1}, comparisons, 0};
    }
    int64_t lo = -1;
    int64_t hi = static_cast<int64_t>(n);
    while (hi - lo > 1) {
        int64_t mid = lo + ((hi - lo) >> 1);
        emit("range", "binary_search.loop.range", {static_cast<size_t>(lo + 1), static_cast<size_t>(hi - 1)}, std::nullopt); // @ref: binary_search.loop.range
        comparisons++;
        emit("compare", "binary_search.loop.compare", {static_cast<size_t>(mid)}, std::nullopt); // @ref: binary_search.loop.compare
        if (values[static_cast<size_t>(mid)] >= target) {
            hi = mid; // @ref: binary_search.loop.left
        } else {
            lo = mid; // @ref: binary_search.loop.right
        }
    }
    if (static_cast<size_t>(hi) < n) {
        size_t hu = static_cast<size_t>(hi);
        comparisons++;
        emit("compare", "binary_search.check", {hu}, std::nullopt); // @ref: binary_search.check
        if (values[hu] == target) {
            emit("found", "binary_search.found", {hu}, std::nullopt); // @ref: binary_search.found
            emit("done", "binary_search.done", {}, std::nullopt);
            return {{hi}, comparisons, 0};
        }
    }
    emit("not_found", "binary_search.not_found", {}, std::nullopt);
    emit("done", "binary_search.done", {}, std::nullopt);
    return {{-1}, comparisons, 0};
}

inline int64_t binary_search_bench(const std::vector<int64_t>& arr, int64_t target) {
    int64_t lo = -1;
    int64_t hi = static_cast<int64_t>(arr.size());
    while (hi - lo > 1) {
        int64_t mid = lo + ((hi - lo) >> 1);
        if (arr[static_cast<size_t>(mid)] >= target) hi = mid;
        else lo = mid;
    }
    size_t hu = static_cast<size_t>(hi);
    if (hu < arr.size() && arr[hu] == target) return hi;
    return -1;
}
// @algo:end binary_search

// @algo:start ternary_search
inline TraceOutput ternary_search_trace(const std::vector<int64_t>& values, int64_t target, const TraceEmit& emit) {
    size_t n = values.size();
    size_t comparisons = 0;
    emit("init", "ternary_search.init", {}, std::nullopt); // @ref: ternary_search.init
    int64_t lo = 0;
    int64_t hi = static_cast<int64_t>(n) - 1;
    int64_t ans = -1;
    while (lo <= hi) {
        emit("range", "ternary_search.loop.range", {static_cast<size_t>(lo), static_cast<size_t>(hi)}, std::nullopt); // @ref: ternary_search.loop.range
        int64_t third = (hi - lo) / 3;
        int64_t m1 = lo + third;
        int64_t m2 = hi - third;
        comparisons++;
        emit("compare", "ternary_search.loop.compare_left", {static_cast<size_t>(m1)}, std::nullopt); // @ref: ternary_search.loop.compare_left
        if (target <= values[static_cast<size_t>(m1)]) {
            if (values[static_cast<size_t>(m1)] == target) ans = m1;
            hi = m1 - 1; // @ref: ternary_search.loop.narrow_left
        } else {
            comparisons++;
            emit("compare", "ternary_search.loop.compare_right", {static_cast<size_t>(m2)}, std::nullopt); // @ref: ternary_search.loop.compare_right
            if (target <= values[static_cast<size_t>(m2)]) {
                if (values[static_cast<size_t>(m2)] == target) ans = m2;
                lo = m1 + 1; // @ref: ternary_search.loop.narrow_mid
                hi = m2 - 1;
            } else {
                lo = m2 + 1; // @ref: ternary_search.loop.narrow_right
            }
        }
    }
    if (ans != -1) {
        emit("found", "ternary_search.found", {static_cast<size_t>(ans)}, std::nullopt); // @ref: ternary_search.found
        emit("done", "ternary_search.done", {}, std::nullopt); // @ref: ternary_search.done
        return {{ans}, comparisons, 0};
    }
    emit("not_found", "ternary_search.not_found", {}, std::nullopt); // @ref: ternary_search.not_found
    emit("done", "ternary_search.done", {}, std::nullopt);
    return {{-1}, comparisons, 0};
}

inline int64_t ternary_search_bench(const std::vector<int64_t>& arr, int64_t target) {
    int64_t lo = 0;
    int64_t hi = static_cast<int64_t>(arr.size()) - 1;
    int64_t ans = -1;
    while (lo <= hi) {
        int64_t third = (hi - lo) / 3;
        int64_t m1 = lo + third;
        int64_t m2 = hi - third;
        if (target <= arr[static_cast<size_t>(m1)]) {
            if (arr[static_cast<size_t>(m1)] == target) ans = m1;
            hi = m1 - 1;
        } else if (target <= arr[static_cast<size_t>(m2)]) {
            if (arr[static_cast<size_t>(m2)] == target) ans = m2;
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
inline TraceOutput linear_search_trace(const std::vector<int64_t>& values, int64_t target, const TraceEmit& emit) {
    size_t comparisons = 0;
    emit("init", "linear_search.init", {}, std::nullopt); // @ref: linear_search.init
    for (size_t i = 0; i < values.size(); ++i) {
        comparisons++;
        emit("compare", "linear_search.loop.compare", {i}, std::nullopt); // @ref: linear_search.loop.compare
        if (values[i] == target) {
            emit("found", "linear_search.found", {i}, std::nullopt); // @ref: linear_search.found
            emit("done", "linear_search.done", {}, std::nullopt); // @ref: linear_search.done
            return {{static_cast<int64_t>(i)}, comparisons, 0};
        }
    }
    emit("not_found", "linear_search.not_found", {}, std::nullopt); // @ref: linear_search.not_found
    emit("done", "linear_search.done", {}, std::nullopt);
    return {{-1}, comparisons, 0};
}

inline int64_t linear_search_bench(const std::vector<int64_t>& arr, int64_t target) {
    for (size_t i = 0; i < arr.size(); ++i) {
        if (arr[i] == target) return static_cast<int64_t>(i);
    }
    return -1;
}
// @algo:end linear_search

} // namespace algo
