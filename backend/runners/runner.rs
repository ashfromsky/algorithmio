#[path = "../algorithms/implementations/rust/algorithms.rs"]
mod algorithms;

use std::collections::HashMap;
use std::io::{self, Read, Write};
use std::time::Instant;

#[derive(Clone, Debug)]
#[allow(dead_code)]
enum JsonVal {
    Null,
    Bool(bool),
    Int(i64),
    Float(f64),
    Str(String),
    Arr(Vec<JsonVal>),
    Obj(HashMap<String, JsonVal>),
}

struct Parser<'a> {
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> Parser<'a> {
    fn skip_ws(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }

    fn parse(&mut self) -> Result<JsonVal, String> {
        self.skip_ws();
        if self.pos >= self.bytes.len() {
            return Err("unexpected EOF".into());
        }
        match self.bytes[self.pos] {
            b'{' => self.parse_obj(),
            b'[' => self.parse_arr(),
            b'"' => Ok(JsonVal::Str(self.parse_str()?)),
            b't' => {
                if self.bytes[self.pos..].starts_with(b"true") {
                    self.pos += 4;
                    Ok(JsonVal::Bool(true))
                } else {
                    Err("invalid true".into())
                }
            }
            b'f' => {
                if self.bytes[self.pos..].starts_with(b"false") {
                    self.pos += 5;
                    Ok(JsonVal::Bool(false))
                } else {
                    Err("invalid false".into())
                }
            }
            b'n' => {
                if self.bytes[self.pos..].starts_with(b"null") {
                    self.pos += 4;
                    Ok(JsonVal::Null)
                } else {
                    Err("invalid null".into())
                }
            }
            b'-' | b'0'..=b'9' => self.parse_num(),
            c => Err(format!("unexpected byte: {}", c as char)),
        }
    }

    fn parse_str(&mut self) -> Result<String, String> {
        self.pos += 1;
        let mut out = String::new();
        while self.pos < self.bytes.len() {
            let b = self.bytes[self.pos];
            self.pos += 1;
            if b == b'"' {
                return Ok(out);
            }
            if b == b'\\' {
                if self.pos >= self.bytes.len() {
                    return Err("unterminated escape".into());
                }
                let esc = self.bytes[self.pos];
                self.pos += 1;
                match esc {
                    b'"' => out.push('"'),
                    b'\\' => out.push('\\'),
                    b'/' => out.push('/'),
                    b'n' => out.push('\n'),
                    b'r' => out.push('\r'),
                    b't' => out.push('\t'),
                    _ => out.push(esc as char),
                }
            } else {
                out.push(b as char);
            }
        }
        Err("unterminated string".into())
    }

    fn parse_num(&mut self) -> Result<JsonVal, String> {
        let start = self.pos;
        if self.bytes[self.pos] == b'-' {
            self.pos += 1;
        }
        let mut is_float = false;
        while self.pos < self.bytes.len() {
            match self.bytes[self.pos] {
                b'0'..=b'9' => self.pos += 1,
                b'.' | b'e' | b'E' | b'+' | b'-' if self.pos > start => {
                    is_float = true;
                    self.pos += 1;
                }
                _ => break,
            }
        }
        let s = std::str::from_utf8(&self.bytes[start..self.pos]).map_err(|e| e.to_string())?;
        if is_float {
            Ok(JsonVal::Float(s.parse::<f64>().map_err(|e| e.to_string())?))
        } else {
            Ok(JsonVal::Int(s.parse::<i64>().map_err(|e| e.to_string())?))
        }
    }

    fn parse_arr(&mut self) -> Result<JsonVal, String> {
        self.pos += 1;
        let mut items = Vec::new();
        self.skip_ws();
        if self.pos < self.bytes.len() && self.bytes[self.pos] == b']' {
            self.pos += 1;
            return Ok(JsonVal::Arr(items));
        }
        loop {
            items.push(self.parse()?);
            self.skip_ws();
            if self.pos < self.bytes.len() && self.bytes[self.pos] == b',' {
                self.pos += 1;
            } else if self.pos < self.bytes.len() && self.bytes[self.pos] == b']' {
                self.pos += 1;
                return Ok(JsonVal::Arr(items));
            } else {
                return Err("expected ',' or ']'".into());
            }
        }
    }

    fn parse_obj(&mut self) -> Result<JsonVal, String> {
        self.pos += 1;
        let mut map = HashMap::new();
        self.skip_ws();
        if self.pos < self.bytes.len() && self.bytes[self.pos] == b'}' {
            self.pos += 1;
            return Ok(JsonVal::Obj(map));
        }
        loop {
            self.skip_ws();
            let key = self.parse_str()?;
            self.skip_ws();
            if self.pos >= self.bytes.len() || self.bytes[self.pos] != b':' {
                return Err("expected ':'".into());
            }
            self.pos += 1;
            let val = self.parse()?;
            map.insert(key, val);
            self.skip_ws();
            if self.pos < self.bytes.len() && self.bytes[self.pos] == b',' {
                self.pos += 1;
            } else if self.pos < self.bytes.len() && self.bytes[self.pos] == b'}' {
                self.pos += 1;
                return Ok(JsonVal::Obj(map));
            } else {
                return Err("expected ',' or '}'".into());
            }
        }
    }
}

