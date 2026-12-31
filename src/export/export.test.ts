import { describe, expect, it } from 'vitest';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { createProject } from '../domain/project';
import type { Project } from '../domain/project';
import { parseProject } from '../storage/projectSchema';
import { buildCsvFiles, formatDate } from './buildCsv';
import { detectDelimiter, parseCsv, stringifyCsv } from './csv';
import { createFilePerType, readTemplate, suggestSource } from './layout';

const node = (
  id: string,
  type: EquipmentType,
  parentId: string | null,
  extra: Partial<EquipmentNode> = {},
): EquipmentNode => ({ id, type, description: `Item ${id}`, parentId, attributes: {}, ...extra });

const project = (patch: Partial<Project> = {}): Project => ({
  ...createProject(),
  defaults: { organization: 'ORG1', commissionDate: '2026-02-01' },
  // Filhos cadastrados antes dos pais, de propósito.
  nodes: [
    node('at-1', 'A', 'pos-1', { attributes: { serialNumber: '00013', organization: 'ORG2' } }),
    node('pos-1', 'P', 'sis-1'),
    node('sis-1', 'S', null, { description: 'Bomba 2", vazão, água' }),
  ],
  ...patch,
});

describe('CSV', () => {
  it('escapa e relê valores com delimitador, aspas e quebra de linha', () => {
    const rows = [['a,b', 'diz "oi"', 'x\ny'], ['', '00013', 'ç']];
    const csv = stringifyCsv(rows, ',');
    expect(csv).toBe('"a,b","diz ""oi""","x\ny"\r\n,00013,ç\r\n');
    expect(parseCsv(csv, ',')).toEqual(rows);
  });

  it('detecta o delimitador', () => {
    expect(detectDelimiter('a;b;c\n1,5;2;3')).toBe(';');
    expect(detectDelimiter('a,b,c')).toBe(',');
    expect(detectDelimiter('a\tb')).toBe('\t');
  });
});

describe('exportação', () => {
  it('gera um único arquivo com pais antes dos filhos', () => {
    const files = buildCsvFiles(project());
    expect(files).toHaveLength(1);
    const [header, ...rows] = parseCsv(files[0]!.content, ',');
    const column = (label: string) => rows.map((row) => row[header!.indexOf(label)]);
    expect(column('Código')).toEqual(['S-0001', 'P-0001', 'A-0001']);
    expect(column('Código do pai')).toEqual(['', 'S-0001', 'P-0001']);
    expect(column('Tipo do pai (S/P/A)')).toEqual(['', 'S', 'P']);
    expect(column('Organização')).toEqual(['ORG1', 'ORG1', 'ORG2']);
    expect(column('Data de comissionamento')).toEqual(['01/02/2026', '01/02/2026', '01/02/2026']);
    expect(column('Número de série')).toEqual(['', '', '00013']);
    expect(column('Descrição')[0]).toBe('Bomba 2", vazão, água');
  });

  it('separa um arquivo por tela e omite os vazios', () => {
    const base = project();
    const layout = { ...base.layout, files: createFilePerType() };
    const names = (nodes: EquipmentNode[]) =>
      buildCsvFiles({ ...base, layout, nodes }).map((file) => file.fileName);
    expect(names(base.nodes)).toEqual(['1-sistema.csv', '2-posicao.csv', '3-ativo.csv']);
    expect(names([base.nodes[2]!])).toEqual(['1-sistema.csv']);
  });

  it('reproduz o cabeçalho do modelo do EAM e mapeia as colunas', () => {
    const template = '\uFEFFOSOBJA;;;;\r\nAsset;Description;Position;Status;Desconhecida\r\n';
    const { delimiter, ...file } = readTemplate(template, ['A']);
    expect(file.headerRowCount).toBe(2);
    expect(file.columns.map((column) => column.source)).toEqual([
      'code', 'description', 'parentPosition', 'status', 'empty',
    ]);
    file.columns[3] = { source: 'constant', constant: 'I' };
    const base = project();
    const layout = {
      ...base.layout,
      delimiter,
      files: [{ ...createFilePerType()[2]!, ...file }],
    };
    expect(buildCsvFiles({ ...base, layout })[0]!.content).toBe(
      'OSOBJA;;;;\r\nAsset;Description;Position;Status;Desconhecida\r\nA-0001;Item at-1;P-0001;I;\r\n',
    );
  });

  it('trata modelo já preenchido como tendo uma linha de cabeçalho', () => {
    const rows = Array.from({ length: 30 }, (_, i) => `C${i},D${i}`).join('\n');
    const file = readTemplate(`Code,Description\n${rows}`, ['S']);
    expect(file.headerRowCount).toBe(1);
    expect(file.templateRows).toHaveLength(10);
  });

  it('recusa planilha do Excel e arquivo vazio', () => {
    expect(() => readTemplate('PK\u0003\u0004\0', ['S'])).toThrow(/Excel/);
    expect(() => readTemplate(' \n,,\n', ['S'])).toThrow(/vazio/);
  });

  it('interpreta "Position" conforme a tela', () => {
    expect(suggestSource(['Position'], ['P'])).toBe('code');
    expect(suggestSource(['Position'], ['A'])).toBe('parentPosition');
    expect(suggestSource(['Position'], ['S', 'P', 'A'])).toBe('empty');
  });

  it('formata datas sem alterar valores inesperados', () => {
    expect(formatDate('2026-12-31', 'MM/DD/YYYY')).toBe('12/31/2026');
    expect(formatDate('', 'DD/MM/YYYY')).toBe('');
  });
});

describe('arquivo de projeto', () => {
  it('salva e reabre sem perdas', () => {
    expect(parseProject(JSON.stringify(project()))).toEqual(project());
  });

  it('abre projetos salvos quando o código ainda era digitado', () => {
    const old = { ...project(), nodes: project().nodes.map((other) => ({ ...other, code: 'X' })) };
    expect(parseProject(JSON.stringify(old))).toEqual(project());
  });

  it('recusa conteúdo inválido, pai inexistente e ciclos', () => {
    const save = (nodes: EquipmentNode[]) => JSON.stringify(project({ nodes }));
    expect(() => parseProject('oi')).toThrow();
    expect(() => parseProject('{"nodes":[]}')).toThrow();
    expect(() => parseProject(save([node('x', 'S', 'sumiu')]))).toThrow(/inconsistente/);
    expect(() => parseProject(save([node('x', 'S', 'y'), node('y', 'S', 'x')]))).toThrow(/inconsistente/);
    expect(() => parseProject(save([node('x', 'S', null), node('x', 'S', null)]))).toThrow(/inconsistente/);
  });
});
