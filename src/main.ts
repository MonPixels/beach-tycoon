import './styles.css';
import { BUILDINGS, BuildingId, OBJECTIVES } from './game/balance';
import {
  activeCustomerCount, arrivalRate, buildingMenu, buildingNetPerSec, fmtMoney,
  hireStaff, loadGame, prepTime, resetGame, saleValue, saveGame, setPriceMult,
  staffHireCost, tick, totalNetPerSec, unlockBuilding, upgradeBuilding,
  upgradeCost, serveCustomer,
} from './game/economy';
import { BeachScene } from './game/scene';
import { beep } from './game/sound';

const loaded = loadGame();
let state = loaded.state;

const moneyEl = document.getElementById('money')!;
const incomeEl = document.getElementById('income')!;
const objEl = document.getElementById('objective')!;
const cardsEl = document.getElementById('cards')!;
const muteBtn = document.getElementById('mute')!;
const resetBtn = document.getElementById('reset')!;
const modalEl = document.getElementById('modal')!;
const canvas = document.getElementById('scene') as HTMLCanvasElement;

const scene = new BeachScene(canvas, () => renderCards());
const wrap = document.createElement('div');
wrap.className = 'scene-wrap';
canvas.before(wrap); wrap.append(canvas);
const targets = document.createElement('div');
targets.className = 'customer-targets'; wrap.append(targets);
const kitchen = document.createElement('div');
kitchen.className = 'kitchen'; wrap.before(kitchen);
const feedback = document.createElement('p');
feedback.className = 'service-feedback'; feedback.setAttribute('role', 'status'); kitchen.after(feedback);
feedback.textContent = 'Choose food from the menu above, then tap a guest or their thought bubble.';
let chosenFood: number | null = null;
let kitchenVenue = '';
function updateService(): void {
  const d = BUILDINGS.find(d => d.id === scene.selected)!, b = state.buildings[d.id];
  if (kitchenVenue !== `${d.id}-${b.unlocked}`) {
    kitchenVenue = `${d.id}-${b.unlocked}`; chosenFood = null; targets.replaceChildren();
    kitchen.innerHTML = `<strong>Food menu · Choose food, then tap a guest</strong><div class="food-tray">${d.menu.map((m, i) => `<button data-food="${i}" aria-label="${m.name}" aria-pressed="false" ${b.unlocked ? '' : 'disabled'}><span aria-hidden="true">${m.emoji}</span>${m.name}</button>`).join('')}</div>`;
    kitchen.querySelectorAll<HTMLButtonElement>('[data-food]').forEach(btn => btn.addEventListener('click', () => {
      chosenFood = Number(btn.dataset.food);
      kitchen.querySelectorAll('[data-food]').forEach(el => el.setAttribute('aria-pressed', String(el === btn)));
      feedback.textContent = `${d.menu[chosenFood].emoji} ${d.menu[chosenFood].name} selected. Tap a matching guest to deliver.`;
    }));
  }
  const guests = b.customers.filter(c => c.state === 'ordering' || c.state === 'waiting');
  for (const el of Array.from(targets.children)) {
    if (!guests.some(c => String(c.id) === (el as HTMLElement).dataset.guest)) el.remove();
  }
  for (const guest of guests) {
    let btn = targets.querySelector<HTMLButtonElement>(`[data-guest="${guest.id}"]`);
    if (!btn) {
      btn = document.createElement('button'); btn.dataset.guest = String(guest.id);
      btn.addEventListener('click', () => {
        if (chosenFood === null) { feedback.textContent = 'Choose a food or drink from the tray first.'; return; }
        if (guest.itemIdx !== chosenFood) { feedback.textContent = 'Not their order! Match the food in their thought bubble.'; return; }
        if (serveCustomer(state, scene.selected, guest.id, chosenFood)) {
          feedback.textContent = `Delivering ${d.menu[chosenFood].name} to table ${guest.seat + 1}!`;
          beep(660, 0.08, state.muted);
        } else feedback.textContent = guest.state === 'waiting' ? 'This order is already on its way.' : guest.timer > 0 ? 'Still preparing this order — try again when ready.' : 'Your servers are busy. Wait for a delivery to finish.';
      }); targets.append(btn);
    }
    btn.style.left = `${guest.x * 100}%`; btn.style.top = `${guest.y * 100 - 3}%`;
    btn.dataset.y = String(guest.y);
    btn.setAttribute('aria-label', `Serve ${d.menu[guest.itemIdx].name} to table ${guest.seat + 1}`);
    btn.title = d.menu[guest.itemIdx].name;
  }
}

