// ci-prepare-build.js: electron-builder không cho "electron" nằm trong dependencies.
// Chỉ trong CI, chuyển nó sang devDependencies (không commit, không đổi package.json trong repo).
const fs = require('fs'),
  p = require('path').resolve(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
if (pkg.dependencies && pkg.dependencies.electron) {
  pkg.devDependencies = { ...(pkg.devDependencies || {}), electron: pkg.dependencies.electron };
  delete pkg.dependencies.electron;
  fs.writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
  console.log('Đã chuyển electron sang devDependencies (chỉ trong CI).');
}
