/* =====================================================
   777 LUCKY SLOT – slot.js  (v2)
   250 kredi başlangıç · şifre sistemi · copyright
   ===================================================== */
"use strict";

// ──────────────────────────────────────────────────
// SEMBOLLER & AĞIRLIKLAR
// ──────────────────────────────────────────────────
const SYMBOLS = [
  { emoji: "7️⃣",  name: "seven",      weight: 2  },
  { emoji: "🔔",  name: "bell",       weight: 4  },
  { emoji: "🍉",  name: "watermelon", weight: 5  },
  { emoji: "🍇",  name: "grapes",     weight: 6  },
  { emoji: "🍊",  name: "orange",     weight: 7  },
  { emoji: "🍋",  name: "lemon",      weight: 8  },
  { emoji: "🍒",  name: "cherry",     weight: 9  },
  { emoji: "⭐",  name: "star",       weight: 6  },
];

const SYMBOL_POOL = [];
SYMBOLS.forEach(s => { for (let i = 0; i < s.weight; i++) SYMBOL_POOL.push(s); });

// ──────────────────────────────────────────────────
// ÖDEME TABLOSU
// ──────────────────────────────────────────────────
const PAYS_3 = {
  seven: 100, bell: 50, watermelon: 30, grapes: 25,
  orange: 20, lemon: 15, cherry: 10, star: 8,
};

function calcPartialPay(results) {
  if (results[0].name === "cherry" && results[1].name === "cherry") return 3;
  if (results.some(r => r.name === "seven")) return 2;
  return 0;
}

// ──────────────────────────────────────────────────
// OYUN DURUMU
// ──────────────────────────────────────────────────
const CORRECT_PASSWORD = "7777";
let credits  = 250;          // ← 250 ile başla
let bet      = 10;
let spinning = false;
let jackpot  = 2500;
const BET_OPTIONS = [5, 10, 25, 50, 100];
let betIndex = 1;

// ──────────────────────────────────────────────────
// DOM REFERANSLARI
// ──────────────────────────────────────────────────
const creditDisplay  = document.getElementById("creditDisplay");
const betDisplay     = document.getElementById("betDisplay");
const winDisplay     = document.getElementById("winDisplay");
const jackpotDisplay = document.getElementById("jackpotDisplay");
const spinBtn        = document.getElementById("spinBtn");
const betUpBtn       = document.getElementById("betUp");
const betDownBtn     = document.getElementById("betDown");
const maxBetBtn      = document.getElementById("maxBet");
const addCreditBtn   = document.getElementById("addCredit");
const winOverlay     = document.getElementById("winOverlay");
const winTitle       = document.getElementById("winTitle");
const winAmount      = document.getElementById("winAmount");
const winCoins       = document.getElementById("winCoins");

// Şifre modal
const pwdModal  = document.getElementById("pwdModal");
const pwdError  = document.getElementById("pwdError");
const pwdDots   = [0,1,2,3].map(i => document.getElementById("dot" + i));
const pwdClear  = document.getElementById("pwdClear");
const pwdCancel = document.getElementById("pwdCancel");

const strips = [
  document.getElementById("strip1"),
  document.getElementById("strip2"),
  document.getElementById("strip3"),
];
const reelContainers = [
  document.getElementById("reel1"),
  document.getElementById("reel2"),
  document.getElementById("reel3"),
];

// ──────────────────────────────────────────────────
// ŞİFRE MODAL MANTIĞI
// ──────────────────────────────────────────────────
let pwdInput = "";

function openPwdModal() {
  pwdInput = "";
  updatePwdDots();
  pwdError.textContent = "";
  pwdError.classList.remove("shake");
  pwdModal.classList.add("open");
}

function closePwdModal() {
  pwdModal.classList.remove("open");
  pwdInput = "";
  updatePwdDots();
}

function updatePwdDots() {
  pwdDots.forEach((dot, i) => {
    dot.classList.toggle("filled", i < pwdInput.length);
  });
}

function pwdPressNum(n) {
  if (pwdInput.length >= 4) return;
  SFX.button();
  pwdInput += n;
  updatePwdDots();
  if (pwdInput.length === 4) {
    checkPassword();
  }
}

function pwdBackspace() {
  SFX.button();
  pwdInput = pwdInput.slice(0, -1);
  updatePwdDots();
  pwdError.textContent = "";
}

