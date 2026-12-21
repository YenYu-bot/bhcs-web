import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockOutcome, floatEvidence, BLOCK } from '../../tools/lab/buoyancy/float-model.mjs';

const observation = (slots, fluid) => {
  const { massG: mass, outcome } = blockOutcome({ slots, liquidId: fluid });
  return { device: 'float', slots, mass, fluid, outcome };
};
const water = slots => observation(slots, 'water');
const brine = slots => observation(slots, 'brine');

test('the seven masses yield exactly one same-box water stay / brine surface float pair', () => {
  const slots = Array.from({length: BLOCK.slotsMax + 1}, (_, i) => i);
  assert.deepEqual(slots.filter(i => water(i).outcome === 'stay' && brine(i).outcome === 'float'), [3]);
  assert.deepEqual([water(3).mass, water(3).outcome, brine(3).outcome], [100, 'stay', 'float']);
  assert.ok(slots.every(i => water(i).outcome !== 'sink' || brine(i).outcome !== 'float'));
});

test('120 g sinking then staying is an observation, not the required contrast', () => {
  const records = [water(2), water(4), brine(4)];
  assert.deepEqual(floatEvidence(records), {waterFloat:true, waterSink:true, waterStay:false, pair:null});
  assert.equal(floatEvidence([...records, water(3), brine(2)]).pair, null);
  assert.deepEqual(floatEvidence([brine(3), water(3), ...records]).pair, {mass:100});
});

test('does not turn other observations or inconsistent legacy values into a contrast', () => {
  assert.equal(floatEvidence([water(3), {...brine(3), slots:4}, {...brine(3), device:'brine'}]).pair, null);
  assert.equal(floatEvidence([water(3), {...brine(3), outcome:'stay'}]).pair, null);
});
