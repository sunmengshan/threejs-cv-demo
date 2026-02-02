@echo off
set CLOUDFLARE_API_TOKEN=EZ6mK71vl4f7-MSj47YseHtM9-qzlNm1iNfa9aNs
set WRANGLER_CACHE_DIR=%USERPROFILE%\.wrangler-cache
cd gesture-particle-art
wrangler pages deploy . --project-name=smsd2026129-demo
