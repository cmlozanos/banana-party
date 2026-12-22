# Bundle sync only writes this repository; provide the canonical data directory explicitly.
.DEFAULT_GOAL := help
LEARNING_SOURCE ?=
.PHONY: sync-gates check-gates

sync-gates:
	node tools/sync-learning-gate.mjs --source "$(LEARNING_SOURCE)"

check-gates:
	node tools/sync-learning-gate.mjs --check $(if $(LEARNING_SOURCE),--source "$(LEARNING_SOURCE)")

check: check-gates

.PHONY: run help install build check test icons

PORT ?= 8000
HOST ?= localhost

help:
	@echo "🍌 Banana Party - make run"

install:
	npm ci

build:
	node tools/build.cjs

check:
	node tools/check.cjs
	node tools/lessons-check.cjs

# Browser checks include 64px bottom clearance, rotation/offline layout and native hold/release input.
# CHROME95_PATH selects the legacy engine; SCREENSHOT_DIR saves the four viewport screenshots.
test:
	node tools/browser-check.cjs

icons:
	node tools/icons.cjs

run:
	@if command -v python3 > /dev/null 2>&1; then \
		python3 -m http.server $(PORT) --bind $(HOST); \
	elif command -v python > /dev/null 2>&1; then \
		python -m SimpleHTTPServer $(PORT); \
	elif command -v node > /dev/null 2>&1; then \
		npx -y http-server -p $(PORT) -a $(HOST); \
	else \
		echo "❌ Error: Instala Python 3 o Node.js"; \
		exit 1; \
	fi