function checkPassword() {
  if (pwdInput === CORRECT_PASSWORD) {
    SFX.coin();
    closePwdModal();
    credits += 500;
    updateDisplays();
    spawnCoins(6);
  } else {
    SFX.lose();
    pwdInput = "";
    updatePwdDots();
    pwdError.textContent = "❌ Yanlış şifre! Tekrar deneyin.";
    pwdError.classList.remove("shake");
    void pwdError.offsetWidth; // reflow
    pwdError.classList.add("shake");
    // Titret dots
    pwdDots.forEach(d => {
      d.style.borderColor = "#ff4444";
      d.style.background = "rgba(255,68,68,.3)";
    });
    setTimeout(() => {
      pwdDots.forEach(d => {
        d.style.borderColor = "";
        d.style.background = "";
      });
    }, 800);
  }
}

// Numpad butonları
document.querySelectorAll(".numpad-btn[data-n]").forEach(btn => {
  btn.addEventListener("click", () => pwdPressNum(btn.dataset.n));
  btn.addEventListener("touchend", e => { e.preventDefault(); pwdPressNum(btn.dataset.n); });
});
pwdClear.addEventListener("click",  pwdBackspace);
pwdCancel.addEventListener("click", () => { SFX.button(); closePwdModal(); });

// ──────────────────────────────────────────────────
// WEB AUDIO ENGINE
// ──────────────────────────────────────────────────
let audioCtx = null;
function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playTone(freq, type, vol, duration, delay = 0) {
  try {
    const ctx  = getCtx();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.05);
  } catch(e) {}
}

function playNoise(vol, duration, delay = 0) {
  try {
    const ctx    = getCtx();
    const bufLen = ctx.sampleRate * duration;
    const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data   = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    const src  = ctx.createBufferSource(); src.buffer = buf;
    const gain = ctx.createGain(); src.connect(gain); gain.connect(ctx.destination);
    gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    src.start(ctx.currentTime + delay); src.stop(ctx.currentTime + delay + duration + 0.05);
  } catch(e) {}
}

const SFX = {
  spin()  { for (let i=0;i<12;i++) playTone(80+i*12,"sawtooth",.12,.08,i*.06); playNoise(.05,.7,0); },
  click() { playTone(600,"square",.15,.05); },
  reelStop(ri) { playTone(200+ri*80,"triangle",.3,.12,0); playNoise(.08,.06,.02); },
  smallWin() { [523,659,784,1047].forEach((f,i)=>playTone(f,"sine",.25,.2,i*.12)); },
  bigWin()   { [523,659,784,1047,1319,1568].forEach((f,i)=>{playTone(f,"sine",.3,.3,i*.1);playTone(f*2,"triangle",.1,.2,i*.1+.05);}); },
  jackpot()  {
    [523,784,1047,784,1047,1319,1047,1568].forEach((f,i)=>{playTone(f,"sine",.4,.35,i*.13);playTone(f/2,"triangle",.15,.3,i*.13);});
    for(let i=0;i<16;i++) playTone(2093+Math.random()*300,"sine",.12,.4,i*.08+.3);
  },
  coin()   { playTone(1000,"sine",.2,.08); playTone(1400,"sine",.15,.06,.04); playTone(1200,"triangle",.1,.08,.08); },
  lose()   { playTone(200,"sawtooth",.2,.15); playTone(150,"sawtooth",.18,.2,.15); playTone(100,"sawtooth",.15,.3,.3); },
  button() { playTone(440,"square",.1,.04); },
};

// ──────────────────────────────────────────────────
// MAKARALAR
// ──────────────────────────────────────────────────
const SYMBOL_H_BASE = 66;
function getSymbolH() {
  return reelContainers[0] ? reelContainers[0].offsetHeight / 3 : SYMBOL_H_BASE;
}

function buildStrip(stripEl) {
  stripEl.innerHTML = "";
  const count = SYMBOL_POOL.length * 8;
  for (let i = 0; i < count; i++) {
    const sym = SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)];
    const div = document.createElement("div");
    div.className = "reel-symbol";
    div.textContent = sym.emoji;
    div.dataset.name = sym.name;
    stripEl.appendChild(div);
  }
}
strips.forEach(s => buildStrip(s));

function getReelWindowH() {
  return reelContainers[0] ? reelContainers[0].offsetHeight : 200;
}

function initReelPositions() {
  const symbolH  = getSymbolH();
  const windowH  = getReelWindowH();
  strips.forEach(strip => {
    const midIndex = Math.floor(strip.children.length / 2);
    const offset   = -(midIndex * symbolH) + (windowH / 2) - (symbolH / 2);
    strip.style.transition = "none";
    strip.style.transform  = `translateY(${offset}px)`;
  });
}
setTimeout(initReelPositions, 50);

