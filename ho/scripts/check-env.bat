@echo off
REM ============================================================
REM 环境检查脚本
REM 在部署前运行，确认电脑满足运行要求
REM ============================================================
setlocal enabledelayedexpansion
chcp 65001 >nul

echo ============================================
echo  环境检查工具
echo ============================================
echo.

set ALL_PASS=true

REM --- 检查 OS ---
echo [OS] 操作系统...
ver | findstr "10.0" >nul
if %errorlevel% equ 0 (
    echo ✅ Windows 10/11 ✓
) else (
    echo ⚠️ 未知操作系统
)
echo.

REM --- 检查 Docker ---
echo [Docker] Docker Desktop...
docker --version >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=3" %%a in ('docker --version 2^>^&1') do set DOCKER_VER=%%a
    echo ✅ Docker Desktop 已安装 (!DOCKER_VER!)
    docker ps >nul 2>&1
    if !errorlevel! equ 0 (
        echo ✅ Docker Desktop 运行中
    ) else (
        echo ⚠️ Docker Desktop 未运行
        set ALL_PASS=false
    )
) else (
    echo ❌ Docker Desktop 未安装
    echo    下载地址: https://www.docker.com/products/docker-desktop/
    set ALL_PASS=false
)
echo.

REM --- 检查 Node.js ---
echo [Node.js] ...
node --version >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=1" %%a in ('node --version 2^>^&1') do set NODE_VER=%%a
    echo ✅ Node.js !NODE_VER!
    for /f "tokens=1,2 delims=v." %%a in ('node --version 2^>^&1') do (
        set NODE_MAJOR=%%b
    )
    if !NODE_MAJOR! GEQ 18 (
        echo ✅ 版本满足要求 (>= 18)
    ) else (
        echo ⚠️ 版本过低，需要 18+
        set ALL_PASS=false
    )
) else (
    echo ❌ Node.js 未安装
    echo    下载地址: https://nodejs.org/
    set ALL_PASS=false
)
echo.

REM --- 检查 npm ---
echo [npm] ...
npm --version >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=1" %%a in ('npm --version 2^>^&1') do echo ✅ npm %%a
) else (
    echo ❌ npm 未安装
    set ALL_PASS=false
)
echo.

REM --- 检查 Git ---
echo [Git] ...
git --version >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=1-3" %%a in ('git --version 2^>^&1') do echo ✅ Git %%c
) else (
    echo ⚠️ Git 未安装（可选，用于克隆 OpenMAIC）
)
echo.

REM --- 检查 WSL ---
echo [WSL] ...
wsl --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ WSL 已安装
) else (
    echo ⚠️ WSL 未安装（使用 Docker 方式部署可不安装）
)
echo.

REM --- 检查端口 ---
echo [端口] 检查端口占用...
netstat -an | findstr ":3000 " >nul
if %errorlevel% equ 0 (
    echo ⚠️ 端口 3000 已被占用（Hermes Agent 默认端口）
    echo    建议修改 OpenMAIC 端口为 3001
) else (
    echo ✅ 端口 3000 可用
)
netstat -an | findstr ":8642 " >nul
if %errorlevel% equ 0 (
    echo ⚠️ 端口 8642 已被占用
) else (
    echo ✅ 端口 8642 可用
)
echo.

REM --- 总结 ---
echo ============================================
if "%ALL_PASS%"=="true" (
    echo ✅ 所有检查通过！可以开始部署。
) else (
    echo ⚠️ 存在未满足的条件，请解决后重试。
)
echo ============================================
echo.
pause
