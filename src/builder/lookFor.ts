/**
 * lookFor.ts
 * What it does: picks a shape for a part from its name. "Fuel pump" gets the pump.
 * Why it exists: anyone can type a machine nobody has modeled, and it still looks like itself.
 *
 * The rule: in English, the LAST word says what a thing is. A "motor cable" is a cable, and a
 * "fan driver" is a driver. So we read the words from last to first, and stop at the first one
 * we know.
 */

/** Every shape in the kit. The names are saved inside cases, so do not rename them. */
export const LOOKS = [
  'battery',
  'switch',
  'cable',
  'hub',
  'board',
  'motor',
  'wheel',
  'bulb',
  'fan',
  'tank',
  'pump',
  'hose',
  'nozzle',
  'filter',
  'bag',
  'brush',
  'duct',
  'sensor',
  'fuse',
  'outlet',
  'plate',
  'print',
  'screen',
  'spool',
  'speaker',
  'card',
  'box',
] as const;

export type Look = (typeof LOOKS)[number];

/** The words that mean each shape. Anything else gets a plain box too. */
const WORDS: Record<Look, string> = {
  battery: 'battery batteries cell supply powerbank',
  switch: 'switch button lever valve relay key trigger',
  cable: 'cable wire cord lead harness link belt chain rope',
  hub: 'hub router modem internet network server computer controller',
  board: 'board driver port chip circuit amplifier processor arduino',
  motor: 'motor engine starter servo compressor drill',
  wheel: 'wheel tire tyre gear coupler pulley pedal sprocket',
  bulb: 'bulb light lamp led headlight lantern',
  fan: 'fan blade propeller blower rotor',
  tank: 'tank reservoir bucket boiler bottle barrel jug',
  pump: 'pump',
  hose: 'hose pipe tube tubing drain',
  nozzle: 'nozzle tap faucet spout sprinkler injector extruder',
  filter: 'filter strainer sieve',
  bag: 'bag dustbag sack',
  brush: 'brush broom mop',
  duct: 'duct vent snorkel', // a wide hose for air
  sensor: 'sensor probe meter thermostat detector antenna',
  fuse: 'fuse breaker',
  outlet: 'outlet socket plug wall',
  plate: 'plate heater burner element stove',
  print: 'print printer bed layer surface',
  screen: 'screen display monitor browser phone laptop tablet tv app',
  spool: 'spool filament reel coil thread',
  speaker: 'speaker cone horn bell alarm buzzer headphones',
  box: 'charger adapter brick transformer', // a wall charger is a box, not the wall
  card: 'file step code program function loop list row price total tax coupon cent',
};

const SHAPE_OF = new Map<string, Look>(
  Object.entries(WORDS).flatMap(([look, words]) =>
    words.split(' ').map((w): [string, Look] => [w, look as Look]),
  ),
);

/** "the cable to the motor" is still a cable, so stop reading at a word like "to". */
const STOP = /\b(for|of|to|from|on|in|with)\b.*/;

export function lookFor(name: string): Look {
  const words =
    name
      .toLowerCase()
      .replace(STOP, '')
      .match(/[a-z]+/g) ?? [];
  for (const w of words.reverse()) {
    const look = SHAPE_OF.get(w) ?? SHAPE_OF.get(w.replace(/s$/, ''));
    if (look) return look;
  }
  return 'box';
}

export const isLook = (x: unknown): x is Look => LOOKS.includes(x as Look);
