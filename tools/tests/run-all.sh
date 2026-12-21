#!/bin/bash
# The whole suite. Node harnesses first because they are seconds, not
# minutes; the browser runs need the local server and a throwaway
# campaign each, and are torn down afterwards.
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
cd "$HERE/checks"
fail=0
echo "=== harnesses ==="
for f in $(ls *.mjs | grep -v '^_'); do
  if out=$(node "$f" 2>&1); then printf "ok    %s\n" "$f"
  else printf "FAIL  %s\n" "$f"; echo "$out" | grep -E "^FAIL|Error" | head -5; fail=1; fi
done

echo
echo "=== browser ==="
cd "$REPO"
pgrep -f "http.server 8903" >/dev/null || (python3 -m http.server 8903 >/dev/null 2>&1 &)
sleep 2
for t in cost place flow admin season boon wipe pick draft order roads tally bench share hub screens; do
  code="qa$t"
  python3 -I "$HERE/fork2.py" "$code" >/dev/null 2>&1
  # Wait for the fork to actually be readable before starting the
  # suite. Firebase takes a moment, and a suite that opens the page
  # first sees no campaign and fails for no reason — which cost two
  # false alarms before this loop was here.
  #
  # Ask for the campaign itself, not shallow=true: shallow answers the
  # moment the KEY exists, which is before the payload under it is
  # there. That gap is small and it is real, and it was still handing
  # out phantom failures — a war chest with nothing in it — long after
  # this loop was supposed to have closed it. Parse what comes back
  # and insist it has generals and a round, which is what a suite
  # needs to do anything at all.
  for _ in $(seq 1 40); do
    python3 -I - "$code" <<'EOF' && break
import json, sys, urllib.request
B = "https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app/campaigns"
try:
    raw = json.load(urllib.request.urlopen(f"{B}/{sys.argv[1]}/oldworld-campaign-v3.json"))
    c = json.loads(raw) if isinstance(raw, str) else raw
    sys.exit(0 if c and c.get("generals") and c.get("round") is not None else 1)
except Exception:
    sys.exit(1)
EOF
    sleep 1
  done
  if QA_CODE="$code" node "$HERE/browser/qa-$t.mjs" > /tmp/qa-$t.log 2>&1; then
    printf "ok    qa-%s  (%s)\n" "$t" "$(tail -1 /tmp/qa-$t.log)"
  else
    printf "FAIL  qa-%s\n" "$t"; grep -E "^FAIL" /tmp/qa-$t.log | head -6; fail=1
  fi
  python3 -I "$HERE/fork2.py" "$code" delete >/dev/null 2>&1
done
echo
[ $fail -eq 0 ] && echo "ALL GREEN" || echo "SOMETHING FAILED"
exit $fail
