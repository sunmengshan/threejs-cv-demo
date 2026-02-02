@echo off
echo Setting Cloudflare API Token...
set CLOUDFLARE_API_TOKEN=Iuzt8qS7lCHmejt7i2afrpkRtQpGyN5TarLywAsu
echo API Token configured

echo Deploying to Cloudflare Pages...
npx wrangler pages deploy . --project-name=smsd2026129-demo --branch=main

echo Deployment complete!
pause
