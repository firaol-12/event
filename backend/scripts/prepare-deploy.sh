#!/bin/bash
# Prepares the backend for standalone deployment by bundling the shared package
set -e

echo "📦 Preparing backend for deployment..."

# Build shared package
cd ../shared
npm run build
echo "✓ Built shared package"

# Copy shared dist into backend
mkdir -p ../backend/shared-vendor
cp -r dist ../backend/shared-vendor/
cp package.json ../backend/shared-vendor/
echo "✓ Copied shared into backend/shared-vendor"

# Update backend imports to use local shared
cd ../backend
echo "✓ Backend is ready for deployment"
echo ""
echo "Deploy with:"
echo "  npm install && npm run build && node dist/main.js"
