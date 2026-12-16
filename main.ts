// Moth & Moon 的交稿程序（Node 22，仅标准库）：
// 把 game/ 与 screenshots/ 复制到输出目录，并用 kit 的 buildDossier
// 生成评审读取的 dossier.json。本地试跑：
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

// 仓库根目录与输出目录（评审环境中输出为 /output）
const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// 复制游戏静态文件与截图到输出目录
mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// 与评审门槛一致的容量上限（截图最多 4 张、每张 ≤256KiB 等）
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// 生成并写出 dossier.json（截图顺序即文件名顺序，第一张为封面）
writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
console.log("Moth & Moon handed in: game, screenshots and dossier.json are in the output.");
