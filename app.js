'use strict';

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

const background = document.getElementById('background-a');
const incoming = document.getElementById('background-b');
let backgroundIndex = 0;
function advanceBackground() {
  backgroundIndex = (backgroundIndex + 1) % 4;
  incoming.onload = () => {
    incoming.classList.add('visible');
    setTimeout(() => {
      background.src = incoming.src;
      incoming.classList.remove('visible');
      setTimeout(advanceBackground, 14000);
    }, 1250);
  };
  incoming.onerror = () => setTimeout(advanceBackground, 14000);
  incoming.src = './assets/background-0' + (backgroundIndex + 1) + '.png';
}
setTimeout(advanceBackground, 14000);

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
