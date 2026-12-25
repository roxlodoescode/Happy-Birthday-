/**
 * Converts the self-hosted Fredoka Bold web font into three.js "typeface" JSON,
 * used for the glossy 3D lettering. Only the glyphs we need are exported.
 *
 *   node scripts/make-font.mjs
 */
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const SRC = "node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff";
const OUT = "src/assets/fonts/fredoka-bold.json";
const CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !?.,:;'\"-–—×&()+*’";

const buf = fs.readFileSync(SRC);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const scale = 100000 / ((font.unitsPerEm || 1000) * 72);
const round = Math.round;

const glyphs = {};
for (const ch of CHARS) {
  const glyph = font.charToGlyph(ch);
  if (!glyph || (glyph.index === 0 && ch !== " ")) continue;
  let o = "";
  for (const c of glyph.path.commands) {
    const t = c.type === "C" ? "b" : c.type.toLowerCase();
    if (t === "z") continue;
    o += t + " ";
    if (c.x !== undefined) o += `${round(c.x * scale)} ${round(c.y * scale)} `;
    if (c.x1 !== undefined) o += `${round(c.x1 * scale)} ${round(c.y1 * scale)} `;
    if (c.x2 !== undefined) o += `${round(c.x2 * scale)} ${round(c.y2 * scale)} `;
  }
  const bb = glyph.getBoundingBox();
  glyphs[ch] = {
    ha: round(glyph.advanceWidth * scale),
    x_min: round(bb.x1 * scale),
    x_max: round(bb.x2 * scale),
    o: o.trim(),
  };
}

const json = {
  glyphs,
  familyName: "Fredoka Bold",
  ascender: round(font.ascender * scale),
  descender: round(font.descender * scale),
  underlinePosition: -100,
  underlineThickness: 50,
  boundingBox: { xMin: 0, xMax: 0, yMin: 0, yMax: 0 },
  resolution: 1000,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(json));
console.log(`Wrote ${OUT}: ${Object.keys(glyphs).length} glyphs, ${fs.statSync(OUT).size} bytes`);
