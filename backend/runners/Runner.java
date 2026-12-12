import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class Runner {
    private static final class JsonParser {
        private final String s;
        private int pos = 0;

        JsonParser(String s) {
            this.s = s;
        }

        private void skipWs() {
            while (pos < s.length() && Character.isWhitespace(s.charAt(pos))) pos++;
        }

        Object parse() {
            skipWs();
            if (pos >= s.length()) throw new IllegalArgumentException("Unexpected EOF");
            char c = s.charAt(pos);
            return switch (c) {
                case '{' -> parseObject();
                case '[' -> parseArray();
                case '"' -> parseString();
                case 't' -> {
                    pos += 4;
                    yield Boolean.TRUE;
                }
                case 'f' -> {
                    pos += 5;
                    yield Boolean.FALSE;
                }
                case 'n' -> {
                    pos += 4;
                    yield null;
                }
                default -> parseNumber();
            };
        }

        private Map<String, Object> parseObject() {
            pos++;
            Map<String, Object> map = new LinkedHashMap<>();
            skipWs();
            if (pos < s.length() && s.charAt(pos) == '}') {
                pos++;
                return map;
            }
            while (true) {
                skipWs();
                String key = parseString();
                skipWs();
                if (s.charAt(pos) != ':') throw new IllegalArgumentException("Expected ':'");
                pos++;
                map.put(key, parse());
                skipWs();
                if (s.charAt(pos) == ',') pos++;
                else if (s.charAt(pos) == '}') {
                    pos++;
                    return map;
                } else throw new IllegalArgumentException("Expected ',' or '}'");
            }
        }

        private List<Object> parseArray() {
            pos++;
            List<Object> list = new ArrayList<>();
            skipWs();
            if (pos < s.length() && s.charAt(pos) == ']') {
                pos++;
                return list;
            }
            while (true) {
                list.add(parse());
                skipWs();
                if (s.charAt(pos) == ',') pos++;
                else if (s.charAt(pos) == ']') {
                    pos++;
                    return list;
                } else throw new IllegalArgumentException("Expected ',' or ']'");
            }
        }

        private String parseString() {
            pos++;
            StringBuilder sb = new StringBuilder();
            while (pos < s.length()) {
                char c = s.charAt(pos++);
                if (c == '"') return sb.toString();
                if (c == '\\') {
                    char e = s.charAt(pos++);
                    switch (e) {
                        case '"', '\\', '/' -> sb.append(e);
                        case 'n' -> sb.append('\n');
                        case 'r' -> sb.append('\r');
                        case 't' -> sb.append('\t');
                        default -> sb.append(e);
                    }
                } else {
                    sb.append(c);
                }
            }
            throw new IllegalArgumentException("Unterminated string");
        }

        private Number parseNumber() {
            int start = pos;
            if (s.charAt(pos) == '-') pos++;
            boolean isFloat = false;
            while (pos < s.length()) {
                char c = s.charAt(pos);
                if (c >= '0' && c <= '9') pos++;
                else if ((c == '.' || c == 'e' || c == 'E' || c == '+' || c == '-') && pos > start) {
                    isFloat = true;
                    pos++;
                } else break;
            }
            String num = s.substring(start, pos);
            return isFloat ? Double.parseDouble(num) : Long.parseLong(num);
        }
    }

    private static final class TraceStep {
        final int sequence;
        final String operation;
        final String codeRef;
        final int[] indices;
        final Long value;

        TraceStep(int sequence, String operation, String codeRef, int[] indices, Long value) {
            this.sequence = sequence;
            this.operation = operation;
            this.codeRef = codeRef;
            this.indices = indices;
            this.value = value;
        }
    }

    private static final class BenchMetric {
        final int size;
        final double minMs;
        final double avgMs;
        final double maxMs;
        final double opsPerSec;
        final long comparisons;
        final long swaps;

        BenchMetric(int size, double minMs, double avgMs, double maxMs, double opsPerSec, long comparisons, long swaps) {
            this.size = size;
            this.minMs = minMs;
            this.avgMs = avgMs;
            this.maxMs = maxMs;
            this.opsPerSec = opsPerSec;
            this.comparisons = comparisons;
            this.swaps = swaps;
        }
    }

    private static String escapeJson(String s) {
        StringBuilder sb = new StringBuilder(s.length() + 2);
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> sb.append(c);
            }
        }
        sb.append('"');
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
    private static long[] toLongArray(Object obj) {
        List<Object> list = (List<Object>) obj;
        long[] arr = new long[list.size()];
        for (int i = 0; i < list.size(); i++) {
            arr[i] = ((Number) list.get(i)).longValue();
        }
        return arr;
    }

    private static Algorithms.TraceOutput runSortTrace(String algo, long[] vals, Algorithms.TraceEmitter emit) {
        return switch (algo) {
            case "quicksort" -> Algorithms.quicksortTrace(vals, emit);
            case "bubble_sort" -> Algorithms.bubbleSortTrace(vals, emit);
            case "merge_sort" -> Algorithms.mergeSortTrace(vals, emit);
            case "insertion_sort" -> Algorithms.insertionSortTrace(vals, emit);
            case "counting_sort" -> Algorithms.countingSortTrace(vals, emit);
            case "radix_sort" -> Algorithms.radixSortTrace(vals, emit);
            default -> throw new IllegalArgumentException("Unsupported algorithm: " + algo);
        };
    }

    private static void runSortBench(String algo, long[] arr) {
        switch (algo) {
            case "quicksort" -> Algorithms.quicksortBench(arr);
            case "bubble_sort" -> Algorithms.bubbleSortBench(arr);
            case "merge_sort" -> Algorithms.mergeSortBench(arr);
            case "insertion_sort" -> Algorithms.insertionSortBench(arr);
            case "counting_sort" -> Algorithms.countingSortBench(arr);
            case "radix_sort" -> Algorithms.radixSortBench(arr);
            default -> throw new IllegalArgumentException("Unsupported algorithm: " + algo);
        }
    }

    private static Algorithms.TraceOutput runSearchTrace(String algo, long[] vals, long target, Algorithms.TraceEmitter emit) {
        return switch (algo) {
            case "binary_search" -> Algorithms.binarySearchTrace(vals, target, emit);
            case "ternary_search" -> Algorithms.ternarySearchTrace(vals, target, emit);
            case "linear_search" -> Algorithms.linearSearchTrace(vals, target, emit);
            default -> throw new IllegalArgumentException("Unsupported algorithm: " + algo);
        };
    }

    private static int runSearchBench(String algo, long[] arr, long target) {
        return switch (algo) {
            case "binary_search" -> Algorithms.binarySearchBench(arr, target);
            case "ternary_search" -> Algorithms.ternarySearchBench(arr, target);
            case "linear_search" -> Algorithms.linearSearchBench(arr, target);
            default -> throw new IllegalArgumentException("Unsupported algorithm: " + algo);
        };
    }

    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws IOException {
        ByteArrayOutputStream bufOut = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        int read;
        while ((read = System.in.read(chunk)) != -1) {
            bufOut.write(chunk, 0, read);
        }
        String raw = bufOut.toString(StandardCharsets.UTF_8);
        if (raw.trim().isEmpty()) {
            System.err.println("Empty stdin payload");
            System.exit(1);
        }

        Map<String, Object> root = (Map<String, Object>) new JsonParser(raw).parse();
        String algo = (String) root.get("algorithm");
        boolean isSort = switch (algo) {
            case "quicksort", "bubble_sort", "merge_sort", "insertion_sort", "counting_sort", "radix_sort" -> true;
            default -> false;
        };
        boolean isSearch = switch (algo) {
            case "binary_search", "ternary_search", "linear_search" -> true;
            default -> false;
        };
        if (!isSort && !isSearch) {
            System.err.println("Unsupported algorithm: " + algo);
            System.exit(1);
        }

        long target = 0;
        Object optsObj = root.get("options");
        if (optsObj instanceof Map<?, ?> opts && opts.get("target") instanceof Number n) {
            target = n.longValue();
        }

        long[] traceArray = root.get("trace_array") instanceof List<?> ? toLongArray(root.get("trace_array")) : null;
        List<Map<String, Object>> benchEntries = root.get("benchmark_arrays") instanceof List<?> list
                ? (List<Map<String, Object>>) list
                : List.of();

        long[] result = new long[0];
        long comparisons = 0;
        long swaps = 0;
        List<TraceStep> trace = new ArrayList<>();

        if (traceArray != null) {
            Algorithms.TraceEmitter emit = (op, ref, idx, val) ->
                    trace.add(new TraceStep(trace.size(), op, ref, idx, val));
            Algorithms.TraceOutput out = isSort
                    ? runSortTrace(algo, traceArray, emit)
                    : runSearchTrace(algo, traceArray, target, emit);
            result = out.result;
            comparisons = out.comparisons;
            swaps = out.swaps;
        }

        List<BenchMetric> benchmarks = new ArrayList<>();
        Algorithms.TraceEmitter noop = (op, ref, idx, val) -> {};
        if (!benchEntries.isEmpty()) {
            if (isSort) {
                long[] sample = ((List<Object>) benchEntries.get(0).get("runs")).isEmpty()
                        ? new long[] {5, 3, 1, 4, 2}
                        : toLongArray(((List<Object>) benchEntries.get(0).get("runs")).get(0));
                int warmLen = Math.min(sample.length, 100);
                for (int w = 0; w < 100; w++) {
                    runSortBench(algo, Arrays.copyOf(sample, warmLen));
                }

                for (Map<String, Object> entry : benchEntries) {
                    int size = ((Number) entry.get("size")).intValue();
                    List<Object> runsRaw = (List<Object>) entry.get("runs");
                    List<long[]> runs = new ArrayList<>(runsRaw.size());
                    for (Object r : runsRaw) runs.add(toLongArray(r));

                    double[] timesMs = new double[runs.size()];
                    for (int idx = 0; idx < runs.size(); idx++) {
                        long[] copy = Arrays.copyOf(runs.get(idx), runs.get(idx).length);
                        long t0 = System.nanoTime();
                        runSortBench(algo, copy);
                        long t1 = System.nanoTime();
                        timesMs[idx] = (t1 - t0) / 1_000_000.0;
                    }
                    long cmpCnt = 0, swpCnt = 0;
                    if (!runs.isEmpty()) {
                        Algorithms.TraceOutput st = runSortTrace(algo, runs.get(0), noop);
                        cmpCnt = st.comparisons;
                        swpCnt = st.swaps;
                    }
                    double minMs = Double.POSITIVE_INFINITY, maxMs = 0, sumMs = 0;
                    for (double t : timesMs) {
                        if (t < minMs) minMs = t;
                        if (t > maxMs) maxMs = t;
                        sumMs += t;
                    }
                    double avgMs = sumMs / Math.max(1, timesMs.length);
                    benchmarks.add(new BenchMetric(
                            size, minMs, avgMs, maxMs, 1000.0 / Math.max(avgMs, 1e-9), cmpCnt, swpCnt
                    ));
                }
            } else {
                long[] sample = ((List<Object>) benchEntries.get(0).get("runs")).isEmpty()
                        ? new long[] {1, 2, 3, 4, 5}
                        : toLongArray(((List<Object>) benchEntries.get(0).get("runs")).get(0));
                int sink = 0;
                for (int w = 0; w < 1000; w++) {
                    sink ^= runSearchBench(algo, sample, target);
                }
                final int batch = 2000;
                for (Map<String, Object> entry : benchEntries) {
                    int size = ((Number) entry.get("size")).intValue();
                    List<Object> runsRaw = (List<Object>) entry.get("runs");
                    List<long[]> runs = new ArrayList<>(runsRaw.size());
                    for (Object r : runsRaw) runs.add(toLongArray(r));
                    long[] targets = entry.get("targets") instanceof List<?> ? toLongArray(entry.get("targets")) : new long[0];

                    double[] timesMs = new double[runs.size()];
                    for (int idx = 0; idx < runs.size(); idx++) {
                        long[] arr = runs.get(idx);
                        long tgt = idx < targets.length ? targets[idx] : target;
                        long t0 = System.nanoTime();
                        for (int b = 0; b < batch; b++) {
                            sink ^= runSearchBench(algo, arr, tgt);
                        }
                        long t1 = System.nanoTime();
                        timesMs[idx] = ((t1 - t0) / (double) batch) / 1_000_000.0;
                    }
                    long cmpCnt = 0, swpCnt = 0;
                    if (!runs.isEmpty()) {
                        long tgt0 = targets.length > 0 ? targets[0] : target;
                        Algorithms.TraceOutput st = runSearchTrace(algo, runs.get(0), tgt0, noop);
                        cmpCnt = st.comparisons;
                        swpCnt = st.swaps;
                    }
                    double minMs = Double.POSITIVE_INFINITY, maxMs = 0, sumMs = 0;
                    for (double t : timesMs) {
                        if (t < minMs) minMs = t;
                        if (t > maxMs) maxMs = t;
                        sumMs += t;
                    }
                    double avgMs = sumMs / Math.max(1, timesMs.length);
                    benchmarks.add(new BenchMetric(
                            size, minMs, avgMs, maxMs, 1000.0 / Math.max(avgMs, 1e-9), cmpCnt, swpCnt
                    ));
                }
                if (sink == 0x7fffffff) System.err.print("");
            }
        }

        StringBuilder out = new StringBuilder(2048);
        out.append("{\"algorithm\":").append(escapeJson(algo));
        out.append(",\"language\":\"java\",\"result\":[");
        for (int i = 0; i < result.length; i++) {
            if (i > 0) out.append(',');
            out.append(result[i]);
        }
        out.append("],\"comparisons\":").append(comparisons);
        out.append(",\"swaps\":").append(swaps);
        out.append(",\"trace\":[");
        for (int i = 0; i < trace.size(); i++) {
            TraceStep st = trace.get(i);
            if (i > 0) out.append(',');
            out.append("{\"sequence\":").append(st.sequence);
            out.append(",\"operation\":").append(escapeJson(st.operation));
            out.append(",\"code_ref\":").append(escapeJson(st.codeRef));
            out.append(",\"indices\":[");
            for (int k = 0; k < st.indices.length; k++) {
                if (k > 0) out.append(',');
                out.append(st.indices[k]);
            }
            out.append(']');
            if (st.value != null) out.append(",\"value\":").append(st.value);
            out.append('}');
        }
        out.append("],\"benchmarks\":[");
        for (int i = 0; i < benchmarks.size(); i++) {
            BenchMetric b = benchmarks.get(i);
            if (i > 0) out.append(',');
            out.append(String.format(
                    Locale.ROOT,
                    "{\"size\":%d,\"min_ms\":%.6f,\"avg_ms\":%.6f,\"max_ms\":%.6f,\"ops_per_sec\":%.2f,\"comparisons\":%d,\"swaps\":%d}",
                    b.size, b.minMs, b.avgMs, b.maxMs, b.opsPerSec, b.comparisons, b.swaps
            ));
        }
        out.append("]}");
        System.out.print(out);
    }
}
