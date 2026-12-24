/** lookFor.test.ts: the right shape for more than forty names, and a real object for nonsense. */
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { fromChain, EMPTY_DRAFT, changePart, toDrawing } from '../../src/builder/draft';
import { lookFor, LOOKS, type Look } from '../../src/builder/lookFor';
import { fromPacked, pack } from '../../src/builder/share';

const NAMES: [string, Look][] = [
  ['Battery', 'battery'],
  ['Batteries', 'battery'],
  ['Power supply', 'battery'],
  ['Main switch', 'switch'],
  ['Emergency stop button', 'switch'],
  ['Motor cable', 'cable'], // not a motor
  ['Power wire', 'cable'],
  ['Cord', 'cable'],
  ['cable to the motor', 'cable'],
  ['Bike chain', 'cable'],
  ['Control hub', 'hub'],
  ['Router', 'hub'],
  ['Fan driver', 'board'], // not a fan
  ['Sensor port', 'board'], // not a sensor
  ['Circuit board', 'board'],
  ['Motor', 'motor'],
  ['Pump motor', 'motor'], // not a pump
  ['Left wheel', 'wheel'],
  ['Wheel coupler', 'wheel'],
  ['Tires', 'wheel'],
  ['Bulb 7', 'bulb'],
  ['Clock light', 'bulb'],
  ['LED lamp', 'bulb'],
  ['Cooling fan', 'fan'],
  ['Propeller', 'fan'],
  ['Water tank', 'tank'],
  ['Fuel pump', 'pump'],
  ['Garden hose', 'hose'],
  ['Pipe from the tank', 'hose'],
  ['Sprinkler', 'nozzle'],
  ['Kitchen tap', 'nozzle'],
  ['Air filter', 'filter'],
  ['Dust bag', 'bag'],
  ['Brush head', 'brush'],
  ['Air duct', 'duct'],
  ['Soil sensor', 'sensor'],
  ['Thermostat', 'sensor'],
  ['Thermal fuse', 'fuse'],
  ['Wall outlet', 'outlet'],
  ['Outdoor plug', 'outlet'],
  ['Wall charger', 'box'],
  ['Laptop charger', 'box'],
  ['Hot plate', 'plate'],
  ['Laptop screen', 'screen'],
  ['First layer', 'print'],
  ['Speaker cone', 'speaker'],
  ['Add sales tax', 'card'],
];

describe('lookFor', () => {
  it.each(NAMES)('%s is a %s', (name, look) => {
    expect(lookFor(name)).toBe(look);
  });

  it.each(['Blorptron', '', '???', '42', 'constructor', '电池'])(
    'gives a plain box to %j',
    (name) => {
      expect(lookFor(name)).toBe('box');
    },
  );
});

describe('shapes saved with a case', () => {
  const chain = fromChain(EMPTY_DRAFT, 'Tank > Pump > Hose');

  it('travel inside a shared link', () => {
    const drawing = toDrawing(changePart(chain, 1, { look: 'motor' }));
    const read = fromPacked(pack(drawing));
    if (!read.ok) throw new Error(read.message);
    expect(buildCase(read.value).looks).toEqual(['tank', 'motor', 'hose']);
  });

  it('are not needed: links from before the bench still open', () => {
    const old = toDrawing(chain);
    expect(JSON.stringify(old)).not.toContain('look');
    const read = fromPacked(pack(old));
    if (!read.ok) throw new Error(read.message);
    expect(buildCase(read.value).looks).toEqual(['tank', 'pump', 'hose']);
  });

  it('are ignored when they are not real shapes', () => {
    const drawing = toDrawing(chain);
    const bad = { ...drawing, parts: drawing.parts.map((p) => ({ ...p, look: '<img>' })) };
    const read = fromPacked(pack(bad));
    if (!read.ok) throw new Error(read.message);
    for (const look of buildCase(read.value).looks) expect(LOOKS).toContain(look);
  });
});
