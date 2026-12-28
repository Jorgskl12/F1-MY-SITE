// src/services/semanticSearchEngine.js - Ultra-Intelligence Fuzzy, Contextual & Comprehensive F1 Search Engine
import { 
  getAvailableYears, 
  getSeasonData, 
  getAllTimeHallOfFame, 
  getAllTimeConstructors, 
  getLiveRecordsDb,
  getHallOfFameDriverByIdOrSigla 
} from './f1DataEngine';

// Normaliza strings removendo acentos, espaços extras e convertendo para minúsculas
export function normalizeString(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Distância de Levenshtein para tolerância a erros de digitação (typos)
function levenshteinDistance(a, b) {
  const an = a ? a.length : 0;
  const bn = b ? b.length : 0;
  if (an === 0) return bn;
  if (bn === 0) return an;
  const matrix = new Array(bn + 1);
  for (let i = 0; i <= bn; ++i) {
    matrix[i] = new Array(an + 1);
    matrix[i][0] = i;
  }
  for (let j = 1; j <= an; ++j) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= bn; ++i) {
    for (let j = 1; j <= an; ++j) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[bn][an];
}

function isFuzzyMatch(query, target, threshold = 0.72) {
  const nQuery = normalizeString(query);
  const nTarget = normalizeString(target);
  if (!nQuery || !nTarget) return false;

  if (nTarget.includes(nQuery) || nQuery.includes(nTarget)) return true;

  const words = nTarget.split(/\s+/);
  for (const w of words) {
    if (w.startsWith(nQuery) || nQuery.startsWith(w)) return true;
    if (nQuery.length >= 3 && w.length >= 3) {
      const dist = levenshteinDistance(nQuery, w);
      const maxLen = Math.max(nQuery.length, w.length);
      if (maxLen > 0 && 1 - dist / maxLen >= threshold) return true;
    }
  }

  if (nQuery.length >= 4 && nTarget.length >= 4) {
    const fullDist = levenshteinDistance(nQuery, nTarget);
    const maxFull = Math.max(nQuery.length, nTarget.length);
    if (maxFull > 0 && 1 - fullDist / maxFull >= threshold) return true;
  }

  return false;
}

// Módulos principais do sistema
const SYSTEM_MODULES = [
  {
    id: 'mod-live-ranking',
    title: 'Live Ranking Central',
    subtitle: 'Classificação ao vivo ponderada por consistência, ritmo, duelos e confiabilidade (Pilotos & Equipes)',
    terms: ['live ranking', 'ranking', 'ao vivo', 'live', 'dinamica', 'momentum', 'tendencia', 'consistencia', 'score', 'indice'],
    targetTab: 'live-ranking',
    category: 'MODULE',
    badge: 'Tempo Real',
    icon: '⚡',
  },
  {
    id: 'mod-civil-war',
    title: 'Guerra Civil — Duelo Interno H2H',
    subtitle: 'Confronto direto entre companheiros de equipe em Qualificação, Corrida e Fatias de Pontos',
    terms: ['guerra civil', 'guerra', 'civil war', 'h2h', 'companheiros', 'duelo interno', 'teammate', 'rival', 'confronto'],
    targetTab: 'civil-war',
    category: 'MODULE',
    badge: 'Rivalidade',
    icon: '⚔️',
  },
  {
    id: 'mod-data-matrix',
    title: 'Matrix de Telemetria (23 Colunas)',
    subtitle: 'Tabela analítica avançada com Sparklines de evolução, MIRA, Teambattle e Grid Médio',
    terms: ['matrix', 'matriz', 'telemetria', '23 colunas', 'mira', 'miracle', 'teambattle', 'sparkline', 'dados', 'analise'],
    targetTab: 'data-matrix',
    category: 'MODULE',
    badge: 'Deep Analytics',
    icon: '📊',
  },
  {
    id: 'mod-oracle',
    title: 'Oracle AI — Simulação & Forecast',
    subtitle: 'Simulação Monte Carlo com projeção estatística de pontuação final e probabilidades de título',
    terms: ['oracle', 'ai', 'simulacao', 'monte carlo', 'previsao', 'probabilidade', 'forecast', 'chances', 'projecao', 'titulo'],
    targetTab: 'oracle',
    category: 'MODULE',
    badge: 'Predição AI',
    icon: '🔮',
  },
  {
    id: 'mod-calendar',
    title: 'Corridas & Calendário de GPs',
    subtitle: 'Navegação por todas as etapas, circuitos, dados de Qualy Q1/Q2/Q3 e resultados de corrida',
    terms: ['calendario', 'corridas', 'gps', 'etapas', 'circuitos', 'pistas', 'agenda', 'resultado', 'qualy', 'grid'],
    targetTab: 'calendar',
    category: 'MODULE',
    badge: 'GPs & Etapas',
    icon: '🏁',
  },
  {
    id: 'mod-standings',
    title: 'Classificação & Trajetória',
    subtitle: 'Tabela oficial de pontuação de Pilotos e Construtores com evolução gráfica GP a GP',
    terms: ['classificacao', 'tabela', 'pontos', 'standings', 'trajetoria', 'evolucao', 'campeonato', 'lider'],
    targetTab: 'standings',
    category: 'MODULE',
    badge: 'Tabela Oficial',
    icon: '📈',
  },
  {
    id: 'mod-top-seasons',
    title: 'Top 50 Maiores Equipes & Temporadas',
    subtitle: 'Ranking definitivo de Construtor + Ano: as maiores campanhas de domínio da história da F1 (1950 a hoje)',
    terms: ['top 50', 'top 50 equipes', 'top 50 temporadas', 'melhores equipes', 'maiores equipes', 'grandes equipes', 'dominio', 'temporadas historicas', 'mclaren 1988', 'ferrari 2002', 'mercedes 2016'],
    targetTab: 'top-seasons',
    category: 'MODULE',
    badge: 'Top 50 All-Time',
    icon: '👑',
  },
  {
    id: 'mod-records',
    title: 'Recordes Históricos All-Time',
    subtitle: 'O acervo definitivo da F1: vitórias, poles, pódios, dobradinhas, hat-tricks e sequências',
    terms: ['recordes', 'recorde', 'marcos', 'historico', 'all-time', 'maior', 'mais', 'records', 'estatisticas'],
    targetTab: 'records',
    category: 'RECORD',
    badge: 'Recordes F1',
    icon: '🌟',
  },
  {
    id: 'mod-intelligence',
    title: 'Feed Pós-GP — Intelligence Briefing',
    subtitle: 'Relatórios pós-corrida rodada a rodada, marcos atingidos e análises técnicas detalhadas',
    terms: ['intelligence', 'briefing', 'pos-gp', 'relatorios', 'feed', 'insights', 'analises', 'marcos'],
    targetTab: 'intelligence',
    category: 'MODULE',
    badge: 'Briefings',
    icon: '📡',
  },
  {
    id: 'mod-hall',
    title: 'Hall da Fama — Lendas da F1',
    subtitle: 'Estatísticas unificadas de todos os campeões mundiais e pilotos lendários com GOAT Score',
    terms: ['hall da fama', 'lendas', 'hall', 'fama', 'campeoes', 'goat', 'senna', 'schumacher', 'fangio', 'prost'],
    targetTab: 'hall',
    category: 'MODULE',
    badge: 'Lendas da F1',
    icon: '🏆',
  },
  {
    id: 'mod-h2h',
    title: 'Comparador Head-to-Head (H2H)',
    subtitle: 'Comparativo cruzado customizado de qualquer piloto da história contra qualquer outro',
    terms: ['comparador', 'head to head', 'h2h', 'comparativo', 'duelo', 'versus', 'vs', 'piloto vs piloto'],
    targetTab: 'h2h',
    category: 'MODULE',
    badge: 'Comparador',
    icon: '⚖️',
  },
  {
    id: 'mod-drivers-hub',
    title: 'Drivers Hub — Central de Pilotos',
    subtitle: 'Perfis completos, fotos, números de corrida, biografias e histórico de todos os pilotos',
    terms: ['drivers', 'pilotos', 'hub', 'perfil', 'biografia', 'piloto', 'grid'],
    targetTab: 'drivers',
    category: 'MODULE',
    badge: 'Pilotos',
    icon: '🏎️',
  },
  {
    id: 'mod-constructors-hub',
    title: 'Constructors Hub — Central de Equipes',
    subtitle: 'Análise aprofundada de todas as construtoras, histórico, chassis e motores',
    terms: ['constructors', 'equipes', 'construtores', 'escuderias', 'equipe'],
    targetTab: 'constructors',
    category: 'MODULE',
    badge: 'Equipes',
    icon: '🛡️',
  },
  {
    id: 'mod-home',
    title: 'Dashboard Inicial',
    subtitle: 'Visão geral da temporada ativa, destaques da última corrida e próximos eventos',
    terms: ['dashboard', 'inicio', 'home', 'painel', 'visao geral'],
    targetTab: 'home',
    category: 'MODULE',
    badge: 'Início',
    icon: '🏠',
  },
];

// Alias e termos de pilotos para inteligência máxima
const DRIVER_EXTRAS = {
  HAM: ['lewis', 'hamilton', 'lh44', 'sir lewis', '44', 'mercedes', 'britanico'],
  ROS: ['nico', 'rosberg', 'nr6', '6', 'mercedes', 'alemao'],
  VET: ['sebastian', 'vettel', 'seb', 'tetracampeao', '5', 'ferrari', 'red bull', 'alemao'],
  VER: ['max', 'verstappen', 'mad max', '33', '1', 'red bull', 'toro rosso', 'holandes'],
  RAI: ['kimi', 'raikkonen', 'iceman', '7', 'ferrari', 'lotus', 'mclaren', 'finlandes'],
  RIC: ['daniel', 'ricciardo', 'honey badger', '3', 'red bull', 'australiano'],
  BOT: ['valtteri', 'bottas', '77', 'williams', 'mercedes', 'finlandes'],
  MAS: ['felipe', 'massa', '19', 'williams', 'ferrari', 'brasileiro', 'brasil'],
  ALO: ['fernando', 'alonso', 'el nano', 'magic', '14', 'mclaren', 'ferrari', 'renault', 'espanhol'],
  BUT: ['jenson', 'button', 'jb22', '22', 'mclaren', 'brawn', 'britanico'],
  PER: ['sergio', 'perez', 'checo', '11', 'force india', 'red bull', 'sauber', 'mexicano'],
  HUL: ['nico', 'hulkenberg', 'hulk', '27', 'force india', 'renault', 'haas', 'alemao'],
  SAI: ['carlos', 'sainz', 'smooth operator', '55', 'toro rosso', 'renault', 'ferrari', 'espanhol'],
  KVY: ['daniil', 'kvyat', 'torpedo', '26', 'red bull', 'toro rosso', 'russo'],
  GRO: ['romain', 'grosjean', '8', 'haas', 'lotus', 'frances'],
  GUT: ['esteban', 'gutierrez', '21', 'haas', 'sauber', 'mexicano'],
  MAG: ['kevin', 'magnussen', 'kmag', '20', 'renault', 'mclaren', 'haas', 'dinamarques'],
  PAL: ['jolyon', 'palmer', '30', 'renault', 'britanico'],
  ERI: ['marcus', 'ericsson', '9', 'sauber', 'sueco'],
  NAS: ['felipe', 'nasr', '12', 'sauber', 'brasileiro', 'brasil'],
  WEH: ['pascal', 'wehrlein', '94', 'manor', 'sauber', 'mercedes', 'alemao'],
  OCO: ['esteban', 'ocon', '31', 'manor', 'force india', 'alpine', 'frances'],
  HAR: ['rio', 'haryanto', '88', 'manor', 'indonesio'],
  MAL: ['pastor', 'maldonado', '13', 'lotus', 'williams', 'venezuelano'],
  STE: ['will', 'stevens', '28', 'manor', 'marussia', 'britanico'],
  MER: ['roberto', 'merhi', '98', 'manor', 'marussia', 'espanhol'],
  SEN: ['ayrton', 'senna', 'becao', 'silva', 'tricampeao', 'mclaren', 'williams', 'lotus', 'brasileiro', 'brasil'],
  MSC: ['michael', 'schumacher', 'schumi', 'kaiser', 'heptacampeao', 'ferrari', 'benetton', 'mercedes', 'alemao'],
  PRO: ['alain', 'prost', 'professor', 'tetracampeao', 'mclaren', 'williams', 'renault', 'ferrari', 'frances'],
  BAR: ['rubens', 'barrichello', 'rubinho', 'ferrari', 'brawn', 'jordan', 'stewart', 'brasileiro', 'brasil'],
  PIQ: ['nelson', 'piquet', 'tricampeao', 'brabham', 'williams', 'benetton', 'brasileiro', 'brasil'],
  FIT: ['emerson', 'fittipaldi', 'rato', 'bicampeao', 'lotus', 'mclaren', 'brasileiro', 'brasil'],
  MAN: ['nigel', 'mansell', 'leao', 'red 5', 'williams', 'ferrari', 'britanico'],
  HIL: ['graham', 'hill', 'damon', 'williams', 'lotus', 'britanico'],
  LAU: ['niki', 'lauda', 'tricampeao', 'ferrari', 'mclaren', 'brabham', 'austriaco'],
  FAN: ['juan', 'manuel', 'fangio', 'pentacampeao', 'mercedes', 'ferrari', 'maserati', 'alfa romeo', 'argentino'],
  STEW: ['jackie', 'stewart', 'tricampeao', 'tyrrell', 'matra', 'britanico'],
  CLA: ['jim', 'clark', 'lotus', 'bicampeao', 'britanico'],
};

// Alias e termos de equipes
const CONSTRUCTOR_EXTRAS = {
  'Mercedes': ['mercedes', 'amg', 'petronas', 'flechas de prata', 'silver arrows', 'merc', 'w06', 'w07', 'alema'],
  'Ferrari': ['ferrari', 'scuderia', 'cavallino', 'rosso corsa', 'sf15-t', 'sf16-h', 'maranello', 'italiana'],
  'Red Bull': ['red bull', 'redbull', 'rbr', 'taurinos', 'milton keynes', 'rb11', 'rb12', 'austriaca'],
  'Force India': ['force india', 'force', 'india', 'vjm08', 'vjm09', 'silverstone', 'indiana'],
  'Williams': ['williams', 'martini', 'grove', 'fw37', 'fw38', 'sir frank', 'britanica'],
  'McLaren': ['mclaren', 'honda', 'papaya', 'woking', 'mp4-30', 'mp4-31', 'senna', 'britanica'],
  'Toro Rosso': ['toro rosso', 'str', 'alphatauri', 'racing bulls', 'faenza', 'str10', 'str11', 'italiana'],
  'Haas': ['haas', 'haas f1', 'vf-16', 'kannapolis', 'americana', 'eua'],
  'Renault': ['renault', 'alpine', 'enstone', 'rs16', 'amarelo', 'francesa'],
  'Sauber': ['sauber', 'hinwil', 'c34', 'c35', 'suica'],
  'Manor': ['manor', 'marussia', 'mrt05', 'banbury', 'britanica'],
  'Lotus': ['lotus', 'enstone', 'e23', 'preto e dourado'],
  'Brawn': ['brawn', 'brawn gp', 'bgp001', 'campea 2009', 'jenson button'],
  'Brabham': ['brabham', 'bernier', 'nelson piquet'],
  'Benetton': ['benetton', 'michael schumacher', 'enstone'],
};

// Recordes pré-catalogados com termos e títulos amigáveis
const RECORDS_CATALOG = [
  {
    id: 'rec-wins-total',
    title: 'Recorde: Mais Vitórias na História',
    subtitle: 'Michael Schumacher (91) • Lewis Hamilton (69) • Alain Prost (51) • Ayrton Senna (41)',
    terms: ['mais vitorias', 'vitorias', 'vitoria', 'maior vencedor', 'total vitorias', 'ganhou mais'],
    category: 'RECORD',
    badge: 'Vitórias',
    icon: '🏆',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'wins', recordKey: 'total_wins' },
  },
  {
    id: 'rec-poles-total',
    title: 'Recorde: Mais Pole Positions',
    subtitle: 'Michael Schumacher (68) • Lewis Hamilton (67) • Ayrton Senna (65) • Sebastian Vettel (48)',
    terms: ['mais poles', 'poles', 'pole position', 'pole', 'qualificacao', 'mais pole', 'grid p1'],
    category: 'RECORD',
    badge: 'Poles',
    icon: '🎯',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'qualifying', recordKey: 'total_poles' },
  },
  {
    id: 'rec-podiums-total',
    title: 'Recorde: Mais Pódios Oficiais',
    subtitle: 'Michael Schumacher (155) • Lewis Hamilton (126) • Alain Prost (106) • Fernando Alonso (98)',
    terms: ['mais podios', 'podios', 'podio', 'top 3', 'total podios', 'mais trofeus'],
    category: 'RECORD',
    badge: 'Pódios',
    icon: '🥈',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'podiums', recordKey: 'total_podiums' },
  },
  {
    id: 'rec-season-wins',
    title: 'Recorde: Mais Vitórias em Uma Temporada',
    subtitle: 'Lewis Hamilton (25 em 2015) • Michael Schumacher (13 em 2004) • Sebastian Vettel (13 em 2013)',
    terms: ['vitorias temporada', 'vitorias ano', 'temporada mais vitorias', 'recorde vitorias ano'],
    category: 'RECORD',
    badge: 'Temporada',
    icon: '🌟',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'wins', recordKey: 'season_wins' },
  },
  {
    id: 'rec-one-two',
    title: 'Recorde: Dobradinhas (1-2 Finishes)',
    subtitle: 'Ferrari (81 dobradinhas) • Mercedes (54) • McLaren (47) • Williams (33) • Red Bull (13)',
    terms: ['dobradinha', 'dobradinhas', '1-2', 'um dois', 'primeiro e segundo', 'one two', 'dominio'],
    category: 'RECORD',
    badge: 'Dobradinhas',
    icon: '🥇',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'wins', recordKey: 'one_two_finishes' },
  },
  {
    id: 'rec-titles',
    title: 'Recorde: Mais Títulos Mundiais (Pilotos & Equipes)',
    subtitle: 'Schumacher (7) • Hamilton (3) • Fangio (5) • Prost/Vettel (4) • Ferrari (16) • Williams (9)',
    terms: ['titulos', 'campeoes', 'campeao', 'mais titulos', 'mundiais', 'estrelas', 'campeonato'],
    category: 'RECORD',
    badge: 'Títulos',
    icon: '👑',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'championship', recordKey: 'titles' },
  },
  {
    id: 'rec-hat-tricks',
    title: 'Recorde: Hat-Tricks (Pole + Vitória + Volta Rápida)',
    subtitle: 'Pilotos e Construtores com domínio perfeito em uma única etapa de Fórmula 1',
    terms: ['hat trick', 'hat-trick', 'hat-tricks', 'pole vitoria vr', 'trinca'],
    category: 'RECORD',
    badge: 'Performance',
    icon: '⚡',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'performance', recordKey: 'hat_trick' },
  },
  {
    id: 'rec-grand-slam',
    title: 'Recorde: Grand Slams (Chelem)',
    subtitle: 'Pole Position + Vitória + Volta Mais Rápida + Liderança de Ponta a Ponta',
    terms: ['grand slam', 'grand chelem', 'chelem', 'ponta a ponta', 'perfeicao'],
    category: 'RECORD',
    badge: 'Grand Slam',
    icon: '💎',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'performance', recordKey: 'grand_slam' },
  },
  {
    id: 'rec-fastest-laps',
    title: 'Recorde: Mais Voltas Mais Rápidas',
    subtitle: 'Ranking dos pilotos com mais voltas rápidas registradas em corridas na história',
    terms: ['volta rapida', 'voltas rapidas', 'fastest lap', 'vr', 'ritmo'],
    category: 'RECORD',
    badge: 'Voltas Rápidas',
    icon: '⏱️',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'performance', recordKey: 'fast_laps' },
  },
  {
    id: 'rec-overtakes',
    title: 'Recorde: Mais Ultrapassagens',
    subtitle: 'Líderes históricos em manobras de ultrapassagem na carreira e em corridas individuais',
    terms: ['ultrapassagens', 'ultrapassagem', 'overtakes', 'manobras', 'passagens'],
    category: 'RECORD',
    badge: 'Ultrapassagens',
    icon: '🏎️',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'overtaking', recordKey: 'total_overtakes' },
  },
  {
    id: 'rec-streaks',
    title: 'Recorde: Sequências Consecutivas (Streaks)',
    subtitle: 'Vitórias, pódios e pontuações consecutivas de pilotos e escuderias',
    terms: ['consecutivas', 'consecutivos', 'sequencia', 'streaks', 'em sequencia', 'seguidas'],
    category: 'RECORD',
    badge: 'Sequências',
    icon: '🔥',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'wins', recordKey: 'consecutive_wins' },
  },
  {
    id: 'rec-wins-without-title',
    title: 'Recorde: Mais Vitórias Sem Título Mundial',
    subtitle: 'Nico Rosberg (27 vitórias) • Stirling Moss (16) • David Coulthard (13) • Felipe Massa (12)',
    terms: ['sem titulo', 'vitorias sem titulo', 'nunca foi campeao', 'stirling moss', 'vice'],
    category: 'RECORD',
    badge: 'Curiosidades',
    icon: '🥈',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'wins', recordKey: 'wins_without_championship' },
  },
  {
    id: 'rec-podiums-without-win',
    title: 'Recorde: Mais Pódios Sem Nenhuma Vitória',
    subtitle: 'Valtteri Bottas (14 pódios) • Nick Heidfeld (13) • Romain Grosjean (12)',
    terms: ['podios sem vitoria', 'podio sem vencer', 'sem vitoria', 'bottas podios'],
    category: 'RECORD',
    badge: 'Pódios',
    icon: '📊',
    action: { type: 'NAVIGATE', targetTab: 'records', categoryKey: 'podiums', recordKey: 'podiums_without_win' },
  },
];

