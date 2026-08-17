(() => {
  'use strict';

  const TOTAL = 7;
  const START_TIME = 45;
  const residents = [
    { name: 'Mop Top', note: 'underestimated' },
    { name: 'Lint Eastwood', note: 'keeps a low profile' },
    { name: 'Fuzz Aldrin', note: 'space adjacent' },
    { name: 'The Quiet One', note: 'no comment' },
    { name: 'Dusty Springfield', note: 'sings at dusk' },
    { name: 'Sir Fluffington', note: 'has a title' },
    { name: 'Bun Intended', note: 'final resident' }
  ];

  const positions = [
    { x: 15, y: 67 },
    { x: 30, y: 83 },
    { x: 46, y: 76 },
    { x: 63, y: 82 },
    { x: 77, y: 55 },
    { x: 88, y: 70 },
    { x: 84, y: 38 }
  ];

  const room = document.querySelector('#room');
  const lampGlow = document.querySelector('#lampGlow');
  const bunnies = document.querySelector('#bunnies');
  const dustLayer = document.querySelector('#dustLayer');
  const roomMessage = document.querySelector('#roomMessage');
  const roomHint = document.querySelector('#roomHint');
  const residentList = document.querySelector('#residentList');
  const countEl = document.querySelector('#count');
  const timeEl = document.querySelector('#time');
  const errorsEl = document.querySelector('#errors');
  const progressEl = document.querySelector('#progress');
  const caseNumber = document.querySelector('#caseNumber');
  const fieldNote = document.querySelector('#fieldNote');
  const resetButton = document.querySelector('#reset');
  const resultModal = document.querySelector('#resultModal');
  const resultKicker = document.querySelector('#resultKicker');
  const resultTitle = document.querySelector('#resultTitle');
  const resultCopy = document.querySelector('#resultCopy');
  const finalScore = document.querySelector('#finalScore');
  const againButton = document.querySelector('#again');

  let bunnyState = [];
  let found = 0;
  let errors = 0;
  let timeLeft = START_TIME;
  let started = false;
  let finished = false;
  let timerId = null;
  let lastNote = -1;

  const notes = [
    'The room is quieter than it looks.',
    'Aha. A suspicious pair of ears.',
    'Field note: one bunny is pretending to be furniture.',
    'The clipboard is pleased with your thoroughness.',
    'Please avoid alarming the dust.',
    'The vacuum inspector is not known for patience.'
  ];

  function makeCaseNumber() {
    const suffix = String(Math.floor(1000 + Math.random() * 8999));
    caseNumber.textContent = `DB-${suffix}`;
  }

  function makeDust() {
    dustLayer.innerHTML = '';
    const specs = [
      [21, 43, 1], [33, 57, 2], [55, 35, 3], [69, 24, 1],
      [80, 46, 2], [93, 28, 3], [10, 28, 2], [57, 60, 1],
      [37, 20, 3], [72, 78, 2], [25, 74, 1], [95, 57, 3]
    ];
    specs.forEach(([x, y, delay]) => {
      const mote = document.createElement('i');
      mote.className = 'dust';
      mote.style.left = `${x}%`;
      mote.style.top = `${y}%`;
      mote.style.animationDelay = `${delay * -0.7}s`;
      dustLayer.append(mote);
    });
  }

  function makeResidents() {
    residentList.innerHTML = '';
    residents.forEach((resident, index) => {
      const row = document.createElement('div');
      row.className = 'resident';
      row.id = `resident-${index}`;
      row.innerHTML = `<span class="mark">—</span><b>${resident.name}</b><em>${resident.note}</em>`;
      residentList.append(row);
    });
  }

  function makeBunnies() {
    bunnies.innerHTML = '';
    bunnyState = residents.map((resident, index) => ({ ...resident, found: false, revealed: false, ...positions[index] }));
    bunnyState.forEach((bunny, index) => {
      const button = document.createElement('button');
      button.className = 'bunny hidden';
      button.type = 'button';
      button.dataset.index = String(index);
      button.setAttribute('aria-label', `Dust bunny ${index + 1}, currently uncounted`);
      button.style.left = `${bunny.x}%`;
      button.style.top = `${bunny.y}%`;
      button.innerHTML = '<span class="ears"></span><span class="body"></span><span class="tail"></span>';
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        recordBunny(index, button);
      });
      bunnies.append(button);
    });
  }

  function setNote(text) {
    fieldNote.textContent = text;
  }

  function setRoomHint(text) {
    roomHint.textContent = text;
  }

  function updateHud() {
    countEl.textContent = String(found);
    timeEl.textContent = String(timeLeft).padStart(2, '0');
    errorsEl.textContent = String(errors);
    progressEl.style.width = `${(found / TOTAL) * 100}%`;
  }

  function startGame() {
    if (started || finished) return;
    started = true;
    roomMessage.classList.add('fade');
    setRoomHint('Keep sweeping. Ears hide in the margins.');
    setNote('The official count has begun. Please remain calm and observant.');
    timerId = window.setInterval(() => {
      timeLeft -= 1;
      updateHud();
      if (timeLeft <= 0) finish(false);
    }, 1000);
  }

  function revealNearby(clientX, clientY) {
    const bounds = room.getBoundingClientRect();
    const x = ((clientX - bounds.left) / bounds.width) * 100;
    const y = ((clientY - bounds.top) / bounds.height) * 100;
    room.style.setProperty('--lamp-x', `${x}%`);
    room.style.setProperty('--lamp-y', `${y}%`);
    const lampRadius = Math.max(10, 215 / bounds.width * 100);
    bunnyState.forEach((bunny, index) => {
      if (bunny.found || bunny.revealed) return;
      const distance = Math.hypot((bunny.x - x) * 1.15, bunny.y - y);
      if (distance <= lampRadius) {
        bunny.revealed = true;
        const element = bunnies.children[index];
        element.classList.remove('hidden');
        element.classList.add('revealed');
        element.setAttribute('aria-label', `Dust bunny ${index + 1}, click to count`);
        setNote(`${bunny.name} has been located. The form remains optimistic.`);
      }
    });
  }

  function recordBunny(index, element) {
    if (finished) return;
    startGame();
    const bunny = bunnyState[index];
    if (!bunny || bunny.found) return;
    bunny.found = true;
    bunny.revealed = true;
    found += 1;
    element.classList.remove('revealed');
    element.classList.add('counted');
    element.setAttribute('aria-label', `Dust bunny ${index + 1}, counted`);
    const row = document.querySelector(`#resident-${index}`);
    row.classList.add('found');
    row.querySelector('.mark').textContent = '✓';
    updateHud();
    setRoomHint(found === TOTAL ? 'The room has surrendered its census.' : `${TOTAL - found} resident${TOTAL - found === 1 ? '' : 's'} still uncounted.`);
    setNote(`${bunny.name} recorded. It will receive a certificate in the mail.`);
    if (found === TOTAL) finish(true);
  }

  function falseAlarm() {
    if (finished) return;
    startGame();
    errors += 1;
    timeLeft = Math.max(0, timeLeft - 2);
    updateHud();
    setNote('False alarm. That was a shadow with excellent posture.');
    setRoomHint('Minus two seconds for administrative confusion.');
    if (timeLeft <= 0) finish(false);
  }

  function finish(success) {
    if (finished) return;
    finished = true;
    if (timerId) window.clearInterval(timerId);
    const score = Math.max(0, found * 100 + timeLeft * 12 - errors * 25);
    finalScore.textContent = String(score).padStart(4, '0');
    resultKicker.textContent = success ? 'Inspection complete' : 'Inspection concluded';
    resultTitle.textContent = success ? 'A perfectly adequate census.' : 'The vacuum inspector has arrived.';
    resultCopy.textContent = success
      ? `All ${TOTAL} residents have been located and entered into the municipal record. Nobody knows what happens next.`
      : `${found} of ${TOTAL} residents were recorded before the official vacuum made its rounds. The remaining bunnies deny everything.`;
    resultModal.hidden = false;
    againButton.focus();
  }

  function reset() {
    if (timerId) window.clearInterval(timerId);
    found = 0;
    errors = 0;
    timeLeft = START_TIME;
    started = false;
    finished = false;
    lastNote = -1;
    makeCaseNumber();
    makeResidents();
    makeBunnies();
    makeDust();
    updateHud();
    room.style.setProperty('--lamp-x', '50%');
    room.style.setProperty('--lamp-y', '50%');
    roomMessage.classList.remove('fade');
    setRoomHint('The room is quieter than it looks.');
    setNote('Dust bunnies prefer edges, shadows, and places the broom has given up on.');
    resultModal.hidden = true;
  }

  room.addEventListener('pointermove', (event) => {
    startGame();
    revealNearby(event.clientX, event.clientY);
  });

  room.addEventListener('pointerleave', () => {
    room.style.setProperty('--lamp-x', '50%');
    room.style.setProperty('--lamp-y', '50%');
  });

  room.addEventListener('click', (event) => {
    if (!event.target.closest('.bunny')) falseAlarm();
  });

  room.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') startGame();
  });

  resetButton.addEventListener('click', reset);
  againButton.addEventListener('click', reset);

  reset();
})();
