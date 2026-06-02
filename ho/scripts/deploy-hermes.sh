#!/bin/bash
# ============================================================
# Hermes Agent 一键部署脚本 (Linux/macOS)
# 使用 Docker 部署教师 AI 分身
# ============================================================

set -e

echo "============================================"
echo " Hermes Agent 一键部署工具 (Docker)"
echo "============================================"
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOCKER_DIR="$SCRIPT_DIR/../docker"

# 步骤 1: 检查 Docker
echo "[1/5] 检查 Docker..."
if ! docker ps >/dev/null 2>&1; then
    echo "❌ Docker 未运行，请先启动 Docker"
    exit 1
fi
echo "✅ Docker 运行正常"
echo ""

# 步骤 2: 创建数据目录
echo "[2/5] 创建数据持久化目录..."
mkdir -p "$DOCKER_DIR/data"
echo "✅ 数据目录已创建"
echo ""

# 步骤 3: 检查 API Key
echo "[3/5] 检查 API Key 配置..."
if [ ! -f "$DOCKER_DIR/data/.env" ]; then
    echo "⚠️ 未检测到 API Key 配置"
    echo "   运行配置向导..."
    cd "$DOCKER_DIR"
    docker compose run --rm hermes-agent setup
fi
echo "✅ API Key 已配置"
echo ""

# 步骤 4: 启动服务
echo "[4/5] 启动 Hermes Agent 服务..."
cd "$DOCKER_DIR"
docker compose up -d
echo "✅ Hermes Agent 已启动"
echo ""

# 步骤 5: 验证
echo "[5/5] 验证服务状态..."
sleep 5
if docker ps --filter "name=hermes-agent" --format "{{.Status}}" | grep -q "Up"; then
    echo "✅ Hermes Agent 运行中！"
    echo ""
    echo "============================================"
    echo " 服务访问地址:"
    echo " API 服务:    http://localhost:8642"
    echo " Dashboard:   http://localhost:9119"
    echo ""
    echo " 常用命令:"
    echo " 查看日志:    docker compose -f $DOCKER_DIR/docker-compose.yaml logs -f"
    echo " 停止服务:    docker compose -f $DOCKER_DIR/docker-compose.yaml down"
    echo "============================================"
else
    echo "⚠️ 服务启动中，请稍后检查状态"
    echo "   查看日志: docker compose -f $DOCKER_DIR/docker-compose.yaml logs -f"
fi
echo ""
