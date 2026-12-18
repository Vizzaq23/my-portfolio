import * as T from 'three';
import type { Pose } from './path';
import { model, part } from './models';
import { glow } from './atmosphere';

export async function arcade(parent: T.Group, flare: T.Texture) {
  const { scene } = await model('retroPie');
  parent.add(scene);
  const left = part(scene, 'PanelL'), right = part(scene, 'PanelR');
  const screen = part(scene, 'Display'), deck = part(scene, 'Deck');
  const lx = left.position.x, rx = right.position.x;
  const dz = deck.position.z, dy = deck.position.y, sz = screen.position.z;
  for (const s of [-1, 1]) {
    glow(deck, flare, s === -1 ? '#ff2825' : '#216aff', s*.497+.132,.065,.086,.72,.28,.24);
  }
  glow(scene, flare, '#ffe2ac', -.12, 2.427, .061, 1.59, .49, .068);
  return (p: Pose) => {
    const f = p.inspect * p.part;
    left.position.x = lx - f * .48;
    right.position.x = rx + f * .48;
    deck.position.z = dz + f * .505;
    deck.position.y = dy + f * .124;
    screen.position.z = sz + f * .326;
  };
}
