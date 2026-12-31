import type { Delimiter } from '../export/csv';
import type { EquipmentNode, EquipmentType } from './equipment';
import { nextId } from './ids';

/**
 * `list`: um arquivo com tudo, em 8 colunas, incluindo classe e categoria.
 * `perType`: um arquivo para Sistemas, outro para Posições e outro para Ativos, em 14 colunas.
 */
export type CsvFormat = 'list' | 'perType';

/** Onde a estrutura entra no EAM e os dados iguais para todos os itens. */
export interface EamSettings {
  /** Número do primeiro item; os demais seguem em sequência. Só dígitos. */
  firstId: string;
  /** Item que já existe no EAM e fica acima dos itens da raiz. Pode ficar vazio. */
  parentId: string;
  parentType: EquipmentType;
  /** Daqui para baixo, só o formato `perType` usa. */
  organization: string;
  /** Data de início de operação, como AAAA-MM-DD. */
  startDate: string;
  department: string;
  status: string;
  condition: string;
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
      firstId: '',
      parentId: '',
      parentType: 'S',
      organization: '',
      startDate: '',
      department: '*',
      status: 'I',
      condition: 'GOOD',
    },
    issuedIds: {},
    csv: { format: 'list', delimiter: ',', bom: false },
  };
}

/** Projeto vazio que aproveita as configurações e continua a numeração do anterior. */
export function createNextProject(previous: Project): Project {
  const { defaults, csv, eam } = previous;
  const next = nextId(previous);
  const firstId = next === null ? eam.firstId : String(next);
  return { ...createProject(), defaults, csv, eam: { ...eam, firstId } };
}

/** `crypto.randomUUID` só existe em https/localhost; isto também funciona pelo IP da rede. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
