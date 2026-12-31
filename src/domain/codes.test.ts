import { describe, expect, it } from 'vitest';
import { duplicateSubtree, nextInSequence, suggestCode } from './codes';
import type { EquipmentNode, EquipmentType } from './equipment';

const node = (code: string, type: EquipmentType, parentId: string | null = null): EquipmentNode => ({
  id: code,
  type,
  code,
  description: code,
  parentId,
  attributes: {},
});

describe('nextInSequence', () => {
  const next = (code: string, used: string[] = []) => nextInSequence(code, new Set(used));

  it('incrementa o número final mantendo os zeros', () => {
    expect(next('pos-009')).toBe('POS-010');
    expect(next('L1-99')).toBe('L1-100');
    expect(next('90071992547409931')).toBe('90071992547409932');
  });

  it('incrementa a letra de equipamentos reserva', () => {
    expect(next('P-101A')).toBe('P-101B');
    expect(next('P-101Z')).toBe('');
  });

  it('pula códigos em uso e desiste quando não há sequência', () => {
    expect(next('POS-1', ['POS-2', 'POS-3'])).toBe('POS-4');
    expect(next('SIS-BOMB')).toBe('');
    expect(next('')).toBe('');
  });
});

describe('suggestCode', () => {
  it('continua a sequência dos irmãos do mesmo tipo', () => {
    const nodes = [node('S1', 'S'), node('POS-01', 'P', 'S1'), node('AT-7', 'A', 'S1')];
    expect(suggestCode(nodes, 'P', 'S1')).toBe('POS-02');
    expect(suggestCode(nodes, 'A', 'S1')).toBe('AT-8');
  });

  it('no primeiro filho, continua a numeração geral do tipo', () => {
    const nodes = [node('S1', 'S'), node('S2', 'S'), node('POS-01', 'P', 'S1')];
    expect(suggestCode(nodes, 'P', 'S2')).toBe('POS-02');
  });

  it('no primeiro filho, repete o padrão que usa o código do pai', () => {
    const nodes = [node('BOMB', 'S'), node('BOMB-01', 'P', 'BOMB'), node('BOMB-02', 'P', 'BOMB'), node('REFR', 'S')];
    expect(suggestCode(nodes, 'P', 'REFR')).toBe('REFR-01');
    expect(suggestCode([...nodes, node('REFR-01', 'A')], 'P', 'REFR')).toBe('REFR-02');
  });

  it('não inventa código sem referência', () => {
    expect(suggestCode([], 'S', null)).toBe('');
    expect(suggestCode([node('SIS-BOMB', 'S')], 'S', null)).toBe('');
  });
});

describe('duplicateSubtree', () => {
  it('copia tudo abaixo com códigos novos e sem número de série', () => {
    const motor = { ...node('AT-900', 'A', 'POS-01'), attributes: { model: 'X', serialNumber: '123' } };
    const nodes = [node('S1', 'S'), node('POS-01', 'P', 'S1'), motor, node('POS-01-M', 'P', 'POS-01'), node('POS-02', 'P', 'S1')];
    let count = 0;
    const result = duplicateSubtree(nodes, 'POS-01', () => `novo${++count}`)!;
    expect(result.copyId).toBe('novo1');
    expect(result.nodes).toHaveLength(8);
    expect(result.nodes.slice(2, 5).map(({ code, parentId, attributes }) => [code, parentId, attributes])).toEqual([
      ['POS-03', 'S1', {}],
      ['AT-901', 'novo1', { model: 'X' }],
      ['POS-03-M', 'novo1', {}],
    ]);
    expect(result.nodes.filter((other) => !other.id.startsWith('novo'))).toEqual(nodes);
  });
});
