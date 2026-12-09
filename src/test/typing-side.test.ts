// Gõ bên nào thì nhân vật gõ bên đó: phân loại nửa bàn phím (main + giao diện) và việc áp vào tay của hình (có tính lật ngang).
import { test, after } from 'node:test';
import * as assert from 'node:assert';
import { keySide } from '../main/key-side';
import { loadUi } from './helpers/load-ui';
import { bootApp, wait, type App } from './helpers/boot-app';

const { domKeySide } = loadUi<{ domKeySide: (c: string) => number }>('pet/key-hand');

// Bảng mã đã đối chiếu với tên phím trong UiohookKey (index.d.ts); không nạp uiohook-napi trong test vì nó là thư viện native, thoát tiến trình sẽ lỗi
test('mã phím uiohook: phím nào ở nửa nào', () => {
  const L = [1, 2, 16, 30, 44, 42, 29, 15, 58]; // Esc 1 Q A Z Shift Ctrl Tab Caps
  const R = [7, 21, 36, 50, 28, 14, 54, 57421, 82]; // 6 Y J M Enter Backspace ShiftPhải → Numpad0
  L.forEach((c) => assert.strictEqual(keySide(c), 'L', 'trái: ' + c));
  R.forEach((c) => assert.strictEqual(keySide(c), 'R', 'phải: ' + c));
  assert.strictEqual(keySide(57), '', 'phím cách không thuộc bên nào');
  assert.strictEqual(keySide(99999), '');
});

test('mã phím DOM: trái / phải / không rõ', () => {
  ['KeyA', 'KeyF', 'Digit3', 'ShiftLeft', 'Tab'].forEach((c) => assert.strictEqual(domKeySide(c), -1, c));
  ['KeyJ', 'KeyP', 'Digit8', 'Enter', 'Backspace', 'ArrowLeft', 'Numpad4', 'ShiftRight'].forEach((c) =>
    assert.strictEqual(domKeySide(c), 1, c),
  );
  ['Space', '', 'Unidentified'].forEach((c) => assert.strictEqual(domKeySide(c), 0, c));
});

let app: App;
const boot = (async () => (app = await bootApp()))();
after(() => app && app.close());
const key = (code: string) =>
  app.win.dispatchEvent(new app.win.KeyboardEvent('keydown', { key: code === 'Space' ? ' ' : 'a', code }));

test('gõ phím trái thì tay trái của hình, phím phải thì tay phải; phím cách đổi tay', async () => {
  await boot;
  await wait(300);
  const pet = app.win.CLIPPY.pet;
  key('KeyF');
  assert.strictEqual(pet.hs, -1);
  key('KeyJ');
  assert.strictEqual(pet.hs, 1);
  key('Space');
  assert.strictEqual(pet.hs, -1);
  key('Space');
  assert.strictEqual(pet.hs, 1);
  assert.deepStrictEqual(app.errors, []);
});

test('nhân vật đang quay mặt trái (hình bị lật ngang): đổi bên để vẫn đúng bên trên màn hình', async () => {
  await boot;
  const doc = app.win.document,
    pet = app.win.CLIPPY.pet;
  // Mình nhí nhìn nghiêng nên không bị lật lúc đứng; Ultron thì lật theo hướng quay
  const input = doc.getElementById('in') as HTMLInputElement;
  input.value = 'đổi sang ultron';
  doc.getElementById('send')!.click();
  await wait(200);
  assert.strictEqual(app.win.CLIPPY.cur, 'ultron');
  pet.dir = -1;
  key('KeyF'); // trái màn hình = bên phải của hình đã lật
  assert.strictEqual(pet.hs, 1);
  key('KeyJ');
  assert.strictEqual(pet.hs, -1);
  pet.dir = 1;
  key('KeyF');
  assert.strictEqual(pet.hs, -1);
});
