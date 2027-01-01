#!/bin/bash
# Migrates the database schema and seed data to Neon
# Usage: NEON_URL="postgresql://..." ./scripts/migrate-to-neon.sh

set -e

if [ -z "$NEON_URL" ]; then
  echo "Error: NEON_URL environment variable is required"
  echo "Usage: NEON_URL='postgresql://user:pass@host/db?sslmode=require' ./scripts/migrate-to-neon.sh"
  exit 1
fi

echo "🔧 Updating DATABASE_URL in .env..."
if grep -q "^DATABASE_URL=" .env; then
  # Backup current .env
  cp .env .env.backup
  # Replace DATABASE_URL (escape special chars in sed)
  ESCAPED_URL=$(echo "$NEON_URL" | sed 's/[\/&]/\\&/g')
  sed -i "s|^DATABASE_URL=.*|DATABASE_URL=$ESCAPED_URL|" .env
else
  echo "DATABASE_URL=$NEON_URL" >> .env
fi

echo "✓ DATABASE_URL updated"
echo ""
echo "🗄️  Running migrations..."
npm run db:migrate

echo ""
echo "🌱 Seeding demo data (events, organizers, users)..."
npm run db:seed

echo ""
echo "✅ Migration complete!"
echo "   Your Neon database now has:"
echo "   • All tables created"
echo "   • Demo events with images"
echo "   • Demo accounts (customer, organizer, admin)"
echo ""
echo "   Test accounts:"
echo "   • Customer: hanna@demo.elite-events.dev / elite-events-demo1"
echo "   • Organizer: abel@demo.elite-events.dev / elite-events-demo1"
echo "   • Admin: admin@demo.elite-events.dev / elite-events-demo1"
