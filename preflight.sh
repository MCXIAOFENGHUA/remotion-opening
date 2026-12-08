#!/usr/bin/env bash
# 渲染前体检：任何一项不通过就立刻退出，不要等渲染半小时才报错。
# 用法：bash preflight.sh [项目目录]
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
DIR="${1:-$HERE/opening}"
FAIL=0
ok(){   printf '  [OK]   %s\n' "$1"; }
bad(){  printf '  [FAIL] %s\n' "$1"; FAIL=1; }
warn(){ printf '  [WARN] %s\n' "$1"; }

echo "== 1/8 平台与 Node =="
echo "  架构：$(uname -m)　系统：$(uname -s)"
if ! command -v node >/dev/null 2>&1; then
  bad "没装 Node.js（需要 18+）"
else
  MAJ="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$MAJ" -lt 18 ]; then bad "Node $(node -v) 太低，需要 18+"; else ok "Node $(node -v)"; fi
fi
command -v npm >/dev/null 2>&1 && ok "npm $(npm -v)" || bad "没有 npm"

echo "== 2/8 项目文件 =="
for f in package.json src/index.tsx remotion.config.ts public/music.mp3 public/sfx/drum.wav; do
  [ -e "$DIR/$f" ] && ok "$f" || bad "缺 $f"
done

echo "== 3/8 配置是否残留写死路径 =="
if grep -qE '^\s*Config\.setConcurrency' "$DIR/remotion.config.ts" 2>/dev/null; then
  bad "config 里写死了 setConcurrency，会覆盖命令行 --concurrency"
else
  ok "并发未被写死，可用 --concurrency 调"
fi
if grep -qE '^\s*Config\.setBrowserExecutable\(.\/root' "$DIR/remotion.config.ts" 2>/dev/null; then
  bad "config 里写死了本机 Chrome 路径"
else
  ok "没有写死本机 Chrome 路径"
fi

echo "== 4/8 中文字体 =="
if command -v fc-list >/dev/null 2>&1; then
  if fc-list :lang=zh 2>/dev/null | grep -q .; then ok "已装中文字体"
  else bad "没有中文字体，中文标题会变方块 → apt install fonts-noto-cjk"; fi
else
  warn "没有 fc-list，无法确认字体；Debian/Ubuntu: apt install fonts-noto-cjk"
fi

echo "== 5/8 磁盘与内存 =="
AVAIL_KB="$(df -Pk "$DIR" | awk 'NR==2{print $4}')"
AVAIL_GB=$(( AVAIL_KB / 1024 / 1024 ))
[ "$AVAIL_GB" -ge 3 ] && ok "可用磁盘 ${AVAIL_GB}GB" || bad "可用磁盘仅 ${AVAIL_GB}GB，渲染需要 3GB 以上"
MEM_MB="$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)"
[ "$MEM_MB" -ge 1500 ] && ok "可用内存 ${MEM_MB}MB" || warn "可用内存仅 ${MEM_MB}MB，可能被 OOM，建议降并发"

echo "== 6/8 依赖安装 =="
cd "$DIR" || { bad "进不去 $DIR"; exit 1; }
if [ ! -d node_modules ]; then
  echo "  npm install（首次约 2–5 分钟）..."
  if npm install --no-audit --no-fund >/tmp/npm_install.log 2>&1; then ok "npm install 完成"
  else bad "npm install 失败，看 /tmp/npm_install.log"; tail -5 /tmp/npm_install.log; fi
else
  ok "node_modules 已存在"
fi

echo "== 7/8 compositor 自带的 ffmpeg/ffprobe 能否运行 =="
# 这是最容易踩的坑：libav*.so 就在 compositor 目录里，
# 但 ffprobe 启动时找不到就会报 "libavdevice.so: cannot open shared object file"。
COMP="$(node -e '
const {existsSync,readdirSync}=require("fs");const path=require("path");
const name=`compositor-linux-${process.arch==="arm64"?"arm64":"x64"}-gnu`;
const direct=path.join("node_modules","@remotion",name);
if(existsSync(direct)){console.log(path.resolve(direct));process.exit(0)}
const pnpm=path.join("node_modules",".pnpm");
if(existsSync(pnpm)){const hit=readdirSync(pnpm).find(d=>d.startsWith(`@remotion+${name}@`));
if(hit){const p=path.join(pnpm,hit,"node_modules","@remotion",name);if(existsSync(p)){console.log(path.resolve(p));process.exit(0)}}}
' 2>/dev/null)"
if [ -z "$COMP" ]; then
  bad "找不到 @remotion/compositor-linux-*-gnu（npm install 没装成功？）"
else
  ok "compositor：$COMP"
  if [ -x "$COMP/ffprobe" ]; then
    if LD_LIBRARY_PATH="$COMP:${LD_LIBRARY_PATH:-}" "$COMP/ffprobe" -version >/dev/null 2>&1; then
      ok "自带 ffprobe 可运行（libav*.so 能加载）"
    else
      bad "自带 ffprobe 起不来，通常就是 libav*.so 找不到"
      LD_LIBRARY_PATH="$COMP:${LD_LIBRARY_PATH:-}" "$COMP/ffprobe" -version 2>&1 | head -3 | sed 's/^/    /'
    fi
  else
    warn "compositor 目录里没有 ffprobe（版本差异，通常仍可用）"
  fi
fi

echo "== 8/8 冒烟测试（真正拉起 Chromium 渲 6 帧）=="
if [ "$FAIL" = "1" ]; then
  warn "前面有失败项，跳过冒烟测试"
else
  SMOKE=/tmp/preflight_smoke.mp4
  rm -f "$SMOKE"
  if timeout 300 npx remotion render Opening "$SMOKE" --frames=0-5 --concurrency=1 --log=error >/tmp/preflight_smoke.log 2>&1 \
     && [ -s "$SMOKE" ]; then
    ok "冒烟测试通过：浏览器、compositor、编码器都正常"
    rm -f "$SMOKE"
  else
    bad "冒烟测试失败 —— 全片渲染也一定会失败，先修这里"
    echo "  --- 关键报错 ---"
    grep -iE 'error|failed|cannot|missing|SIGTRAP|ENOENT|shared libraries' /tmp/preflight_smoke.log | head -8 | sed 's/^/    /'
    echo "  --- 对症下药 ---"
    echo "    libav*.so / shared libraries → 确认 node_modules 里有 compositor-linux-*-gnu，重跑 npm install"
    echo "    Failed to launch the browser    → 装 Chromium 或设 CHROME_PATH；也可 npx remotion browser ensure"
    echo "    缺系统库                       → apt install libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libgbm1 libasound2"
    echo "    内存被杀                       → 降 --concurrency，或加 swap"
  fi
fi

echo
if [ "$FAIL" = "1" ]; then echo "== 体检未通过，已阻止后续渲染 =="; exit 1; fi
echo "== 体检通过，可以开始渲染 =="