/**
 * Executa a busca semântica ultra-inteligente cobrindo:
 * - Pilotos (Hall of Fame + Temporadas 2015 & 2016 com números, siglas, apelidos e nacionalidades)
 * - Construtores (All-time + Temporadas com cores, chassis, pilotos e aliases)
 * - Corridas & Circuitos (Todas as etapas de 2015 e 2016 com nomes de pistas, países e números de etapa)
 * - Recordes Históricos (Todos os temas: vitórias, poles, pódios, dobradinhas, sequências, etc.)
 * - Módulos e Ferramentas do Paddock Hub
 * - Tolerância a erros de digitação e matching instantâneo de letras curtas ("letrinhas").
 */
export function performSemanticSearch(query, currentYear = 2016) {
  const cleanQuery = query ? query.trim() : '';
  
  // Se a busca estiver vazia, retorna recomendações de alto impacto
  if (!cleanQuery) {
    return {
      query: '',
      intent: 'EXPLORE',
      matches: getCuratedSuggestions(currentYear),
      totalFound: 0,
    };
  }

  const lowerQuery = normalizeString(cleanQuery);
  const queryWords = lowerQuery.split(/\s+/).filter(Boolean);
  const isNumberQuery = /^\d+$/.test(cleanQuery.replace('#', ''));
  const parsedNumber = isNumberQuery ? parseInt(cleanQuery.replace('#', ''), 10) : null;

  const matches = [];
  const addedKeys = new Set();

  const addMatch = (item) => {
    if (!item || !item.id) return;
    if (!addedKeys.has(item.id)) {
      addedKeys.add(item.id);
      matches.push(item);
    }
  };

  // =========================================================================
  // 1. MÓDULOS E FERRAMENTAS DO SISTEMA
  // =========================================================================
  SYSTEM_MODULES.forEach((mod) => {
    let score = 0;
    const titleNorm = normalizeString(mod.title);
    const subNorm = normalizeString(mod.subtitle);

    if (titleNorm.startsWith(lowerQuery)) score += 180;
    else if (titleNorm.includes(lowerQuery)) score += 120;
    else if (subNorm.includes(lowerQuery)) score += 60;

    mod.terms.forEach((term) => {
      const nTerm = normalizeString(term);
      if (nTerm === lowerQuery) score += 200;
      else if (nTerm.startsWith(lowerQuery)) score += 130;
      else if (lowerQuery.startsWith(nTerm)) score += 110;
      else if (nTerm.includes(lowerQuery)) score += 80;
      else if (isFuzzyMatch(lowerQuery, nTerm, 0.78)) score += 50;
    });

    if (score > 0) {
      addMatch({
        ...mod,
        score,
        action: { type: 'NAVIGATE', targetTab: mod.targetTab },
      });
    }
  });

  // =========================================================================
  // 2. PILOTOS (Hall of Fame + Temporada Atual + Anos Disponíveis)
  // =========================================================================
  const allHof = getAllTimeHallOfFame();
  const season = getSeasonData(currentYear);
  const activeSeasonPilotos = season?.pilotos || {};

  // Mapeia todos os pilotos conhecidos sem duplicidade
  const driversPool = new Map();

  // Adiciona pilotos da temporada atual
  Object.entries(activeSeasonPilotos).forEach(([sigla, p]) => {
    driversPool.set(sigla.toUpperCase(), {
      sigla: sigla.toUpperCase(),
      nome: p.nome || sigla,
      numero: p.numero,
      pais: p.pais || '',
      equipe: p.equipe || p.equipe_sigla || '',
      isActiveSeason: true,
    });
  });

  // Adiciona pilotos do Hall of Fame
  allHof.forEach((d) => {
    const sigla = (d.id || '').toUpperCase();
    const existing = driversPool.get(sigla);
    driversPool.set(sigla, {
      ...(existing || {}),
      sigla,
      nome: d.nome,
      numero: existing?.numero || d?.numero,
      pais: d.pais || existing?.pais || '',
      titulos: d.titulos || 0,
      vitorias: d.vitorias || 0,
      podiums: d.podiums || 0,
      poles: d.poles || 0,
      goatScore: d.goatScore,
      isHof: true,
    });
  });

  driversPool.forEach((d) => {
    let score = 0;
    const nameNorm = normalizeString(d.nome);
    const siglaNorm = normalizeString(d.sigla);
    const teamNorm = normalizeString(d.equipe || '');
    const extras = DRIVER_EXTRAS[d.sigla] || [];

    // Busca por número de carro (#44, 44, #6, 6)
    if (parsedNumber !== null && d.numero === parsedNumber) {
      score += 250;
    }

    // Busca por sigla exata (ex: HAM, ROS, VET, VER)
    if (siglaNorm === lowerQuery) {
      score += 240;
    } else if (siglaNorm.startsWith(lowerQuery)) {
      score += 150;
    }

    // Busca por nome
    if (nameNorm === lowerQuery) {
      score += 230;
    } else if (nameNorm.startsWith(lowerQuery)) {
      score += 190;
    } else {
      const nameParts = nameNorm.split(/\s+/);
      const isWordStart = nameParts.some(part => part.startsWith(lowerQuery));
      if (isWordStart) {
        score += 160;
      } else if (nameNorm.includes(lowerQuery)) {
        score += 100;
      } else if (isFuzzyMatch(lowerQuery, nameNorm, 0.72)) {
        score += 65;
      }
    }

    // Termos extras e apelidos
    extras.forEach((ex) => {
      const nEx = normalizeString(ex);
      if (nEx === lowerQuery) score += 180;
      else if (nEx.startsWith(lowerQuery)) score += 140;
      else if (nEx.includes(lowerQuery)) score += 70;
    });

    // Se o usuário digitou a equipe (ex: "mercedes", "ferrari"), relaciona o piloto
    if (teamNorm && (teamNorm.includes(lowerQuery) || lowerQuery.includes(teamNorm))) {
      score += 50;
    }

    if (score > 0) {
      const numLabel = d.numero ? ` • #${d.numero}` : '';
      const teamLabel = d.equipe ? ` • ${d.equipe}` : '';
      const statsLabel = d.vitorias > 0 ? ` • ${d.vitorias}V` : '';
      const titleSuffix = d.titulos > 0 ? ` (${d.titulos}x Campeão)` : '';

      addMatch({
        id: `driver-${d.sigla}`,
        title: `${d.nome}${titleSuffix}`,
        subtitle: `Piloto F1 • [${d.sigla}]${numLabel}${teamLabel}${statsLabel}`,
        category: 'DRIVER',
        badge: d.sigla,
        icon: '🏎️',
        score,
        data: d,
        action: { type: 'OPEN_DRIVER', driverSigla: d.sigla, driverData: d },
      });
    }
  });

  // =========================================================================
  // 3. CONSTRUTORES & EQUIPES
  // =========================================================================
  const allConstructors = getAllTimeConstructors();
  const seasonEquipes = season?.equipes || {};

  const teamNames = new Set([
    ...allConstructors.map(c => c.nome),
    ...Object.keys(seasonEquipes),
  ]);

  teamNames.forEach((name) => {
    let score = 0;
    const nameNorm = normalizeString(name);
    const constObj = allConstructors.find(c => c.nome.toLowerCase() === name.toLowerCase());
    const seasonEq = seasonEquipes[name];
    const extras = CONSTRUCTOR_EXTRAS[name] || [];

    if (nameNorm === lowerQuery) {
      score += 240;
    } else if (nameNorm.startsWith(lowerQuery)) {
      score += 190;
    } else {
      const nameParts = nameNorm.split(/\s+/);
      const isWordStart = nameParts.some(part => part.startsWith(lowerQuery));
      if (isWordStart) {
        score += 150;
      } else if (nameNorm.includes(lowerQuery)) {
        score += 100;
      } else if (isFuzzyMatch(lowerQuery, nameNorm, 0.72)) {
        score += 65;
      }
    }

    extras.forEach((ex) => {
      const nEx = normalizeString(ex);
      if (nEx === lowerQuery) score += 180;
      else if (nEx.startsWith(lowerQuery)) score += 130;
      else if (nEx.includes(lowerQuery)) score += 70;
    });

    if (score > 0) {
      const titulos = constObj?.titulos ?? (name === 'Mercedes' ? 2 : name === 'Ferrari' ? 16 : 0);
      const vitorias = constObj?.vitorias ?? 0;
      const subtitle = titulos > 0 
        ? `Equipe F1 • ${titulos} Título${titulos > 1 ? 's' : ''} Mundial${titulos > 1 ? 'is' : ''} • ${vitorias} Vitórias`
        : `Escuderia F1 • ${vitorias > 0 ? `${vitorias} Vitórias` : 'Grid Oficial'}`;

      addMatch({
        id: `team-${name}`,
        title: name,
        subtitle,
        category: 'CONSTRUCTOR',
        badge: 'Equipe',
        icon: '🛡️',
        color: seasonEq?.cor || constObj?.cor || '#64748b',
        score,
        data: constObj,
        action: { type: 'OPEN_CONSTRUCTOR', constructorName: name, constructorData: constObj },
      });
    }
  });

  // =========================================================================
  // 4. CORRIDAS, CIRCUITOS E ETAPAS (2015, 2016 e Calendário)
  // =========================================================================
  const availableYears = getAvailableYears();
  availableYears.forEach((year) => {
    const yrSeason = getSeasonData(year);
    if (!yrSeason || !yrSeason.races) return;

    yrSeason.races.forEach((race) => {
      let score = 0;
      const gpNorm = normalizeString(race.gp_nome);
      const circNorm = normalizeString(race.circuito);
      const roundStr = `etapa ${race.id}`;
      const gpRoundStr = `gp ${race.id}`;

      if (lowerQuery === roundStr || lowerQuery === gpRoundStr || lowerQuery === String(race.id)) {
        score += 160;
      }

      if (gpNorm === lowerQuery || circNorm === lowerQuery) {
        score += 220;
      } else if (gpNorm.startsWith(lowerQuery) || circNorm.startsWith(lowerQuery)) {
        score += 180;
      } else if (gpNorm.includes(lowerQuery) || circNorm.includes(lowerQuery)) {
        score += 130;
      } else if (isFuzzyMatch(lowerQuery, gpNorm, 0.7) || isFuzzyMatch(lowerQuery, circNorm, 0.7)) {
        score += 70;
      }

      if (score > 0) {
        // Prioriza a temporada atual selecionada
        if (year === currentYear) score += 20;

        addMatch({
          id: `race-${year}-${race.id}`,
          title: `${race.gp_nome} • ${race.circuito}`,
          subtitle: `Etapa ${race.id} da Temporada ${year} • ${race.is_sprint ? 'Fim de Semana com Sprint' : 'Corrida Principal'}`,
          category: 'RACE',
          badge: `${year} • R${race.id}`,
          icon: '🏁',
          score,
          data: race,
          action: { type: 'NAVIGATE', targetTab: 'calendar', raceId: race.id, year },
        });
      }
    });
  });

  // =========================================================================
  // 5. RECORDES HISTÓRICOS & ESTATÍSTICAS
  // =========================================================================
  RECORDS_CATALOG.forEach((rec) => {
    let score = 0;
    const titleNorm = normalizeString(rec.title);
    const subNorm = normalizeString(rec.subtitle);

    if (titleNorm.includes(lowerQuery)) score += 160;
    else if (subNorm.includes(lowerQuery)) score += 90;

    rec.terms.forEach((term) => {
      const nTerm = normalizeString(term);
      if (nTerm === lowerQuery) score += 200;
      else if (nTerm.startsWith(lowerQuery)) score += 140;
      else if (lowerQuery.startsWith(nTerm)) score += 120;
      else if (nTerm.includes(lowerQuery)) score += 85;
      else if (isFuzzyMatch(lowerQuery, nTerm, 0.75)) score += 55;
    });

    if (score > 0) {
      addMatch({
        ...rec,
        score,
      });
    }
  });

  // Ordena por pontuação de relevância decrescente
  matches.sort((a, b) => b.score - a.score);

  return {
    query: cleanQuery,
    intent: matches.length > 0 ? matches[0].category : 'GENERAL',
    matches: matches.slice(0, 16), // Retorna até 16 resultados ultra relevantes
    totalFound: matches.length,
  };
}

