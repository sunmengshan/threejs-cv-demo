@echo off
setlocal
set CLOUDFLARE_API_TOKEN=Iuzt8qS7lCHmejt7i2afrpkRtQpGyN5TarLywAsu
set ACCOUNT_ID=f50317882b5cb442b422d560725809c0

echo Deploying to Cloudflare Pages...
echo API Token: %CLOUDFLARE_API_TOKEN%
echo Account ID: %ACCOUNT_ID%

npx wrangler pages deploy . --project-name=smsd2026129-demo --branch=main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ==================================
    echo Deployment Successful!
    echo ==================================
    echo Visit: https://smsd2026129-demo.pages.dev
    echo ==================================
) else (
    echo.
    echo ==================================
    echo Deployment Failed
    echo ==================================
    echo Please check your API Token permissions
    echo Visit: https://dash.cloudflare.com/%ACCOUNT_ID%/api-tokens
    echo ==================================
)

pause
