import sharp from "sharp";
import fs from "node:fs";

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="62%" r="72%">
      <stop offset="0%"   stop-color="#3a0d08"/>
      <stop offset="55%"  stop-color="#1a0503"/>
      <stop offset="100%" stop-color="#0a0201"/>
    </radialGradient>

    <linearGradient id="flame" x1="50%" y1="100%" x2="50%" y2="0%">
      <stop offset="0%"   stop-color="#8B0E0A"/>
      <stop offset="35%"  stop-color="#D42A12"/>
      <stop offset="68%"  stop-color="#FF6A15"/>
      <stop offset="100%" stop-color="#FFC24A"/>
    </linearGradient>

    <linearGradient id="core" x1="50%" y1="100%" x2="50%" y2="0%">
      <stop offset="0%"   stop-color="#E8541A"/>
      <stop offset="60%"  stop-color="#FFAE3C"/>
      <stop offset="100%" stop-color="#FFE9A8"/>
    </linearGradient>

    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="18" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <rect width="512" height="512" fill="url(#bg)"/>

  <!-- 外焰 -->
  <g filter="url(#glow)" opacity="0.9">
    <path d="M256 88
             C 266 168, 330 196, 330 282
             C 330 352, 296 404, 256 420
             C 216 404, 182 352, 182 282
             C 182 232, 212 206, 226 166
             C 232 214, 246 226, 258 232
             C 250 186, 250 132, 256 88 Z"
          fill="url(#flame)"/>
  </g>

  <!-- 内焰 -->
  <path d="M256 196
           C 262 240, 298 258, 298 302
           C 298 342, 280 366, 256 376
           C 232 366, 214 342, 214 302
           C 214 274, 232 258, 240 234
           C 244 260, 252 268, 258 272
           C 254 246, 254 220, 256 196 Z"
        fill="url(#core)" opacity="0.95"/>

  <!-- 底部余烬光点 -->
  <circle cx="196" cy="396" r="4" fill="#FF7A22" opacity="0.75"/>
  <circle cx="318" cy="386" r="3" fill="#FF9A3C" opacity="0.6"/>
  <circle cx="286" cy="424" r="2.5" fill="#FFC24A" opacity="0.5"/>
  <circle cx="222" cy="434" r="2" fill="#FF7A22" opacity="0.45"/>
</svg>`;

const outDir = "src/assets/images";
const previewDir = ".avatar-preview";
fs.mkdirSync(previewDir, { recursive: true });
fs.writeFileSync(`${previewDir}/avatar-preview.svg`, svg);

await sharp(Buffer.from(svg)).resize(512, 512).png().toFile(`${previewDir}/avatar-preview.png`);
await sharp(Buffer.from(svg)).resize(512, 512).avif({ quality: 72, effort: 6 }).toFile(`${outDir}/avatar.avif`);

const st = fs.statSync(`${outDir}/avatar.avif`);
console.log(`avatar.avif 已生成: ${(st.size / 1024).toFixed(1)} KB`);
