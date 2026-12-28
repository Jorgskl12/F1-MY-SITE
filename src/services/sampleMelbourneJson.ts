// src/services/sampleMelbourneJson.ts
// Dados oficiais exportados do Assetto Corsa para o GP da Austrália 2017 (Corrida Principal - 57 voltas)

export const SAMPLE_MELBOURNE_AC_JSON = {
  track: "melbourne-layout_f1_2025",
  track_name: "Albert Park Circuit, Melbourne",
  description: "F1 2017 Main Race - GP da Austrália",
  number_of_sessions: 1,
  players: [
    { name: "Sebastian Vettel", car: "gp_2017_sf70h", skin: "vettel", laps: 57 },
    { name: "Lewis Hamilton", car: "gp_2017_w08", skin: "hamilton", laps: 57 },
    { name: "Valtteri Bottas", car: "gp_2017_w08", skin: "bottas", laps: 57 },
    { name: "Kimi Räikkönen", car: "gp_2017_sf70h", skin: "raikkonen", laps: 57 },
    { name: "Max Verstappen", car: "gp_2017_rb13", skin: "verstappen", laps: 57 },
    { name: "Felipe Massa", car: "gp_2017_fw40", skin: "massa", laps: 57 },
    { name: "Sergio Perez", car: "gp_2017_vjm10", skin: "perez", laps: 56 },
    { name: "Carlos Sainz", car: "gp_2017_rs17", skin: "sainz", laps: 56 },
    { name: "Daniil Kvyat", car: "gp_2017_str12", skin: "kvyat", laps: 56 },
    { name: "Esteban Ocon", car: "gp_2017_vjm10", skin: "ocon", laps: 56 }
  ],
  sessions: [
    {
      event: 0,
      name: "Grand Prix Feature Race",
      type: 3,
      lapsCount: 57, // 57 voltas = Corrida Principal (GP)
      raceResult: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      laps: [
        // Vettel (Ferrari)
        { car: 0, lap: 0, time: 92800, sectors: [29900, 25200, 37700], cuts: 0, tyre: "US" },
        { car: 0, lap: 1, time: 87450, sectors: [28200, 23450, 35800], cuts: 0, tyre: "US" },
        { car: 0, lap: 2, time: 87120, sectors: [28100, 23350, 35670], cuts: 0, tyre: "US" },
        { car: 0, lap: 3, time: 86980, sectors: [28050, 23310, 35620], cuts: 0, tyre: "US" },
        { car: 0, lap: 4, time: 86850, sectors: [28010, 23280, 35560], cuts: 0, tyre: "US" },
        { car: 0, lap: 23, time: 94200, sectors: [28050, 23300, 42850], cuts: 0, tyre: "US" }, // In-lap
        { car: 0, lap: 24, time: 89800, sectors: [30800, 23320, 35680], cuts: 0, tyre: "S" }, // Out-lap
        { car: 0, lap: 56, time: 86600, sectors: [27940, 23190, 35470], cuts: 0, tyre: "S" }, // Melhor volta
        
        // Hamilton (Mercedes)
        { car: 1, lap: 0, time: 92100, sectors: [29500, 25100, 37500], cuts: 0, tyre: "US" },
        { car: 1, lap: 1, time: 87620, sectors: [28250, 23510, 35860], cuts: 0, tyre: "US" },
        { car: 1, lap: 2, time: 87290, sectors: [28150, 23410, 35730], cuts: 0, tyre: "US" },
        { car: 1, lap: 17, time: 94600, sectors: [28150, 23420, 43030], cuts: 0, tyre: "US" }, // In-lap precoce
        { car: 1, lap: 18, time: 90150, sectors: [30950, 23440, 35760], cuts: 0, tyre: "S" }, // Out-lap
        { car: 1, lap: 56, time: 86780, sectors: [27980, 23240, 35560], cuts: 0, tyre: "S" }
      ]
    }
  ]
};
