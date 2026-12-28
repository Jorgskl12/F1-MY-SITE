// scripts/build_drivers_points_perf_ovt.cjs
const { withDriversAlpha } = require('./build_drivers_champ.cjs');

const points = {
    total_points: {
        key: "pontos",
        label: "Total de Pontos (Sistemas da Época)",
        icon: "🎯",
        allTime: {
            list: [
                { name: "Fernando Alonso", val: 1767 }, { name: "Sebastian Vettel", val: 1618 },
                { name: "Michael Schumacher", val: 1566 }, { name: "Lewis Hamilton", val: 1486 },
                { name: "Jenson Button", val: 1198 }, { name: "Mark Webber", val: 1047.5 },
                { name: "Kimi Räikkönen", val: 1024 }, { name: "Felipe Massa", val: 950 },
                { name: "Nico Rosberg", val: 887.5 }, { name: "Alain Prost", val: 798.5 },
                { name: "Rubens Barrichello", val: 658 }, { name: "Ayrton Senna", val: 614 },
                { name: "David Coulthard", val: 535 }, { name: "Nelson Piquet", val: 485.5 },
                { name: "Nigel Mansell", val: 482 }, { name: "Niki Lauda", val: 420.5 },
                { name: "Mika Häkkinen", val: 420 }, { name: "Gerhard Berger", val: 385 },
                { name: "Jackie Stewart", val: 360 }, { name: "Damon Hill", val: 360 },
                { name: "Ralf Schumacher", val: 329 }, { name: "Carlos Reutemann", val: 310 },
                { name: "Juan Pablo Montoya", val: 307 }, { name: "Graham Hill", val: 289 },
                { name: "Emerson Fittipaldi", val: 281 }, { name: "Riccardo Patrese", val: 281 },
                { name: "Juan Manuel Fangio", val: 277.5 }, { name: "Giancarlo Fisichella", val: 275 },
                { name: "Jim Clark", val: 274 }, { name: "Jack Brabham", val: 261 },
                { name: "Nick Heidfeld", val: 259 }, { name: "Jody Scheckter", val: 255 },
                { name: "Denny Hulme", val: 248 }, { name: "Jarno Trulli", val: 246.5 },
                { name: "Daniel Ricciardo", val: 238 }, { name: "Jacques Villeneuve", val: 235 },
                { name: "Clay Regazzoni", val: 212 }, { name: "Alan Jones", val: 206 },
                { name: "Ronnie Peterson", val: 206 }, { name: "Bruce McLaren", val: 196.5 },
                { name: "Eddie Irvine", val: 191 }, { name: "Sergio Pérez", val: 188 },
                { name: "Michele Alboreto", val: 186.5 }, { name: "Stirling Moss", val: 186.5 },
                { name: "Valtteri Bottas", val: 186 }, { name: "René Arnoux", val: 181 },
                { name: "Mario Andretti", val: 180 }, { name: "James Hunt", val: 179 },
                { name: "Heinz-Harald Frentzen", val: 174 }, { name: "John Watson", val: 169 },
                { name: "Jacques Laffite", val: 161 }, { name: "Jean Alesi", val: 157 },
                { name: "Thierry Boutsen", val: 137 }, { name: "Nico Hülkenberg", val: 136 },
                { name: "Kamui Kobayashi", val: 125 }, { name: "Adrian Sutil", val: 124 },
                { name: "Romain Grosjean", val: 122 }, { name: "Paul di Resta", val: 121 },
                { name: "Keke Rosberg", val: 119.5 }, { name: "Gilles Villeneuve", val: 107 },
                { name: "Didier Pironi", val: 106 }, { name: "Martin Brundle", val: 98 },
                { name: "Johnny Herbert", val: 97 }, { name: "Stefan Johansson", val: 88 },
                { name: "Chris Amon", val: 83 }, { name: "Elio de Angelis", val: 81 },
                { name: "John Surtees", val: 78 }, { name: "Robert Kubica", val: 76 },
                { name: "Patrick Depailler", val: 74.5 }, { name: "Heikki Kovalainen", val: 73 },
                { name: "Derek Warwick", val: 71 }, { name: "Eddie Cheever", val: 70 },
                { name: "Jochen Rindt", val: 69 }, { name: "Giuseppe Farina", val: 68 },
                { name: "Vitaly Petrov", val: 64 }, { name: "Andrea de Cesaris", val: 59 },
                { name: "Jacky Ickx", val: 57 }, { name: "Patrick Tambay", val: 54 },
                { name: "Dan Gurney", val: 51 }, { name: "Jean-Éric Vergne", val: 51 },
                { name: "Alexander Wurz", val: 45 }, { name: "Tony Brooks", val: 44 },
                { name: "Mike Hawthorn", val: 43.5 }, { name: "Pastor Maldonado", val: 42 },
                { name: "Olivier Panis", val: 41 }, { name: "Phil Hill", val: 41 },
                { name: "Pedro de la Rosa", val: 35 }, { name: "Bruno Senna", val: 33 },
                { name: "Mika Salo", val: 33 }, { name: "Mark Blundell", val: 32 },
                { name: "Jean-Pierre Jarier", val: 31.5 }, { name: "Ivan Capelli", val: 31 },
                { name: "Jaime Alguersuari", val: 31 }, { name: "Sébastien Buemi", val: 29 },
                { name: "Takuma Sato", val: 28 }, { name: "Timo Glock", val: 28 },
                { name: "Peter Collins", val: 27 }, { name: "Jean-Pierre Beltoise", val: 25 },
                { name: "José Froilán González", val: 25 }, { name: "Kevin Magnussen", val: 25 },
                { name: "Vitantonio Liuzzi", val: 24 }, { name: "Christian Fittipaldi", val: 18 },
                { name: "Jos Verstappen", val: 17 }, { name: "Stefan Bellof", val: 17 },
                { name: "Pedro Diniz", val: 16 }, { name: "Pierluigi Martini", val: 16 },
                { name: "Richie Ginther", val: 16 }, { name: "Wolfgang von Trips", val: 16 },
                { name: "Luigi Musso", val: 15 }, { name: "Jean Behra", val: 14.5 },
                { name: "François Cevert", val: 14 }, { name: "Howden Ganley", val: 14 },
                { name: "Jules Bianchi", val: 14 }, { name: "Peter Gethin", val: 11 },
                { name: "Philippe Streiff", val: 11 }, { name: "Carlos Pace", val: 10 },
                { name: "Daniil Kvyat", val: 8 }, { name: "Jo Siffert", val: 8 }
            ]
        }
    },
    consecutive_points: {
        key: "consecutive_points",
        label: "Corridas Consecutivas Pontuando",
        icon: "🔗",
        type: "max",
        allTime: {
            list: withDriversAlpha([
                { name: "Kimi Räikkönen", val: 27, note: "2012 (Bahrein) a 2013 (Hungria)" },
                { name: "Michael Schumacher", val: 24, note: "2001 (Hungria) a 2003 (Malásia)" },
                { name: "Fernando Alonso", val: 23, note: "2011 (Europa) a 2012 (Alemanha)" },
                { name: "Sebastian Vettel", val: 19, note: "2010 (Brasil) a 2011 (Índia)" },
                { name: "Nico Rosberg", val: 16, note: "2013-2014" },
                { name: "Mark Webber", val: 14, note: "2011" },
                { name: "Lewis Hamilton", val: 1 }, { name: "Jenson Button", val: 1 },
                { name: "Felipe Massa", val: 1 }, { name: "Alain Prost", val: 1 },
                { name: "Rubens Barrichello", val: 1 }, { name: "Ayrton Senna", val: 1 },
                { name: "David Coulthard", val: 1 }, { name: "Nelson Piquet", val: 1 },
                { name: "Nigel Mansell", val: 1 }, { name: "Niki Lauda", val: 1 },
                { name: "Mika Häkkinen", val: 1 }, { name: "Gerhard Berger", val: 1 },
                { name: "Damon Hill", val: 1 }, { name: "Jackie Stewart", val: 1 },
                { name: "Ralf Schumacher", val: 1 }, { name: "Carlos Reutemann", val: 1 },
                { name: "Juan Pablo Montoya", val: 1 }, { name: "Graham Hill", val: 1 },
                { name: "Emerson Fittipaldi", val: 1 }, { name: "Riccardo Patrese", val: 1 },
                { name: "Juan Manuel Fangio", val: 1 }, { name: "Giancarlo Fisichella", val: 1 },
                { name: "Jim Clark", val: 1 }, { name: "Jack Brabham", val: 1 },
                { name: "Nick Heidfeld", val: 1 }, { name: "Jody Scheckter", val: 1 },
                { name: "Denny Hulme", val: 1 }, { name: "Jarno Trulli", val: 1 },
                { name: "Daniel Ricciardo", val: 1 }, { name: "Jacques Villeneuve", val: 1 },
                { name: "Clay Regazzoni", val: 1 }, { name: "Alan Jones", val: 1 },
                { name: "Ronnie Peterson", val: 1 }, { name: "Bruce McLaren", val: 1 },
                { name: "Eddie Irvine", val: 1 }, { name: "Sergio Pérez", val: 1 },
                { name: "Michele Alboreto", val: 1 }, { name: "Stirling Moss", val: 1 },
                { name: "Valtteri Bottas", val: 1 }, { name: "René Arnoux", val: 1 },
                { name: "Mario Andretti", val: 1 }, { name: "James Hunt", val: 1 },
                { name: "Heinz-Harald Frentzen", val: 1 }, { name: "John Watson", val: 1 },
                { name: "Jacques Laffite", val: 1 }, { name: "Jean Alesi", val: 1 },
                { name: "Thierry Boutsen", val: 1 }, { name: "Nico Hülkenberg", val: 1 },
                { name: "Kamui Kobayashi", val: 1 }, { name: "Adrian Sutil", val: 1 },
                { name: "Romain Grosjean", val: 1 }, { name: "Paul di Resta", val: 1 },
                { name: "Keke Rosberg", val: 1 }, { name: "Gilles Villeneuve", val: 1 },
                { name: "Didier Pironi", val: 1 }, { name: "Martin Brundle", val: 1 },
                { name: "Johnny Herbert", val: 1 }, { name: "Stefan Johansson", val: 1 },
                { name: "Chris Amon", val: 1 }, { name: "Elio de Angelis", val: 1 },
                { name: "John Surtees", val: 1 }, { name: "Robert Kubica", val: 1 },
                { name: "Patrick Depailler", val: 1 }, { name: "Heikki Kovalainen", val: 1 },
                { name: "Derek Warwick", val: 1 }, { name: "Eddie Cheever", val: 1 },
                { name: "Jochen Rindt", val: 1 }, { name: "Giuseppe Farina", val: 1 },
                { name: "Vitaly Petrov", val: 1 }, { name: "Andrea de Cesaris", val: 1 },
                { name: "Jacky Ickx", val: 1 }, { name: "Patrick Tambay", val: 1 },
                { name: "Dan Gurney", val: 1 }, { name: "Jean-Éric Vergne", val: 1 },
                { name: "Alexander Wurz", val: 1 }, { name: "Tony Brooks", val: 1 },
                { name: "Mike Hawthorn", val: 1 }, { name: "Pastor Maldonado", val: 1 },
                { name: "Olivier Panis", val: 1 }, { name: "Phil Hill", val: 1 },
                { name: "Pedro de la Rosa", val: 1 }, { name: "Bruno Senna", val: 1 },
                { name: "Mika Salo", val: 1 }, { name: "Mark Blundell", val: 1 },
                { name: "Jean-Pierre Jarier", val: 1 }, { name: "Ivan Capelli", val: 1 },
                { name: "Jaime Alguersuari", val: 1 }, { name: "Sébastien Buemi", val: 1 },
                { name: "Takuma Sato", val: 1 }, { name: "Timo Glock", val: 1 },
                { name: "Peter Collins", val: 1 }, { name: "Jean-Pierre Beltoise", val: 1 },
                { name: "José Froilán González", val: 1 }, { name: "Kevin Magnussen", val: 1 },
                { name: "Vitantonio Liuzzi", val: 1 }, { name: "Christian Fittipaldi", val: 1 },
                { name: "Jos Verstappen", val: 1 }, { name: "Stefan Bellof", val: 1 },
                { name: "Pedro Diniz", val: 1 }, { name: "Pierluigi Martini", val: 1 },
                { name: "Richie Ginther", val: 1 }, { name: "Wolfgang von Trips", val: 1 },
                { name: "Luigi Musso", val: 1 }, { name: "Jean Behra", val: 1 },
                { name: "François Cevert", val: 1 }, { name: "Howden Ganley", val: 1 },
                { name: "Jules Bianchi", val: 1 }, { name: "Peter Gethin", val: 1 },
                { name: "Philippe Streiff", val: 1 }, { name: "Carlos Pace", val: 1 },
                { name: "Daniil Kvyat", val: 1 }, { name: "Jo Siffert", val: 1 }
            ])
        }
    },
    points_without_win: {
        key: "points_without_win",
        label: "Mais Pontos sem Vencer uma Corrida",
        icon: "📊",
        allTime: {
            list: [
                { name: "Nick Heidfeld", val: 259 }, { name: "Sergio Pérez", val: 188 },
                { name: "Valtteri Bottas", val: 186 }, { name: "Nico Hülkenberg", val: 136 },
                { name: "Kamui Kobayashi", val: 125 }, { name: "Adrian Sutil", val: 124 },
                { name: "Romain Grosjean", val: 122 }, { name: "Paul di Resta", val: 121 },
                { name: "Martin Brundle", val: 98 }, { name: "Stefan Johansson", val: 88 },
                { name: "Chris Amon", val: 83 }, { name: "Derek Warwick", val: 71 },
                { name: "Eddie Cheever", val: 70 }, { name: "Vitaly Petrov", val: 64 },
                { name: "Andrea de Cesaris", val: 59 }, { name: "Jean-Éric Vergne", val: 51 },
                { name: "Alexander Wurz", val: 45 }, { name: "Pedro de la Rosa", val: 35 },
                { name: "Bruno Senna", val: 33 }, { name: "Mika Salo", val: 33 },
                { name: "Mark Blundell", val: 32 }, { name: "Jean-Pierre Jarier", val: 31.5 },
                { name: "Jaime Alguersuari", val: 31 }, { name: "Ivan Capelli", val: 31 },
                { name: "Sébastien Buemi", val: 29 }, { name: "Jos Verstappen", val: 17 },
                { name: "Philippe Streiff", val: 11 }, { name: "Daniil Kvyat", val: 8 }
            ]
        }
    }
};

