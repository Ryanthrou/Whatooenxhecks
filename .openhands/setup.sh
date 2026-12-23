#!/usr/bin/env bash
# Workspace preparation for the lemo-opuscar skill (see .agents/skills/lemo-opuscar/SKILL.md).
# Runs before the agent's first turn on backends that load repository setup scripts.
# Deliberately not `set -e`: a missing optional tier must not block the conversation.
set -uo pipefail

log() { printf '[setup] %s\n' "$*"; }

if ! command -v ffmpeg >/dev/null 2>&1; then
  log "installing ffmpeg (required by the render pipeline)"
  { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; } \
    || log "WARN: ffmpeg install failed; the agent must install it before rendering"
fi

skill_dir=".agents/skills/lemo-opuscar"
if [ ! -d "$skill_dir" ]; then
  log "lemo-opuscar skill not present; nothing to prepare"
  exit 0
fi

# setup.sh is idempotent: it re-clones/updates the library into $HOME/lemo-opuscar
# and skips package tiers whose checksum markers already match.
log "fetching style library"
sh "$skill_dir/scripts/setup.sh" || log "WARN: library fetch failed (offline?); the skill can retry"

log "installing core packages (a few minutes on a fresh sandbox)"
sh "$skill_dir/scripts/setup.sh" deps || log "WARN: core package install failed; the skill can retry"

# Voice (TTS) and music (numba) tiers stay opt-in: `sh <skill>/scripts/setup.sh deps voice music`
