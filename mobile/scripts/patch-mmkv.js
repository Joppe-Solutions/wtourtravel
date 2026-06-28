/**
 * react-native-mmkv@2.x expõe codegenConfig.jsSrcsDir apontando para lib/module,
 * mas não inclui package.json nessa pasta. Metro 0.80+ falha ao resolver o bundle
 * sem esse arquivo. Este script recria o stub após cada npm install.
 */
const fs = require('fs');
const path = require('path');

const target = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-mmkv',
  'lib',
  'module',
  'package.json',
);

if (!fs.existsSync(path.dirname(target))) {
  process.exit(0);
}

if (!fs.existsSync(target)) {
  fs.writeFileSync(
    target,
    JSON.stringify({ name: 'react-native-mmkv-module', version: '0.0.0', private: true }, null, 2),
  );
}
