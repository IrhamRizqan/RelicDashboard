import fs from "node:fs";
import path from "node:path";

const ITEMS_DAT_PATH = process.env.ITEMS_DAT_PATH
  ? path.resolve(process.cwd(), process.env.ITEMS_DAT_PATH)
  : path.resolve(process.cwd(), "../items.dat");

const OUT_PATH = path.resolve(process.cwd(), "public/data/items-index.json");
const XOR_KEY = "PBG892FXX982ABC*";

function main() {
  if (!fs.existsSync(ITEMS_DAT_PATH)) {
    console.warn(`[export-items] items.dat not found at ${ITEMS_DAT_PATH}; skipping.`);
    return;
  }

  const buf = fs.readFileSync(ITEMS_DAT_PATH);
  let pos = 0;

  const u8 = () => {
    const v = buf.readUInt8(pos);
    pos += 1;
    return v;
  };
  const u16 = () => {
    const v = buf.readUInt16LE(pos);
    pos += 2;
    return v;
  };
  const i16 = () => {
    const v = buf.readInt16LE(pos);
    pos += 2;
    return v;
  };
  const u32 = () => {
    const v = buf.readUInt32LE(pos);
    pos += 4;
    return v;
  };
  const skipStr = () => {
    const len = u16();
    pos += len;
  };

  const version = u16();
  const count = u32();
  const parsed = [];

  for (let i = 0; i < count; i++) {
    const id = u16();
    pos += 2; // upper 16 bits of uint32 id
    const property = u8();
    const cat = u8();
    const type = u8();
    pos += 1; // material

    const nameLen = u16();
    let rawName = "";
    for (let j = 0; j < nameLen; j++) {
      const ch = buf[pos++] ^ XOR_KEY.charCodeAt((j + id) % XOR_KEY.length);
      rawName += String.fromCharCode(ch);
    }

    skipStr(); // texture
    pos += 4 + 1; // texture hash + item kind
    const ingredient = buf.readInt32LE(pos);
    pos += 4;
    pos += 4; // texX, texY, spreadType, isStripey
    const collision = u8();
    let hits = u8();
    if (hits !== 0) hits = Math.floor(hits / 6);
    const hitReset = buf.readInt32LE(pos);
    pos += 4;
    const clothType = u8();
    const rarity = i16();
    pos += 1; // max amount
    skipStr(); // audio
    pos += 4 + 4; // audio hash + pet/seed bytes
    skipStr(); // extra file
    skipStr(); // pet name
    skipStr(); // pet prefix
    skipStr(); // pet suffix
    pos += 16; // pet/unknown bytes
    const tick = buf.readInt32LE(pos);
    pos += 4;
    pos += 4; // seed base/overlay
    skipStr(); // extra
    skipStr(); // extra
    skipStr(); // extra
    pos += 80; // punch/weather/misc

    if (version >= 0x0b) skipStr();
    if (version >= 0x0c) pos += 4 + 9;
    if (version >= 0x0d) pos += 4;
    if (version >= 0x0e) pos += 4;
    if (version >= 0x0f) {
      pos += 25;
      skipStr();
    }
    if (version >= 0x10) skipStr();
    if (version >= 0x11) pos += 4;
    if (version >= 0x12) pos += 4;
    if (version >= 0x13) pos += 9;
    if (version >= 0x15) pos += 2;

    let info = "";
    if (version >= 0x16) {
      const infoLen = u16();
      info = buf.subarray(pos, pos + infoLen).toString("utf8");
      pos += infoLen;
    }
    if (version >= 0x17) pos += 4;
    if (version >= 0x18) pos += 1;
    if (version >= 0x19) {
      const fxLen = u16();
      if (fxLen > 6) pos += fxLen;
      pos += 4;
    }
    if (version >= 0x1a) pos += 1;
    if (version === 0x1b) {
      const immLen = u16();
      if (immLen > 0) pos += 1;
    }

    if (id !== 0 && rawName) {
      parsed.push({
        id,
        name: rawName,
        type,
        rarity,
        hits,
        hitReset,
        tick,
        collision,
        property,
        cat,
        clothType,
        ingredient,
        info,
      });
    }
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify({ version, count: parsed.length, items: parsed }));
  console.log(`[export-items] Exported ${parsed.length} items (v${version}) -> ${OUT_PATH}`);
}

main();
