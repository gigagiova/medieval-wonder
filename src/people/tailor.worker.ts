import { cutGarment, type Pattern } from './cut';
import { Rig } from './rig';

export interface Measurements {
  female: boolean;
  youth: boolean;
  width: number;
  pattern: Pattern;
}

self.onmessage = ({ data }: MessageEvent<Measurements>) => {
  const { female, youth, width, pattern } = data;
  const cut = cutGarment(new Rig(female, width, youth), pattern);
  const transfer = [cut.index.buffer, ...cut.attributes.map(a => a.array.buffer)];
  for (const panel of cut.panels) if (panel.guide) transfer.push(panel.guide.buffer);
  self.postMessage(cut, { transfer });
};
