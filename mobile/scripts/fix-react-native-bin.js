/**
 * npm às vezes copia node_modules/.bin/react-native em vez de criar symlink
 * (comum em caminhos com espaço, ex.: "cadastro-sistema 3").
 * O cli.js faz require('./package.json') relativo ao .bin e quebra.
 */
const fs = require('fs');
const path = require('path');

const cliPath = path.join(__dirname, '..', 'node_modules', 'react-native', 'cli.js');
const binPath = path.join(__dirname, '..', 'node_modules', '.bin', 'react-native');

if (!fs.existsSync(cliPath)) {
  process.exit(0);
}

try {
  if (fs.existsSync(binPath)) {
    const stat = fs.lstatSync(binPath);
    if (stat.isSymbolicLink()) {
      process.exit(0);
    }
    fs.unlinkSync(binPath);
  }
  fs.symlinkSync('../react-native/cli.js', binPath);
} catch {
  // Ignora se não conseguir criar symlink (ex.: Windows sem permissão)
}
