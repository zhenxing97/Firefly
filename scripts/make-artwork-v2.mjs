import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

// 原图归档位置：NAS `192.168.3.194:/mnt/blog/_archive/莱万汀_官方立绘`（2026-12-09 归档，23 个文件 49.2 MB）
// 本地 Downloads 下的副本已清理。重新生成壁纸前，先从 NAS 取回原图，
// 或用环境变量指定路径：ART_DIR="D:/somewhere/莱万汀_官方立绘" node scripts/make-artwork-v2.mjs
const ART =
	process.env.ART_DIR || "C:/Users/ZhenXing/Downloads/莱万汀_官方立绘";
const IMG = "src/assets/images";
const D = path.join(IMG, "DesktopWallpaper");
const M = path.join(IMG, "MobileWallpaper");

/* 目标比例：桌面 1.755:1，移动 0.7:1（与主题自带壁纸一致） */
const DW = 2048;
const DH = 1167;

/* ── 桌面 1：主视觉立绘（暗，128 亮度）──────────────────── */
await sharp(path.join(ART, "01_主视觉立绘_SplashArt_2048x2048.png"))
	.extract({ left: 0, top: 300, width: 2048, height: 1167 })
	.avif({ quality: 50, effort: 9 })
	.toFile(path.join(D, "laevatein-01.avif"));

/* ── 桌面 2、3：两张潜能立绘（2:1 → 居中裁成 1.755:1）─────
   banner 标题自带 text-shadow，配合全局 dimOpacity 遮罩即可保证可读性，
   故不再对单张图做压暗，保持三张观感一致 */
for (const [src, out] of [
	["03_潜能立绘_1538C_嘴広コウ_2048x1024.webp", "laevatein-02.avif"],
	["04_潜能立绘_熔火之邀_min_2048x1024.webp", "laevatein-03.avif"],
]) {
	const cropW = Math.round(1024 * (DW / DH)); // 1797
	await sharp(path.join(ART, src))
		.extract({ left: Math.round((2048 - cropW) / 2), top: 0, width: cropW, height: 1024 })
		.resize(DW, DH)
		.avif({ quality: 50, effort: 9 })
		.toFile(path.join(D, out));
}

/* ── 移动 1：主视觉立绘竖切 ─────────────────────────────── */
await sharp(path.join(ART, "01_主视觉立绘_SplashArt_2048x2048.png"))
	.extract({ left: 266, top: 0, width: 1434, height: 2048 })
	.resize(1404, 2006)
	.avif({ quality: 50, effort: 9 })
	.toFile(path.join(M, "laevatein-m1.avif"));

/* ── 移动 2：透明底主立绘 叠在余烬渐变上 ────────────────── */
const mw = 1404;
const mh = 2006;
const bg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${mw}" height="${mh}">
  <defs>
    <linearGradient id="g" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%"   stop-color="#2a0d08"/>
      <stop offset="45%"  stop-color="#140604"/>
      <stop offset="100%" stop-color="#080302"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="46%">
      <stop offset="0%"   stop-color="#b8330f" stop-opacity="0.55"/>
      <stop offset="55%"  stop-color="#5a1406" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${mw}" height="${mh}" fill="url(#g)"/>
  <rect width="${mw}" height="${mh}" fill="url(#glow)"/>
</svg>`;

// 透明底立绘按宽度贴合画布，底部对齐
const figure = await sharp(path.join(ART, "01_主立绘_透明底_1800x1965.png"))
	.resize({ width: mw, fit: "inside" })
	.png()
	.toBuffer();
const fMeta = await sharp(figure).metadata();

await sharp(Buffer.from(bg))
	.composite([
		{
			input: figure,
			left: Math.round((mw - fMeta.width) / 2),
			top: mh - fMeta.height,
		},
	])
	.avif({ quality: 52, effort: 9 })
	.toFile(path.join(M, "laevatein-m2.avif"));

/* ── 校验 ───────────────────────────────────────────────── */
for (const p of [
	path.join(D, "laevatein-01.avif"),
	path.join(D, "laevatein-02.avif"),
	path.join(D, "laevatein-03.avif"),
	path.join(M, "laevatein-m1.avif"),
	path.join(M, "laevatein-m2.avif"),
]) {
	const m = await sharp(p).metadata();
	console.log(
		`${path.basename(path.dirname(p))}/${path.basename(p)}`.padEnd(28),
		`${m.width}x${m.height}`.padEnd(12),
		`${(fs.statSync(p).size / 1024).toFixed(0)} KB`,
	);
}
