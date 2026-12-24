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

/* ---------- Общий рендер карточек Steam ---------- */
function createSteamItem(fallbackAvatar, fallbackName) {
  var li = document.createElement('li');
  var img = document.createElement('img');
  img.width = 64;
  img.height = 64;
  img.alt = '';
  img.src = fallbackAvatar;
  var span = document.createElement('span');
  span.textContent = fallbackName;
  li.appendChild(img);
  li.appendChild(span);
  return li;
}

function applySteamProfile(container, index, player) {
  if (!player) return;
  var li = container.children[index];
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

function loadSteamProfile(container, steamId) {
  var url = 'https://playerdb.co/api/player/steam/' + encodeURIComponent(steamId);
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
      if (player) applySteamProfile(container, Array.prototype.indexOf.call(container.children, container.querySelector('li[data-steam="' + steamId + '"]')), player);
    })
    .catch(function () {
      if (timeoutId) clearTimeout(timeoutId);
    });
}

/* ---------- Создатели проекта ---------- */
var owners = [
  { steam: 'CONNICTOR44', fallbackName: 'ℂ⭕ℕℕ𝔼ℂ𝕋⭕ℝ', fallbackAvatar: './assets/connector.jpg' },
  { steam: '76561198818012863', fallbackName: 'Joseph Sans', fallbackAvatar: './assets/joseph-sans.jpg' }
];

var creatorsList = document.getElementById('creators-list');

function renderOwners() {
  if (!creatorsList) return;
  creatorsList.innerHTML = '';
  owners.forEach(function (owner) {
    var li = createSteamItem(owner.fallbackAvatar, owner.fallbackName);
    li.dataset.steam = owner.steam;
    creatorsList.appendChild(li);
  });
  owners.forEach(function (owner) {
    loadSteamProfile(creatorsList, owner.steam);
  });
}

/* ---------- Наша команда ---------- */
var teamMembers = [
  { steam: '76561199127820127', fallbackName: 'Участник 1', fallbackAvatar: './assets/team-01.jpg' },
  { steam: '76561199698819913', fallbackName: 'Участник 2', fallbackAvatar: './assets/team-02.jpg' },
  { steam: '76561199629864965', fallbackName: 'Участник 3', fallbackAvatar: './assets/team-03.jpg' },
  { steam: '76561199020147973', fallbackName: 'Участник 4', fallbackAvatar: './assets/team-04.jpg' },
  { steam: '76561199795101456', fallbackName: 'Участник 5', fallbackAvatar: './assets/team-05.jpg' },
  { steam: '76561198742435753', fallbackName: 'Участник 6', fallbackAvatar: './assets/team-06.jpg' },
  { steam: 'PageNotFoundERROR404', fallbackName: 'PageNotFoundERROR404', fallbackAvatar: './assets/team-07.jpg' }
];

var teamList = document.getElementById('team-list');

function renderTeam() {
  if (!teamList) return;
  teamList.innerHTML = '';
  teamMembers.forEach(function (member) {
    var li = createSteamItem(member.fallbackAvatar, member.fallbackName);
    li.dataset.steam = member.steam;
    teamList.appendChild(li);
  });
  teamMembers.forEach(function (member) {
    loadSteamProfile(teamList, member.steam);
  });
}

renderOwners();
renderTeam();

/* ---------- Фоны: случайный первый, ускоренный зум, плавное растворение ---------- */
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

var BG_INTERVAL = 12000;   // время между сменами
var BG_FADE = 2000;        // длительность растворения
var BG_ZOOM = 8000;        // длительность приближения
var BG_ZOOM_SCALE = 1.12;  // конечный масштаб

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
  return shuffle(backgrounds.slice());
}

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

  // Входящий слой
  incoming.src = src;
  incoming.style.transition = 'none';
  incoming.style.transform = 'scale(1)';
  incoming.style.opacity = '0';
  void incoming.offsetWidth;
  incoming.style.transition =
    'opacity ' + BG_FADE + 'ms ease-in-out, transform ' + BG_ZOOM + 'ms linear';
  incoming.style.opacity = '1';
  incoming.style.transform = 'scale(' + BG_ZOOM_SCALE + ')';

  // Уходящий слой
  current.style.transition = 'opacity ' + BG_FADE + 'ms ease-in-out';
  current.style.opacity = '0';

  setTimeout(function () {
    var tmp = current;
    current = incoming;
    incoming = tmp;
  }, BG_FADE + 150);
}

// Первый фон — случайный
bgPool = buildPool();
bgPoolIdx = 1;
current.src = bgPool[0];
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
