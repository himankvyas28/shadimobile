// लोगो (apps/web/public/logo-mark.svg) से मोबाइल ऐप के icon बनाता है।
// चलाएँ: node apps/mobile/scripts/make-icons.mjs
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../../../", import.meta.url);
const out = (name) => new URL(`apps/mobile/assets/${name}`, root).pathname.replace(/^\/(\w:)/, "$1");
const mark = await readFile(new URL("apps/web/public/logo-mark.svg", root));
const CREAM = "#fff8ee";

const render = (svg, size) => sharp(svg, { density: 300 }).resize(size, size).png().toBuffer();
const canvas = (size, background) =>
  sharp({ create: { width: size, height: size, channels: 4, background } });

// iPhone और सामान्य icon: पूरा निशान, किनारे पर थोड़ी जगह
await canvas(1024, CREAM)
  .composite([{ input: await render(mark, 920), gravity: "centre" }])
  .png()
  .toFile(out("icon.png"));

// Android adaptive icon: फ़ोन किनारे काटता है, इसलिए बीच के ~66% में रखा
await canvas(1024, { r: 0, g: 0, b: 0, alpha: 0 })
  .composite([{ input: await render(mark, 660), gravity: "centre" }])
  .png()
  .toFile(out("android-icon-foreground.png"));
await canvas(1024, CREAM).png().toFile(out("android-icon-background.png"));

// Android 13+ का एक-रंग वाला icon: सिर्फ़ आकार (alpha) मायने रखता है, "16" कटा हुआ
const mono = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <path id="p" d="M256 40 C 288 84, 288 132, 256 164 C 224 132, 224 84, 256 40 Z"/>
    <mask id="m"><rect width="512" height="512" fill="#fff"/>
      <text x="256" y="256" text-anchor="middle" dominant-baseline="central" font-family="Georgia, serif"
            font-weight="700" font-size="112" fill="#000">16</text></mask>
  </defs>
  <g fill="#fff">${Array.from({ length: 16 }, (_, i) => `<use href="#p" transform="rotate(${i * 22.5} 256 256)"/>`).join("")}</g>
  <circle cx="256" cy="256" r="104" fill="#fff" mask="url(#m)"/>
</svg>`);
const monoPng = await render(mono, 660);
await canvas(1024, { r: 0, g: 0, b: 0, alpha: 0 })
  .composite([{ input: monoPng, gravity: "centre" }])
  .png()
  .toFile(out("android-icon-monochrome.png"));

await canvas(1024, { r: 0, g: 0, b: 0, alpha: 0 })
  .composite([{ input: await render(mark, 1024), gravity: "centre" }])
  .png()
  .toFile(out("splash-icon.png"));
await sharp(await render(mark, 48)).toFile(out("favicon.png"));

console.log("icons बन गए");