function showModal(html: string): void {
  modalEl.innerHTML = `<div class="modal-box">${html}</div>`;
  modalEl.hidden = false;
}
function hideModal(): void { modalEl.hidden = true; }

if (!state.tutorialDone) {
  showModal(`
    <h2>Welcome to Beach Tycoon! 🍹</h2>
    <p>Read each guest's <b>food thought bubble</b>. Choose the matching food from the tray, then <b>tap the guest</b> to send your server. Guests eat, leave cash, and head back to the beach.</p>
    <p>Nothing is served automatically. Your owner delivers for free; hire extra servers for more simultaneous deliveries. Upgrade and expand to the Palm Beach Club!</p>
    <button id="start-btn">Let's build!</button>
  `);
  modalEl.querySelector('#start-btn')?.addEventListener('click', () => {
    state.tutorialDone = true;
    saveGame(state);
    hideModal();
  });
} else if (loaded.offlineEarned > 0) {
  showModal(`
    <h2>Welcome back! 🌴</h2>
    <p>While you were away (${loaded.offlineSec}s), your staff earned <b>${fmtMoney(loaded.offlineEarned)}</b>.</p>
    <button id="ok-btn">Collect</button>
  `);
  modalEl.querySelector('#ok-btn')?.addEventListener('click', hideModal);
}

function showWinModal(): void {
  showModal(`
    <h2>🎉 You opened the Palm Beach Club!</h2>
    <p>From a single juice stand to the hottest club on the coast — total lifetime earnings: <b>${fmtMoney(state.totalEarned)}</b>. Keep growing your empire!</p>
    <button id="win-ok">Keep playing</button>
  `);
  modalEl.querySelector('#win-ok')?.addEventListener('click', hideModal);
}

muteBtn.addEventListener('click', () => {
  state.muted = !state.muted;
  muteBtn.textContent = state.muted ? '🔇' : '🔊';
  saveGame(state);
});
muteBtn.textContent = state.muted ? '🔇' : '🔊';

resetBtn.addEventListener('click', () => {
  showModal(`
    <h2>Reset progress?</h2>
    <p>This will erase your saved beach and start back at the Juice Stand.</p>
    <button id="confirm-reset" style="background:#dc2626">Yes, reset</button>
    <button id="cancel-reset" style="background:#64748b">Cancel</button>
  `);
  modalEl.querySelector('#confirm-reset')?.addEventListener('click', () => {
    state = resetGame();
    state.tutorialDone = true;
    hideModal();
    renderCards();
    updateHud();
  });
  modalEl.querySelector('#cancel-reset')?.addEventListener('click', hideModal);
});

