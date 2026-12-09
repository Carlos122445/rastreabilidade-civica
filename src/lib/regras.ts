export const TRANSITIONS = {
  "Aberta": [
    "Em Análise",
    "Em Revisão",
    "Rejeitada"
  ],
  "Em Análise": [
    "Em Execução",
    "Em Revisão",
    "Rejeitada",
    "Confirmada por responsável"
  ],
  "Em Execução": [
    "Resolvida",
    "Em Revisão"
  ],
  "Em Revisão": [
    "Em Análise",
    "Em Execução",
    "Rejeitada",
    "Confirmada por responsável"
  ],
  "Confirmada por responsável": [
    "Em Execução",
    "Resolvida",
    "Em Revisão"
  ],
  "Resolvida": [
    "Encerrada",
    "Reaberta"
  ],
  "Encerrada": [
    "Reaberta"
  ],
  "Rejeitada": [
    "Reaberta"
  ],
  "Reaberta": [
    "Em Análise",
    "Em Revisão"
  ]
} as const;
export type Status = keyof typeof TRANSITIONS;
export const STATUSES = Object.keys(TRANSITIONS) as Status[];
export function evidenceLabel(status: Status) {
  if (status === 'Confirmada por responsável') return 'confirmado por responsável';
  if (status === 'Aberta' || status === 'Reaberta') return 'informado pela comunidade';
  return 'em análise pela plataforma';
}
export const limits = {titulo:100, descricao:1000, categoria:80, bairro:80, logradouro:160} as const;
