#!/usr/bin/env bash
# Build the players' handbook from the app, and prove it before it goes out.
#
# The app is the only source of truth. Nothing here restates a rule:
# extract.py lifts the prose and every table straight out of app.jsx,
# build.py sets them, verify.py reads the finished PDF back and compares
# it against what was lifted, and spill.py checks no section straddles a
# page break it could have avoided.
#
# Needs: node (to evaluate the tables), python3 with reportlab and pypdf,
# and the Cardo and Crimson Text families installed.
set -e
cd "$(dirname "$0")"
# No pipe here. A pipeline reports the exit status of its last
# command, so `extract.py | tail` turned a dead extractor into a
# success and the build carried on with stale rules.
echo "=== lifting the rules out of the app ==="   && python3 -I extract.py
echo "=== building ==="                           && python3 -I build.py  | tail -1
echo "=== checking it against the app ==="        && python3 -I verify.py | tail -1
echo "=== checking the layout ==="                && python3 -I spill.py
