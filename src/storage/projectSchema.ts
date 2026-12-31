import { z } from 'zod';
import { EQUIPMENT_TYPES } from '../domain/equipment';
import { createProject } from '../domain/project';
import type { Project } from '../domain/project';
import { flattenTree, indexChildren } from '../domain/tree';
import { DELIMITERS } from '../export/csv';

const empty = createProject();

/* Campos desconhecidos são ignorados e os novos têm padrão: arquivos antigos continuam abrindo. */
const projectSchema = z.object({
  schemaVersion: z.literal(1),
  name: z.string(),
  defaults: z.object({ criticality: z.string().optional() }),
  nodes: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum(EQUIPMENT_TYPES),
      description: z.string(),
      parentId: z.string().nullable(),
      attributes: z.object({
        criticality: z.string().optional(),
        class: z.string().optional(),
        category: z.string().optional(),
      }),
    }),
  ),
  eam: z
    .object({
      firstId: z.string(),
      parentId: z.string(),
      parentType: z.enum(EQUIPMENT_TYPES),
      organization: z.string(),
      startDate: z.string(),
      department: z.string(),
      status: z.string(),
      condition: z.string(),
    })
    .default(empty.eam),
  issuedIds: z.record(z.string(), z.number().int().nonnegative()).default(empty.issuedIds),
  csv: z
    .object({
      format: z.enum(['list', 'perType']),
      delimiter: z.enum(DELIMITERS),
      bom: z.boolean(),
    })
    .default(empty.csv),
});

/** Converte um JSON salvo em projeto; lança erro se o conteúdo não for confiável. */
export function parseProject(json: string): Project {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('O arquivo não é um projeto válido.');
  }
  const result = projectSchema.safeParse(raw);
  if (!result.success) throw new Error('O arquivo não é um projeto deste app ou está incompleto.');

  // Ids repetidos, pais inexistentes ou ciclos fariam itens sumirem da tela e do CSV.
  const { nodes } = result.data;
  const hasUniqueIds = new Set(nodes.map((node) => node.id)).size === nodes.length;
  if (!hasUniqueIds || flattenTree(indexChildren(nodes)).length !== nodes.length) {
    throw new Error('A hierarquia do arquivo está inconsistente.');
  }
  return result.data;
}
