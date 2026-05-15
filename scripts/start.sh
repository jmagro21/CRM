#!/bin/sh
set -e

# Apply database schema changes
echo "Running prisma db push..."
node node_modules/prisma/build/index.js db push --accept-data-loss
echo "prisma db push done"

# Create admin user if not exists
echo "Seeding admin user..."
node scripts/seed-admin.js
echo "Seed done"

# Start the application
exec node server.js
