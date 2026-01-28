#!/usr/bin/env bash
# Template to update SUPABASE_SERVICE_ROLE_KEY across common providers
# Usage (recommended): export SUPABASE_SERVICE_ROLE_KEY="<new_key>" && ./scripts/ci/update_service_role_secrets.sh

set -euo pipefail

if [ -z "${SUPABASE_SERVICE_ROLE_KEY:-}" ]; then
  echo "Set SUPABASE_SERVICE_ROLE_KEY environment variable before running this script."
  exit 2
fi

echo "Updating SUPABASE_SERVICE_ROLE_KEY in configured providers (only where CLI and config present)..."

# GitHub (requires gh CLI and repo permission). Update repo secret and optionally environment secret.
if command -v gh >/dev/null 2>&1; then
  if [ -n "${GITHUB_REPO:-}" ]; then
    echo "Updating GitHub repo secret for $GITHUB_REPO"
    printf "%s" "$SUPABASE_SERVICE_ROLE_KEY" | gh secret set SUPABASE_SERVICE_ROLE_KEY --repo "$GITHUB_REPO"
  else
    echo "Skipping GitHub: set GITHUB_REPO=owner/repo to enable"
  fi
else
  echo "gh CLI not found — skipping GitHub secret update"
fi

# Vercel (requires vercel CLI and token logged in). Project name via VERCEL_PROJECT
if command -v vercel >/dev/null 2>&1; then
  if [ -n "${VERCEL_PROJECT:-}" ]; then
    echo "Updating Vercel env var for project $VERCEL_PROJECT"
    vercel env add SUPABASE_SERVICE_ROLE_KEY production <<< "$SUPABASE_SERVICE_ROLE_KEY" || true
  else
    echo "Skipping Vercel: set VERCEL_PROJECT to enable"
  fi
else
  echo "vercel CLI not found — skipping Vercel"
fi

# Netlify (requires netlify CLI and logged in)
if command -v netlify >/dev/null 2>&1; then
  if [ -n "${NETLIFY_SITE_ID:-}" ]; then
    echo "Updating Netlify site env for $NETLIFY_SITE_ID"
    netlify env:set SUPABASE_SERVICE_ROLE_KEY "$SUPABASE_SERVICE_ROLE_KEY" --site "$NETLIFY_SITE_ID"
  else
    echo "Skipping Netlify: set NETLIFY_SITE_ID to enable"
  fi
else
  echo "netlify CLI not found — skipping Netlify"
fi

# Azure App Service
if command -v az >/dev/null 2>&1; then
  if [ -n "${AZURE_WEBAPP_NAME:-}" ] && [ -n "${AZURE_RG:-}" ]; then
    echo "Updating Azure App Service settings for $AZURE_WEBAPP_NAME"
    az webapp config appsettings set --name "$AZURE_WEBAPP_NAME" --resource-group "$AZURE_RG" --settings SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY"
  else
    echo "Skipping Azure: set AZURE_WEBAPP_NAME and AZURE_RG to enable"
  fi
else
  echo "az CLI not found — skipping Azure"
fi

# Heroku
if command -v heroku >/dev/null 2>&1; then
  if [ -n "${HEROKU_APP:-}" ]; then
    echo "Updating Heroku config for $HEROKU_APP"
    heroku config:set SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY" --app "$HEROKU_APP"
  else
    echo "Skipping Heroku: set HEROKU_APP to enable"
  fi
else
  echo "heroku CLI not found — skipping Heroku"
fi

echo "Template updates complete. Verify each platform's dashboard for the new value."