function getTranslateY(el) {
  const m = new WebKitCSSMatrix(window.getComputedStyle(el).transform);
  return m.m42;
}

// ──────────────────────────────────────────────────
// DISPLAY GÜNCELLE
// ──────────────────────────────────────────────────
function updateDisplays() {
  creditDisplay.textContent  = credits.toLocaleString();
  betDisplay.textContent     = bet;
  jackpotDisplay.textContent = jackpot.toLocaleString();
}
updateDisplays();

// ──────────────────────────────────────────────────
// SPIN MANTIĞI
// ──────────────────────────────────────────────────
function spin() {
  if (spinning) return;
  if (credits < bet) {
    // Kredi yok – uyar ve zaten sıfırsa flash
    SFX.lose();
    creditDisplay.classList.remove("no-credit-flash");
    void creditDisplay.offsetWidth;
    creditDisplay.classList.add("no-credit-flash");
    return;
  }
  getCtx();
  spinning = true;
  credits -= bet;
  winDisplay.textContent = "0";
  winDisplay.classList.remove("win-val");
  updateDisplays();
  spinBtn.disabled = true;
  spinBtn.classList.add("spinning");
  SFX.spin();

  const finalSymbols  = [0,1,2].map(() => SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)]);
  const spinDurations = [1400, 1900, 2400];
  const promises      = strips.map((strip, i) => spinReel(strip, finalSymbols[i], spinDurations[i], i));

  Promise.all(promises).then(() => {
    spinning = false;
    spinBtn.disabled = false;
    spinBtn.classList.remove("spinning");
    processResult(finalSymbols);
  });
}

function spinReel(strip, targetSymbol, duration, reelIndex) {
  return new Promise(resolve => {
    const startY    = getTranslateY(strip);
    const startTime = performance.now();
    const windowH   = getReelWindowH();
    const symbolH   = getSymbolH();

    // Hedef sembol bul (2. yarıda)
    let targetIndex = -1;
    const half = Math.floor(strip.children.length / 2);
    for (let i = half; i < strip.children.length; i++) {
      if (strip.children[i].dataset.name === targetSymbol.name) { targetIndex = i; break; }
    }
    if (targetIndex === -1) {
      for (let i = 0; i < strip.children.length; i++) {
        if (strip.children[i].dataset.name === targetSymbol.name) { targetIndex = i; break; }
      }
    }

    const targetY     = -(targetIndex * symbolH) + (windowH / 2) - (symbolH / 2);
    const fullStripH  = strip.children.length * symbolH;
    const finalDist   = targetY - startY - 3 * fullStripH;

    function easeOut(t)    { return 1 - Math.pow(1 - t, 3); }
    function easeInOut(t)  { return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2; }

    strip.classList.add("spinning-blur");
    let stopped = false;

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      let currentY;
      if (t < 0.7) {
        currentY = startY + finalDist * easeInOut(t / 0.7 * 0.7);
      } else {
        const midY = startY + finalDist * easeInOut(0.7);
        currentY   = midY + (targetY - midY) * easeOut((t - 0.7) / 0.3);
      }
      strip.style.transition = "none";
      strip.style.transform  = `translateY(${currentY}px)`;
      if (t < 1) {
        requestAnimationFrame(frame);
      } else if (!stopped) {
        stopped = true;
        strip.classList.remove("spinning-blur");
        strip.style.transform = `translateY(${targetY}px)`;
        SFX.reelStop(reelIndex);
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });
}

// ──────────────────────────────────────────────────
// SONUÇ İŞLEME
// ──────────────────────────────────────────────────
function processResult(finalSymbols) {
  const names = finalSymbols.map(s => s.name);
  let win = 0, winType = "";

  if (names[0] === names[1] && names[1] === names[2]) {
    win = bet * PAYS_3[names[0]];
    winType = names[0] === "seven" ? "jackpot" : (PAYS_3[names[0]] >= 30 ? "big" : "small");
  } else {
    const partial = calcPartialPay(finalSymbols);
    if (partial > 0) { win = bet * partial; winType = "partial"; }
  }

  jackpot += Math.floor(bet * 0.02);
  if (winType === "jackpot") { win += jackpot; jackpot = Math.floor(bet * 100); }

  credits += win;
  updateDisplays();

  if (win > 0) {
    winDisplay.textContent = "+" + win;
    winDisplay.classList.add("win-val");
    highlightWinning(finalSymbols);
    if      (winType === "jackpot") { SFX.jackpot();  showWin("🎰 JACKPOT! 🎰",  "+" + win.toLocaleString(), "💰💰💰💰💰💰💰💰"); spawnCoins(20); }
    else if (winType === "big")     { SFX.bigWin();   showWin("🎉 BÜYÜK KAZANÇ!", "+" + win.toLocaleString(), "🪙🪙🪙🪙🪙🪙"); spawnCoins(12); }
    else if (winType === "small")   { SFX.smallWin(); showWin("✨ KAZANDIN!",      "+" + win,                  "🪙🪙🪙"); spawnCoins(5); }
    else                            { SFX.coin(); }
  } else {
    SFX.lose();
  }
}

function highlightWinning(finalSymbols) {
  const names   = finalSymbols.map(s => s.name);
  const allSame = names[0] === names[1] && names[1] === names[2];
  strips.forEach((strip, i) => {
    const windowH = getReelWindowH();
    const symbolH = getSymbolH();
    const y       = getTranslateY(strip);
    const centerTop = -y + (windowH / 2) - (symbolH / 2);
    const idx = Math.round(centerTop / symbolH);
    const clamped = Math.max(0, Math.min(idx, strip.children.length - 1));
    const el  = strip.children[clamped];
    if (el && (allSame || (names[0] === "cherry" && names[1] === "cherry" && i < 2))) {
      el.classList.add("winner");
      setTimeout(() => el.classList.remove("winner"), 2500);
    }
  });
}

// ──────────────────────────────────────────────────
// KAZANÇ OVERLAY
// ──────────────────────────────────────────────────
function showWin(title, amount, coins) {
  winTitle.textContent  = title;
  winAmount.textContent = amount;
  winCoins.textContent  = coins;
  winOverlay.classList.add("active");
  setTimeout(() => winOverlay.classList.remove("active"), 3500);
}
winOverlay.addEventListener("click", () => winOverlay.classList.remove("active"));

// ──────────────────────────────────────────────────
// JETON ANİMASYONU
// ──────────────────────────────────────────────────
function spawnCoins(count) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const coin = document.createElement("div");
      coin.className = "flying-coin";
      coin.textContent = "🪙";
      const tx = (Math.random() - .5) * 300;
      const ty = Math.random() * 400 + 100;
      coin.style.cssText = `left:${40+Math.random()*20}%;top:${40+Math.random()*20}%;--tx:${tx}px;--ty:${ty}px;`;
      document.body.appendChild(coin);
      setTimeout(() => coin.remove(), 1000);
    }, i * 60);
  }
}

