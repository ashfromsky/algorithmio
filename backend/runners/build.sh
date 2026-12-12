#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
BACKEND_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
BIN_DIR="$SCRIPT_DIR/bin"
JAVA_OUT="$BIN_DIR/java"

mkdir -p "$BIN_DIR" "$JAVA_OUT"

echo "Building Go runner..."
(cd "$SCRIPT_DIR" && go build -o "$BIN_DIR/runner_go" ./runner.go)

echo "Building Rust runner..."
rustc -O "$SCRIPT_DIR/runner.rs" -o "$BIN_DIR/runner_rust"

echo "Building C++ runner..."
g++ -O3 -std=c++20 "$SCRIPT_DIR/runner.cpp" -o "$BIN_DIR/runner_cpp"

echo "Building Java runner..."
javac -d "$JAVA_OUT" \
  "$BACKEND_DIR/algorithms/implementations/java/Algorithms.java" \
  "$SCRIPT_DIR/Runner.java"

echo "All compiled runners built in $BIN_DIR"
