import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const ART = "../.artwork";
const IMG = "src/assets/images";
const out = (p) => path.join(IMG, p);

/* ── 1. 桌面横幅：从主视觉立绘裁 16:9 横条 ───────────────── */
await sharp(path.join(ART, "img01.png"))
	.extract({ left: 0, top: 300, width: 2048, height: 1167 })
	.resize(2048, 1167)
	.avif({ quality: 50, effort: 9 })
	.toFile(out("DesktopWallpaper/laevatein-banner.avif"));

/* ── 2. 移动横幅：同一张图裁竖条（2:3 比例）──────────────── */
await sharp(path.join(ART, "img01.png"))
	.extract({ left: 266, top: 0, width: 1434, height: 2048 })
	.resize(1404, 2006)
	.avif({ quality: 50, effort: 9 })
	.toFile(out("MobileWallpaper/laevatein-banner.avif"));

/* ── 3. 头像：官网干员头像方裁，聚焦头部 ─────────────────── */
await sharp(path.join(ART, "img03.png"))
	.extract({ left: 25, top: 0, width: 265, height: 265 })
	.resize(512, 512, { kernel: "lanczos3" })
	.avif({ quality: 78, effort: 6 })
	.toFile(out("avatar.avif"));

/* ── 4. 火焰标记（favicon 与导航栏 logo 共用）──────────── */
const flameSvg = (bright) => `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="f" x1="50%" y1="100%" x2="50%" y2="0%">
      <stop offset="0%"   stop-color="${bright ? "#B01309" : "#8B0E0A"}"/>
      <stop offset="40%"  stop-color="${bright ? "#F0350F" : "#D42A12"}"/>
      <stop offset="72%"  stop-color="${bright ? "#FF7A18" : "#FF6A15"}"/>
      <stop offset="100%" stop-color="${bright ? "#FFD166" : "#FFC24A"}"/>
    </linearGradient>
    <linearGradient id="c" x1="50%" y1="100%" x2="50%" y2="0%">
      <stop offset="0%"   stop-color="#E8541A"/>
      <stop offset="65%"  stop-color="#FFAE3C"/>
      <stop offset="100%" stop-color="#FFF0BE"/>
    </linearGradient>
  </defs>
  <path d="M256 52
           C 268 150, 348 184, 348 288
           C 348 372, 308 434, 256 452
           C 204 434, 164 372, 164 288
           C 164 228, 200 198, 218 148
           C 226 204, 242 220, 256 226
           C 246 172, 248 106, 256 52 Z"
        fill="url(#f)"/>
  <path d="M256 200
           C 262 248, 302 268, 302 316
           C 302 362, 282 388, 256 398
           C 230 388, 210 362, 210 316
           C 210 286, 230 268, 238 242
           C 242 270, 250 278, 256 282
           C 252 254, 252 226, 256 200 Z"
        fill="url(#c)" opacity="0.92"/>
</svg>`;

for (const [tag, bright] of [["light", false], ["dark", true]]) {
	await sharp(Buffer.from(flameSvg(bright)))
		.resize(192, 192)
		.png()
		.toFile(out(`logo/firefly-${tag}.png`));
}

// favicon 四个尺寸，覆盖浅色/深色两套文件名
await sharp(Buffer.from(flameSvg(true))).resize(512, 512).png().toBuffer().then(async (buf) => {
	const sizes = [32, 128, 180, 192];
	for (const s of sizes) {
		const png = await sharp(buf).resize(s, s).png().toBuffer();
		fs.writeFileSync(`public/favicon/favicon-dark-${s}.png`, png);
		fs.writeFileSync(`public/favicon/favicon-light-${s}.png`, png);
	}
});

/* ── 5. 输出校验信息 ─────────────────────────────────────── */
const checks = [
	"DesktopWallpaper/laevatein-banner.avif",
	"MobileWallpaper/laevatein-banner.avif",
	"avatar.avif",
	"logo/firefly-light.png",
	"logo/firefly-dark.png",
];
for (const f of checks) {
	const p = out(f);
	const m = await sharp(p).metadata();
	console.log(`${f.padEnd(40)} ${m.width}x${m.height}  ${(fs.statSync(p).size / 1024).toFixed(0)} KB`);
}