fn escape_json_str(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 2);
    out.push('"');
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

struct TraceStep {
    sequence: usize,
    operation: String,
    code_ref: String,
    indices: Vec<usize>,
    value: Option<i64>,
}

struct BenchEntry {
    size: usize,
    runs: Vec<Vec<i64>>,
    targets: Vec<i64>,
}

struct BenchMetric {
    size: usize,
    min_ms: f64,
    avg_ms: f64,
    max_ms: f64,
    ops_per_sec: f64,
    comparisons: usize,
    swaps: usize,
}

fn as_i64(v: &JsonVal) -> Option<i64> {
    match v {
        JsonVal::Int(n) => Some(*n),
        JsonVal::Float(f) => Some(*f as i64),
        _ => None,
    }
}

fn run_sort_trace(algo: &str, values: &[i64], emit: algorithms::TraceEmitter<'_>) -> Option<(Vec<i64>, usize, usize)> {
    match algo {
        "quicksort" => Some(algorithms::quicksort_trace(values, emit)),
        "bubble_sort" => Some(algorithms::bubble_sort_trace(values, emit)),
        "merge_sort" => Some(algorithms::merge_sort_trace(values, emit)),
        "insertion_sort" => Some(algorithms::insertion_sort_trace(values, emit)),
        "counting_sort" => Some(algorithms::counting_sort_trace(values, emit)),
        "radix_sort" => Some(algorithms::radix_sort_trace(values, emit)),
        _ => None,
    }
}

fn run_sort_bench(algo: &str, arr: &mut [i64]) -> bool {
    match algo {
        "quicksort" => algorithms::quicksort_bench(arr),
        "bubble_sort" => algorithms::bubble_sort_bench(arr),
        "merge_sort" => algorithms::merge_sort_bench(arr),
        "insertion_sort" => algorithms::insertion_sort_bench(arr),
        "counting_sort" => algorithms::counting_sort_bench(arr),
        "radix_sort" => algorithms::radix_sort_bench(arr),
        _ => return false,
    }
    true
}

fn run_search_trace(algo: &str, values: &[i64], target: i64, emit: algorithms::TraceEmitter<'_>) -> Option<(Vec<i64>, usize, usize)> {
    match algo {
        "binary_search" => Some(algorithms::binary_search_trace(values, target, emit)),
        "ternary_search" => Some(algorithms::ternary_search_trace(values, target, emit)),
        "linear_search" => Some(algorithms::linear_search_trace(values, target, emit)),
        _ => None,
    }
}

fn run_search_bench(algo: &str, arr: &[i64], target: i64) -> Option<isize> {
    match algo {
        "binary_search" => Some(algorithms::binary_search_bench(arr, target)),
        "ternary_search" => Some(algorithms::ternary_search_bench(arr, target)),
        "linear_search" => Some(algorithms::linear_search_bench(arr, target)),
        _ => None,
    }
}

