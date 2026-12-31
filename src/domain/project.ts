import { createDefaultLayout } from '../export/layout';
import type { ExportLayout } from '../export/layout';
import type { Attributes, EquipmentNode } from './equipment';

export interface Project {
  schemaVersion: 1;
  name: string;
  defaults: Attributes;
  nodes: EquipmentNode[];
  layout: ExportLayout;
}

export function createProject(): Project {
  return {
    schemaVersion: 1,
    name: 'Novo projeto',
    defaults: {},
    nodes: [],
    layout: createDefaultLayout(),
  };
}

/** `crypto.randomUUID` só existe em https/localhost; isto também funciona pelo IP da rede. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
