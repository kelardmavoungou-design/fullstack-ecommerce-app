@echo off
echo ========================================
echo  CORRECTION LIVRAISON - RESTART BACKEND
echo ========================================
echo.

echo [1/3] Navigation vers le dossier backend...
cd /d "%~dp0backend"
if errorlevel 1 (
    echo ERREUR: Impossible d'acceder au dossier backend
    pause
    exit /b 1
)
echo OK - Dossier backend

echo.
echo [2/3] Regeneration du client Prisma...
call npx prisma generate
if errorlevel 1 (
    echo ERREUR: Echec de la regeneration Prisma
    echo Assurez-vous que le serveur backend est arrete
    pause
    exit /b 1
)
echo OK - Client Prisma regenere

echo.
echo [3/3] Demarrage du serveur backend...
echo.
echo ========================================
echo  SERVEUR BACKEND EN COURS D'EXECUTION
echo ========================================
echo.
call npm start

pause
