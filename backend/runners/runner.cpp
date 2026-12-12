#include "../algorithms/implementations/cpp/algorithms.cpp"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <map>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <string>
#include <variant>
#include <vector>

struct JsonValue;
using JsonArray = std::vector<JsonValue>;
using JsonObject = std::map<std::string, JsonValue>;

struct JsonValue {
    std::variant<std::nullptr_t, bool, int64_t, double, std::string, JsonArray, JsonObject> data;
};

class JsonParser {
    const std::string& s_;
    size_t pos_ = 0;

    void skip_ws() {
        while (pos_ < s_.size() && (s_[pos_] == ' ' || s_[pos_] == '\n' || s_[pos_] == '\r' || s_[pos_] == '\t')) {
            ++pos_;
        }
    }

    std::string parse_string() {
        ++pos_;
        std::string out;
        while (pos_ < s_.size()) {
            char c = s_[pos_++];
            if (c == '"') return out;
            if (c == '\\') {
                if (pos_ >= s_.size()) throw std::runtime_error("unterminated escape");
                char e = s_[pos_++];
                switch (e) {
                    case '"': out.push_back('"'); break;
                    case '\\': out.push_back('\\'); break;
                    case '/': out.push_back('/'); break;
                    case 'n': out.push_back('\n'); break;
                    case 'r': out.push_back('\r'); break;
                    case 't': out.push_back('\t'); break;
                    default: out.push_back(e); break;
                }
            } else {
                out.push_back(c);
            }
        }
        throw std::runtime_error("unterminated string");
    }

    JsonValue parse_number() {
        size_t start = pos_;
        if (s_[pos_] == '-') ++pos_;
        bool is_float = false;
        while (pos_ < s_.size()) {
            char c = s_[pos_];
            if (c >= '0' && c <= '9') ++pos_;
            else if ((c == '.' || c == 'e' || c == 'E' || c == '+' || c == '-') && pos_ > start) {
                is_float = true;
                ++pos_;
            } else break;
        }
        std::string token = s_.substr(start, pos_ - start);
        if (is_float) return {std::stod(token)};
        return {static_cast<int64_t>(std::stoll(token))};
    }

public:
    explicit JsonParser(const std::string& s) : s_(s) {}

    JsonValue parse() {
        skip_ws();
        if (pos_ >= s_.size()) throw std::runtime_error("unexpected EOF");
        char c = s_[pos_];
        if (c == '{') {
            ++pos_;
            JsonObject obj;
            skip_ws();
            if (pos_ < s_.size() && s_[pos_] == '}') { ++pos_; return {std::move(obj)}; }
            while (true) {
                skip_ws();
                std::string key = parse_string();
                skip_ws();
                if (pos_ >= s_.size() || s_[pos_] != ':') throw std::runtime_error("expected ':'");
                ++pos_;
                obj.emplace(std::move(key), parse());
                skip_ws();
                if (pos_ < s_.size() && s_[pos_] == ',') { ++pos_; }
                else if (pos_ < s_.size() && s_[pos_] == '}') { ++pos_; return {std::move(obj)}; }
                else throw std::runtime_error("expected ',' or '}'");
            }
        }
        if (c == '[') {
            ++pos_;
            JsonArray arr;
            skip_ws();
            if (pos_ < s_.size() && s_[pos_] == ']') { ++pos_; return {std::move(arr)}; }
            while (true) {
                arr.push_back(parse());
                skip_ws();
                if (pos_ < s_.size() && s_[pos_] == ',') { ++pos_; }
                else if (pos_ < s_.size() && s_[pos_] == ']') { ++pos_; return {std::move(arr)}; }
                else throw std::runtime_error("expected ',' or ']'");
            }
        }
        if (c == '"') return {parse_string()};
        if (s_.compare(pos_, 4, "true") == 0) { pos_ += 4; return {true}; }
        if (s_.compare(pos_, 5, "false") == 0) { pos_ += 5; return {false}; }
        if (s_.compare(pos_, 4, "null") == 0) { pos_ += 4; return {nullptr}; }
        if (c == '-' || (c >= '0' && c <= '9')) return parse_number();
        throw std::runtime_error("unexpected token");
    }
};

