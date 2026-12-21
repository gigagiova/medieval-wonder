// Development only. See docs/trajan-relief.md for the offline dependencies.
import sharp from 'sharp';
import fs from 'node:fs';
const { encodeToKTX2 } = await import(process.env.TRAJAN_ENCODER_MODULE || 'ktx2-encoder');

for (const atlas of ['reliefs', 'order']) {
  const input = new URL('./.cache/trajan-' + atlas + '.png', import.meta.url);
  const output = new URL('../public/models/trajan/' + atlas + '.ktx2.wasm', import.meta.url);
  const data = await encodeToKTX2(fs.readFileSync(input), {
    isUASTC: true, isYFlip: true, generateMipmap: true, isKTX2File: true,
    isSetKTX2SRGBTransferFunc: false, isPerceptual: false, needSupercompression: true,
    uastcLDRQualityLevel: 1, enableRDO: true, rdoQualityLevel: 2.5,
    imageDecoder: async bytes => {
      const { data, info } = await sharp(Buffer.from(bytes)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      return { data: new Uint8Array(data), width: info.width, height: info.height };
    },
  });
  fs.writeFileSync(output, data);
  console.log(atlas, 'KTX2 bytes', data.length);
}
