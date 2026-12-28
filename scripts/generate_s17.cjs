// scripts/generate_s17.cjs
const fs = require('fs');
const path = require('path');

const seasonYear = 2017;
const seasonName = '2017 FIA Formula One World Championship';

const equipes = {
  "Mercedes": {
    "nome": "Mercedes",
    "cor": "#00D2BE",
    "performance_index": 100,
    "budget": 160
  },
  "Ferrari": {
    "nome": "Ferrari",
    "cor": "#DC0000",
    "performance_index": 98,
    "budget": 155
  },
  "Red Bull": {
    "nome": "Red Bull",
    "cor": "#1E41CC",
    "performance_index": 93,
    "budget": 145
  },
  "Force India": {
    "nome": "Force India",
    "cor": "#F596C8",
    "performance_index": 85,
    "budget": 110
  },
  "Williams": {
    "nome": "Williams",
    "cor": "#FFFFFF",
    "performance_index": 82,
    "budget": 105
  },
  "Renault": {
    "nome": "Renault",
    "cor": "#FFF500",
    "performance_index": 80,
    "budget": 110
  },
  "Toro Rosso": {
    "nome": "Toro Rosso",
    "cor": "#469BFF",
    "performance_index": 78,
    "budget": 95
  },
  "Haas": {
    "nome": "Haas",
    "cor": "#787878",
    "performance_index": 77,
    "budget": 90
  },
  "McLaren": {
    "nome": "McLaren",
    "cor": "#FF8700",
    "performance_index": 76,
    "budget": 130
  },
  "Sauber": {
    "nome": "Sauber",
    "cor": "#006EFF",
    "performance_index": 70,
    "budget": 80
  }
};

const pilotos = {
  "HAM": { "nome": "Lewis Hamilton", "equipe_sigla": "Mercedes", "numero": 44, "pais": "GBR" },
  "BOT": { "nome": "Valtteri Bottas", "equipe_sigla": "Mercedes", "numero": 77, "pais": "FIN" },
  "VET": { "nome": "Sebastian Vettel", "equipe_sigla": "Ferrari", "numero": 5, "pais": "GER" },
  "RAI": { "nome": "Kimi Räikkönen", "equipe_sigla": "Ferrari", "numero": 7, "pais": "FIN" },
  "RIC": { "nome": "Daniel Ricciardo", "equipe_sigla": "Red Bull", "numero": 3, "pais": "AUS" },
  "VER": { "nome": "Max Verstappen", "equipe_sigla": "Red Bull", "numero": 33, "pais": "NED" },
  "PER": { "nome": "Sergio Pérez", "equipe_sigla": "Force India", "numero": 11, "pais": "MEX" },
  "OCO": { "nome": "Esteban Ocon", "equipe_sigla": "Force India", "numero": 31, "pais": "FRA" },
  "MAS": { "nome": "Felipe Massa", "equipe_sigla": "Williams", "numero": 19, "pais": "BRA" },
  "STR": { "nome": "Lance Stroll", "equipe_sigla": "Williams", "numero": 18, "pais": "CAN" },
  "HUL": { "nome": "Nico Hülkenberg", "equipe_sigla": "Renault", "numero": 27, "pais": "GER" },
  "PAL": { "nome": "Jolyon Palmer", "equipe_sigla": "Renault", "numero": 30, "pais": "GBR" },
  "SAI": { "nome": "Carlos Sainz", "equipe_sigla": "Toro Rosso", "numero": 55, "pais": "ESP" },
  "KVY": { "nome": "Daniil Kvyat", "equipe_sigla": "Toro Rosso", "numero": 26, "pais": "RUS" },
  "GRO": { "nome": "Romain Grosjean", "equipe_sigla": "Haas", "numero": 8, "pais": "FRA" },
  "MAG": { "nome": "Kevin Magnussen", "equipe_sigla": "Haas", "numero": 20, "pais": "DEN" },
  "ALO": { "nome": "Fernando Alonso", "equipe_sigla": "McLaren", "numero": 14, "pais": "ESP" },
  "VAN": { "nome": "Stoffel Vandoorne", "equipe_sigla": "McLaren", "numero": 2, "pais": "BEL" },
  "WEH": { "nome": "Pascal Wehrlein", "equipe_sigla": "Sauber", "numero": 94, "pais": "GER" },
  "ERI": { "nome": "Marcus Ericsson", "equipe_sigla": "Sauber", "numero": 9, "pais": "SWE" }
};

