import { describe, expect, it } from 'vitest';
import type { Attributes, EquipmentNode, EquipmentType } from '../domain/equipment';
import { createProject } from '../domain/project';
import type { Project } from '../domain/project';
import { parseProject } from '../storage/projectSchema';
import { buildCsvFiles, buildTables } from './buildCsv';
import { stringifyCsv } from './csv';

const node = (
  id: string,
  type: EquipmentType,
  parentId: string | null,
  description: string,
  attributes: Attributes = {},
): EquipmentNode => ({ id, type, parentId, description, attributes });

const project = (patch: Partial<Project> = {}): Project => {
  const base = createProject();
  return {
    ...base,
    name: 'Fábrica',
    defaults: { criticality: 'a3' },
    eam: { ...base.eam, organization: 'ORG-1', startDate: '2022-10-21' },
    ...patch,
  };
};

describe('CSV', () => {
  it('usa aspas só quando o valor precisa', () => {
    const rows = [['a,b', 'diz "oi"', 'x\ny'], ['', '00013', 'ç;']];
    expect(stringifyCsv(rows, ',')).toBe('"a,b","diz ""oi""","x\ny"\r\n,00013,ç;\r\n');
    expect(stringifyCsv([['a,b', 'c;d']], ';')).toBe('a,b;"c;d"\r\n');
  });
});

describe('formato em lista única', () => {
  it('numera a partir do 1 e aponta cada item para o pai', () => {
    const nodes = [
      node('f', 'S', null, 'Fábrica de pisos 1 (Torwegge)'),
      node('a', 'S', 'f', 'Área de abastecimento de painéis'),
      node('b', 'S', 'f', 'Transporte alinhador de painéis'),
      node('c', 'S', 'f', 'Serra multilâminas Paul', { criticality: ' b1' }),
    ];
    expect(buildCsvFiles(project({ nodes }))).toEqual([
      {
        fileName: 'Fábrica.csv',
        content: [
          'Parent ID,Parent category,ID,Description,Category,Criticidade',
          ',,1,Fábrica de pisos 1 (Torwegge),S,A3',
          '1,S,2,Área de abastecimento de painéis,S,A3',
          '1,S,3,Transporte alinhador de painéis,S,A3',
          '1,S,4,Serra multilâminas Paul,S,B1',
          '',
        ].join('\r\n'),
      },
    ]);
  });

  it('marca UTF-8 só quando pedido e não gera arquivo sem itens', () => {
    const nodes = [node('f', 'S', null, 'Fábrica')];
    const { csv } = project();
    expect(buildCsvFiles(project({ nodes }))[0]!.content.startsWith('Parent')).toBe(true);
    const [file] = buildCsvFiles(project({ nodes, csv: { ...csv, bom: true } }));
    expect(file!.content.startsWith('\uFEFFParent')).toBe(true);
    expect(buildCsvFiles(project())).toEqual([]);
  });
});

describe('formato separado por tipo', () => {
  const nodes = [
    node('s', 'S', null, 'Silo seco'),
    node('p', 'P', 's', 'Motor da rosca'),
    node('a', 'A', 'p', 'Acoplamento'),
    node('v', 'A', 's', 'Válvula'),
  ];
  const csv = { ...createProject().csv, format: 'perType' as const };

  it('gera Sistemas, Posições e Ativos com as 14 colunas', () => {
    const files = buildCsvFiles(project({ nodes, csv }));
    expect(files.map((file) => file.fileName)).toEqual([
      'Fábrica - 1 Sistemas.csv',
      'Fábrica - 2 Posições.csv',
      'Fábrica - 3 Ativos.csv',
    ]);
    expect(files[2]!.content.split('\r\n')).toEqual([
      'Código de ativo,Parent category,Ativo,Descrição,Tipo,Código secundário,Organização do ativo,Data de início de operação,Departamento,Organização,Status,Estado,Organização secundária,Nível crítico',
      '1,S,3,Válvula,A,3,ORG-1,21/10/2022,*,ORG-1,I,GOOD,ORG-1,A3',
      '2,P,4,Acoplamento,A,4,ORG-1,21/10/2022,*,ORG-1,I,GOOD,ORG-1,A3',
      '',
    ]);
  });

  it('omite o tipo que não tem itens', () => {
    const tables = buildTables(project({ nodes: nodes.slice(0, 1), csv }));
    expect(tables.map((table) => table.name)).toEqual(['1 Sistemas']);
  });
});

describe('arquivo de projeto', () => {
  const nodes = [node('s', 'S', null, 'Silo', { criticality: 'A1' }), node('a', 'A', 's', 'Sensor')];

  it('salva e reabre sem perdas', () => {
    const saved = project({ nodes, issuedIds: { s: 1 } });
    expect(parseProject(JSON.stringify(saved))).toEqual(saved);
  });

  it('abre projetos de versões anteriores do app', () => {
    const old = {
      schemaVersion: 1,
      name: 'Antigo',
      defaults: { organization: 'ORG1' },
      nodes: nodes.map((other) => ({
        ...other,
        code: 'X',
        attributes: { ...other.attributes, class: 'TRANSP', category: 'TRANSP_R' },
      })),
      eam: { ...createProject().eam, firstId: '10000', parentId: '1004', parentType: 'S', status: 'I', condition: 'GOOD' },
      layout: { delimiter: ';' },
    };
    expect(parseProject(JSON.stringify(old))).toEqual({ ...createProject(), name: 'Antigo', nodes });
  });

  it('recusa conteúdo inválido, pai inexistente e ciclos', () => {
    const save = (list: EquipmentNode[]) => JSON.stringify(project({ nodes: list }));
    expect(() => parseProject('oi')).toThrow();
    expect(() => parseProject('{"nodes":[]}')).toThrow();
    expect(() => parseProject(save([node('x', 'S', 'sumiu', 'X')]))).toThrow(/inconsistente/);
    expect(() => parseProject(save([node('x', 'S', 'y', 'X'), node('y', 'S', 'x', 'Y')]))).toThrow(/inconsistente/);
    expect(() => parseProject(save([node('x', 'S', null, 'X'), node('x', 'S', null, 'X')]))).toThrow(/inconsistente/);
  });
});
