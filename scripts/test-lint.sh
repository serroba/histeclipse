#!/bin/sh
# Run by hand after changing type-aware lint. Leave it out of CI to avoid a second full run.
set -eu
cd "$(dirname "$0")/.."
probe=$(mktemp -d src/test/lint-probe.XXXXXX)
cleanup() {
  rm -f "$probe/caller.ts" "$probe/dependency.ts"
  rmdir "$probe"
}
trap cleanup EXIT

echo 'export declare function read(): number;' > "$probe/dependency.ts"
cat > "$probe/caller.ts" <<'TS'
import { read } from './dependency';
export function run(): void {
  read();
}
TS
pnpm exec eslint "$probe/caller.ts" --max-warnings=0

# Only the dependency changes. The caller now drops a promise.
echo 'export declare function read(): Promise<number>;' > "$probe/dependency.ts"
expect_dropped_promise() {
  status=0
  output=$("$@" 2>&1) || status=$?
  printf '%s\n' "$output"
  test "$status" -eq 1
  printf '%s\n' "$output" | grep -Fq "$probe/caller.ts"
  printf '%s\n' "$output" | grep -Fq '@typescript-eslint/no-floating-promises'
  printf '%s\n' "$output" | grep -Fq '1 error, 0 warnings'
}
expect_dropped_promise pnpm exec eslint "$probe/caller.ts" --max-warnings=0
expect_dropped_promise pnpm lint