// Official 40 races calendar with exact 2017 timestamps requested by user
const calendarRaces = [
  { id: 1,  race: "2017-03-07T05:00:00Z", gp_nome: "GP da Austrália", circuito: "Melbourne" },
  { id: 2,  race: "2017-03-14T06:00:00Z", gp_nome: "GP da China", circuito: "Shanghai", is_sprint: true },
  { id: 3,  race: "2017-03-21T05:00:00Z", gp_nome: "GP do Japão", circuito: "Suzuka" },
  { id: 4,  race: "2017-03-28T05:00:00Z", gp_nome: "GP de Fuji", circuito: "Fuji Speedway" },
  { id: 5,  race: "2017-04-04T15:00:00Z", gp_nome: "GP do Bahrain", circuito: "Sakhir" },
  { id: 6,  race: "2017-04-11T16:00:00Z", gp_nome: "GP de Sakhir Outer", circuito: "Sakhir Outer" },
  { id: 7,  race: "2017-04-18T17:00:00Z", gp_nome: "GP da Arábia Saudita", circuito: "Jeddah" },
  { id: 8,  race: "2017-04-25T08:00:00Z", gp_nome: "GP da Índia", circuito: "Buddh" },
  { id: 9,  race: "2017-05-02T06:00:00Z", gp_nome: "GP da Coreia do Sul", circuito: "Yeongam" },
  { id: 10, race: "2017-05-09T08:00:00Z", gp_nome: "GP da Malásia", circuito: "Sepang" },
  { id: 11, race: "2017-05-16T12:00:00Z", gp_nome: "GP de Singapura", circuito: "Marina Bay" },
  { id: 12, race: "2017-05-23T11:00:00Z", gp_nome: "GP do Azerbaijão", circuito: "Baku" },
  { id: 13, race: "2017-05-30T13:00:00Z", gp_nome: "GP da Emilia-Romagna", circuito: "Imola" },
  { id: 14, race: "2017-06-06T13:00:00Z", gp_nome: "GP da Toscana", circuito: "Mugello" },
  { id: 15, race: "2017-06-13T13:00:00Z", gp_nome: "GP da Espanha", circuito: "Barcelona" },
  { id: 16, race: "2017-06-20T13:00:00Z", gp_nome: "GP de Madrid", circuito: "Madrid Street", is_sprint: true },
  { id: 17, race: "2017-06-27T13:00:00Z", gp_nome: "GP de Portugal", circuito: "Portimão" },
  { id: 18, race: "2017-07-04T13:00:00Z", gp_nome: "GP da Bulgária", circuito: "Kaligano" },
  { id: 19, race: "2017-07-11T13:00:00Z", gp_nome: "GP da França", circuito: "Paul Ricard" },
  { id: 20, race: "2017-07-18T14:00:00Z", gp_nome: "GP da Grã-Bretanha", circuito: "Silverstone" },
  { id: 21, race: "2017-07-25T14:00:00Z", gp_nome: "GP da Grécia", circuito: "Heart Lake" },
  { id: 22, race: "2017-08-01T13:00:00Z", gp_nome: "GP da Holanda", circuito: "Zandvoort" },
  { id: 23, race: "2017-08-08T13:00:00Z", gp_nome: "GP da Bélgica", circuito: "Spa-Francorchamps", is_sprint: true },
  { id: 24, race: "2017-08-22T13:00:00Z", gp_nome: "GP da Alemanha", circuito: "Hockenheim" },
  { id: 25, race: "2017-08-29T13:00:00Z", gp_nome: "GP de Eifel", circuito: "Nürburgring" },
  { id: 26, race: "2017-09-05T13:00:00Z", gp_nome: "GP da Áustria", circuito: "Red Bull Ring" },
  { id: 27, race: "2017-09-12T13:00:00Z", gp_nome: "GP da Estíria", circuito: "Red Bull Ring", is_sprint: true },
  { id: 28, race: "2017-09-19T13:00:00Z", gp_nome: "GP da Hungria", circuito: "Hungaroring" },
  { id: 29, race: "2017-09-26T13:00:00Z", gp_nome: "GP da Itália", circuito: "Monza" },
  { id: 30, race: "2017-10-03T11:00:00Z", gp_nome: "GP da Turquia", circuito: "Istanbul Park" },
  { id: 31, race: "2017-10-10T12:00:00Z", gp_nome: "GP da Rússia", circuito: "Sochi" },
  { id: 32, race: "2017-10-17T18:00:00Z", gp_nome: "GP do Canadá", circuito: "Montreal" },
  { id: 33, race: "2017-10-24T19:00:00Z", gp_nome: "GP de Miami", circuito: "Miami Autodrome" },
  { id: 34, race: "2017-10-31T19:00:00Z", gp_nome: "GP dos Estados Unidos", circuito: "COTA", is_sprint: true },
  { id: 35, race: "2017-11-07T06:00:00Z", gp_nome: "GP de Las Vegas", circuito: "Las Vegas Strip" },
  { id: 36, race: "2017-11-14T19:00:00Z", gp_nome: "GP do México", circuito: "Hermanos Rodríguez" },
  { id: 37, race: "2017-11-21T17:00:00Z", gp_nome: "GP de São Paulo", circuito: "Interlagos", is_sprint: true },
  { id: 38, race: "2017-11-28T17:00:00Z", gp_nome: "GP da Argentina", circuito: "Buenos Aires" },
  { id: 39, race: "2017-12-05T16:00:00Z", gp_nome: "GP do Qatar", circuito: "Losail", is_sprint: true },
  { id: 40, race: "2017-12-12T13:00:00Z", gp_nome: "GP de Abu Dhabi", circuito: "Yas Marina" }
];

// As the user requested: The 2017 season has NOT started yet!
// There are NO race results or mock data: results is null for all races.
const races = calendarRaces.map((rInfo) => ({
  id: rInfo.id,
  gp_nome: rInfo.gp_nome,
  circuito: rInfo.circuito,
  datas_utc: {
    race: rInfo.race
  },
  is_sprint: !!rInfo.is_sprint,
  results: null
}));

const seasonData = {
  ano: seasonYear,
  temporada_nome: seasonName,
  equipes,
  pilotos,
  races
};

const output = `// seasons/S17.js - OFFICIAL 2017 FORMULA 1 CALENDAR (40 GPs - TEMPORADA NÃO INICIADA)
window.F1_DB = window.F1_DB || {};
window.F1_DB[${seasonYear}] = ${JSON.stringify(seasonData, null, 2)};
`;

const outputPath = path.resolve(__dirname, '../public/seasons/S17.js');
fs.writeFileSync(outputPath, output, 'utf8');
console.log(`Successfully generated S17.js at ${outputPath} with ${races.length} scheduled races (no results yet - season not started)!`);
