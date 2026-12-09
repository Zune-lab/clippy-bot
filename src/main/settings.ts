// Cài đặt lưu trong thư mục dữ liệu của app (settings.json)
import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { state, DEFAULTS, type Settings } from './state';
import { applyState } from './window';
import { watcherNeeded, startWatcher, stopWatcher } from './watcher';

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

export function loadSettings(): void {
  try {
    state.S = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) };
  } catch (_) {
    /* chưa có file: dùng mặc định */
  }
}
function saveSettings(): void {
  try {
    fs.writeFileSync(settingsFile(), JSON.stringify(state.S));
  } catch (_) {
    /* không ghi được thì thôi */
  }
}
export function setSetting(patch: Partial<Settings>): void {
  state.S = { ...state.S, ...patch };
  saveSettings();
  applyState();
  if ('dock' in patch) {
    if (watcherNeeded()) {
      state.watchRestarts = 0;
      startWatcher();
    } else stopWatcher();
  }
}
