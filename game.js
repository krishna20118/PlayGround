(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const SAVE_KEY = 'goo-jitsu-plus-save-v1';
  const palette = [
    { color: '#b8db5c', tint: '#eef3df', power: '#b8db5c', type: 'blob', skill: 'Super stretch' },
    { color: '#ff8c73', tint: '#fff0e9', power: '#ff8c73', type: 'pup', skill: 'Fire paws' },
    { color: '#7ac8c3', tint: '#e6f4f1', power: '#7ac8c3', type: 'cat', skill: 'Bubble blast' },
    { color: '#b59ce8', tint: '#f0ebfa', power: '#b59ce8', type: 'star', skill: 'Star zap' },
    { color: '#f2ca5e', tint: '#fbf4dd', power: '#f2ca5e', type: 'blob', skill: 'Mega bounce' },
    { color: '#ef9fc6', tint: '#f9eaf2', power: '#ef9fc6', type: 'cat', skill: 'Pink lightning' }
  ];
  const seedFighters = [
    { id: 'seed-bloop', name: 'Bloop', level: 2, power: 48, color: '#b8db5c', tint: '#eef3df', type: 'blob', skill: 'Super stretch', rarity: 'COMMON', seed: true },
    { id: 'seed-pepper', name: 'Pepper Paws', level: 1, power: 36, color: '#ff8c73', tint: '#fff0e9', type: 'pup', skill: 'Fire paws', rarity: 'RARE', seed: true },
    { id: 'seed-bubble', name: 'Bubblegum', level: 1, power: 32, color: '#7ac8c3', tint: '#e6f4f1', type: 'cat', skill: 'Bubble blast', rarity: 'COMMON', seed: true }
  ];
  const initial = { active: 'Milo', accounts: [{ name: 'Milo', coins: 120, wins: 0, xp: 15, captures: 0, fighters: seedFighters }] };
  let data;
  try { data = JSON.parse(localStorage.getItem(SAVE_KEY)) || initial; } catch { data = initial; }
  if (!data.accounts?.length) data = initial;
  let currentView = 'home';
  let stream = null;
  let pendingImage = '';
  let battle = null;
  let toastTimer;
  const account = () => data.accounts.find(a => a.name === data.active) || data.accounts[0];
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { toast('Storage is full. Your latest picture may not be saved.'); } };
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const powerFor = fighter => Math.max(10, fighter.power + (fighter.level - 1) * 12);
  const xpForNext = a => a.level ? 100 + (a.level - 1) * 55 : 100;
  const playerLevel = a => Math.floor(a.xp / 100) + 1;

  function toast(message) {
    let el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.append(el); }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function gooMarkup(f, extra = '') {
    if (f.photo) return `<div class="goo-art type-photo ${extra}" style="--goo-color:${f.color};background-image:url('${f.photo}')"><i class="goo-eye"></i><i class="goo-eye"></i><b class="goo-mouth"></b></div>`;
    return `<div class="goo-art type-${f.type || 'blob'} ${extra}" style="--goo-color:${f.color}"><i class="goo-eye"></i><i class="goo-eye"></i><b class="goo-mouth"></b><i class="goo-cheek"></i><i class="goo-cheek right"></i></div>`;
  }

  function renderCard(f) {
    const level = f.level || 1;
    const cost = 45 * level;
    return `<article class="goo-card" data-fighter="${esc(f.id)}" style="--goo-color:${f.color};--tint:${f.tint};--power:${f.color}" tabindex="0" aria-label="${esc(f.name)}, level ${level}">
      <div class="goo-visual"><span class="goo-rarity">${esc(f.rarity || 'COMMON')}</span><span class="goo-fav">✦</span><span class="goo-spark spark-a">✦</span><span class="goo-spark spark-b">✳</span>${gooMarkup(f)}</div>
      <div class="goo-info"><div class="goo-name-row"><span class="goo-name">${esc(f.name)}</span><span class="goo-level">LVL ${level}</span></div><p class="goo-caption">${esc(f.skill || 'Mystery power')}</p><div class="goo-card-bottom"><span class="power-label"><i class="power-dot"></i> POWER ${powerFor(f)}</span><button class="upgrade-button" data-upgrade="${esc(f.id)}" title="Upgrade for ${cost} goo coins">⬆ ${cost} ✦</button></div></div>
    </article>`;
  }

  function render() {
    const a = account();
    const fighters = a.fighters || [];
    const level = playerLevel(a);
    $('#account-name').textContent = a.name;
    $('#account-avatar').textContent = a.name.slice(0, 1).toUpperCase();
    $('#coin-count').textContent = a.coins;
    $('#welcome-title').innerHTML = `Hey, ${esc(a.name)}! <span class="wave">✦</span>`;
    $('#crumb-title').textContent = currentView === 'collection' ? 'GOO-PEDIA' : currentView === 'arena' ? 'BATTLE ARENA' : 'MY GOO CREW';
    $('#nav-count').textContent = fighters.length;
    $('#crew-count').textContent = fighters.length;
    $('#level-value').textContent = `LEVEL ${level}`;
    $('#level-progress').style.width = `${a.xp % 100}%`;
    $('#discovered-value').innerHTML = `${fighters.length} <small>/ 12</small>`;
    $('#wins-value').textContent = a.wins;
    $('#challenge-text').textContent = `${Math.min(a.captures, 1)} / 1 goo discovered`;
    $('#challenge-fill').style.width = `${Math.min(a.captures, 1) * 100}%`;
    const grid = $('#goo-grid');
    grid.innerHTML = fighters.length ? fighters.map(renderCard).join('') : `<div class="empty-card"><div class="empty-camera">📸</div><div><h3>Your goo crew is a blank canvas!</h3><p>Take a picture of a goo to discover your very first fighter.</p></div><button data-action="capture">SNAP A GOO</button></div>`;
    $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === currentView));
    $('#today-label').textContent = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date()).toUpperCase();
  }

  function setView(view) {
    if (view === 'arena') { openArena(); return; }
    currentView = view;
    render();
    if (view === 'collection') $('#crew-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showModal({ title, kicker = 'GOO JITSU+', intro = '', content = '', wide = false, footer = '' }) {
    const modal = $('#modal');
    modal.className = `modal${wide ? ' modal-wide' : ''}`;
    modal.innerHTML = `<div class="modal-head"><div><div class="modal-kicker">${kicker}</div><h2 id="modal-title">${title}</h2></div><button class="modal-close" aria-label="Close">×</button></div>${intro ? `<p class="modal-intro">${intro}</p>` : ''}${content}${footer ? `<div class="modal-footer">${footer}</div>` : ''}`;
    $('#modal-backdrop').hidden = false;
    $('.modal-close', modal).addEventListener('click', closeModal);
    $('#modal-backdrop').onclick = e => { if (e.target.id === 'modal-backdrop') closeModal(); };
  }
  function closeModal() {
    $('#modal-backdrop').hidden = true;
    if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
  }

  function openCamera() {
    pendingImage = '';
    showModal({
      title: 'Meet your new Goo Jitsu!', kicker: '📸 GOO SNAP STATION', intro: 'Take a picture of a goo, pet, toy, or anything with goo-tential. Your photo becomes a one-of-a-kind fighter.',
      content: `<div class="camera-box"><video id="camera-video" autoplay playsinline muted hidden></video><img id="photo-preview" alt="Your goo photo preview" hidden><div class="camera-placeholder" id="camera-placeholder"><span>📷</span><b>Ready for your close-up?</b><p>Use your camera or pick a picture from your device.</p></div></div><div class="camera-actions"><button class="modal-btn" id="start-camera">🎥 Turn on camera</button><button class="modal-btn" id="choose-photo">🖼 Choose photo</button><button class="modal-btn primary" id="snap-photo">SNAP PHOTO</button></div><div class="camera-message" id="camera-message" aria-live="polite"></div><label class="field-label" for="goo-name">Give your goo a name</label><input class="text-field" id="goo-name" maxlength="22" placeholder="e.g. Squishmallow" /><div class="modal-footer"><button class="modal-btn" id="cancel-camera">CANCEL</button><button class="modal-btn primary" id="add-goo" disabled>ADD TO MY CREW ✦</button></div><input type="file" id="modal-file" accept="image/*" capture="environment" hidden />`
    });
    const video = $('#camera-video'), preview = $('#photo-preview');
    $('#start-camera').onclick = async () => {
      if (!navigator.mediaDevices?.getUserMedia) { $('#camera-message').textContent = 'Camera is not available here. Choose a photo instead!'; return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        video.srcObject = stream; video.hidden = false; preview.hidden = true; $('#camera-placeholder').hidden = true;
        $('#camera-message').textContent = 'Camera is ready — line up your goo and snap!';
      } catch { $('#camera-message').textContent = 'Camera permission was blocked. Choose a photo from your device instead!'; }
    };
    $('#choose-photo').onclick = () => $('#modal-file').click();
    $('#modal-file').onchange = e => { const file = e.target.files?.[0]; if (file) processPhoto(file); };
    $('#snap-photo').onclick = () => {
      if (video.hidden || !video.videoWidth) { $('#camera-message').textContent = 'Turn on your camera first, or choose a photo.'; return; }
      const canvas = document.createElement('canvas'); canvas.width = Math.min(video.videoWidth, 640); canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height); setPending(canvas.toDataURL('image/jpeg', .72));
    };
    $('#goo-name').oninput = () => { $('#add-goo').disabled = !pendingImage; };
    $('#add-goo').onclick = addGoo;
    $('#cancel-camera').onclick = closeModal;
  }

  function processPhoto(file) {
    if (!file.type.startsWith('image/')) { $('#camera-message').textContent = 'Please choose an image file.'; return; }
    const reader = new FileReader();
    reader.onerror = () => { $('#camera-message').textContent = 'Could not read that picture. Try another one.'; };
    reader.onload = () => {
      const img = new Image();
      img.onload = () => { const canvas = document.createElement('canvas'); const scale = Math.min(1, 640 / Math.max(img.width, img.height)); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale); canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); setPending(canvas.toDataURL('image/jpeg', .68)); };
      img.onerror = () => { $('#camera-message').textContent = 'That picture did not load. Try another one.'; };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function setPending(src) {
    pendingImage = src;
    const preview = $('#photo-preview');
    preview.src = src; preview.hidden = false; $('#camera-video').hidden = true; $('#camera-placeholder').hidden = true;
    $('#add-goo').disabled = false; $('#camera-message').textContent = 'Looking goo-reat! Now name your new fighter.';
    if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
  }
  function addGoo() {
    if (!pendingImage) return;
    const a = account();
    const theme = palette[Math.floor(Math.random() * palette.length)];
    const name = $('#goo-name').value.trim() || ['Jellybean', 'Wobble', 'Squeezy', 'Gooey Louie', 'Noodle', 'Splat'][Math.floor(Math.random() * 6)];
    a.fighters.push({ id: `goo-${Date.now()}`, name, level: 1, power: 35 + Math.floor(Math.random() * 16), color: theme.color, tint: theme.tint, type: theme.type, skill: theme.skill, rarity: Math.random() > .76 ? 'ULTRA RARE' : 'NEW DISCOVERY', photo: pendingImage });
    a.captures++; a.coins += 35; a.xp += 20; save(); closeModal(); render(); toast(`${name} joined your crew! +35 goo coins`);
  }

  function openAccounts() {
    const accounts = data.accounts.map(a => `<button class="account-option ${a.name === data.active ? 'selected' : ''}" data-account="${esc(a.name)}"><span class="account-avatar">${esc(a.name.slice(0, 1).toUpperCase())}</span><span><strong>${esc(a.name)}</strong><small>Level ${playerLevel(a)} · ${a.fighters.length} goos · ${a.wins} wins</small></span>${a.name === data.active ? '<span class="check">✓</span>' : ''}</button>`).join('');
    showModal({ title: 'Who is playing?', kicker: '👋 PLAYER PROFILES', intro: 'Each player gets their very own goo world. New accounts start fresh with no goos or coins.', content: `<div class="account-list">${accounts}</div><div class="modal-footer"><button class="modal-btn primary" id="new-account-button">＋ ADD A PERSON</button></div>` });
    $$('[data-account]').forEach(el => el.onclick = () => { data.active = el.dataset.account; currentView = 'home'; save(); closeModal(); render(); toast(`Switched to ${data.active}'s goo world`); });
    $('#new-account-button').onclick = openNewAccount;
  }
  function openNewAccount() {
    showModal({ title: 'Add a new player', kicker: '＋ NEW PERSON', intro: 'A brand new account starts from scratch — ready to go out and discover their own goo crew!', content: `<label class="field-label" for="new-name">PLAYER USERNAME</label><input class="text-field" id="new-name" maxlength="18" placeholder="Choose a username" autocomplete="off" /><div class="camera-message" id="account-message"></div><div class="modal-footer"><button class="modal-btn" id="back-accounts">BACK</button><button class="modal-btn primary" id="create-account">CREATE ACCOUNT ↗</button></div>` });
    $('#back-accounts').onclick = openAccounts;
    $('#create-account').onclick = () => {
      const name = $('#new-name').value.trim().replace(/\s+/g, ' ');
      if (name.length < 2) { $('#account-message').textContent = 'Username must be at least 2 characters.'; return; }
      if (data.accounts.some(a => a.name.toLowerCase() === name.toLowerCase())) { $('#account-message').textContent = 'That username already exists. Pick another!'; return; }
      data.accounts.push({ name, coins: 0, wins: 0, xp: 0, captures: 0, fighters: [] }); data.active = name; currentView = 'home'; save(); closeModal(); render(); toast(`Welcome, ${name}! Your fresh goo world is ready.`);
    };
    $('#new-name').focus();
  }

  const opponents = [
    { name: 'Zappy Zap', color: '#bb9be7', type: 'star', skill: 'Zap attack', power: 54 },
    { name: 'Tiger Taffy', color: '#ff9a5e', type: 'pup', skill: 'Taffy tackle', power: 45 },
    { name: 'Sharky Shake', color: '#78c7ce', type: 'blob', skill: 'Shark splash', power: 49 },
    { name: 'Dino Drip', color: '#a7d75c', type: 'cat', skill: 'Dino stomp', power: 51 }
  ];
  function openArena() {
    const a = account();
    if (!a.fighters.length) { toast('Snap a goo first to join the arena!'); openCamera(); return; }
    currentView = 'arena'; render();
    const fighter = a.fighters[0];
    const foeBase = opponents[Math.floor(Math.random() * opponents.length)];
    const foe = { ...foeBase, level: Math.max(1, playerLevel(a)), id: 'arena-opponent' };
    battle = { fighter, foe, hp: 100, enemyHp: 100, energy: 0, guard: false, turn: 1, done: false, locked: false };
    drawArena();
  }
  function drawArena(message = 'Choose your move! First goo to zero HP loses.') {
    if (!battle) return;
    const b = battle, f = b.fighter, e = b.foe;
    showModal({ title: b.done ? 'Arena results' : 'Goo Dome Arena', kicker: '🐾 THE SQUISH SQUAD SHOWDOWN', wide: true, content: `<div class="arena-meta"><b>ROUND ${b.turn} <span style="color:#8a958d;font-weight:500">· DOJO GARDEN</span></b><span>Your ${esc(f.name)} vs ${esc(e.name)}</span></div><div class="arena-scene"><div class="arena-fighter player"><span class="arena-fighter-label">${esc(f.name)} · LVL ${f.level}</span>${gooMarkup(f)}</div><div class="vs-mark">VS</div><div class="arena-fighter enemy"><span class="arena-fighter-label">${esc(e.name)}</span>${gooMarkup(e)}</div></div><div class="health-row"><div class="health-side"><div class="health-caption"><span>${esc(f.name)}</span><b>${b.hp} HP</b></div><div class="health-bar"><span style="width:${b.hp}%"></span></div></div><div class="health-side enemy-health"><div class="health-caption"><span>${esc(e.name)}</span><b>${b.enemyHp} HP</b></div><div class="health-bar"><span style="width:${b.enemyHp}%"></span></div></div></div><div class="battle-log" id="battle-log" aria-live="polite">${message}</div><div class="move-row"><button class="move-button" data-move="bonk" ${b.done || b.locked ? 'disabled' : ''}><span>👊</span>GOO BONK</button><button class="move-button" data-move="guard" ${b.done || b.locked ? 'disabled' : ''}><span>🛡️</span>GOO GUARD</button><button class="move-button" data-move="super" ${b.done || b.locked || b.energy < 2 ? 'disabled' : ''}><span>⚡</span>SUPER SPLAT ${b.energy < 2 ? `(${b.energy}/2)` : ''}</button></div><div class="arena-footer"><span>Energy ${'⚡'.repeat(b.energy)}${'○'.repeat(2 - b.energy)} · Guard blocks the next hit</span><button class="modal-btn" id="leave-arena">${b.done ? 'BACK TO MY CREW' : 'LEAVE MATCH'}</button></div>${b.done ? `<div class="result-panel"><div class="result-emoji">${b.won ? '🏆' : '💫'}</div><h3>${b.won ? 'You are the goo champ!' : 'That was a close squish!'}</h3><p>${b.won ? '+45 goo coins · +35 XP' : '+10 goo coins for showing up'}</p><button class="modal-btn primary" id="play-again">BATTLE AGAIN ↗</button></div>` : ''}`, wide: true });
    $$('.move-button').forEach(btn => btn.onclick = () => playerMove(btn.dataset.move));
    $('#leave-arena').onclick = () => { battle = null; closeModal(); currentView = 'home'; render(); };
    if (b.done) $('#play-again').onclick = openArena;
  }
  function playerMove(move) {
    const b = battle;
    if (!b || b.done || b.locked) return;
    b.locked = true;
    const power = powerFor(b.fighter);
    let damage = 0, line = '';
    if (move === 'bonk') { damage = 18 + Math.round(power / 8) + Math.floor(Math.random() * 8); b.energy = Math.min(2, b.energy + 1); line = `${b.fighter.name} lands a Goo Bonk for ${damage} damage!`; }
    if (move === 'guard') { b.guard = true; b.hp = Math.min(100, b.hp + 9); b.energy = Math.min(2, b.energy + 1); line = `${b.fighter.name} raises a goo shield and recovers 9 HP!`; }
    if (move === 'super' && b.energy >= 2) { damage = 38 + Math.round(power / 5) + Math.floor(Math.random() * 10); b.energy = 0; line = `${b.fighter.name} unleashes SUPER SPLAT for ${damage} damage!`; }
    b.enemyHp = Math.max(0, b.enemyHp - damage);
    const log = $('#battle-log'); if (log) log.textContent = line;
    const hero = $('.arena-fighter.player'); if (hero && move !== 'guard') { hero.classList.remove('attack'); void hero.offsetWidth; hero.classList.add('attack'); }
    if (b.enemyHp <= 0) { finishBattle(true); return; }
    setTimeout(() => {
      if (!battle || b.done) return;
      const incoming = 12 + Math.floor(Math.random() * 12) + Math.floor(b.foe.power / 15);
      const actual = b.guard ? Math.ceil(incoming * .3) : incoming;
      b.guard = false; b.hp = Math.max(0, b.hp - actual); b.turn++;
      const enemy = $('.arena-fighter.enemy'); if (enemy) { enemy.classList.remove('attack'); void enemy.offsetWidth; enemy.classList.add('attack'); }
      if (b.hp <= 0) { finishBattle(false); return; }
      b.locked = false; drawArena(`${b.foe.name} counterattacks for ${actual} damage! Your turn.`);
    }, 650);
  }
  function finishBattle(won) {
    const b = battle; if (!b || b.done) return;
    b.done = true; b.locked = false; b.won = won;
    const a = account();
    if (won) { a.wins++; a.coins += 45; a.xp += 35; } else { a.coins += 10; }
    save(); render(); drawArena(won ? `${b.fighter.name} wins the showdown!` : `${b.fighter.name} is out of HP. Great fight!`);
  }

  function upgrade(id) {
    const a = account(), f = a.fighters.find(item => item.id === id);
    if (!f) return;
    const cost = (f.level || 1) * 45;
    if (a.coins < cost) { toast(`You need ${cost} goo coins to upgrade ${f.name}.`); return; }
    a.coins -= cost; f.level = (f.level || 1) + 1; f.power += 12; a.xp += 10; save(); render(); toast(`${f.name} leveled up! Power +12`);
  }

  function showFighter(f) {
    const cost = f.level * 45;
    showModal({ title: esc(f.name), kicker: '✦ GOO-PEDIA FIGHTER FILE', content: `<div class="fighter-detail" style="text-align:center;padding:12px"><div class="goo-visual" style="height:175px;border-radius:14px;background:${f.tint};margin-bottom:15px">${gooMarkup(f)}</div><div class="section-overline">${esc(f.rarity)} · ${esc(f.skill)}</div><h3 style="font:700 17px 'Space Grotesk',sans-serif;margin:7px">Level ${f.level} · Power ${powerFor(f)}</h3><p class="modal-intro" style="margin:8px 0">Each upgrade adds +12 power. Build your goo into an arena champion!</p></div><div class="modal-footer"><button class="modal-btn" id="detail-close">CLOSE</button><button class="modal-btn primary" id="detail-upgrade">⬆ UPGRADE · ${cost} ✦</button><button class="modal-btn" id="detail-battle">⚔ BATTLE</button></div>` });
    $('#detail-close').onclick = closeModal;
    $('#detail-upgrade').onclick = () => { closeModal(); upgrade(f.id); };
    $('#detail-battle').onclick = () => { closeModal(); openArena(); };
  }

  $$('.nav-item').forEach(el => el.addEventListener('click', () => setView(el.dataset.view)));
  $('#open-camera').onclick = openCamera;
  $('#challenge-capture').onclick = openCamera;
  $('#add-account').onclick = openNewAccount;
  $('#account-switch').onclick = openAccounts;
  $('#go-arena').onclick = openArena;
  $('#hero-battle').onclick = openArena;
  $('#see-all').onclick = () => setView('collection');
  $('#goo-grid').addEventListener('click', e => {
    const upgradeButton = e.target.closest('[data-upgrade]');
    if (upgradeButton) { e.stopPropagation(); upgrade(upgradeButton.dataset.upgrade); return; }
    const card = e.target.closest('[data-fighter]');
    if (card) { const f = account().fighters.find(item => item.id === card.dataset.fighter); if (f) showFighter(f); }
    if (e.target.closest('[data-action="capture"]')) openCamera();
  });
  $('#goo-grid').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-fighter]')) e.target.click(); });
  render();
})();