static std::string escape_json(const std::string& s) {
    std::string out = "\"";
    for (char c : s) {
        if (c == '"') out += "\\\"";
        else if (c == '\\') out += "\\\\";
        else if (c == '\n') out += "\\n";
        else if (c == '\r') out += "\\r";
        else if (c == '\t') out += "\\t";
        else out.push_back(c);
    }
    out.push_back('"');
    return out;
}

static std::optional<int64_t> as_i64(const JsonValue& v) {
    if (auto p = std::get_if<int64_t>(&v.data)) return *p;
    if (auto p = std::get_if<double>(&v.data)) return static_cast<int64_t>(*p);
    return std::nullopt;
}

struct TraceStep {
    size_t sequence;
    std::string operation;
    std::string code_ref;
    std::vector<size_t> indices;
    std::optional<int64_t> value;
};

struct BenchEntry {
    size_t size = 0;
    std::vector<std::vector<int64_t>> runs;
    std::vector<int64_t> targets;
};

struct BenchMetric {
    size_t size;
    double min_ms;
    double avg_ms;
    double max_ms;
    double ops_per_sec;
    size_t comparisons;
    size_t swaps;
};

static algo::TraceOutput run_sort_trace(const std::string& name, const std::vector<int64_t>& vals, const algo::TraceEmit& emit) {
    if (name == "quicksort") return algo::quicksort_trace(vals, emit);
    if (name == "bubble_sort") return algo::bubble_sort_trace(vals, emit);
    if (name == "merge_sort") return algo::merge_sort_trace(vals, emit);
    if (name == "insertion_sort") return algo::insertion_sort_trace(vals, emit);
    if (name == "counting_sort") return algo::counting_sort_trace(vals, emit);
    if (name == "radix_sort") return algo::radix_sort_trace(vals, emit);
    throw std::runtime_error("Unsupported sort algorithm");
}

static void run_sort_bench(const std::string& name, std::vector<int64_t>& arr) {
    if (name == "quicksort") algo::quicksort_bench(arr);
    else if (name == "bubble_sort") algo::bubble_sort_bench(arr);
    else if (name == "merge_sort") algo::merge_sort_bench(arr);
    else if (name == "insertion_sort") algo::insertion_sort_bench(arr);
    else if (name == "counting_sort") algo::counting_sort_bench(arr);
    else if (name == "radix_sort") algo::radix_sort_bench(arr);
}

static algo::TraceOutput run_search_trace(const std::string& name, const std::vector<int64_t>& vals, int64_t target, const algo::TraceEmit& emit) {
    if (name == "binary_search") return algo::binary_search_trace(vals, target, emit);
    if (name == "ternary_search") return algo::ternary_search_trace(vals, target, emit);
    if (name == "linear_search") return algo::linear_search_trace(vals, target, emit);
    throw std::runtime_error("Unsupported search algorithm");
}