const performance = {
    grand_slam: {
        key: "grand_slam",
        label: "Grand Slams (Pole, Vitória, VR e Liderar Todas as Voltas)",
        icon: "👑",
        type: "elite",
        allTime: {
            list: [
                { name: "Jim Clark", val: 8, note: "Recordista histórico supremo" },
                { name: "Alberto Ascari", val: 5, note: "1952-1953" },
                { name: "Michael Schumacher", val: 5, note: "1994 (Mônaco, Canadá), 2002 (Espanha), 2004 (Austrália, Hungria)" },
                { name: "Ayrton Senna", val: 4, note: "1985 (Portugal), 1989 (Espanha), 1990 (Mônaco, Itália)" },
                { name: "Jackie Stewart", val: 4, note: "1969, 1971" },
                { name: "Nigel Mansell", val: 4, note: "1991, 1992" },
                { name: "Sebastian Vettel", val: 4, note: "2011 (Índia), 2012 (Japão), 2013 (Singapura, Coreia)" },
                { name: "Nelson Piquet", val: 3, note: "1980, 1981, 1984" },
                { name: "Juan Manuel Fangio", val: 2, note: "1950 (Mônaco), 1956 (Alemanha)" },
                { name: "Jack Brabham", val: 2, note: "1960, 1966" },
                { name: "Mika Häkkinen", val: 2, note: "1998 (Brasil, Mônaco)" },
                { name: "Lewis Hamilton", val: 1, note: "2014 (Malásia)" },
                { name: "Fernando Alonso", val: 1, note: "2010 (Singapura)" },
                { name: "Damon Hill", val: 1, note: "1995 (Hungria)" },
                { name: "Gilles Villeneuve", val: 1, note: "1979 (Oeste dos EUA)" },
                { name: "Gerhard Berger", val: 1, note: "1987 (Austrália)" },
                { name: "Niki Lauda", val: 1, note: "1976 (Bélgica)" },
                { name: "Jacques Villeneuve", val: 1, note: "1997 (Grã-Bretanha)" },
                { name: "Rubens Barrichello", val: 1, note: "2004 (Itália)" },
                { name: "Alain Prost", val: 1 }, { name: "Clay Regazzoni", val: 1 },
                { name: "Jacky Ickx", val: 1 }, { name: "Jacques Laffite", val: 1 },
                { name: "James Hunt", val: 1 }, { name: "Jo Siffert", val: 1 },
                { name: "Mike Hawthorn", val: 1 }, { name: "Stirling Moss", val: 1 }
            ]
        }
    },
    hat_trick: {
        key: "hat_trick",
        label: "Hat-Tricks (Pole, Vitória e Volta Mais Rápida)",
        icon: "🎩",
        allTime: {
            list: [
                { name: "Michael Schumacher", val: 22 }, { name: "Jim Clark", val: 11 },
                { name: "Juan Manuel Fangio", val: 9 }, { name: "Alain Prost", val: 8 },
                { name: "Sebastian Vettel", val: 8 }, { name: "Ayrton Senna", val: 7 },
                { name: "Alberto Ascari", val: 7 }, { name: "Nigel Mansell", val: 5 },
                { name: "Mika Häkkinen", val: 5 }, { name: "Fernando Alonso", val: 5 },
                { name: "Jackie Stewart", val: 5 }, { name: "Lewis Hamilton", val: 4 },
                { name: "Graham Hill", val: 4 }, { name: "Niki Lauda", val: 4 },
                { name: "Stirling Moss", val: 4 }, { name: "Damon Hill", val: 3 },
                { name: "Nico Rosberg", val: 3 }, { name: "Felipe Massa", val: 3 },
                { name: "Jack Brabham", val: 3 }, { name: "Nelson Piquet", val: 3 },
                { name: "Ronnie Peterson", val: 3 }, { name: "Gerhard Berger", val: 2 },
                { name: "Gilles Villeneuve", val: 2 }, { name: "Jacky Ickx", val: 2 },
                { name: "Jacques Laffite", val: 2 }, { name: "Kimi Räikkönen", val: 2 },
                { name: "Alan Jones", val: 1 }, { name: "Bill Vukovich", val: 1 },
                { name: "Carlos Reutemann", val: 1 }, { name: "Clay Regazzoni", val: 1 },
                { name: "David Coulthard", val: 1 }, { name: "Giuseppe Farina", val: 1 },
                { name: "Jacques Villeneuve", val: 1 }, { name: "James Hunt", val: 1 },
                { name: "Jenson Button", val: 1 }, { name: "Jo Siffert", val: 1 },
                { name: "Jochen Rindt", val: 1 }, { name: "Jody Scheckter", val: 1 },
                { name: "John Surtees", val: 1 }, { name: "Mario Andretti", val: 1 },
                { name: "Mark Webber", val: 1 }, { name: "Mike Hawthorn", val: 1 },
                { name: "Rubens Barrichello", val: 1 }, { name: "Tony Brooks", val: 1 }
            ]
        }
    },
    fast_laps: {
        key: "fastest_laps",
        label: "Total de Voltas Mais Rápidas",
        icon: "🐇",
        allTime: {
            list: [
                { name: "Michael Schumacher", val: 77 }, { name: "Alain Prost", val: 41 },
                { name: "Kimi Räikkönen", val: 40 }, { name: "Nigel Mansell", val: 30 },
                { name: "Jim Clark", val: 28 }, { name: "Mika Häkkinen", val: 25 },
                { name: "Sebastian Vettel", val: 24 }, { name: "Niki Lauda", val: 24 },
                { name: "Juan Manuel Fangio", val: 23 }, { name: "Nelson Piquet", val: 23 },
                { name: "Fernando Alonso", val: 21 }, { name: "Gerhard Berger", val: 21 },
                { name: "Lewis Hamilton", val: 20 }, { name: "Ayrton Senna", val: 19 },
                { name: "Damon Hill", val: 19 }, { name: "Mark Webber", val: 19 },
                { name: "David Coulthard", val: 18 }, { name: "Rubens Barrichello", val: 17 },
                { name: "Stirling Moss", val: 16 }, { name: "Jackie Stewart", val: 15 },
                { name: "Clay Regazzoni", val: 15 }, { name: "Felipe Massa", val: 15 },
                { name: "Jacky Ickx", val: 14 }, { name: "Alan Jones", val: 13 },
                { name: "Riccardo Patrese", val: 13 }, { name: "Jack Brabham", val: 12 },
                { name: "Juan Pablo Montoya", val: 12 }, { name: "René Arnoux", val: 12 },
                { name: "John Surtees", val: 11 }, { name: "Graham Hill", val: 10 },
                { name: "Mario Andretti", val: 10 }, { name: "Nico Rosberg", val: 9 },
                { name: "Denny Hulme", val: 9 }, { name: "Jacques Villeneuve", val: 9 },
                { name: "Ronnie Peterson", val: 9 }, { name: "Gilles Villeneuve", val: 8 },
                { name: "James Hunt", val: 8 }, { name: "Jenson Button", val: 8 },
                { name: "Ralf Schumacher", val: 8 }, { name: "Jody Scheckter", val: 5 },
                { name: "Bruce McLaren", val: 3 }, { name: "Daniel Ricciardo", val: 3 }
            ]
        }
    },
    most_fast_laps_season: {
        key: "most_fast_laps_season",
        label: "Voltas Mais Rápidas em 1 Temporada",
        icon: "⚡",
        type: "max",
        allTime: {
            list: [
                { name: "Michael Schumacher", val: 10, note: "2004 (18 GPs)" },
                { name: "Kimi Räikkönen", val: 10, note: "2005 (19 GPs) e 2008 (18 GPs)" },
                { name: "Mika Häkkinen", val: 9, note: "2000 (17 GPs)" },
                { name: "Nigel Mansell", val: 8, note: "1992 (16 GPs)" },
                { name: "Lewis Hamilton", val: 8, note: "2014" },
                { name: "Sebastian Vettel", val: 7, note: "2013" },
                { name: "Mark Webber", val: 7, note: "2011" },
                { name: "Alain Prost", val: 7, note: "1988" },
                { name: "Ayrton Senna", val: 6 },
                { name: "Nelson Piquet", val: 6 },
                { name: "Fernando Alonso", val: 5 }
            ]
        }
    }
};

