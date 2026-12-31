import { z } from 'zod';
import { ATTRIBUTE_KEYS, EQUIPMENT_TYPES } from '../domain/equipment';
import type { Project } from '../domain/project';
import { flattenTree, indexChildren } from '../domain/tree';
import { DELIMITERS } from '../export/csv';
import { COLUMN_SOURCES, DATE_FORMATS } from '../export/layout';

const attributesSchema = z.partialRecord(z.enum(ATTRIBUTE_KEYS), z.string());

const projectSchema = z.object({
  schemaVersion: z.literal(1),
  name: z.string(),
  defaults: attributesSchema,
  nodes: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum(EQUIPMENT_TYPES),
      code: z.string(),
      description: z.string(),
      parentId: z.string().nullable(),
      attributes: attributesSchema,
    }),
  ),
  layout: z.object({
    delimiter: z.enum(DELIMITERS),
    dateFormat: z.enum(DATE_FORMATS),
    bom: z.boolean(),
    files: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          types: z.array(z.enum(EQUIPMENT_TYPES)),
          fromTemplate: z.boolean(),
          templateRows: z.array(z.array(z.string())).min(1),
          headerRowCount: z.number().int().min(0),
          columns: z.array(z.object({ source: z.enum(COLUMN_SOURCES), constant: z.string() })),
        }),
      )
      .min(1),
  }),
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
