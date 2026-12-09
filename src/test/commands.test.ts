import { test } from 'node:test';
import * as assert from 'node:assert';
import { resolve } from '../open-list';
import { loadUi } from './helpers/load-ui';

const ctx = loadUi(['commands/extra.js']);
const calc = ctx.calc as (s: string) => number | null;

test('máy tính đúng thứ tự phép toán, không chạy mã lạ', () => {
  assert.strictEqual(calc('2+3*4'), 14);
  assert.strictEqual(calc('(10-4)/3'), 2);
  assert.strictEqual(calc('1/0'), null);
  assert.strictEqual(calc('alert(1)'), null);
});

test('chỉ mở những thứ trong danh sách', () => {
  assert.ok(resolve('youtube')?.url);
  assert.strictEqual(resolve('calc')?.exe, 'calc.exe');
  assert.ok(resolve('search:google:mèo & chó')?.url?.endsWith('m%C3%A8o%20%26%20ch%C3%B3'));
  for (const bad of ['cmd.exe', 'file:///c:/', 'constructor', 'search:evil:x'])
    assert.strictEqual(resolve(bad), null);
});
