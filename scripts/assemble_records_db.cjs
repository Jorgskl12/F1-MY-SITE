// scripts/assemble_records_db.cjs
const fs = require('fs');
const path = require('path');

const { championship } = require('./build_drivers_champ.cjs');
const wins = require('./build_drivers_wins.cjs');
const { podiums, qualifying } = require('./build_drivers_podiums_qualy.cjs');
const { points, performance, overtaking } = require('./build_drivers_points_perf_ovt.cjs');
const constructors = require('./build_constructors.cjs');

const recordsDB = {
    drivers: {
        championship,
        wins,
        podiums,
        qualifying,
        points,
        performance,
        overtaking
    },
    constructors
};

const header = `// data/records_db.js - A BÍBLIA DOS RECORDES DA F1 - EDIÇÃO DEFINITIVA V10 EXTENDED
// Histórico completo de 1950 até o fechamento da temporada 2014.
window.RECORDS_DB = `;

const content = header + JSON.stringify(recordsDB, null, 4) + ';\n';

const targetPath = path.join(__dirname, '../public/data/records_db.js');
fs.writeFileSync(targetPath, content, 'utf8');

console.log("Successfully assembled public/data/records_db.js");
console.log("File size bytes:", fs.statSync(targetPath).size);
