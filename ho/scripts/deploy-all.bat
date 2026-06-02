@echo off
REM ============================================================
REM 完整部署流程脚本
REM 一键完成 Hermes + OpenMAIC 对接测试
REM ============================================================
setlocal enabledelayedexpansion
chcp 65001 >nul

echo ============================================
echo  教师 AI 分身 - 完整部署流程
echo ============================================
echo.

REM --- 步骤 1: 环境检查 ---
echo [步骤 1/5] 执行环境检查...
call "%~dp0check-env.bat"
echo.

REM --- 步骤 2: 部署 Hermes ---
echo [步骤 2/5] 部署 Hermes Agent...
call "%~dp0deploy-hermes.bat"
echo.

REM --- 步骤 3: 配置智能体 ---
echo [步骤 3/5] 创建教师智能体配置...
echo    配置文件位置: ..\config\hermes-agent\teacher-profile.md
echo    请登录 http://localhost:9119 创建智能体
echo    将 teacher-profile.md 中的内容填入"角色描述"
echo.

REM --- 步骤 4: 发布 API ---
echo [步骤 4/5] 发布教师 API...
echo    参考以下步骤：
echo    1. 登录 Hermes Dashboard (http://localhost:9119)
echo    2. 进入智能体详情 → API 管理
echo    3. 点击"发布 API"，获取 API Key
echo    4. 保存 API Key 到安全位置
echo.

REM --- 步骤 5: 配置 OpenMAIC ---
echo [步骤 5/5] 配置 OpenMAIC 对接...
echo    1. 确保 OpenMAIC 正在运行 (npm run dev)
echo    2. 使用 adpater 目录中的代码进行 API 对接测试
echo    3. 运行: cd ..\adapter && npm install && npm run test
echo.

echo ============================================
echo  部署流程完成！
echo.
echo  访问地址:
echo  Hermes Dashboard:  http://localhost:9119
echo  Hermes API:        http://localhost:8642/v1
echo  OpenMAIC:          http://localhost:3001
echo ============================================
echo.
pause
