// src/services/sampleSprintJson.ts
// Arquivos de exemplo para teste imediato de Drag & Drop Multi-arquivos
// Exemplo 1: Corrida Sprint no Circuito de Xangai (19 voltas - formato Sprint)
// Exemplo 2: GP da Itália em Monza (53 voltas - Corrida Principal)

export const SAMPLE_CHINA_SPRINT_JSON = {
  track: "shanghai_circuit",
  track_name: "Circuito Internacional de Xangai",
  description: "F1 2017 Sprint Race - Shanghai",
  number_of_sessions: 1,
  players: [
    { name: "Lewis Hamilton", car: "gp_2017_w08", skin: "hamilton", laps: 19 },
    { name: "Sebastian Vettel", car: "gp_2017_sf70h", skin: "vettel", laps: 19 },
    { name: "Valtteri Bottas", car: "gp_2017_w08", skin: "bottas", laps: 19 },
    { name: "Max Verstappen", car: "gp_2017_rb13", skin: "verstappen", laps: 19 },
    { name: "Daniel Ricciardo", car: "gp_2017_rb13", skin: "ricciardo", laps: 19 },
    { name: "Kimi Räikkönen", car: "gp_2017_sf70h", skin: "raikkonen", laps: 19 },
    { name: "Sergio Perez", car: "gp_2017_vjm10", skin: "perez", laps: 19 },
    { name: "Esteban Ocon", car: "gp_2017_vjm10", skin: "ocon", laps: 19 },
    { name: "Carlos Sainz", car: "gp_2017_rs17", skin: "sainz", laps: 19 },
    { name: "Felipe Massa", car: "gp_2017_fw40", skin: "massa", laps: 19 },
    { name: "Fernando Alonso", car: "gp_2017_mcl32", skin: "alonso", laps: 19 },
    { name: "Kevin Magnussen", car: "gp_2017_vf17", skin: "magnussen", laps: 18 }
  ],
  sessions: [
    {
      event: 0,
      name: "Sprint Shootout & Sprint Race",
      type: 3,
      lapsCount: 19, // 19 voltas = 100km (~33% das 56 voltas oficiais de Xangai)
      raceResult: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      laps: [
        // Voltas do Líder (Hamilton - Mercedes)
        { car: 0, lap: 0, time: 99420, sectors: [27800, 30200, 41420], cuts: 0, tyre: "S" },
        { car: 0, lap: 1, time: 95820, sectors: [25120, 29400, 41300], cuts: 0, tyre: "S" },
        { car: 0, lap: 2, time: 95410, sectors: [25050, 29310, 41050], cuts: 0, tyre: "S" },
        { car: 0, lap: 3, time: 95300, sectors: [24980, 29280, 41040], cuts: 0, tyre: "S" },
        { car: 0, lap: 4, time: 95150, sectors: [24910, 29210, 41030], cuts: 0, tyre: "S" },
        { car: 0, lap: 5, time: 95220, sectors: [24940, 29240, 41040], cuts: 0, tyre: "S" },
        { car: 0, lap: 6, time: 95180, sectors: [24920, 29220, 41040], cuts: 0, tyre: "S" },
        { car: 0, lap: 7, time: 95350, sectors: [25010, 29290, 41050], cuts: 0, tyre: "S" },
        { car: 0, lap: 8, time: 95420, sectors: [25040, 29310, 41070], cuts: 0, tyre: "S" },
        { car: 0, lap: 9, time: 95390, sectors: [25020, 29300, 41070], cuts: 0, tyre: "S" },
        { car: 0, lap: 10, time: 95480, sectors: [25060, 29330, 41090], cuts: 0, tyre: "S" },
        { car: 0, lap: 11, time: 95550, sectors: [25090, 29350, 41110], cuts: 0, tyre: "S" },
        { car: 0, lap: 12, time: 95620, sectors: [25120, 29380, 41120], cuts: 0, tyre: "S" },
        { car: 0, lap: 13, time: 95510, sectors: [25070, 29340, 41100], cuts: 0, tyre: "S" },
        { car: 0, lap: 14, time: 95450, sectors: [25040, 29320, 41090], cuts: 0, tyre: "S" },
        { car: 0, lap: 15, time: 95280, sectors: [24970, 29260, 41050], cuts: 0, tyre: "S" },
        { car: 0, lap: 16, time: 94890, sectors: [24820, 29120, 40950], cuts: 0, tyre: "S" }, // Melhor volta
        { car: 0, lap: 17, time: 95310, sectors: [24980, 29280, 41050], cuts: 0, tyre: "S" },
        { car: 0, lap: 18, time: 95680, sectors: [25150, 29400, 41130], cuts: 0, tyre: "S" },

        // Voltas P2 (Vettel - Ferrari)
        { car: 1, lap: 0, time: 99850, sectors: [28100, 30300, 41450], cuts: 0, tyre: "S" },
        { car: 1, lap: 1, time: 96050, sectors: [25200, 29500, 41350], cuts: 0, tyre: "S" },
        { car: 1, lap: 2, time: 95650, sectors: [25100, 29400, 41150], cuts: 0, tyre: "S" },
        { car: 1, lap: 3, time: 95480, sectors: [25050, 29350, 41080], cuts: 0, tyre: "S" },
        { car: 1, lap: 4, time: 95320, sectors: [24990, 29280, 41050], cuts: 0, tyre: "S" },
        { car: 1, lap: 5, time: 95290, sectors: [24970, 29270, 41050], cuts: 0, tyre: "S" },
        { car: 1, lap: 6, time: 95340, sectors: [24990, 29290, 41060], cuts: 0, tyre: "S" },
        { car: 1, lap: 7, time: 95420, sectors: [25030, 29320, 41070], cuts: 0, tyre: "S" },
        { car: 1, lap: 8, time: 95510, sectors: [25070, 29350, 41090], cuts: 0, tyre: "S" },
        { car: 1, lap: 9, time: 95490, sectors: [25060, 29340, 41090], cuts: 0, tyre: "S" },
        { car: 1, lap: 10, time: 95580, sectors: [25100, 29370, 41110], cuts: 0, tyre: "S" },
        { car: 1, lap: 11, time: 95640, sectors: [25130, 29390, 41120], cuts: 0, tyre: "S" },
        { car: 1, lap: 12, time: 95710, sectors: [25160, 29410, 41140], cuts: 0, tyre: "S" },
        { car: 1, lap: 13, time: 95600, sectors: [25110, 29380, 41110], cuts: 0, tyre: "S" },
        { car: 1, lap: 14, time: 95520, sectors: [25080, 29350, 41090], cuts: 0, tyre: "S" },
        { car: 1, lap: 15, time: 95390, sectors: [25020, 29310, 41060], cuts: 0, tyre: "S" },
        { car: 1, lap: 16, time: 95080, sectors: [24900, 29190, 40990], cuts: 0, tyre: "S" },
        { car: 1, lap: 17, time: 95430, sectors: [25040, 29320, 41070], cuts: 0, tyre: "S" },
        { car: 1, lap: 18, time: 95820, sectors: [25200, 29450, 41170], cuts: 0, tyre: "S" }
      ]
    }
  ]
};

