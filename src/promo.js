// One-day promotions: stickers on the welcome ("Come on in!") screen.
//
// Each one only shows on its own dates, by the iPad's clock, so it disappears by itself at
// midnight after the last one. To remove them for good, delete the entry below (or delete this file, promo.css,
// and the `import './promo.js'` line in main.js).

import './promo.css';

const PROMOS = [
  { dates: ['2026-11-28', '2026-11-29'], title: 'Pink Friday sale!', note: 'Extended til Sunday!', sub: '20% off discounts and more!' },
];

const today = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

const stage = document.querySelector('#stage');
const stickers = PROMOS.map((p) => {
  const box = document.createElement('div');
  box.className = 'promo';
  box.hidden = true;
  box.innerHTML = '<div class="promo-sticker promo-a"></div><div class="promo-sticker promo-b"></div>';
  const a = box.querySelector('.promo-a');
  a.textContent = p.title;
  if (p.note) {
    const note = document.createElement('div');
    note.className = 'promo-note';
    note.textContent = p.note;
    a.append(note);
  }
  box.querySelector('.promo-b').textContent = p.sub;
  stage.append(box);
  return { box, dates: p.dates };
});

// Checked every minute, so a sticker appears and disappears at midnight without a reload.
function update() {
  const t = today();
  for (const s of stickers) s.box.hidden = !s.dates.includes(t);
}
update();
setInterval(update, 60 * 1000);
