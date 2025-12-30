@echo off@echo off

echo ========================================echo ========================================

echo WebDocSach Database Setupecho WebDocSach Database Setup

echo ========================================echo ========================================

echo.echo.

echo This script will setup the WebDocSach database.echo This script will setup the WebDocSach database.

echo.echo.

echo WARNING: This will DROP existing 'webdocsach' database if it exists!echo WARNING: This will DROP existing 'webdocsach' database if it exists!

echo Press Ctrl+C to cancel or any key to continue...echo Press Ctrl+C to cancel or any key to continue...

pause >nulpause >nul

echo.echo.

echo Setting up database...echo Setting up database...

echo.echo.

cd /d "%~dp0"cd /d ""

c:\xampp\mysql\bin\mysql.exe -u root -e "DROP DATABASE IF EXISTS webdocsach;"c:\xampp\mysql\bin\mysql.exe -u root -e "DROP DATABASE IF EXISTS webdocsach;"

c:\xampp\mysql\bin\mysql.exe -u root < main/webdocsach_final_complete.sqlc:\xampp\mysql\bin\mysql.exe -u root < main/webdocsach_final_complete.sql

echo.echo.

if %ERRORLEVEL% == 0 (echo ========================================

    echo ========================================echo Database setup completed!

    echo Success: Database setup completed successfully!echo You can now access WebDocSach

    echo You can now access WebDocSachecho ========================================

    echo ========================================pause

) else (
    echo ========================================
    echo Error: Problem occurred during setup
    echo Please check MySQL service and try again
    echo ========================================
)
pause