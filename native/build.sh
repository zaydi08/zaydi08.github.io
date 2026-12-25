#!/usr/bin/env bash
# Compiles the physics engine to WebAssembly. Needs Emscripten (emcc) on the PATH.
# Usage: native/build.sh /path/to/physics-engine
set -euo pipefail
cd "$(dirname "$0")"
ENGINE="${1:?path to a physics-engine checkout}/engine"
emcc -std=c++23 -O3 -msimd128 -I"$ENGINE/include" tomb.cpp "$ENGINE"/src/*.cpp \
  -sMODULARIZE -sEXPORT_ES6 -sSINGLE_FILE -sENVIRONMENT=web,node -sALLOW_MEMORY_GROWTH \
  -sEXPORTED_RUNTIME_METHODS=HEAPF32 -o ../lib/engine.js
