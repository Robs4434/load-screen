'use strict';

/* ---------- Прогресс загрузки ---------- */
const statusText = document.getElementById('status');
const fileText = document.getElementById('file');
const progress = document.getElementById('progress');
const mapName = document.getElementById('map');
let total = null;
let needed = null;

function updateProgress() {
  if (total > 0 && needed !== null) {
    progress.value = Math.max(0, Math.min(100, (total - needed) / total * 100));
  } else {
    progress.removeAttribute('value');
  }
}

window.SetFilesTotal = count => { total = Number(count); updateProgress(); };
window.SetFilesNeeded = count => { needed = Number(count); updateProgress(); };
window.DownloadingFile = name => { fileText.textContent = name || ''; };
window.SetStatusChanged = status => { if (status) statusText.textContent = status; };

/* ---------- Музыка ---------- */
const music = document.getElementById('music');
const musicToggle = document.getElementById('music-toggle');
const playlist = [
  './assets/music/thank-you-for-your-patience.mp3',
  './assets/music/just-add-water.mp3',
  './assets/music/legal-woes.mp3'
];
let track = Math.floor(Math.random() * playlist.length);
let wantsMusic = true;
let consecutiveErrors = 0;
let playAttempt = 0;
music.volume = 0.22;

function updateMusicButton() {
  musicToggle.textContent = music.paused ? 'Включить музыку' : 'Выключить музыку';
  musicToggle.setAttribute('aria-pressed', String(!music.paused));
}

function playMusic() {
  if (!wantsMusic || music.volume === 0) return;
  const attempt = ++playAttempt;
  if (!music.getAttribute('src')) music.src = playlist[track];
  const playing = music.play();
  if (playing) playing.catch(() => {
    if (attempt === playAttempt) updateMusicButton();
  });
}

function nextTrack() {
  track = (track + 1) % playlist.length;
  music.src = playlist[track];
  playMusic();
}

music.addEventListener('ended', nextTrack);
music.addEventListener('playing', () => { consecutiveErrors = 0; updateMusicButton(); });
music.addEventListener('pause', updateMusicButton);
music.addEventListener('error', () => {
  consecutiveErrors++;
  if (consecutiveErrors < playlist.length && wantsMusic) nextTrack();
  else updateMusicButton();
});
musicToggle.addEventListener('click', () => {
  wantsMusic = music.paused;
  if (!wantsMusic) {
    playAttempt++;
    music.pause();
    return;
  }
  if (music.volume === 0) music.volume = 0.22;
  if (consecutiveErrors >= playlist.length) {
    consecutiveErrors = 0;
    music.load();
  }
  playMusic();
});

window.GameDetails = (_name, _url, map, _max, _steam, _mode, volume) => {
  mapName.textContent = map || '';
  if (volume !== '' && volume != null && Number.isFinite(Number(volume))) {
    music.volume = Math.max(0, Math.min(1, Number(volume))) * 0.35;
    if (music.volume === 0) music.pause();
  }
  playMusic();
};
mapName.textContent = new URLSearchParams(location.search).get('map') || '';
playMusic();

/* ---------- Владельцы сервера из Steam ---------- */
var owners = [
  {
    steam: 'CONNICTOR44',
    fallbackName: 'ℂ⭕ℕℕ𝔼ℂ𝕋⭕ℝ',
    fallbackAvatar: './assets/connector.jpg'
  },
  {
    steam: '76561198818012863',
    fallbackName: 'Joseph Sans',
    fallbackAvatar: './assets/joseph-sans.jpg'
  }
];

var creatorsList = document.getElementById('creators-list');

function renderOwners() {
  if (!creatorsList) return;
  creatorsList.innerHTML = '';
  owners.forEach(function (owner) {
    var li = document.createElement('li');
    var img = document.createElement('img');
    img.width = 64;
    img.height = 64;
    img.alt = '';
    img.src = owner.fallbackAvatar;
    var span = document.createElement('span');
    span.textContent = owner.fallbackName;
    li.appendChild(img);
    li.appendChild(span);
    creatorsList.appendChild(li);
  });
}

function applySteamProfile(index, player) {
  if (!player) return;
  var li = creatorsList.children[index];
  if (!li) return;
  if (player.avatar) {
    var img = li.querySelector('img');
    if (img) img.src = player.avatar;
  }
  if (player.username) {
    var span = li.querySelector('span');
    if (span) span.textContent = player.username;
  }
}