static int64_t run_search_bench(const std::string& name, const std::vector<int64_t>& arr, int64_t target) {
    if (name == "binary_search") return algo::binary_search_bench(arr, target);
    if (name == "ternary_search") return algo::ternary_search_bench(arr, target);
    if (name == "linear_search") return algo::linear_search_bench(arr, target);
    return -1;
}

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    std::ostringstream ss;
    ss << std::cin.rdbuf();
    std::string input = ss.str();
    if (input.empty()) {
        std::cerr << "Empty stdin payload\n";
        return 1;
    }

    JsonObject root;
    try {
        JsonValue parsed = JsonParser(input).parse();
        root = std::get<JsonObject>(std::move(parsed.data));
    } catch (const std::exception& e) {
        std::cerr << "Invalid JSON: " << e.what() << "\n";
        return 1;
    }

    auto algo_it = root.find("algorithm");
    if (algo_it == root.end() || !std::holds_alternative<std::string>(algo_it->second.data)) {
        std::cerr << "Missing algorithm\n";
        return 1;
    }
    std::string algo = std::get<std::string>(algo_it->second.data);

    bool is_sort = (algo == "quicksort" || algo == "bubble_sort" || algo == "merge_sort" ||
                    algo == "insertion_sort" || algo == "counting_sort" || algo == "radix_sort");
    bool is_search = (algo == "binary_search" || algo == "ternary_search" || algo == "linear_search");
    if (!is_sort && !is_search) {
        std::cerr << "Unsupported algorithm: " << algo << "\n";
        return 1;
    }

    int64_t target = 0;
    if (auto it = root.find("options"); it != root.end()) {
        if (auto opts = std::get_if<JsonObject>(&it->second.data)) {
            if (auto t_it = opts->find("target"); t_it != opts->end()) {
                if (auto tv = as_i64(t_it->second)) target = *tv;
            }
        }
    }

    std::optional<std::vector<int64_t>> trace_array;
    if (auto it = root.find("trace_array"); it != root.end()) {
        if (auto arr = std::get_if<JsonArray>(&it->second.data)) {
            std::vector<int64_t> vec;
            vec.reserve(arr->size());
            for (const auto& item : *arr) {
                if (auto v = as_i64(item)) vec.push_back(*v);
            }
            trace_array = std::move(vec);
        }
    }

    std::vector<BenchEntry> bench_entries;
    if (auto it = root.find("benchmark_arrays"); it != root.end()) {
        if (auto arr = std::get_if<JsonArray>(&it->second.data)) {
            for (const auto& item : *arr) {
                if (auto obj = std::get_if<JsonObject>(&item.data)) {
                    BenchEntry entry;
                    if (auto sit = obj->find("size"); sit != obj->end()) {
                        if (auto sv = as_i64(sit->second)) entry.size = static_cast<size_t>(*sv);
                    }
                    if (auto rit = obj->find("runs"); rit != obj->end()) {
                        if (auto runs = std::get_if<JsonArray>(&rit->second.data)) {
                            for (const auto& r : *runs) {
                                if (auto rvals = std::get_if<JsonArray>(&r.data)) {
                                    std::vector<int64_t> row;
                                    row.reserve(rvals->size());
                                    for (const auto& x : *rvals) {
                                        if (auto xv = as_i64(x)) row.push_back(*xv);
                                    }
                                    entry.runs.push_back(std::move(row));
                                }
                            }
                        }
                    }
                    if (auto tit = obj->find("targets"); tit != obj->end()) {
                        if (auto tvals = std::get_if<JsonArray>(&tit->second.data)) {
                            for (const auto& x : *tvals) {
                                if (auto xv = as_i64(x)) entry.targets.push_back(*xv);
                            }
                        }
                    }
                    bench_entries.push_back(std::move(entry));
                }
            }
        }
    }

    std::vector<int64_t> result;
    size_t comparisons = 0;
    size_t swaps = 0;
    std::vector<TraceStep> trace;

    if (trace_array.has_value()) {
        algo::TraceEmit emit = [&](const std::string& op, const std::string& ref, const std::vector<size_t>& idx, std::optional<int64_t> val) {
            trace.push_back(TraceStep{trace.size(), op, ref, idx, val});
        };
        algo::TraceOutput out = is_sort
            ? run_sort_trace(algo, *trace_array, emit)
            : run_search_trace(algo, *trace_array, target, emit);
        result = std::move(out.result);
        comparisons = out.comparisons;
        swaps = out.swaps;
    }

    std::vector<BenchMetric> benchmarks;
    algo::TraceEmit noop = [](const std::string&, const std::string&, const std::vector<size_t>&, std::optional<int64_t>) {};

    if (!bench_entries.empty()) {
        if (is_sort) {
            for (const auto& entry : bench_entries) {
                std::vector<double> times_ms;
                times_ms.reserve(entry.runs.size());
                for (const auto& run_arr : entry.runs) {
                    std::vector<int64_t> buf = run_arr;
                    auto t0 = std::chrono::steady_clock::now();
                    run_sort_bench(algo, buf);
                    auto t1 = std::chrono::steady_clock::now();
                    double ms = std::chrono::duration<double, std::milli>(t1 - t0).count();
                    times_ms.push_back(ms);
                }
                size_t cmp_cnt = 0, swp_cnt = 0;
                if (!entry.runs.empty()) {
                    auto st = run_sort_trace(algo, entry.runs[0], noop);
                    cmp_cnt = st.comparisons;
                    swp_cnt = st.swaps;
                }
                double min_ms = *std::min_element(times_ms.begin(), times_ms.end());
                double max_ms = *std::max_element(times_ms.begin(), times_ms.end());
                double sum_ms = 0.0;
                for (double t : times_ms) sum_ms += t;
                double avg_ms = sum_ms / std::max<size_t>(1, times_ms.size());
                benchmarks.push_back(BenchMetric{
                    entry.size, min_ms, avg_ms, max_ms,
                    1000.0 / std::max(avg_ms, 1e-9), cmp_cnt, swp_cnt
                });
            }
        } else {
            constexpr int BATCH = 2000;
            volatile int64_t sink = 0;
            for (const auto& entry : bench_entries) {
                std::vector<double> times_ms;
                times_ms.reserve(entry.runs.size());
                for (size_t idx = 0; idx < entry.runs.size(); ++idx) {
                    int64_t tgt = idx < entry.targets.size() ? entry.targets[idx] : target;
                    auto t0 = std::chrono::steady_clock::now();
                    for (int b = 0; b < BATCH; ++b) {
                        sink = sink ^ run_search_bench(algo, entry.runs[idx], tgt);
                    }
                    auto t1 = std::chrono::steady_clock::now();
                    double ms = std::chrono::duration<double, std::milli>(t1 - t0).count() / BATCH;
                    times_ms.push_back(ms);
                }
                size_t cmp_cnt = 0, swp_cnt = 0;
                if (!entry.runs.empty()) {
                    int64_t tgt0 = !entry.targets.empty() ? entry.targets[0] : target;
                    auto st = run_search_trace(algo, entry.runs[0], tgt0, noop);
                    cmp_cnt = st.comparisons;
                    swp_cnt = st.swaps;
                }
                double min_ms = *std::min_element(times_ms.begin(), times_ms.end());
                double max_ms = *std::max_element(times_ms.begin(), times_ms.end());
                double sum_ms = 0.0;
                for (double t : times_ms) sum_ms += t;
                double avg_ms = sum_ms / std::max<size_t>(1, times_ms.size());
                benchmarks.push_back(BenchMetric{
                    entry.size, min_ms, avg_ms, max_ms,
                    1000.0 / std::max(avg_ms, 1e-9), cmp_cnt, swp_cnt
                });
            }
            (void)sink;
        }
    }

    std::cout << "{\"algorithm\":" << escape_json(algo)
              << ",\"language\":\"cpp\",\"result\":[";
    for (size_t i = 0; i < result.size(); ++i) {
        if (i > 0) std::cout << ',';
        std::cout << result[i];
    }
    std::cout << "],\"comparisons\":" << comparisons
              << ",\"swaps\":" << swaps
              << ",\"trace\":[";
    for (size_t i = 0; i < trace.size(); ++i) {
        const auto& st = trace[i];
        if (i > 0) std::cout << ',';
        std::cout << "{\"sequence\":" << st.sequence
                  << ",\"operation\":" << escape_json(st.operation)
                  << ",\"code_ref\":" << escape_json(st.code_ref)
                  << ",\"indices\":[";
        for (size_t k = 0; k < st.indices.size(); ++k) {
            if (k > 0) std::cout << ',';
            std::cout << st.indices[k];
        }
        std::cout << "]";
        if (st.value.has_value()) {
            std::cout << ",\"value\":" << *st.value;
        }
        std::cout << "}";
    }
    std::cout << "],\"benchmarks\":[";
    for (size_t i = 0; i < benchmarks.size(); ++i) {
        const auto& b = benchmarks[i];
        if (i > 0) std::cout << ',';
        std::cout << std::fixed << std::setprecision(6)
                  << "{\"size\":" << b.size
                  << ",\"min_ms\":" << b.min_ms
                  << ",\"avg_ms\":" << b.avg_ms
                  << ",\"max_ms\":" << b.max_ms
                  << std::setprecision(2)
                  << ",\"ops_per_sec\":" << b.ops_per_sec
                  << ",\"comparisons\":" << b.comparisons
                  << ",\"swaps\":" << b.swaps << "}";
    }
    std::cout << "]}";
    return 0;
}
