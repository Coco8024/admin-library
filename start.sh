#!/bin/bash
# 行政资料库 - 服务器+隧道一键启动脚本
# 用法: bash start.sh
# 停止: bash stop.sh

APP_DIR="/Users/xixi/WorkBuddy/2026-08-15-08-37-26/app"
NODE_BIN="/Users/xixi/.workbuddy/binaries/node/versions/22.22.2/bin/node"
LT_NODE_PATH="/Users/xixi/.workbuddy/binaries/node/workspace/node_modules"
PORT=3210
PID_FILE="$APP_DIR/.run_pids"

# 杀掉旧进程
if [ -f "$PID_FILE" ]; then
  for pid in $(cat "$PID_FILE"); do
    kill "$pid" 2>/dev/null
  done
  rm -f "$PID_FILE"
fi

# 1. 启动 Express 服务器
cd "$APP_DIR"
"$NODE_BIN" server/index.js &
SERVER_PID=$!
echo "$SERVER_PID" > "$PID_FILE"

# 2. 等待服务器就绪
sleep 2

# 3. 启动 localtunnel 隧道
NODE_PATH="$LT_NODE_PATH" "$NODE_BIN" "$APP_DIR/tools/tunnel.cjs" &
TUNNEL_PID=$!
echo "$TUNNEL_PID" >> "$PID_FILE"

# 4. 等待隧道URL输出
sleep 5

echo ""
echo "========================================"
echo "  行政资料库已启动"
echo "========================================"
echo ""
echo "  本地访问: http://localhost:3210"
echo "  公网链接: https://fifty-parts-sleep.loca.lt"
echo ""
echo "  演示账号:"
echo "    超管 13800000001 / 0001"
echo "    管理员 13800000002 / 0002"
echo "    普通用户 13800000003 / 0003"
echo ""
echo "  停止服务: bash stop.sh"
echo "========================================"
