#!/usr/bin/env bash
# An army sheet per general, from the live campaign.
#
# Reads the campaign straight out of the database so the sheets cannot
# be stale, takes the unit data from the campaign's own catalogue, and
# writes one PDF per general.
#
#   tools/sheets/sheets.sh                  # the live campaign
#   CAMPAIGN=yeartest tools/sheets/sheets.sh
#   tools/sheets/sheets.sh some-campaign.json
#
# Needs python3 with weasyprint.
set -e
cd "$(dirname "$0")"
python3 -I sheet.py "$@"
