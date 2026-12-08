const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { resolve } = require('../src/open-list');

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/ui/js/commands/extra.js'), 'utf8'), ctx);

test('máy tính đúng thứ tự phép toán, không chạy mã lạ', () => {
  assert.strictEqual(ctx.calc('2+3*4'), 14);
  assert.strictEqual(ctx.calc('(10-4)/3'), 2);
  assert.strictEqual(ctx.calc('1/0'), null);
  assert.strictEqual(ctx.calc('alert(1)'), null);
});

test('chỉ mở những thứ trong danh sách', () => {
  assert.ok(resolve('youtube').url);
  assert.strictEqual(resolve('calc').exe, 'calc.exe');
  assert.ok(resolve('search:google:mèo & chó').url.endsWith('m%C3%A8o%20%26%20ch%C3%B3'));
  for (const bad of ['cmd.exe', 'file:///c:/', 'constructor', 'search:evil:x']) assert.strictEqual(resolve(bad), null);
});