/**
 * Sugestões inteligentes apresentadas quando o usuário abre o Search sem digitar nada
 */
function getCuratedSuggestions(currentYear = 2016) {
  return [
    {
      id: 'sugg-live-ranking',
      title: 'Live Ranking Central',
      subtitle: 'Índice dinâmico de performance e consistência ao vivo (Pilotos & Equipes)',
      category: 'MODULE',
      badge: 'Recomendado',
      icon: '⚡',
      score: 100,
      action: { type: 'NAVIGATE', targetTab: 'live-ranking' },
    },
    {
      id: 'sugg-civil-war',
      title: 'Guerra Civil (H2H)',
      subtitle: 'Duelo interno de telemetria entre companheiros da mesma escuderia',
      category: 'MODULE',
      badge: 'Destaque',
      icon: '⚔️',
      score: 95,
      action: { type: 'NAVIGATE', targetTab: 'civil-war' },
    },
    {
      id: 'sugg-data-matrix',
      title: 'Matrix de Telemetria (23 Colunas)',
      subtitle: 'Análise aprofundada com Sparklines, MIRA e Teambattle GP a GP',
      category: 'MODULE',
      badge: 'Telemetria',
      icon: '📊',
      score: 90,
      action: { type: 'NAVIGATE', targetTab: 'data-matrix' },
    },
    {
      id: 'sugg-ham',
      title: 'Lewis Hamilton (#44 Mercedes)',
      subtitle: 'Líder do campeonato • 3 Títulos Mundiais • Mercedes AMG Petronas',
      category: 'DRIVER',
      badge: 'HAM',
      icon: '🏎️',
      score: 85,
      action: { type: 'OPEN_DRIVER', driverSigla: 'HAM' },
    },
    {
      id: 'sugg-ros',
      title: 'Nico Rosberg (#6 Mercedes)',
      subtitle: 'Vice-líder na disputa pelo título • Mercedes AMG Petronas',
      category: 'DRIVER',
      badge: 'ROS',
      icon: '🏎️',
      score: 80,
      action: { type: 'OPEN_DRIVER', driverSigla: 'ROS' },
    },
    {
      id: 'sugg-merc',
      title: 'Mercedes AMG Petronas',
      subtitle: 'Bicampeã Mundial de Construtores • Hamilton & Rosberg',
      category: 'CONSTRUCTOR',
      badge: 'Equipe',
      icon: '🛡️',
      score: 75,
      action: { type: 'OPEN_CONSTRUCTOR', constructorName: 'Mercedes' },
    },
    {
      id: 'sugg-records',
      title: 'Recordes Históricos da Fórmula 1',
      subtitle: 'Mais vitórias, poles, pódios, dobradinhas e marcas lendárias',
      category: 'RECORD',
      badge: 'All-Time',
      icon: '🌟',
      score: 70,
      action: { type: 'NAVIGATE', targetTab: 'records' },
    },
  ];
}
