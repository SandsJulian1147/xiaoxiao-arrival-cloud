#!/bin/zsh
set -e

export PATH="/Users/zengxin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/zengxin/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:$PATH"

cd "/Users/zengxin/Documents/Codex/2026-07-01/new-chat/outputs/xiaoxiao-arrival-cloud"

pnpm install
pnpm dev
