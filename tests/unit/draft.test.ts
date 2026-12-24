/** draft.test.ts: editing a machine never breaks its wires. */
import { describe, expect, it } from 'vitest';
import {
  addPart,
  changePart,
  EMPTY_DRAFT,
  fromChain,
  fromDrawing,
  removePart,
  toDrawing,
} from '../../src/builder/draft';
import { findProblems } from '../../src/builder/validate';
import { READY_CASES } from '../../src/cases';

const chain = fromChain(EMPTY_DRAFT, 'Outlet > Cord > Bulb');

describe('draft', () => {
  it.each(READY_CASES)('$id opens and closes without changing', (r) => {
    expect(toDrawing(fromDrawing(r.drawing))).toEqual(r.drawing);
  });

  it('keeps the wires when a part is renamed', () => {
    const d = toDrawing(changePart(chain, 1, { name: 'Long cord' }));
    expect(d.parts[2]?.fedBy).toBe('Long cord');
    expect(d.deadPart).toBe('Bulb');
    expect(d.title).toBe('Bulb is not working');
    expect(findProblems(d)).toEqual([]);
  });

  it('joins the wires when a middle part is removed', () => {
    const d = toDrawing(removePart(chain, 1));
    expect(d.parts.map((p) => p.fedBy)).toEqual([null, 'Outlet']);
    expect(toDrawing(removePart(chain, 2)).deadPart).toBe('Cord');
  });

  it('keeps what a check proves when a part is renamed or removed', () => {
    const d = changePart(chain, 2, { alsoProves: [1] });
    expect(toDrawing(changePart(d, 1, { name: 'Wire' })).parts[2]?.alsoProves).toEqual(['Wire']);
    expect(toDrawing(removePart(d, 1)).parts[1]?.alsoProves).toEqual([]);
  });

  it('adds each new part to the end', () => {
    const d = addPart(chain);
    expect(d.parts.at(-1)).toMatchObject({ key: 3, fedBy: 2, name: '' });
    expect(findProblems(toDrawing(d))[0]).toMatchObject({ field: 'name', part: 3 });
    expect(addPart(EMPTY_DRAFT).dead).toBe(0);
  });
});
