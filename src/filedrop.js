// Files sent from the control page ("Send a file to the iPad"). The remote command carries a
// ticket; the kiosk downloads the file through the Apps Script, then shows a small box with a
// Save button. Tapping Save opens the iPad's share sheet (Save to Files, VLC, ...), which iOS
// only allows straight from a tap, so the file is downloaded first.

import { postToScript } from './phone.js';

let box = null;
let current = null; // the File waiting to be saved

const mb = (n) => (n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + ' MB';

function ui() {
  if (box) return box;
  box = document.createElement('div');
  box.className = 'filedrop';
  box.hidden = true;
  box.innerHTML = '<div class="filedrop-name"></div><div class="filedrop-msg"></div>'
    + '<div class="filedrop-buttons"><button class="filedrop-save">Save…</button><button class="filedrop-close">Dismiss</button></div>';
  // Taps here are for the box only, never "tap to come in" or the hidden corners.
  for (const t of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) {
    box.addEventListener(t, (e) => e.stopPropagation());
  }
  box.querySelector('.filedrop-save').addEventListener('click', save);
  box.querySelector('.filedrop-close').addEventListener('click', close);
  document.querySelector('#stage').append(box);
  return box;
}

function show(name, msg, canSave) {
  const b = ui();
  b.querySelector('.filedrop-name').textContent = name;
  b.querySelector('.filedrop-msg').textContent = msg;
  b.querySelector('.filedrop-save').disabled = !canSave;
  b.hidden = false;
}

function close() {
  if (box) box.hidden = true;
  current = null;
}

async function save() {
  if (!current) return;
  const file = current;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60 * 1000);
    }
    close();
  } catch (e) {
    // Closing the share sheet without picking anything lands here: keep the box up.
    if (!e || e.name !== 'AbortError') show(file.name, 'Couldn’t open the save menu: ' + ((e && e.message) || e), true);
  }
}

/** Remote command { do: 'file', ticket, name, size }. Resolves once the file is ready to save. */
export async function receiveFile(cmd) {
  const name = String(cmd.name || 'file');
  show(name, `Downloading ${mb(Number(cmd.size) || 0)}…`, false);
  let res;
  try {
    res = await postToScript({ type: 'kiosk-file', ticket: String(cmd.ticket || '') });
  } catch (e) {
    show(name, 'Download failed. Send it again from the control page.', false);
    throw new Error('download failed');
  }
  if (!res.ok) {
    show(name, res.error === 'expired' ? 'That file has expired. Send it again.' : 'Download failed: ' + res.error, false);
    throw new Error(res.error);
  }
  const bin = atob(res.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  current = new File([bytes], res.name || name, { type: res.mime || 'application/octet-stream' });
  show(current.name, `${mb(current.size)} · tap Save, then “Save to Files” or an app.`, true);
  return 'file ready: ' + current.name;
}
