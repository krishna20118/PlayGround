(() => {
  const rivals = [
    { name: 'Clara Bell', title: 'The Newcomer', desc: 'A graceful newcomer with lovely arabesques.', style: 14, streak: 2 },
    { name: 'Maisie Moon', title: 'The Bright One', desc: 'A sunny performer learning to own the stage.', style: 22, streak: 3 },
    { name: 'Odette Rose', title: 'The Polished Pro', desc: 'Poise for days, and a pirouette to remember.', style: 33, streak: 5 },
    { name: 'Isadora Vale', title: 'The Grand Star', desc: 'A celebrated academy champion with dazzling turns.', style: 48, streak: 8 },
    { name: 'Celia Starling', title: 'Prima Ballerina', desc: 'The academy’s most accomplished dancer. A true inspiration.', style: 65, streak: 12 }
  ];
  const moves = [
    { name: 'Plié', icon: '⌄' }, { name: 'Pirouette', icon: '⟳' },
    { name: 'Leap', icon: '↗' }, { name: 'Arabesque', icon: '⚘' }
  ];
  const starter = { wins: 0, losses: 0, power: 12, coins: 120, level: 1, streak: 3, upgradeCount: 0, questDone: false, rivalStyle: {}, battleCount: 0 };
  let state;
  try { state = { ...starter, ...JSON.parse(localStorage.getItem('prima-save') || '{}') }; }
  catch { state = { ...starter }; }
  const $ = (id) => document.getElementById(id);
  const modal = $('battle-modal');
  const content = $('battle-content');
  let currentRound = 0, sequence = [], position = 0, hits = 0, battleRival = null, finished = false, toastTimer;
  const rankNames = ['Little Star', 'Rising Dancer', 'Spotlight Seeker', 'Stage Favorite', 'Prima Ballerina'];
  const safe = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getRival = () => {
    const i = Math.min(state.wins, rivals.length - 1);
    return { ...rivals[i], style: Math.max(8, (state.rivalStyle[i] ?? rivals[i].style)) };
  };
  function save() { localStorage.setItem('prima-save', JSON.stringify(state)); }
  function render() {
    const rival = getRival();
    const rank = Math.min(4, Math.floor(state.wins / 2));
    $('coins').textContent = state.coins;
    $('side-level').textContent = state.level;
    $('streak').textContent = state.streak;
    $('wins').textContent = state.wins;
    $('power').textContent = state.power;
    $('power-bar').style.width = `${Math.min(100, state.power)}%`;
    $('rank-name').textContent = rankNames[rank];
    $('rank-next').textContent = rank === 4 ? 'You made the grand stage!' : `${Math.max(0, 2 - (state.wins % 2))} wins to ${rankNames[rank + 1]}`;
    $('win-sub').textContent = state.wins ? `${state.losses} ${state.losses === 1 ? 'setback' : 'setbacks'} · keep shining` : 'Your story starts here';
    $('rival-name').textContent = rival.name;
    $('rival-desc').textContent = rival.desc;
    $('rival-style').textContent = rival.style;
    $('rival-streak').textContent = `${rival.streak} wins`;
    $('rival-rank').textContent = Math.max(1, rivals.length - state.wins);
    $('you-vs').textContent = state.power;
    $('them-vs').textContent = rival.style;
    $('battle-count').textContent = Math.max(1, rivals.length - state.wins);
    $('quest-count').textContent = state.questDone ? '1 / 1' : '0 / 1';
    $('quest-bar').style.width = state.questDone ? '100%' : '0%';
    $('quest-btn').textContent = state.questDone ? 'Completed ✓' : 'Let’s go →';
    $('quest-btn').disabled = state.questDone;
    $('quest-btn').style.opacity = state.questDone ? '.65' : '1';
  }
  function toast(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  function openModal() {
    battleRival = getRival(); currentRound = 0; position = 0; hits = 0; finished = false;
    startRound(); modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }
  function startRound() {
    position = 0;
    sequence = Array.from({ length: 3 }, () => Math.floor(Math.random() * moves.length));
    renderDanceRound();
  }
  function renderDanceRound() {
    if (finished) return;
    const rounds = [0, 1, 2].map(n => `<i class="${n < currentRound ? 'done' : ''} ${n === currentRound ? 'current' : ''}"></i>`).join('');
    let prompt = currentRound === 0 ? 'Show us your best first position.' : currentRound === 1 ? 'Lovely! Keep that rhythm going.' : 'Final round — dance from the heart!';
    content.innerHTML = `<div class="modal-eyebrow">THE ACADEMY SHOWDOWN · ROUND ${currentRound + 1} OF 3</div>
      <h2 class="modal-title" id="modal-title">Find your rhythm, Angelina!</h2><p class="modal-copy">${prompt} Repeat the three dance moves in order. Keyboard: 1–4.</p>
      <div class="battle-rivals"><div class="battle-person"><b>Angelina</b><small>Your power · ${state.power}</small></div><span class="battle-vs">✦ VS ✦</span><div class="battle-person"><b>${safe(battleRival.name)}</b><small>Rival power · ${battleRival.style}</small></div></div>
      <div class="sequence-row"><span>YOUR DANCE SEQUENCE</span><strong>${position} / 3 moves</strong></div>
      <div class="dance-steps">${sequence.map((m, i) => `<div class="dance-step ${i < position ? (window._primaMarks?.[i] ? 'correct' : 'wrong') : ''} ${i === position ? 'selected' : ''}"><span class="step-icon">${moves[m].icon}</span><small>${i < position ? (window._primaMarks?.[i] ? 'Lovely!' : 'Try next!') : `MOVE ${i + 1}`}</small></div>`).join('')}</div>
      <div class="move-buttons">${moves.map((m, i) => `<button class="move-btn" data-move="${i}" aria-label="${m.name}"><span>${m.icon}</span><b>${m.name}</b><kbd>${i + 1}</kbd></button>`).join('')}</div>
      <div class="round-dots">${rounds}</div>`;
    content.querySelectorAll('.move-btn').forEach(btn => btn.addEventListener('click', () => pickMove(Number(btn.dataset.move))));
  }
  function pickMove(move) {
    if (finished) return;
    window._primaMarks ||= [];
    const correct = sequence[position] === move;
    window._primaMarks[position] = correct;
    if (correct) hits++;
    position++;
    if (position >= sequence.length) {
      renderDanceRound();
      setTimeout(() => {
        window._primaMarks = [];
        if (currentRound < 2) { currentRound++; startRound(); }
        else finishBattle();
      }, 650);
    } else renderDanceRound();
  }
  function finishBattle() {
    finished = true;
    const playerScore = Math.round(25 + hits * 4.1 + state.power * 0.42 + Math.random() * 5);
    const rivalScore = Math.round(32 + battleRival.style * 0.42 + Math.random() * 8);
    const won = playerScore >= rivalScore;
    state.battleCount++;
    if (won) {
      state.wins++; state.coins += 35; state.power = Math.min(100, state.power + 5); state.level++;
      state.questDone = true;
      const defeatedIndex = Math.min(state.wins - 1, rivals.length - 1);
      state.rivalStyle[defeatedIndex] = Math.max(5, battleRival.style - 3);
    } else {
      state.losses++; state.coins += 8;
      const rivalIndex = Math.min(state.wins, rivals.length - 1);
      state.rivalStyle[rivalIndex] = Math.min(90, battleRival.style + 2);
    }
    save(); render();
    const hitCopy = hits === 9 ? 'A perfect nine! Your footwork was flawless.' : hits >= 6 ? 'Beautiful focus — your practice is paying off.' : 'Every step is practice. You’ll be even lovelier next time.';
    content.innerHTML = `<div class="result-icon ${won ? '' : 'loss'}">${won ? '✦' : '♡'}</div><h2 class="result-title">${won ? 'You danced beautifully!' : 'A lovely effort, Angelina!'}</h2><p class="result-copy">${won ? `${hitCopy} You and ${safe(battleRival.name)} both gave it your all.` : `${safe(battleRival.name)} takes this round, but every great dancer keeps practicing. Try again when you’re ready!`}</p><div class="result-award">Dance score <b>${playerScore}</b> &nbsp;—&nbsp; Rival <b>${rivalScore}</b><br><span>${won ? '✦ +35 stars · +5 dance power · +1 level' : '✦ +8 stars for showing up'}</span></div>
      ${won ? `<div class="modal-eyebrow">UPGRADE YOUR DANCE STYLE</div><div class="upgrade-grid"><button class="upgrade-option" data-upgrade="grace"><b>Graceful Arms <span>+2 power</span></b><small>Float through every movement.</small></button><button class="upgrade-option" data-upgrade="turns"><b>Brilliant Turns <span>+2 power</span></b><small>Spin with confidence and control.</small></button></div>` : ''}<button class="modal-action" id="result-close">${won ? 'Keep shining' : 'Dance again'} →</button>`;
    content.querySelector('#result-close').addEventListener('click', () => {
      closeModal();
      if (!won) $('challenge-btn').focus();
    });
    content.querySelectorAll('[data-upgrade]').forEach(button => button.addEventListener('click', () => {
      const cost = 25;
      if (state.coins < cost) { toast('Keep dancing to earn more stars!'); return; }
      state.coins -= cost; state.power = Math.min(100, state.power + 2); state.upgradeCount++;
      button.disabled = true; button.style.opacity = '.5'; button.querySelector('span').textContent = '✓';
      save(); render(); toast('Upgrade unlocked! +2 dance power ✨');
    }));
  }
  $('challenge-btn').addEventListener('click', openModal);
  $('hero-battle').addEventListener('click', openModal);
  $('all-battles').addEventListener('click', () => {
    toast(`Next up: ${getRival().name} — your academy rival. Play kindly!`);
    $('battle-panel').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('quest-btn').addEventListener('click', () => state.questDone ? toast('Lovely work — today’s goal is complete!') : openModal());
  $('practice-link').addEventListener('click', () => {
    toast('Practice tip: learn the four moves, then repeat their order in a battle.');
    $('challenge-btn').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('close-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    if (modal.classList.contains('open') && !finished && ['1','2','3','4'].includes(e.key)) pickMove(Number(e.key) - 1);
  });
  $('reset-btn').addEventListener('click', () => {
    if (!confirm('Start a fresh season? Your saved progress will be reset.')) return;
    state = { ...starter, rivalStyle: {} }; save(); render(); toast('A brand-new season begins! ✨');
  });
  document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    const view = button.dataset.view;
    const names = { home: 'OVERVIEW', battles: 'DANCE BATTLES', wardrobe: 'WARDROBE', academy: 'THE ACADEMY' };
    $('crumb-view').textContent = names[view];
    if (view === 'battles') { $('battle-panel').scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Meet your academy rival and take the stage!'); }
    else if (view === 'wardrobe') toast('Wardrobe coming soon — earn stars in battles to prepare!');
    else if (view === 'academy') toast('Welcome to the academy. Practice, play kindly, and grow!');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
  window._primaMarks = [];
  render();
})();
