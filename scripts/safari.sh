#!/bin/sh
# Plays a test in Safari's engine, inside Playwright's own container: sh scripts/safari.sh [solo|multi|net|prod] [story,story]
# Needs the test server on port 8787 (pnpm run dev:test). The image weighs 1 GB: docker rmi it afterwards if you like.
cd "$(dirname "$0")/.." || exit 1
exec docker run --rm --network host --ipc host -u "$(id -u):$(id -g)" -e HOME=/tmp -e ENGINE=webkit -v "$PWD":/w -w /w mcr.microsoft.com/playwright:v1.66.1-noble node "scripts/${1:-solo}.mjs" http://localhost:8787/ $2
