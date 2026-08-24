#!/bin/bash
# 行政资料库 - 停止脚本
APP_DIR="/Users/xixi/WorkBuddy/2026-08-15-08-37-26/app"
PID_FILE="$APP_DIR/.run_pids"

if [ -f "$PID_FILE" ]; then
  for pid in $(cat "$PID_FILE"); do
    kill "$pid" 2>/dev/null
  done
  rm -f "$PID_FILE"
  echo "服务已停止"
else
  echo "没有找到运行中的服务"
fi
