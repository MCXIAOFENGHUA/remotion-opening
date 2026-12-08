import {Config} from '@remotion/cli/config';
import {existsSync, readdirSync} from 'node:fs';
import path from 'node:path';

// ── 1. compositor 目录：动态找，不写死任何路径 ────────────────────────────
// Remotion 自带的 ffmpeg/ffprobe 依赖同目录的 libav*.so；
// 不把该目录加进 LD_LIBRARY_PATH 会报 "libavdevice.so: cannot open shared object file"。
function findCompositor(): string | null {
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const name = `compositor-linux-${arch}-gnu`;
  const direct = path.join('node_modules', '@remotion', name);
  if (existsSync(direct)) return path.resolve(direct);
  const pnpm = path.join('node_modules', '.pnpm');
  if (existsSync(pnpm)) {
    const hit = readdirSync(pnpm).find((d) => d.startsWith(`@remotion+${name}@`));
    if (hit) {
      const p = path.join(pnpm, hit, 'node_modules', '@remotion', name);
      if (existsSync(p)) return path.resolve(p);
    }
  }
  return null;
}
const compositor = findCompositor();
if (compositor) {
  process.env.LD_LIBRARY_PATH = [compositor, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
}

// ── 2. 浏览器：环境变量优先，其次常见路径，都没有就让 Remotion 自己下载 ──
const chrome = [
  process.env.REMOTION_CHROME_PATH,
  process.env.CHROME_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
].filter((p): p is string => Boolean(p)).find((p) => existsSync(p));
if (chrome) Config.setBrowserExecutable(chrome);

// ── 3. 无显卡的服务器用软件 OpenGL（swangle）最稳 ──
Config.setChromiumOpenGlRenderer('swangle');

// ── 4. 并发故意不写死：写了会覆盖命令行 --concurrency，服务器上就没法调优了 ──
