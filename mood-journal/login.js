/*  Mood-Journal  –  Login / Profile page logic
    expects the DOM elements defined in login.html
    and the helper sha256(str) from pin.js
*/
(() => {

  /* ───────────────── constants ───────────────── */
  const LS_USERS = 'mj_users';           // profile list key

  /* ───────────────── dom refs ────────────────── */
  const sel       = document.getElementById('userSelect');
  const enterBtn  = document.getElementById('enterBtn');
  const createBtn = document.getElementById('createBtn');
  const nameInp   = document.getElementById('newName');
  const emoInp    = document.getElementById('newEmoji');
  const pinInp    = document.getElementById('newPin');

  /* pin modal */
  const pinDlg   = document.getElementById('pinModal');
  const pinField = document.getElementById('pinInput');
  const pinMsg   = document.getElementById('pinMsg');

  /* ───────────────── state ───────────────────── */
  let users = JSON.parse(localStorage.getItem(LS_USERS) || '[]');

  /* ───────────────── helpers ─────────────────── */
  function saveUsers() {
    localStorage.setItem(LS_USERS, JSON.stringify(users));
  }

  function renderOptions() {
    sel.length = 1;                      // keep placeholder only
    users.forEach(u => {
      const lock = u.pinHash ? ' 🔒' : '';
      sel.add(new Option(`${u.emoji} ${u.name}${lock}`, u.name));
    });
  }

  /* ───────────────── initial render ───────────── */
  renderOptions();

  /* ───────────────── auto-fill on select ──────── */
  sel.onchange = () => {
    const u = users.find(x => x.name === sel.value);
    if (!u) return;                      // placeholder chosen
    nameInp.value = u.name;
    emoInp.value  = u.emoji;
    pinInp.value  = '';                  // blank → set / change PIN
  };

  /* ───────────────── enter existing profile ───── */
  enterBtn.onclick = async () => {
    const name = sel.value;
    if (!name) return alert('Select a profile first');

    const u = users.find(x => x.name === name);
    if (!u)  return alert('Profile not found');

    /* profile is locked → ask for PIN */
    if (u.pinHash) {
      pinField.value = '';
      pinMsg.textContent = '';
      pinDlg.showModal();
      pinField.focus();

      pinDlg.addEventListener('close', async () => {
        if (pinDlg.returnValue !== 'ok') return;          // cancelled

        const enteredHash = await sha256(pinField.value);
        if (enteredHash !== u.pinHash) {
          pinMsg.textContent = 'Wrong PIN – try again';
          pinDlg.showModal();                             // reopen
        } else {
          localStorage.setItem('mj_activeUser', name);
          location.href = 'index.html';
        }
      }, { once: true });

    } else {  // no PIN
      localStorage.setItem('mj_activeUser', name);
      location.href = 'index.html';
    }
  };

  /* ───────────────── create / update profile ──── */
  createBtn.onclick = async () => {
    const name  = nameInp.value.trim();
    const emoji = emoInp.value.trim() || '🙂';
    const pin   = pinInp.value.trim();        // blank  ⇒  no lock

    if (!name) { alert('Enter a name'); return; }

    let u = users.find(x => x.name === name);
    if (!u) {                                 // new profile
      u = { name, emoji };
      users.push(u);
    }
    u.emoji   = emoji;
    u.pinHash = pin ? await sha256(pin) : undefined;

    saveUsers();
    renderOptions();
    sel.value = name;                         // auto-select
    nameInp.value = emoInp.value = pinInp.value = '';
  };

})();