fn round6(v: f64) -> f64 {
    (v * 1_000_000.0).round() / 1_000_000.0
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).expect("read stdin");
    if input.trim().is_empty() {
        eprintln!("Empty stdin payload");
        std::process::exit(1);
    }

    let mut parser = Parser {
        bytes: input.as_bytes(),
        pos: 0,
    };
    let root = match parser.parse() {
        Ok(JsonVal::Obj(map)) => map,
        _ => {
            eprintln!("Invalid JSON root");
            std::process::exit(1);
        }
    };

    let algo = match root.get("algorithm") {
        Some(JsonVal::Str(s)) => s.clone(),
        _ => {
            eprintln!("Missing algorithm");
            std::process::exit(1);
        }
    };

    let is_sort = matches!(
        algo.as_str(),
        "quicksort" | "bubble_sort" | "merge_sort" | "insertion_sort" | "counting_sort" | "radix_sort"
    );
    let is_search = matches!(
        algo.as_str(),
        "binary_search" | "ternary_search" | "linear_search"
    );
    if !is_sort && !is_search {
        eprintln!("Unsupported algorithm: {}", algo);
        std::process::exit(1);
    }

    let target: i64 = match root.get("options") {
        Some(JsonVal::Obj(opts)) => opts.get("target").and_then(as_i64).unwrap_or(0),
        _ => 0,
    };

    let trace_array: Option<Vec<i64>> = match root.get("trace_array") {
        Some(JsonVal::Arr(items)) => Some(items.iter().filter_map(as_i64).collect()),
        _ => None,
    };

    let mut bench_entries: Vec<BenchEntry> = Vec::new();
    if let Some(JsonVal::Arr(items)) = root.get("benchmark_arrays") {
        for item in items {
            if let JsonVal::Obj(obj) = item {
                let size = obj.get("size").and_then(as_i64).unwrap_or(0) as usize;
                let mut runs = Vec::new();
                if let Some(JsonVal::Arr(r_arr)) = obj.get("runs") {
                    for r in r_arr {
                        if let JsonVal::Arr(vals) = r {
                            runs.push(vals.iter().filter_map(as_i64).collect());
                        }
                    }
                }
                let mut targets = Vec::new();
                if let Some(JsonVal::Arr(t_arr)) = obj.get("targets") {
                    targets = t_arr.iter().filter_map(as_i64).collect();
                }
                bench_entries.push(BenchEntry { size, runs, targets });
            }
        }
    }

    let mut result: Vec<i64> = Vec::new();
    let mut comparisons = 0usize;
    let mut swaps = 0usize;
    let mut trace: Vec<TraceStep> = Vec::new();

    if let Some(ref arr) = trace_array {
        let mut emit = |op: &str, code_ref: &str, indices: &[usize], val: Option<i64>| {
            let seq = trace.len();
            trace.push(TraceStep {
                sequence: seq,
                operation: op.to_string(),
                code_ref: code_ref.to_string(),
                indices: indices.to_vec(),
                value: val,
            });
        };
        if is_sort {
            if let Some((res, cmp, swp)) = run_sort_trace(&algo, arr, &mut emit) {
                result = res;
                comparisons = cmp;
                swaps = swp;
            }
        } else if let Some((res, cmp, swp)) = run_search_trace(&algo, arr, target, &mut emit) {
            result = res;
            comparisons = cmp;
            swaps = swp;
        }
    }

    let mut benchmarks: Vec<BenchMetric> = Vec::new();
    let mut noop = |_: &str, _: &str, _: &[usize], _: Option<i64>| {};
    if !bench_entries.is_empty() {
        if is_sort {
            for entry in &bench_entries {
                let mut times_ms = Vec::with_capacity(entry.runs.len());
                for run_arr in &entry.runs {
                    let mut buf = run_arr.clone();
                    let t0 = Instant::now();
                    run_sort_bench(&algo, &mut buf);
                    let elapsed = t0.elapsed().as_nanos() as f64 / 1_000_000.0;
                    times_ms.push(elapsed);
                }
                let (cmp_cnt, swp_cnt) = if let Some(first) = entry.runs.first() {
                    let (_, c, s) = run_sort_trace(&algo, first, &mut noop).unwrap();
                    (c, s)
                } else {
                    (0, 0)
                };
                let min_ms = times_ms.iter().copied().fold(f64::INFINITY, f64::min);
                let max_ms = times_ms.iter().copied().fold(0.0f64, f64::max);
                let avg_ms = times_ms.iter().sum::<f64>() / (times_ms.len().max(1) as f64);
                benchmarks.push(BenchMetric {
                    size: entry.size,
                    min_ms: round6(min_ms),
                    avg_ms: round6(avg_ms),
                    max_ms: round6(max_ms),
                    ops_per_sec: round2(1000.0 / avg_ms.max(1e-9)),
                    comparisons: cmp_cnt,
                    swaps: swp_cnt,
                });
            }
        } else {
            const BATCH: usize = 2000;
            let mut sink: isize = 0;
            for entry in &bench_entries {
                let mut times_ms = Vec::with_capacity(entry.runs.len());
                for (idx, run_arr) in entry.runs.iter().enumerate() {
                    let tgt = *entry.targets.get(idx).unwrap_or(&target);
                    let t0 = Instant::now();
                    for _ in 0..BATCH {
                        sink ^= std::hint::black_box(run_search_bench(&algo, run_arr, tgt).unwrap());
                    }
                    let elapsed = (t0.elapsed().as_nanos() as f64 / BATCH as f64) / 1_000_000.0;
                    times_ms.push(elapsed);
                }
                let (cmp_cnt, swp_cnt) = if let Some(first) = entry.runs.first() {
                    let tgt0 = *entry.targets.first().unwrap_or(&target);
                    let (_, c, s) = run_search_trace(&algo, first, tgt0, &mut noop).unwrap();
                    (c, s)
                } else {
                    (0, 0)
                };
                let min_ms = times_ms.iter().copied().fold(f64::INFINITY, f64::min);
                let max_ms = times_ms.iter().copied().fold(0.0f64, f64::max);
                let avg_ms = times_ms.iter().sum::<f64>() / (times_ms.len().max(1) as f64);
                benchmarks.push(BenchMetric {
                    size: entry.size,
                    min_ms: round6(min_ms),
                    avg_ms: round6(avg_ms),
                    max_ms: round6(max_ms),
                    ops_per_sec: round2(1000.0 / avg_ms.max(1e-9)),
                    comparisons: cmp_cnt,
                    swaps: swp_cnt,
                });
            }
            if sink == 0x7fff_ffff {
                eprint!("");
            }
        }
    }

    let mut out = String::with_capacity(1024);
    out.push_str("{\"algorithm\":");
    out.push_str(&escape_json_str(&algo));
    out.push_str(",\"language\":\"rust\",\"result\":[");
    for (i, v) in result.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        out.push_str(&v.to_string());
    }
    out.push_str("],\"comparisons\":");
    out.push_str(&comparisons.to_string());
    out.push_str(",\"swaps\":");
    out.push_str(&swaps.to_string());
    out.push_str(",\"trace\":[");
    for (i, step) in trace.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        out.push_str("{\"sequence\":");
        out.push_str(&step.sequence.to_string());
        out.push_str(",\"operation\":");
        out.push_str(&escape_json_str(&step.operation));
        out.push_str(",\"code_ref\":");
        out.push_str(&escape_json_str(&step.code_ref));
        out.push_str(",\"indices\":[");
        for (k, idx) in step.indices.iter().enumerate() {
            if k > 0 {
                out.push(',');
            }
            out.push_str(&idx.to_string());
        }
        out.push(']');
        if let Some(val) = step.value {
            out.push_str(",\"value\":");
            out.push_str(&val.to_string());
        }
        out.push('}');
    }
    out.push_str("],\"benchmarks\":[");
    for (i, b) in benchmarks.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        out.push_str(&format!(
            "{{\"size\":{},\"min_ms\":{:.6},\"avg_ms\":{:.6},\"max_ms\":{:.6},\"ops_per_sec\":{:.2},\"comparisons\":{},\"swaps\":{}}}",
            b.size, b.min_ms, b.avg_ms, b.max_ms, b.ops_per_sec, b.comparisons, b.swaps
        ));
    }
    out.push_str("]}");

    io::stdout().write_all(out.as_bytes()).expect("write stdout");
}
