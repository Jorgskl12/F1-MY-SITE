// src/utils/f1WeekendFormat.ts
// Estrutura oficial de sessões de um fim de semana de Fórmula 1 (Padrão e Sprint)

export interface F1SessionSlot {
  id: 'tl1' | 'tl2' | 'tl3' | 'sprint_qualy' | 'sprint' | 'qualy' | 'race';
  code: string;
  label: string;
  day: string;
  detail: string;
  localTime: string;
  utcTime: string;
  brtTime: string;
  tabKey: 'practice' | 'sprint_qualy' | 'sprint' | 'qualy' | 'race';
  accent: 'neutral' | 'amber' | 'red';
}

export function getF1WeekendSessions(isSprint: boolean): F1SessionSlot[] {
  if (isSprint) {
    return [
      {
        id: 'tl1',
        code: 'TL1',
        label: 'Treino Livre 1',
        day: 'Sexta-feira',
        detail: 'Sessão única (60 min)',
        localTime: '12:30',
        utcTime: '10:30 UTC',
        brtTime: '07:30 BRT',
        tabKey: 'practice',
        accent: 'neutral',
      },
      {
        id: 'sprint_qualy',
        code: 'SQ',
        label: 'Sprint Qualy',
        day: 'Sexta-feira',
        detail: 'SQ1 · SQ2 · SQ3',
        localTime: '16:30',
        utcTime: '14:30 UTC',
        brtTime: '11:30 BRT',
        tabKey: 'sprint_qualy',
        accent: 'amber',
      },
      {
        id: 'sprint',
        code: 'SPR',
        label: 'Corrida Sprint',
        day: 'Sábado',
        detail: '100 km · Top 8 pontuam',
        localTime: '12:00',
        utcTime: '10:00 UTC',
        brtTime: '07:00 BRT',
        tabKey: 'sprint',
        accent: 'amber',
      },
      {
        id: 'qualy',
        code: 'Q',
        label: 'Classificação',
        day: 'Sábado',
        detail: 'Q1 · Q2 · Q3',
        localTime: '16:00',
        utcTime: '14:00 UTC',
        brtTime: '11:00 BRT',
        tabKey: 'qualy',
        accent: 'neutral',
      },
      {
        id: 'race',
        code: 'GP',
        label: 'Corrida Principal',
        day: 'Domingo',
        detail: 'Distância oficial',
        localTime: '15:00',
        utcTime: '13:00 UTC',
        brtTime: '10:00 BRT',
        tabKey: 'race',
        accent: 'red',
      },
    ];
  }

  return [
    {
      id: 'tl1',
      code: 'TL1',
      label: 'Treino Livre 1',
      day: 'Sexta-feira',
      detail: '60 min',
      localTime: '13:30',
      utcTime: '11:30 UTC',
      brtTime: '08:30 BRT',
      tabKey: 'practice',
      accent: 'neutral',
    },
    {
      id: 'tl2',
      code: 'TL2',
      label: 'Treino Livre 2',
      day: 'Sexta-feira',
      detail: '60 min',
      localTime: '17:00',
      utcTime: '15:00 UTC',
      brtTime: '12:00 BRT',
      tabKey: 'practice',
      accent: 'neutral',
    },
    {
      id: 'tl3',
      code: 'TL3',
      label: 'Treino Livre 3',
      day: 'Sábado',
      detail: '60 min',
      localTime: '12:30',
      utcTime: '10:30 UTC',
      brtTime: '07:30 BRT',
      tabKey: 'practice',
      accent: 'neutral',
    },
    {
      id: 'qualy',
      code: 'Q',
      label: 'Classificação',
      day: 'Sábado',
      detail: 'Q1 · Q2 · Q3',
      localTime: '16:00',
      utcTime: '14:00 UTC',
      brtTime: '11:00 BRT',
      tabKey: 'qualy',
      accent: 'neutral',
    },
    {
      id: 'race',
      code: 'GP',
      label: 'Corrida Principal',
      day: 'Domingo',
      detail: 'Distância oficial',
      localTime: '15:00',
      utcTime: '13:00 UTC',
      brtTime: '10:00 BRT',
      tabKey: 'race',
      accent: 'red',
    },
  ];
}
