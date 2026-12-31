import type { Delimiter } from '../export/csv';
import type { EquipmentNode } from './equipment';

/**
 * `list`: um arquivo com tudo, em 6 colunas.
 * `perType`: um arquivo para Sistemas, outro para Posições e outro para Ativos, em 14 colunas.
 */
export type CsvFormat = 'list' | 'perType';

/** Dados iguais para todos os itens. Só o formato `perType` usa. */
export interface EamSettings {
  organization: string;
  /** Data de início de operação, como AAAA-MM-DD. */
  startDate: string;
  department: string;
}

export interface Project {
  schemaVersion: 1;
  name: string;
  defaults: { criticality?: string | undefined };
  nodes: EquipmentNode[];
  eam: EamSettings;
  /**
   * IDs que já saíram em um CSV, por item. Nunca mudam nem são reaproveitados, senão um
   * novo CSV trocaria o cadastro de um equipamento pelo de outro no EAM.
   */
  issuedIds: Record<string, number>;
  csv: { format: CsvFormat; delimiter: Delimiter; bom: boolean };
}

export function createProject(): Project {
  return {
    schemaVersion: 1,
    name: 'Novo projeto',
    defaults: {},
    nodes: [],
    eam: {
      organization: '',
      startDate: '',
      department: '*',
    },
    issuedIds: {},
    csv: { format: 'list', delimiter: ',', bom: false },
  };
}

/** Projeto vazio que aproveita as configurações do anterior. */
export function createNextProject({ defaults, csv, eam }: Project): Project {
  return { ...createProject(), defaults, csv, eam };
}

/** `crypto.randomUUID` só existe em https/localhost; isto também funciona pelo IP da rede. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
