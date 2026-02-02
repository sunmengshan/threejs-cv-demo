@echo off
echo Clearing API token environment variable...
set CLOUDFLARE_API_TOKEN=

echo Starting wrangler login...
echo This will open your browser for OAuth authentication.
echo.
npx wrangler login

echo.
echo Login complete! Now deploying...
npx wrangler pages deploy . --project-name=smsd2026129-demo --branch=main

echo.
echo Deployment complete!
echo Your site will be available at: https://smsd2026129-demo.pages.dev
pause
