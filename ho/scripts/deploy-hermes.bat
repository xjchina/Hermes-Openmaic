@echo off
REM ============================================================
REM Hermes Agent 一键部署脚本 (Windows)
REM 使用 Docker 部署教师 AI 分身
REM ============================================================
setlocal enabledelayedexpansion
chcp 65001 >nul

echo ============================================
echo  Hermes Agent 一键部署工具 (Docker)
echo ============================================
echo.

REM --- 步骤 1: 检查 Docker ---
echo [1/5] 检查 Docker Desktop...
docker ps >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker Desktop 未运行，请先启动 Docker Desktop
    echo    启动方法：开始菜单 → Docker Desktop
    pause
    exit /b 1
)
echo ✅ Docker Desktop 运行正常
echo.

REM --- 步骤 2: 创建数据目录 ---
echo [2/5] 创建数据持久化目录...
if not exist "%~dp0..\docker\data" (
    mkdir "%~dp0..\docker\data"
    echo ✅ 数据目录已创建
) else (
    echo ✅ 数据目录已存在
)
echo.

REM --- 步骤 3: 检查 API Key ---
echo [3/5] 检查 API Key 配置...
if exist "%~dp0..\docker\data\.env" (
    echo ✅ API Key 已配置
) else (
    echo ⚠️ 未检测到 API Key 配置
    echo    请在启动前配置 API Key：
    echo    方法 1：运行 docker compose run --rm hermes-agent setup 按向导配置
    echo    方法 2：手动创建文件 %~dp0..\docker\data\.env，内容参考：
    echo        DEEPSEEK_API_KEY=sk-your-key-here
    echo.
    echo    启动后仍需配置，按任意键继续...
    pause >nul
)
echo.

REM --- 步骤 4: 启动服务 ---
echo [4/5] 启动 Hermes Agent 服务...
cd /d "%~dp0..\docker"
docker compose up -d
if %errorlevel% neq 0 (
    echo ❌ 启动失败，请检查日志
    pause
    exit /b 1
)
echo ✅ Hermes Agent 已启动
echo.

REM --- 步骤 5: 验证服务 ---
echo [5/5] 验证服务状态...
timeout /t 5 /nobreak >nul
docker ps --filter "name=hermes-agent" --format "{{.Status}}" | findstr "Up" >nul
if %errorlevel% equ 0 (
    echo ✅ Hermes Agent 运行中！
    echo.
    echo ============================================
    echo  服务访问地址：
    echo  API 服务:    http://localhost:8642
    echo  Dashboard:   http://localhost:9119
    echo.
    echo  常用命令：
    echo  查看日志:    docker compose -f "%~dp0..\docker\docker-compose.yaml" logs -f
    echo  停止服务:    docker compose -f "%~dp0..\docker\docker-compose.yaml" down
    echo  重启服务:    docker compose -f "%~dp0..\docker\docker-compose.yaml" restart
    echo ============================================
) else (
    echo ⚠️ 服务启动中，请稍后检查状态
    echo   查看日志: docker compose -f "%~dp0..\docker\docker-compose.yaml" logs -f
)
echo.
pause
