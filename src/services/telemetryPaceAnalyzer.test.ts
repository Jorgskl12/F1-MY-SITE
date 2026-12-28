// src/services/telemetryPaceAnalyzer.test.ts
// Teste de validação rigoroso para garantir precisão e inteligência absolutas no motor de telemetria e ritmo
import fs from 'fs';
import path from 'path';
import { 
  analyzeAssettoCorsaTelemetry, 
  getDriversByFewestLaps, 
  getDriversByMostLaps, 
  compareTwoDrivers, 
  getSessionExtremes 
} from './telemetryPaceAnalyzer';

function runTelemetryValidationTests() {
  console.log('🧪 Iniciando Testes de Precisão do Motor de Telemetria...');

  const filePath = path.resolve('public/assets/aistudio/261020-212622_606a6765.json');
  if (!fs.existsSync(filePath)) {
    throw new Error(`Arquivo de teste não encontrado: ${filePath}`);
  }

  const rawJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const analysis = analyzeAssettoCorsaTelemetry(rawJson);

  // 1. Verificação de Carros e Ausência de Gamer Proibido
  console.log('\n--- 1. Verificação de Grid & Exclusão de Gamer/Espectador ---');
  console.log(`Participantes válidos homologados: ${analysis.participantCount} (Esperado: 20)`);
  if (analysis.participantCount !== 20) {
    throw new Error(`FALHA: Deveriam haver exatamente 20 carros válidos, encontrado: ${analysis.participantCount}`);
  }

  const hasGamer = analysis.driversPace.some(d => /jorgskl|piastri/i.test(d.driverName) || d.carModel === '-');
  if (hasGamer) {
    throw new Error('FALHA: Gamer "Jorgskl" ou modelo "-" foi incluído no grid!');
  }
  console.log('✅ Gamer "Jorgskl" e modelo "-" devidamente excluídos.');

  // Verifica se há nomes duplicados (ex: dois Lewis Hamilton)
  const nameCounts: Record<string, number> = {};
  analysis.driversPace.forEach(d => {
    nameCounts[d.driverName] = (nameCounts[d.driverName] || 0) + 1;
  });
  const duplicates = Object.entries(nameCounts).filter(([_, count]) => count > 1);
  if (duplicates.length > 0) {
    throw new Error(`FALHA: Pilotos duplicados detectados: ${JSON.stringify(duplicates)}`);
  }
  console.log('✅ Zero duplicações de pilotos (apenas 1 Lewis Hamilton no grid).');

  // 2. Verificação do Total de Voltas
  console.log('\n--- 2. Verificação de Voltas Reais (Sem Voltas Sintéticas) ---');
  console.log(`Total de voltas gravadas: ${analysis.totalLapsRecorded} (Esperado: 1003)`);
  if (analysis.totalLapsRecorded !== 1003) {
    throw new Error(`FALHA: Total de voltas gravadas deveria ser 1003, encontrado: ${analysis.totalLapsRecorded}`);
  }
  console.log('✅ Voltas gravadas correspondem com 100% de exatidão aos dados do arquivo.');

  // 3. Verificação do Vencedor e Volta Mais Rápida
  console.log('\n--- 3. Verificação de Vencedor e Volta Mais Rápida ---');
  console.log(`Vencedor da prova: ${analysis.winner.driverName} (${analysis.winner.lapsCompleted} voltas, tempo: ${analysis.winner.totalTimeFormatted})`);
  if (analysis.winner.driverName !== 'Lewis Hamilton' || analysis.winner.lapsCompleted !== 53) {
    throw new Error(`FALHA: Vencedor incorreto: ${analysis.winner.driverName}`);
  }
  console.log('✅ Vencedor identificado corretamente: Lewis Hamilton (53 voltas).');

  console.log(`Volta mais rápida: ${analysis.fastestLap.driverName} (${analysis.fastestLap.timeFormatted} na volta ${analysis.fastestLap.lapNumber})`);
  if (analysis.fastestLap.driverName !== 'Valtteri Bottas' || analysis.fastestLap.timeMs !== 99115) {
    throw new Error(`FALHA: Volta mais rápida incorreta: ${analysis.fastestLap.driverName} ${analysis.fastestLap.timeMs}ms`);
  }
  console.log('✅ Volta mais rápida da prova confirmada: Valtteri Bottas (1:39.115).');

  // 4. Verificação de Menor Número de Voltas e DNF (Max Verstappen)
  console.log('\n--- 4. Verificação de Extremos de Voltas & DNF ---');
  const fewestLaps = getDriversByFewestLaps(analysis);
  const lowestLapsDriver = fewestLaps[0];
  console.log(`Piloto com MENOR número de voltas: ${lowestLapsDriver.driverName} (${lowestLapsDriver.totalLaps} voltas, status: ${lowestLapsDriver.status})`);
  
  if (lowestLapsDriver.driverName !== 'Max Verstappen' || lowestLapsDriver.totalLaps !== 11) {
    throw new Error(`FALHA: Piloto com menos voltas deveria ser Max Verstappen com 11 voltas, obtido: ${lowestLapsDriver.driverName} com ${lowestLapsDriver.totalLaps}`);
  }
  if (!lowestLapsDriver.isDNF) {
    throw new Error('FALHA: Max Verstappen deveria estar marcado como DNF!');
  }
  console.log('✅ Max Verstappen identificado corretamente com 11 voltas e status DNF.');

  // Os 2 pilotos com menor número de voltas
  const secondFewest = fewestLaps[1];
  console.log(`2º menor número de voltas: ${secondFewest.driverName} (${secondFewest.totalLaps} voltas)`);
  if (secondFewest.totalLaps !== 51) {
    throw new Error(`FALHA: O 2º menor número de voltas deveria ser 51 voltas, obtido: ${secondFewest.totalLaps}`);
  }
  console.log('✅ Ranking de menor número de voltas validado com precisão.');

  // 5. Verificação de Comparação Direta entre Pilotos
  console.log('\n--- 5. Comparação Direta (Head-to-Head) ---');
  const hamilton = analysis.driversPace.find(d => d.driverName === 'Lewis Hamilton')!;
  const verstappen = analysis.driversPace.find(d => d.driverName === 'Max Verstappen')!;
  const bottas = analysis.driversPace.find(d => d.driverName === 'Valtteri Bottas')!;

  const h2hHamVer = compareTwoDrivers(hamilton, verstappen);
  console.log(`Hamilton vs Verstappen:`);
  console.log(` - Voltas: ${h2hHamVer.lapsDiffFormatted}`);
  console.log(` - Ritmo: ${h2hHamVer.paceDiffFormatted}`);
  console.log(` - Veredito: ${h2hHamVer.verdict}`);

  if (h2hHamVer.lapsDiff !== 42) {
    throw new Error(`FALHA: Diferença de voltas entre Hamilton e Verstappen deveria ser 42, obtido: ${h2hHamVer.lapsDiff}`);
  }

  const h2hBotHam = compareTwoDrivers(bottas, hamilton);
  console.log(`Bottas vs Hamilton:`);
  console.log(` - Ritmo: ${h2hBotHam.paceDiffFormatted}`);
  console.log(` - Mais rápido no ritmo limpo: ${h2hBotHam.paceFasterDriver}`);
  if (h2hBotHam.paceFasterDriver !== 'Valtteri Bottas') {
    throw new Error(`FALHA: Bottas deveria ter melhor ritmo limpo que Hamilton, obtido: ${h2hBotHam.paceFasterDriver}`);
  }

  // 6. Verificação do Resumo de Extremos
  const extremes = getSessionExtremes(analysis);
  console.log('\n--- 6. Resumo de Extremos ---');
  console.log(`Piloto com melhor ritmo limpo: ${extremes.fastestPaceDriver?.driverName} (${extremes.fastestPaceDriver?.cleanAveragePaceFormatted})`);
  console.log(`Abandonos (DNF): ${extremes.dnfDrivers.map(d => `${d.driverName} (V${d.totalLaps})`).join(', ')}`);
  
  if (extremes.fastestPaceDriver?.driverName !== 'Valtteri Bottas') {
    throw new Error('FALHA: Piloto com melhor ritmo de corrida deveria ser Valtteri Bottas!');
  }
  if (extremes.dnfDrivers.length !== 1 || extremes.dnfDrivers[0].driverName !== 'Max Verstappen') {
    throw new Error('FALHA: Lista de DNFs incorreta!');
  }

  console.log('\n🎉 TODOS OS TESTES PASSARAM COM 100% DE SUCESSO E PRECISÃO!');
}

runTelemetryValidationTests();
