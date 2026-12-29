#!/bin/bash

# Clean cache
echo "🧹 Cleaning cache..."
rm -rf ~/.cache/puppeteer/* -y

echo "🧪 Running audit regression tests..."
pnpm --filter "lighthouse-plugin-ecoindex-courses..." build || exit 1
node --test test/*.test.mjs || exit 1
pnpm --filter @ecoindex-lh-test/courses test:unit || exit 1

# Run every package even if one fails, then report a global status
status=0

# Start test server for the entire session
echo "🚀 Starting test server..."
node ./test/ensure-test-server.mjs start

# Test in first to install the browser
echo "📦 Testing @ecoindex-lh-test/courses (installing browser)..."
turbo test --filter @ecoindex-lh-test/courses || status=1

# Test in after to have the browser installed
echo "🧪 Testing @ecoindex-lh-test/plugin-core..."
turbo test --filter @ecoindex-lh-test/plugin-core || status=1

echo "🧪 Testing @ecoindex-lh-test/cli..."
turbo test --filter @ecoindex-lh-test/cli || status=1

echo "🧪 Testing @ecoindex-lh-test/test-org-thegreenwebfoundation-api..."
turbo test --filter @ecoindex-lh-test/test-org-thegreenwebfoundation-api || status=1

# Stop test server
echo "🛑 Stopping test server..."
node ./test/ensure-test-server.mjs stop

if [ "$status" -ne 0 ]; then
  echo "❌ Some tests failed (see output above)"
  exit 1
fi
echo "🎉 All tests completed!"
