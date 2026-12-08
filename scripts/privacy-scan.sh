#!/usr/bin/env bash
# Fails if anything that looks like a secret or personal data is about to be published.
# Usage: scripts/privacy-scan.sh [extra-pattern ...]
set -u
cd "$(dirname "$0")/.."
patterns=(
  '[A-Za-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook|icloud|proton)\.[a-z]+'   # personal email addresses
  'sk-[A-Za-z0-9]{20,}'                      # OpenAI-style keys
  'AIza[0-9A-Za-z_-]{30,}'                   # Google API keys
  '[0-9]{8,}-[a-z0-9]{20,}\.apps\.googleusercontent\.com'  # OAuth client ids
  '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}'  # UUIDs (e.g. database ids)
  '-----BEGIN [A-Z ]*PRIVATE KEY-----'
  '[A-Za-z]:\\\\Users\\\\'                   # Windows home paths
  '/home/[a-z]+/|/Users/[a-z]+/'             # Unix home paths
  '[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev'     # concrete workers.dev deployments
  "$@"
)
fail=0
for p in "${patterns[@]}"; do
  hits=$(git ls-files -co --exclude-standard | grep -v -E '^(extension/freq/|package-lock\.json$|scripts/privacy-scan\.sh$)' | xargs -d '\n' grep -nIE -e "$p" 2>/dev/null | grep -vE 'example\.|placeholder="https://dualcue\.example' || true)
  if [ -n "$hits" ]; then echo "✗ pattern: $p"; echo "$hits" | head -20; fail=1; fi
done
[ $fail -eq 0 ] && echo "✓ privacy scan clean" || exit 1