function renderCards(): void {
  cardsEl.innerHTML = '';
  for (const def of BUILDINGS) {
    const b = state.buildings[def.id];
    const card = document.createElement('div');
    card.className = `card${scene.selected === def.id ? ' selected' : ''}${b.unlocked ? '' : ' locked'}`;
    card.dataset.building = def.id;
    if (!b.unlocked) {
      card.innerHTML = `
        <div class="card-head"><span>${def.emoji} ${def.name}</span><span>Locked</span></div>
        <div class="card-meta"><span>Menu avg $${def.basePrice}</span><span>Seats ${def.seats}</span></div>
        <div class="card-actions">
          <button data-act="unlock" data-id="${def.id}">Open for ${fmtMoney(def.unlockCost)}</button>
        </div>
      `;
    } else {
      const upCost = upgradeCost(def, b);
      const stCost = staffHireCost(def, b);
      const net = buildingNetPerSec(def, b);
      const active = activeCustomerCount(state, def.id);
      const menu = buildingMenu(def);
      const menuHtml = menu.map(m => {
        const price = saleValue(def, b, m);
        const pt = prepTime(def, b, m).toFixed(1);
        return `<span class="menu-item">${m.emoji} ${m.name} $${price.toFixed(0)} · ${pt}s</span>`;
      }).join('');
      card.innerHTML = `
        <div class="card-head">
          <span>${def.emoji} ${def.name} · Lv.${b.level}</span>
          <span>${net >= 0 ? '+' : ''}${net.toFixed(1)}/s</span>
        </div>
        <div class="card-meta">
          <span>Customers ${active}/${def.seats}</span>
          <span>Servers ${b.staff} (-$${(b.staff * def.staffWage).toFixed(1)}/s)</span>
          <span>Arrival ${arrivalRate(def, b).toFixed(2)}/s</span>
        </div>
        <div class="menu-row">${menuHtml}</div>
        <div class="card-actions">
          <button data-act="upgrade" data-id="${def.id}">Upgrade (${fmtMoney(upCost)}) +35% value, faster prep</button>
          <button data-act="staff" data-id="${def.id}">Hire server (${fmtMoney(stCost)}) +1 server, -$${def.staffWage}/s</button>
        </div>
        <label class="price-row">
          <span>Price ${Math.round(b.priceMult * 100)}%</span>
          <input type="range" min="0.8" max="1.5" step="0.05" value="${b.priceMult}" data-act="price" data-id="${def.id}" />
        </label>
      `;
    }
    card.addEventListener('click', e => {
      if ((e.target as HTMLElement).tagName === 'BUTTON' || (e.target as HTMLElement).tagName === 'INPUT') return;
      scene.selected = def.id;
      renderCards();
    });
    cardsEl.appendChild(card);
  }

  cardsEl.querySelectorAll('button[data-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = (btn as HTMLElement).dataset.id as BuildingId;
      const act = (btn as HTMLElement).dataset.act!;
      const wasWon = state.won;
      let ok = false;
      if (act === 'unlock') ok = unlockBuilding(state, id);
      if (act === 'upgrade') ok = upgradeBuilding(state, id);
      if (act === 'staff') ok = hireStaff(state, id);
      if (ok) {
        scene.selected = id;
        beep(act === 'unlock' ? 880 : 520, 0.08, state.muted);
        saveGame(state);
        renderCards();
        updateHud();
        if (!wasWon && state.won) showWinModal();
      }
    });
  });

  cardsEl.querySelectorAll('input[data-act="price"]').forEach(inp => {
    inp.addEventListener('input', () => {
      const id = (inp as HTMLElement).dataset.id as BuildingId;
      setPriceMult(state, id, parseFloat((inp as HTMLInputElement).value));
      renderCards();
      updateHud();
    });
  });

  updateCardButtons();
}

function updateCardButtons(): void {
  cardsEl.querySelectorAll('button[data-act]').forEach(el => {
    const btn = el as HTMLButtonElement;
    const id = btn.dataset.id as BuildingId;
    const act = btn.dataset.act!;
    const def = BUILDINGS.find(x => x.id === id)!;
    const b = state.buildings[id];
    const cost = act === 'unlock' ? def.unlockCost : act === 'upgrade' ? upgradeCost(def, b) : staffHireCost(def, b);
    btn.disabled = state.money < cost;
  });
}

function updateHud(): void {
  updateService();
  for (const d of BUILDINGS) {
    const el = cardsEl.querySelector(`[data-building="${d.id}"] .card-meta span`);
    if (el && state.buildings[d.id].unlocked) el.textContent = `Customers ${activeCustomerCount(state, d.id)}/${d.seats}`;
  }
  incomeEl.title = 'Earn cash by choosing food and tapping a matching guest. No automatic or offline sales.';
  canvas.setAttribute('aria-label', `${BUILDINGS.find(d => d.id === scene.selected)!.name}: choose food, then tap a guest to serve.`);
  moneyEl.textContent = fmtMoney(state.money);
  incomeEl.textContent = 'Manual service';
  const next = OBJECTIVES.find(o => !o.done(state));
  const doneCount = OBJECTIVES.filter(o => o.done(state)).length;
  objEl.textContent = next
    ? `🎯 Next goal (${doneCount}/${OBJECTIVES.length}): ${next.text}`
    : `🏆 All ${OBJECTIVES.length} beach milestones completed!`;
}

renderCards();
updateHud();

let last = performance.now();
let saveTimer = 0;
function loop(now: number): void {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  const { sales, angry } = tick(state, dt);
  for (const s of sales) scene.addSaleFloat(s.x, s.y, s.amount);
  for (const a of angry) scene.addAngryFloat(a.x, a.y);
  scene.render(state, dt);
  updateHud();
  updateCardButtons();
  saveTimer += dt;
  if (saveTimer > 5) { saveTimer = 0; saveGame(state); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const testWindow = window as unknown as {
  __BEACH_E2E__?: boolean;
  __beachDebug?: { fastForward: (sec: number) => void };
};
if (testWindow.__BEACH_E2E__) {
  testWindow.__beachDebug = {
    fastForward: (sec: number) => {
      const step = 0.1;
      for (let t = 0; t < sec; t += step) tick(state, step);
      renderCards();
      updateHud();
    },
  };
}
