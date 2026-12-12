package main

import (
	"encoding/json"
	"fmt"
	"io"
	"math"
	"os"
	"time"

	"algorithmio/algorithms"
)

type InputOptions struct {
	Target *int `json:"target"`
}

type BenchmarkEntry struct {
	Size    int     `json:"size"`
	Runs    [][]int `json:"runs"`
	Targets []int   `json:"targets"`
}

type RunnerRequest struct {
	Algorithm       string           `json:"algorithm"`
	Options         InputOptions     `json:"options"`
	TraceArray      []int            `json:"trace_array"`
	BenchmarkArrays []BenchmarkEntry `json:"benchmark_arrays"`
}

type TraceStep struct {
	Sequence  int    `json:"sequence"`
	Operation string `json:"operation"`
	CodeRef   string `json:"code_ref"`
	Indices   []int  `json:"indices"`
	Value     *int   `json:"value,omitempty"`
}

type BenchmarkMetric struct {
	Size        int     `json:"size"`
	MinMs       float64 `json:"min_ms"`
	AvgMs       float64 `json:"avg_ms"`
	MaxMs       float64 `json:"max_ms"`
	OpsPerSec   float64 `json:"ops_per_sec"`
	Comparisons int     `json:"comparisons"`
	Swaps       int     `json:"swaps"`
}

type RunnerResponse struct {
	Algorithm   string            `json:"algorithm"`
	Language    string            `json:"language"`
	Result      []int             `json:"result"`
	Comparisons int               `json:"comparisons"`
	Swaps       int               `json:"swaps"`
	Trace       []TraceStep       `json:"trace"`
	Benchmarks  []BenchmarkMetric `json:"benchmarks"`
}

func noopEmit(string, string, []int, *int) {}

func round6(v float64) float64 {
	return math.Round(v*1_000_000) / 1_000_000
}

func round2(v float64) float64 {
	return math.Round(v*100) / 100
}

func main() {
	raw, err := io.ReadAll(os.Stdin)
	if err != nil || len(raw) == 0 {
		fmt.Fprintln(os.Stderr, "Empty or unreadable stdin")
		os.Exit(1)
	}
	var req RunnerRequest
	if err := json.Unmarshal(raw, &req); err != nil {
		fmt.Fprintf(os.Stderr, "Invalid JSON: %v\n", err)
		os.Exit(1)
	}

	target := 0
	if req.Options.Target != nil {
		target = *req.Options.Target
	}

	sortAlgo, isSort := algorithms.SortAlgorithms[req.Algorithm]
	searchAlgo, isSearch := algorithms.SearchAlgorithms[req.Algorithm]
	if !isSort && !isSearch {
		fmt.Fprintf(os.Stderr, "Unsupported algorithm: %s\n", req.Algorithm)
		os.Exit(1)
	}

	resp := RunnerResponse{
		Algorithm:  req.Algorithm,
		Language:   "go",
		Result:     []int{},
		Trace:      []TraceStep{},
		Benchmarks: []BenchmarkMetric{},
	}

	if req.TraceArray != nil {
		emit := func(op, codeRef string, indices []int, value *int) {
			resp.Trace = append(resp.Trace, TraceStep{
				Sequence:  len(resp.Trace),
				Operation: op,
				CodeRef:   codeRef,
				Indices:   indices,
				Value:     value,
			})
		}
		if isSort {
			res, cmp, swp := sortAlgo.Trace(req.TraceArray, emit)
			if res == nil {
				res = []int{}
			}
			resp.Result = res
			resp.Comparisons = cmp
			resp.Swaps = swp
		} else {
			res, cmp, swp := searchAlgo.Trace(req.TraceArray, target, emit)
			if res == nil {
				res = []int{}
			}
			resp.Result = res
			resp.Comparisons = cmp
			resp.Swaps = swp
		}
	}

	if len(req.BenchmarkArrays) > 0 {
		if isSort {
			for _, entry := range req.BenchmarkArrays {
				timesMs := make([]float64, 0, len(entry.Runs))
				for _, runArr := range entry.Runs {
					buf := make([]int, len(runArr))
					copy(buf, runArr)
					t0 := time.Now()
					sortAlgo.Bench(buf)
					elapsed := time.Since(t0)
					timesMs = append(timesMs, float64(elapsed.Nanoseconds())/1_000_000.0)
				}
				cmpCnt, swpCnt := 0, 0
				if len(entry.Runs) > 0 {
					_, cmpCnt, swpCnt = sortAlgo.Trace(entry.Runs[0], noopEmit)
				}
				minMs, maxMs, sumMs := timesMs[0], timesMs[0], 0.0
				for _, t := range timesMs {
					if t < minMs {
						minMs = t
					}
					if t > maxMs {
						maxMs = t
					}
					sumMs += t
				}
				avgMs := sumMs / float64(len(timesMs))
				denom := avgMs
				if denom < 1e-9 {
					denom = 1e-9
				}
				resp.Benchmarks = append(resp.Benchmarks, BenchmarkMetric{
					Size:        entry.Size,
					MinMs:       round6(minMs),
					AvgMs:       round6(avgMs),
					MaxMs:       round6(maxMs),
					OpsPerSec:   round2(1000.0 / denom),
					Comparisons: cmpCnt,
					Swaps:       swpCnt,
				})
			}
		} else {
			const batch = 1000
			sink := 0
			for _, entry := range req.BenchmarkArrays {
				timesMs := make([]float64, 0, len(entry.Runs))
				for idx, runArr := range entry.Runs {
					tgt := target
					if idx < len(entry.Targets) {
						tgt = entry.Targets[idx]
					}
					t0 := time.Now()
					for b := 0; b < batch; b++ {
						sink ^= searchAlgo.Bench(runArr, tgt)
					}
					elapsed := time.Since(t0)
					timesMs = append(timesMs, (float64(elapsed.Nanoseconds())/float64(batch))/1_000_000.0)
				}
				cmpCnt, swpCnt := 0, 0
				if len(entry.Runs) > 0 {
					tgt0 := target
					if len(entry.Targets) > 0 {
						tgt0 = entry.Targets[0]
					}
					_, cmpCnt, swpCnt = searchAlgo.Trace(entry.Runs[0], tgt0, noopEmit)
				}
				minMs, maxMs, sumMs := timesMs[0], timesMs[0], 0.0
				for _, t := range timesMs {
					if t < minMs {
						minMs = t
					}
					if t > maxMs {
						maxMs = t
					}
					sumMs += t
				}
				avgMs := sumMs / float64(len(timesMs))
				denom := avgMs
				if denom < 1e-9 {
					denom = 1e-9
				}
				resp.Benchmarks = append(resp.Benchmarks, BenchmarkMetric{
					Size:        entry.Size,
					MinMs:       round6(minMs),
					AvgMs:       round6(avgMs),
					MaxMs:       round6(maxMs),
					OpsPerSec:   round2(1000.0 / denom),
					Comparisons: cmpCnt,
					Swaps:       swpCnt,
				})
			}
			if sink == 0x7fffffff {
				fmt.Fprint(os.Stderr, "")
			}
		}
	}

	out, err := json.Marshal(resp)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Marshal error: %v\n", err)
		os.Exit(1)
	}
	os.Stdout.Write(out)
}