export const SAMPLE_MONZA_RACE_JSON = {
  track: "monza",
  track_name: "Autodromo Nazionale Monza",
  description: "F1 2017 Main Race - GP da Itália",
  number_of_sessions: 1,
  players: [
    { name: "Lewis Hamilton", car: "gp_2017_w08", skin: "hamilton", laps: 53 },
    { name: "Valtteri Bottas", car: "gp_2017_w08", skin: "bottas", laps: 53 },
    { name: "Sebastian Vettel", car: "gp_2017_sf70h", skin: "vettel", laps: 53 },
    { name: "Daniel Ricciardo", car: "gp_2017_rb13", skin: "ricciardo", laps: 53 },
    { name: "Kimi Räikkönen", car: "gp_2017_sf70h", skin: "raikkonen", laps: 53 },
    { name: "Esteban Ocon", car: "gp_2017_vjm10", skin: "ocon", laps: 53 },
    { name: "Lance Stroll", car: "gp_2017_fw40", skin: "stroll", laps: 53 },
    { name: "Felipe Massa", car: "gp_2017_fw40", skin: "massa", laps: 53 },
    { name: "Sergio Perez", car: "gp_2017_vjm10", skin: "perez", laps: 53 },
    { name: "Max Verstappen", car: "gp_2017_rb13", skin: "verstappen", laps: 53 }
  ],
  sessions: [
    {
      event: 0,
      name: "Grand Prix Feature Race",
      type: 3,
      lapsCount: 53, // 53 voltas = Distância completa de Monza (Corrida Normal)
      raceResult: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      laps: [
        { car: 0, lap: 0, time: 88500, sectors: [29200, 28100, 31200], cuts: 0, tyre: "S" },
        { car: 0, lap: 1, time: 84320, sectors: [27600, 27320, 29400], cuts: 0, tyre: "S" },
        { car: 0, lap: 2, time: 83950, sectors: [27450, 27200, 29300], cuts: 0, tyre: "S" },
        { car: 0, lap: 3, time: 83820, sectors: [27410, 27150, 29260], cuts: 0, tyre: "S" },
        { car: 0, lap: 4, time: 83750, sectors: [27380, 27120, 29250], cuts: 0, tyre: "S" },
        { car: 0, lap: 31, time: 91400, sectors: [27450, 27200, 36750], cuts: 0, tyre: "S" }, // In-lap
        { car: 0, lap: 32, time: 86800, sectors: [30200, 27300, 29300], cuts: 0, tyre: "M" }, // Out-lap
        { car: 0, lap: 52, time: 83360, sectors: [27250, 27010, 29100], cuts: 0, tyre: "M" }
      ]
    }
  ]
};