// ──────────────────────────────────────────────────
// BUTON OLAYLARI
// ──────────────────────────────────────────────────
spinBtn.addEventListener("click", () => { getCtx(); spin(); });

betUpBtn.addEventListener("click", () => {
  SFX.button();
  if (betIndex < BET_OPTIONS.length - 1) betIndex++;
  bet = BET_OPTIONS[betIndex];
  updateDisplays();
});
betDownBtn.addEventListener("click", () => {
  SFX.button();
  if (betIndex > 0) betIndex--;
  bet = BET_OPTIONS[betIndex];
  updateDisplays();
});
maxBetBtn.addEventListener("click", () => {
  SFX.button();
  betIndex = BET_OPTIONS.length - 1;
  bet = BET_OPTIONS[betIndex];
  updateDisplays();
});

// KREDİ EKLE → her zaman şifre sor
addCreditBtn.addEventListener("click", () => {
  getCtx();
  SFX.button();
  openPwdModal();
});

// Pay table – artık inline, JS olaysı gerekmez


// Klavye
document.addEventListener("keydown", e => {
  if (e.code === "Space" && !spinning) { e.preventDefault(); spin(); }
  if (e.code === "ArrowUp")   betUpBtn.click();
  if (e.code === "ArrowDown") betDownBtn.click();
  // Şifre modal açıkken rakam tuşları
  if (pwdModal.classList.contains("open")) {
    if (e.key >= "0" && e.key <= "9") pwdPressNum(e.key);
    if (e.key === "Backspace") pwdBackspace();
    if (e.key === "Escape")    closePwdModal();
  }
});

// ──────────────────────────────────────────────────
// PROGRESİF JACKPOT TICKER
// ──────────────────────────────────────────────────
setInterval(() => {
  jackpot++;
  jackpotDisplay.textContent = jackpot.toLocaleString();
}, 800);

// ──────────────────────────────────────────────────
// RESIZE
// ──────────────────────────────────────────────────
window.addEventListener("resize", () => {
  strips.forEach(s => buildStrip(s));
  setTimeout(initReelPositions, 30);
});