const overtaking = {
    total_overtakes: {
        key: "total_overtakes",
        label: "Total de Ultrapassagens (Era DRS/Pirelli)",
        icon: "🌪️",
        allTime: {
            list: [
                { name: "Michael Schumacher", val: 1084, note: "Retorno 2010-2012" },
                { name: "Rubens Barrichello", val: 985 }, { name: "Jenson Button", val: 968 },
                { name: "Fernando Alonso", val: 945 }, { name: "Felipe Massa", val: 890 },
                { name: "Mark Webber", val: 865 }, { name: "Kimi Räikkönen", val: 840 },
                { name: "David Coulthard", val: 785 }, { name: "Lewis Hamilton", val: 745 },
                { name: "Giancarlo Fisichella", val: 715 }, { name: "Jarno Trulli", val: 695 },
                { name: "Riccardo Patrese", val: 680 }, { name: "Nick Heidfeld", val: 655 },
                { name: "Nico Rosberg", val: 640 }, { name: "Sebastian Vettel", val: 615 },
                { name: "Jean Alesi", val: 595 }, { name: "Nigel Mansell", val: 580 },
                { name: "Nelson Piquet", val: 545 }, { name: "Gerhard Berger", val: 535 },
                { name: "Alain Prost", val: 515 }, { name: "Ayrton Senna", val: 495 },
                { name: "Sergio Pérez", val: 480, note: "Mestre em recuperação de pelotão" },
                { name: "Johnny Herbert", val: 465 }, { name: "Eddie Irvine", val: 450 },
                { name: "Martin Brundle", val: 440 }, { name: "Mika Häkkinen", val: 425 },
                { name: "Kamui Kobayashi", val: 410 }, { name: "Niki Lauda", val: 405 },
                { name: "Jacques Villeneuve", val: 395 }, { name: "Daniel Ricciardo", val: 380 },
                { name: "Juan Pablo Montoya", val: 375 }, { name: "Andrea de Cesaris", val: 370 },
                { name: "Nico Hülkenberg", val: 350 }, { name: "Heikki Kovalainen", val: 330 },
                { name: "Adrian Sutil", val: 325 }, { name: "Damon Hill", val: 310 },
                { name: "Takuma Sato", val: 290 }, { name: "Jos Verstappen", val: 280 },
                { name: "Jean-Éric Vergne", val: 260 }, { name: "Pastor Maldonado", val: 250 },
                { name: "Valtteri Bottas", val: 218 }, { name: "Romain Grosjean", val: 210 },
                { name: "Paul di Resta", val: 148 }, { name: "Esteban Gutiérrez", val: 122 }
            ]
        }
    },
    season_overtakes: {
        key: "season_overtakes",
        label: "Mais Ultrapassagens em 1 Temporada",
        icon: "🚀",
        type: "max",
        allTime: {
            list: [
                { name: "Sebastian Vettel", val: 143, note: "Temporada 2012" },
                { name: "Sergio Pérez", val: 128, note: "Temporada 2012" },
                { name: "Jenson Button", val: 118, note: "Temporada 2011" },
                { name: "Michael Schumacher", val: 116, note: "Temporada 2011" },
                { name: "Daniel Ricciardo", val: 112, note: "Temporada 2014" },
                { name: "Kamui Kobayashi", val: 99, note: "Temporada 2011" },
                { name: "Fernando Alonso", val: 96, note: "Temporada 2013" },
                { name: "Kimi Räikkönen", val: 94, note: "Temporada 2012" }
            ]
        }
    },
    race_overtakes: {
        key: "race_overtakes",
        label: "Mais Ultrapassagens em Uma Única Corrida",
        icon: "🔥",
        type: "max",
        allTime: {
            list: [
                { name: "Sebastian Vettel", val: 33, note: "GP da China 2012" },
                { name: "Sebastian Vettel", val: 29, note: "GP de Abu Dhabi 2012 (Largou do Pitlane até P3)" },
                { name: "Jenson Button", val: 27, note: "GP do Canadá 2011 (Último para P1 na chuva)" },
                { name: "Lewis Hamilton", val: 26, note: "GP da Hungria 2014 (Largou do Pitlane até P3)" },
                { name: "Fernando Alonso", val: 24, note: "GP de Mônaco 2010 (Largou de 24º até P6)" },
                { name: "Michael Schumacher", val: 22, note: "GP da Bélgica 2011 (Largou de 24º até P5)" }
            ]
        }
    }
};

module.exports = { points, performance, overtaking };