function loadSteamProfile(index) {
  var owner = owners[index];
  if (!owner) return;
  var url = 'https://playerdb.co/api/player/steam/' + encodeURIComponent(owner.steam);
  var controller = null;
  var timeoutId = null;
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    timeoutId = setTimeout(function () { controller.abort(); }, 5000);
  }
  fetch(url, controller ? { signal: controller.signal } : undefined)
    .then(function (response) {
      if (timeoutId) clearTimeout(timeoutId);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (json) {
      var player = json && json.data && json.data.player;
      applySteamProfile(index, player);
    })
    .catch(function () {
      if (timeoutId) clearTimeout(timeoutId);
      /* оставляем локальную заглушку */
    });
}

renderOwners();
owners.forEach(function (_, i) { loadSteamProfile(i); });

/* ---------- Фоны: случайный порядок, зум, растворение ---------- */
var backgrounds = [
  './assets/background-01.png',
  './assets/background-02.png',
  './assets/background-03.png',
  './assets/background-04.png',
  './assets/background-05.png',
  './assets/background-06.png',
  './assets/background-07.png',
  './assets/background-08.png'
];

var bgA = document.getElementById('background-a');
var bgB = document.getElementById('background-b');
var current = bgA;
var incoming = bgB;
var bgPool = [];
var bgPoolIdx = 0;
var BG_INTERVAL = 14000;
var BG_FADE = 1200;
var BG_ZOOM = 14000;
var BG_ZOOM_SCALE = 1.1;
var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function shuffle(array) {
  var a = array.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function buildPool() {
  var pool = shuffle(backgrounds.slice());
  // Первая картинка уже показана через HTML. Не дублируем её сразу.
  if (pool.length > 1 && pool[0] === backgrounds[0]) {
    var tmp = pool[0]; pool[0] = pool[1]; pool[1] = tmp;
  }
  return pool;
}

bgPool = buildPool();
bgPoolIdx = 0;

function pickNext() {
  if (bgPoolIdx >= bgPool.length) {
    bgPool = buildPool();
    bgPoolIdx = 0;
  }
  return bgPool[bgPoolIdx++];
}

function startZoom(el) {
  el.style.transition = 'none';
  el.style.transform = 'scale(1)';
  void el.offsetWidth;
  el.style.transition = 'transform ' + BG_ZOOM + 'ms linear';
  el.style.transform = 'scale(' + BG_ZOOM_SCALE + ')';
}

function crossfadeTo(src) {
  if (reducedMotion) {
    current.src = src;
    return;
  }
  // Входящий слой: сброс -> плавный вход с зумом
  incoming.src = src;
  incoming.style.transition = 'none';
  incoming.style.transform = 'scale(1)';
  incoming.style.opacity = '0';
  void incoming.offsetWidth;
  incoming.style.transition =
    'opacity ' + BG_FADE + 'ms ease, transform ' + BG_ZOOM + 'ms linear';
  incoming.style.opacity = '1';
  incoming.style.transform = 'scale(' + BG_ZOOM_SCALE + ')';

  // Уходящий слой: только растворение, зум замораживается
  current.style.transition = 'opacity ' + BG_FADE + 'ms ease';
  current.style.opacity = '0';

  // Через время растворения меняем роли слоёв
  setTimeout(function () {
    var tmp = current;
    current = incoming;
    incoming = tmp;
  }, BG_FADE + 100);
}

// Первый фон уже в background-a (src задан в HTML). Запускаем зум.
startZoom(current);

function advance() {
  crossfadeTo(pickNext());
  setTimeout(advance, BG_INTERVAL);
}
setTimeout(advance, BG_INTERVAL);

/* ---------- Подсказки ---------- */
const tips = [
  'Нажми F4, чтобы открыть меню персонажей и классов.',
  'Медик может поднять товарища дефибриллятором.',
  'Разведчик помогает команде увидеть преследующего аниматроника.'
];
let tipIndex = 0;
setInterval(() => {
  tipIndex = (tipIndex + 1) % tips.length;
  document.getElementById('tip').textContent = tips[tipIndex];
}, 9500);
