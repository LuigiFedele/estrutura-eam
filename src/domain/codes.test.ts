import { describe, expect, it } from 'vitest';
import { generateCodes } from './codes';
import type { EquipmentNode, EquipmentType } from './equipment';

const node = (id: string, type: EquipmentType, parentId: string | null = null): EquipmentNode => ({
  id,
  type,
  description: id,
  parentId,
  attributes: {},
});

describe('generateCodes', () => {
  // s1 > p1 > a1 ; s2 > p2
  const nodes = [node('p2', 'P', 's2'), node('s1', 'S'), node('s2', 'S'), node('a1', 'A', 'p1'), node('p1', 'P', 's1')];

  it('dá um código único a cada item', () => {
    const codes = generateCodes({ nodes, defaults: {} });
    expect([...codes.keys()].sort()).toEqual(nodes.map((other) => other.id).sort());
    expect(new Set(codes.values()).size).toBe(nodes.length);
  });

  it('regra provisória: letra do tipo e sequência na ordem da hierarquia', () => {
    expect(Object.fromEntries(generateCodes({ nodes, defaults: {} }))).toEqual({
      s1: 'S-0001',
      p1: 'P-0001',
      a1: 'A-0001',
      s2: 'S-0002',
      p2: 'P-0002',
    });
  });
});
