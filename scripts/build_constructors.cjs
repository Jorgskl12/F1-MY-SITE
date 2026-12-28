// scripts/build_constructors.cjs
const { ALL_CONSTRUCTORS_ALPHA } = require('./constants.cjs');

function withConstructorsAlpha(initialList) {
    const list = [...initialList];
    for (const name of ALL_CONSTRUCTORS_ALPHA) {
        list.push({ name, val: 1 });
    }
    return list;
}

const constructors = {
    championship: {
        titles: {
            key: "titulos",
            label: "Total de Títulos de Construtores (WCC)",
            icon: "🏆",
            allTime: {
                list: [
                    { name: "Ferrari", val: 16, note: "1961, 1964, 1975, 1976, 1977, 1979, 1982, 1983, 1999, 2000, 2001, 2002, 2003, 2004, 2007, 2008" },
                    { name: "Williams", val: 9, note: "1980, 1981, 1986, 1987, 1992, 1993, 1994, 1996, 1997" },
                    { name: "McLaren", val: 8, note: "1974, 1984, 1985, 1988, 1989, 1990, 1991, 1998" },
                    { name: "Lotus", val: 7, note: "1963, 1965, 1968, 1970, 1972, 1973, 1978" },
                    { name: "Red Bull", val: 4, note: "2010, 2011, 2012, 2013" },
                    { name: "Cooper", val: 2, note: "1959, 1960" },
                    { name: "Brabham", val: 2, note: "1966, 1967" },
                    { name: "Renault", val: 2, note: "2005, 2006" },
                    { name: "Mercedes", val: 1, note: "2014 (Consolidado até 2014)" },
                    { name: "Vanwall", val: 1, note: "1958 (1º campeão de construtores da história)" },
                    { name: "BRM", val: 1, note: "1962" },
                    { name: "Matra", val: 1, note: "1969" },
                    { name: "Tyrrell", val: 1, note: "1971" },
                    { name: "Benetton", val: 1, note: "1995" },
                    { name: "Brawn GP", val: 1, note: "2009 (100% de títulos - 1 temporada)" }
                ]
            }
        },
        consecutive_titles: {
            key: "consecutive_titles",
            label: "Títulos Consecutivos de Construtores",
            icon: "🔗",
            type: "max",
            allTime: {
                list: [
                    { name: "Ferrari", val: 6, note: "1999-2004" },
                    { name: "McLaren", val: 4, note: "1988-1991" },
                    { name: "Red Bull", val: 4, note: "2010-2013" },
                    { name: "Ferrari", val: 3, note: "1975-1977" },
                    { name: "Williams", val: 3, note: "1992-1994" },
                    { name: "Cooper", val: 2, note: "1959-1960" },
                    { name: "Brabham", val: 2, note: "1966-1967" },
                    { name: "Lotus", val: 2, note: "1972-1973" },
                    { name: "Williams", val: 2, note: "1980-1981, 1986-1987, 1996-1997" },
                    { name: "McLaren", val: 2, note: "1984-1985" },
                    { name: "Renault", val: 2, note: "2005-2006" },
                    { name: "Ferrari", val: 2, note: "1982-1983, 2007-2008" }
                ]
            }
        }
    },
    wins: {
        total_wins: {
            key: "vitorias",
            label: "Total de Vitórias de Construtores",
            icon: "🏆",
            allTime: {
                list: [
                    { name: "Ferrari", val: 221 }, { name: "McLaren", val: 182 }, { name: "Williams", val: 114 },
                    { name: "Lotus", val: 79 }, { name: "Red Bull", val: 50 }, { name: "Brabham", val: 35 },
                    { name: "Renault", val: 35 }, { name: "Mercedes", val: 29 }, { name: "Benetton", val: 27 },
                    { name: "Tyrrell", val: 23 }, { name: "BRM", val: 17 }, { name: "Cooper", val: 16 },
                    { name: "Alfa Romeo", val: 10 }, { name: "Maserati", val: 9 }, { name: "Vanwall", val: 9 },
                    { name: "Matra", val: 9 }, { name: "Ligier", val: 9 }, { name: "Brawn GP", val: 8 },
                    { name: "Brawn", val: 8 }, { name: "Kurtis Kraft", val: 5 }, { name: "Jordan", val: 4 },
                    { name: "Honda", val: 3 }, { name: "March", val: 3 }, { name: "Wolf", val: 3 },
                    { name: "Watson", val: 3 }, { name: "Epernay", val: 2 }, { name: "Shadow", val: 1 },
                    { name: "Stewart", val: 1 }, { name: "Toro Rosso", val: 1 }, { name: "BMW Sauber", val: 1 },
                    { name: "Hesketh", val: 1 }, { name: "Penske", val: 1 }, { name: "Porsche", val: 1 },
                    { name: "Kuzma", val: 1 }
                ]
            }
        },
        consecutive_wins: {
            key: "consecutive_wins",
            label: "Vitórias Consecutivas",
            icon: "🔥",
            type: "max",
            allTime: {
                list: [
                    { name: "Ferrari", val: 14, note: "2002 (Canadá a Japão)" },
                    { name: "McLaren", val: 11, note: "1988 (Brasil a Bélgica)" },
                    { name: "Red Bull", val: 9, note: "2013 (Bélgica a Brasil)" },
                    { name: "Williams", val: 7, note: "1993" },
                    { name: "Mercedes", val: 7, note: "2014" },
                    { name: "Renault", val: 6 }, { name: "Lotus", val: 5 }, { name: "Brabham", val: 5 },
                    { name: "Cooper", val: 5 }, { name: "Benetton", val: 4 }, { name: "Tyrrell", val: 4 },
                    { name: "Brawn", val: 4 }, { name: "Alfa Romeo", val: 4 }, { name: "Vanwall", val: 3 },
                    { name: "Matra", val: 3 }, { name: "Ligier", val: 3 }, { name: "Maserati", val: 2 },
                    { name: "BRM", val: 2 }, { name: "Wolf", val: 1 }, { name: "Jordan", val: 1 },
                    { name: "Honda", val: 1 }, { name: "Kurtis Kraft", val: 1 }, { name: "Watson", val: 1 },
                    { name: "March", val: 1 }, { name: "Epernay", val: 1 }, { name: "Toro Rosso", val: 1 },
                    { name: "BMW Sauber", val: 1 }, { name: "Penske", val: 1 }, { name: "Stewart", val: 1 },
                    { name: "Porsche", val: 1 }, { name: "Shadow", val: 1 }, { name: "Hesketh", val: 1 },
                    { name: "Kuzma", val: 1 }
                ]
            }
        },
        season_wins: {
            key: "season_wins",
            label: "Vitórias em 1 Temporada",
            icon: "📅",
            type: "max",
            allTime: {
                list: withConstructorsAlpha([
                    { name: "Mercedes", val: 16, note: "2014 (19 corridas)" },
                    { name: "Ferrari", val: 15, note: "2002 (17 corridas) e 2004 (18 corridas)" },
                    { name: "McLaren", val: 15, note: "1988 (16 corridas)" },
                    { name: "Red Bull", val: 13, note: "2013 (19 corridas)" },
                    { name: "Williams", val: 12, note: "1996 (16 corridas)" }
                ])
            }
        },
        one_two_finishes: {
            key: "one_two_finishes",
            label: "Dobradinhas (1º e 2º Lugares)",
            icon: "👯",
            allTime: {
                list: [
                    { name: "Ferrari", val: 81 }, { name: "McLaren", val: 47 }, { name: "Williams", val: 33 },
                    { name: "Mercedes", val: 16 }, { name: "Red Bull", val: 13 }, { name: "Lotus", val: 8 },
                    { name: "Brabham", val: 8 }, { name: "Tyrrell", val: 8 }, { name: "Cooper", val: 6 },
                    { name: "Alfa Romeo", val: 4 }, { name: "Renault", val: 4 }, { name: "Brawn GP", val: 4 },
                    { name: "BRM", val: 4 }, { name: "Brawn", val: 4 }, { name: "Matra", val: 2 },
                    { name: "Maserati", val: 2 }, { name: "Benetton", val: 2 }, { name: "Ligier", val: 1 },
                    { name: "Jordan", val: 1 }, { name: "Sauber", val: 1 }, { name: "March", val: 1 },
                    { name: "Kurtis Kraft", val: 1 }, { name: "Epernay", val: 1 }
                ]
            }
        },
        consecutive_one_two: {
            key: "consecutive_one_two",
            label: "Dobradinhas Consecutivas",
            icon: "🔗",
            type: "max",
            allTime: {
                list: [
                    { name: "Ferrari", val: 5, note: "1952 e 2002" },
                    { name: "Mercedes", val: 5, note: "2014" },
                    { name: "McLaren", val: 4, note: "1988 (duas vezes)" },
                    { name: "Williams", val: 3, note: "1992, 1996" },
                    { name: "Red Bull", val: 2, note: "2009, 2010, 2013" }
                ]
            }
        }
    },
    podiums: {
        total_podiums: {
            key: "podiums",
            label: "Total de Pódios de Construtores",
            icon: "🍾",
            allTime: {
                list: [
                    { name: "Ferrari", val: 681 }, { name: "McLaren", val: 485 }, { name: "Williams", val: 300 },
                    { name: "Lotus", val: 172 }, { name: "Brabham", val: 124 }, { name: "Red Bull", val: 117 },
                    { name: "Benetton", val: 102 }, { name: "Renault", val: 100 }, { name: "Tyrrell", val: 77 },
                    { name: "Mercedes", val: 61 }, { name: "BRM", val: 61 }, { name: "Cooper", val: 58 },
                    { name: "Ligier", val: 50 }, { name: "Maserati", val: 37 }, { name: "Sauber / BMW Sauber", val: 27 },
                    { name: "Alfa Romeo", val: 26 }, { name: "Matra", val: 21 }, { name: "March", val: 21 },
                    { name: "Jordan", val: 19 }, { name: "Brawn GP", val: 15 }, { name: "BAR", val: 15 },
                    { name: "Force India", val: 3 }, { name: "Toro Rosso", val: 1 }
                ]
            }
        },
        season_podiums: {
            key: "season_podiums",
            label: "Pódios em 1 Temporada",
            icon: "📅",
            type: "max",
            allTime: {
                list: withConstructorsAlpha([
                    { name: "Mercedes", val: 31, note: "2014 (19 corridas - Recorde Histórico)" },
                    { name: "Ferrari", val: 29, note: "2004 (18 corridas)" },
                    { name: "Red Bull", val: 27, note: "2011 (19 corridas)" },
                    { name: "McLaren", val: 25, note: "1988 (16 corridas)" },
                    { name: "Williams", val: 22, note: "1993 (16 corridas)" }
                ])
            }
        },
        consecutive_podiums: {
            key: "consecutive_podiums",
            label: "Pódios Consecutivos",
            icon: "🔗",
            type: "max",
            allTime: {
                list: withConstructorsAlpha([
                    { name: "Ferrari", val: 53, note: "1999 (Malásia) a 2002 (Japão) - Sequência lendária" },
                    { name: "McLaren", val: 28, note: "2010 (Austrália) a 2011 (Índia)" },
                    { name: "Williams", val: 19, note: "1992-1993" },
                    { name: "Red Bull", val: 19, note: "2010-2011" }
                ])
            }
        }
    },
    qualifying: {
        total_poles: {
            key: "poles",
            label: "Total de Poles de Construtores",
            icon: "⚡",
            allTime: {
                list: [
                    { name: "Ferrari", val: 207 }, { name: "McLaren", val: 155 }, { name: "Williams", val: 128 },
                    { name: "Lotus", val: 107 }, { name: "Red Bull", val: 57 }, { name: "Renault", val: 51 },
                    { name: "Brabham", val: 39 }, { name: "Mercedes", val: 35 }, { name: "Benetton", val: 15 },
                    { name: "Tyrrell", val: 14 }, { name: "Alfa Romeo", val: 12 }, { name: "Cooper", val: 11 },
                    { name: "BRM", val: 11 }, { name: "Maserati", val: 10 }, { name: "Ligier", val: 9 },
                    { name: "Vanwall", val: 7 }, { name: "Kurtis Kraft", val: 6 }, { name: "March", val: 5 },
                    { name: "Brawn GP", val: 5 }, { name: "Brawn", val: 5 }, { name: "Matra", val: 4 },
                    { name: "Shadow", val: 3 }, { name: "Toyota", val: 3 }, { name: "Jordan", val: 2 },
                    { name: "BAR", val: 2 }, { name: "Honda", val: 2 }, { name: "Lancia", val: 2 },
                    { name: "Toro Rosso", val: 1 }, { name: "BMW Sauber", val: 1 }, { name: "Lola", val: 1 },
                    { name: "Toleman", val: 1 }, { name: "Stewart", val: 1 }, { name: "Porsche", val: 1 },
                    { name: "Wolf", val: 1 }, { name: "Arrows", val: 1 }, { name: "Force India", val: 1 }
                ]
            }
        },
        season_poles: {
            key: "season_poles",
            label: "Poles em 1 Temporada",
            icon: "📅",
            type: "max",
            allTime: {
                list: [
                    { name: "Mercedes", val: 18, note: "2014 (19 corridas)" },
                    { name: "Red Bull", val: 18, note: "2011 (19 corridas)" },
                    { name: "McLaren", val: 15, note: "1988, 1989" },
                    { name: "Williams", val: 15, note: "1992, 1993" },
                    { name: "Ferrari", val: 12, note: "2004" },
                    { name: "Lotus", val: 10 }, { name: "Renault", val: 10 }, { name: "Brabham", val: 9 },
                    ...ALL_CONSTRUCTORS_ALPHA.map(name => ({ name, val: 1 }))
                ]
            }
        },
        front_row_lockouts: {
            key: "front_row_lockouts",
            label: "1ª Fila Completa no Grid (1º e 2º na Qualy)",
            icon: "🎯",
            allTime: {
                list: [
                    { name: "Ferrari", val: 70 }, { name: "Williams", val: 62 }, { name: "McLaren", val: 62 },
                    { name: "Lotus", val: 32 }, { name: "Renault", val: 22 }, { name: "Red Bull", val: 21 },
                    { name: "Mercedes", val: 20 }, { name: "Brabham", val: 10 }, { name: "Alfa Romeo", val: 9 },
                    { name: "Tyrrell", val: 6 }, { name: "Cooper", val: 4 }, { name: "Benetton", val: 4 },
                    { name: "Ligier", val: 3 }, { name: "Maserati", val: 2 }, { name: "Matra", val: 2 },
                    { name: "Toyota", val: 2 }, { name: "Lola", val: 1 }, { name: "March", val: 1 },
                    { name: "Kurtis Kraft", val: 1 }, { name: "Brawn", val: 1 }
                ]
            }
        }
    },
    points: {
        total_points: {
            key: "pontos",
            label: "Total de Pontos de Construtores",
            icon: "📊",
            allTime: {
                list: [
                    { name: "Ferrari", val: 5845.5 }, { name: "McLaren", val: 5048.5 }, { name: "Williams", val: 3209 },
                    { name: "Red Bull", val: 2818.5 }, { name: "Mercedes", val: 1827 }, { name: "Renault", val: 1555 },
                    { name: "Lotus", val: 1514 }, { name: "Benetton", val: 851.5 }, { name: "Brabham", val: 832 },
                    { name: "Tyrrell", val: 617 }, { name: "Force India", val: 440 }, { name: "Sauber", val: 420 },
                    { name: "Ligier", val: 388 }, { name: "BRM", val: 385 }, { name: "Cooper", val: 342.5 },
                    { name: "Jordan", val: 291 }, { name: "Toyota", val: 278.5 }, { name: "BAR", val: 227 },
                    { name: "Toro Rosso", val: 202 }, { name: "Arrows / Footwork", val: 167 }
                ]
            }
        },
        season_points: {
            key: "season_points",
            label: "Pontos em 1 Temporada",
            icon: "⚡",
            type: "max",
            allTime: {
                list: [
                    { name: "Mercedes", val: 701, note: "2014 (19 corridas - Pontuação dobrada em Abu Dhabi)" },
                    { name: "Red Bull", val: 650, note: "2011 (19 corridas)" },
                    { name: "Red Bull", val: 596, note: "2013 (19 corridas)" },
                    { name: "Red Bull", val: 498, note: "2010 (19 corridas)" },
                    { name: "McLaren", val: 497, note: "2011 (19 corridas)" },
                    { name: "Red Bull", val: 460, note: "2012 (20 corridas)" },
                    { name: "Ferrari", val: 400, note: "2012 (20 corridas)" }
                ]
            }
        }
    },
    performance: {
        hat_tricks: {
            key: "hat_tricks",
            label: "Hat-Tricks de Construtores (Pole, Vitória e Volta Mais Rápida)",
            icon: "🎩",
            allTime: {
                list: [
                    { name: "Ferrari", val: 82 }, { name: "McLaren", val: 49 }, { name: "Williams", val: 34 },
                    { name: "Lotus", val: 26 }, { name: "Red Bull", val: 16 }, { name: "Mercedes", val: 14 },
                    { name: "Renault", val: 10 }, { name: "Brabham", val: 8 }
                ]
            }
        },
        fast_laps: {
            key: "fastest_laps",
            label: "Total de Voltas Mais Rápidas",
            icon: "🐇",
            allTime: {
                list: [
                    { name: "Ferrari", val: 681 }, { name: "McLaren", val: 485 }, { name: "Williams", val: 310 },
                    { name: "Lotus", val: 172 }, { name: "Brabham", val: 124 }, { name: "Red Bull", val: 115 },
                    { name: "Benetton", val: 102 }, { name: "Renault", val: 100 }, { name: "Tyrrell", val: 77 },
                    { name: "Mercedes", val: 68 }, { name: "BRM", val: 61 }, { name: "Cooper", val: 58 },
                    { name: "Ligier", val: 50 }, { name: "Maserati", val: 37 }, { name: "Alfa Romeo", val: 26 },
                    { name: "Matra", val: 21 }, { name: "March", val: 21 }, { name: "Jordan", val: 19 },
                    { name: "Kurtis Kraft", val: 19 }, { name: "BMW Sauber", val: 17 }, { name: "Brawn", val: 15 },
                    { name: "BAR", val: 15 }, { name: "Vanwall", val: 13 }, { name: "Wolf", val: 13 },
                    { name: "Toyota", val: 13 }, { name: "Sauber", val: 10 }, { name: "Honda", val: 9 },
                    { name: "Arrows", val: 8 }, { name: "Hesketh", val: 7 }, { name: "Shadow", val: 7 },
                    { name: "Porsche", val: 5 }, { name: "Stewart", val: 5 }, { name: "Lola", val: 3 },
                    { name: "Toleman", val: 3 }, { name: "Force India", val: 2 }, { name: "Jaguar", val: 2 },
                    { name: "Dallara", val: 2 }, { name: "Fittipaldi", val: 2 }, { name: "Surtees", val: 2 },
                    { name: "Onyx", val: 1 }, { name: "Leyton House", val: 1 }, { name: "Footwork", val: 1 }
                ]
            }
        }
    }
};

module.exports = constructors;
