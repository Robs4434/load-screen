'use strict';

/* ---------- Прогресс загрузки ---------- */
var statusText = document.getElementById('status');
var fileText = document.getElementById('file');
var progress = document.getElementById('progress');
var mapName = document.getElementById('map');
var total = null;
var needed = null;

function updateProgress() {
  if (total > 0 && needed !== null) {
    progress.value = Math.max(0, Math.min(100, (total - needed) / total * 100));
  } else {
    progress.removeAttribute('value');
  }
}

window.SetFilesTotal = function (count) { total = Number(count); updateProgress(); };
window.SetFilesNeeded = function (count) { needed = Number(count); updateProgress(); };
window.DownloadingFile = function (name) { fileText.textContent = name || ''; };
window.SetStatusChanged = function (status) { if (status) statusText.textContent = status; };

/* ---------- Музыка ---------- */
var music = document.getElementById('music');
var musicToggle = document.getElementById('music-toggle');
var playlist = [
  './assets/music/thank-you-for-your-patience.mp3',
  './assets/music/just-add-water.mp3',
  './assets/music/legal-woes.mp3'
];
var track = Math.floor(Math.random() * playlist.length);
var wantsMusic = true;
var consecutiveErrors = 0;
var playAttempt = 0;
music.volume = 0.22;

function updateMusicButton() {
  musicToggle.textContent = music.paused ? 'Включить музыку' : 'Выключить музыку';
  musicToggle.setAttribute('aria-pressed', String(!music.paused));
}

function playMusic() {
  if (!wantsMusic || music.volume === 0) return;
  var attempt = ++playAttempt;
  if (!music.getAttribute('src')) music.src = playlist[track];
  var playing = music.play();
  if (playing && typeof playing.catch === 'function') {
    playing.catch(function () {
      if (attempt === playAttempt) updateMusicButton();
    });
  }
}

function nextTrack() {
  track = (track + 1) % playlist.length;
  music.src = playlist[track];
  playMusic();
}

music.addEventListener('ended', nextTrack);
music.addEventListener('playing', function () { consecutiveErrors = 0; updateMusicButton(); });
music.addEventListener('pause', updateMusicButton);
music.addEventListener('error', function () {
  consecutiveErrors++;
  if (consecutiveErrors < playlist.length && wantsMusic) nextTrack();
  else updateMusicButton();
});
musicToggle.addEventListener('click', function () {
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

window.GameDetails = function (_name, _url, map, _max, _steam, _mode, volume) {
  mapName.textContent = map || '';
  if (volume !== '' && volume != null && Number.isFinite(Number(volume))) {
    music.volume = Math.max(0, Math.min(1, Number(volume))) * 0.35;
    if (music.volume === 0) music.pause();
  }
  playMusic();
};
mapName.textContent = new URLSearchParams(location.search).get('map') || '';
playMusic();

/* ---------- Steam-карточки ---------- */
var EMPTY_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">' +
    '<rect width="64" height="64" fill="#181818"/>' +
    '<circle cx="32" cy="24" r="11" fill="#333"/>' +
    '<path d="M12 56c3-11 11-16 20-16s17 5 20 16" fill="#333"/>' +
    '</svg>'
  );

function createSteamItem(fallbackAvatar, fallbackName) {
  var li = document.createElement('li');
  var img = document.createElement('img');
  img.width = 64;
  img.height = 64;
  img.alt = '';
  img.src = fallbackAvatar || EMPTY_AVATAR;
  img.onerror = function () {
    img.onerror = null;
    img.src = EMPTY_AVATAR;
  };
  var span = document.createElement('span');
  span.textContent = fallbackName || '';
  li.appendChild(img);
  li.appendChild(span);
  return li;
}

function applySteamProfile(listElement, index, profile) {
  if (!profile || !listElement) return;
  var li = listElement.children[index];
  if (!li) return;
  if (profile.avatar) {
    var img = li.querySelector('img');
    if (img) {
      img.onerror = function () { img.onerror = null; img.src = EMPTY_AVATAR; };
      img.src = profile.avatar;
    }
  }
  if (profile.name) {
    var span = li.querySelector('span');
    if (span) span.textContent = profile.name;
  }
}

function extractTag(text, tag) {
  var re = new RegExp(
    '<' + tag + '>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</' + tag + '>',
    'i'
  );
  var m = text.match(re);
  if (!m) return null;
  return m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim();
}

function parseSteamXml(text) {
  if (!text) return null;
  var name = extractTag(text, 'steamID');
  var avatar = extractTag(text, 'avatarFull');
  if (!name && !avatar) return null;
  return { name: name, avatar: avatar };
}

function fetchSteamProfile(steamPath, callback) {
  var steamUrl = 'https://steamcommunity.com/' + steamPath + '?xml=1';
  var enc = encodeURIComponent(steamUrl);

  var proxies = [
    { url: 'https://api.codetabs.com/v1/proxy?quest=' + enc, json: false },
    { url: 'https://api.allorigins.win/raw?url=' + enc, json: false },
    { url: 'https://api.allorigins.win/get?url=' + enc, json: true },
    { url: 'https://corsproxy.io/?url=' + enc, json: false },
    { url: 'https://thingproxy.freeboard.io/fetch/' + steamUrl, json: false }
  ];

  var proxyIndex = 0;

  function tryNext() {
    if (proxyIndex >= proxies.length) return;

    var proxy = proxies[proxyIndex++];
    var xhr = new XMLHttpRequest();
    var done = false;

    var timer = setTimeout(function () {
      if (!done) {
        done = true;
        try { xhr.abort(); } catch (e) {}
        tryNext();
      }
    }, 5000);

    xhr.open('GET', proxy.url, true);

    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || done) return;
      done = true;
      clearTimeout(timer);

      if (xhr.status >= 200 && xhr.status < 300) {
        var text = xhr.responseText || '';

        if (proxy.json) {
          try {
            var json = JSON.parse(text);
            text = json && json.contents ? json.contents : '';
          } catch (e) {
            text = '';
          }
        }

        var profile = parseSteamXml(text);
        if (profile && (profile.name || profile.avatar)) {
          callback(profile);
          return;
        }
      }

      tryNext();
    };

    xhr.onerror = function () {
      if (!done) {
        done = true;
        clearTimeout(timer);
        tryNext();
      }
    };

    xhr.ontimeout = function () {
      if (!done) {
        done = true;
        clearTimeout(timer);
        tryNext();
      }
    };

    xhr.send();
  }

  tryNext();
}

function ensureList(id, sectionSelector) {
  var list = document.getElementById(id);
  if (list) return list;
  var section = document.querySelector(sectionSelector);
  if (!section) return null;
  list = document.createElement('ul');
  list.id = id;
  section.appendChild(list);
  return list;
}

/* ---------- Создатели проекта ---------- */
var owners = [
  {
    steamPath: 'id/CONNICTOR44',
    fallbackName: 'ℂ⭕ℕℕ𝔼ℂ𝕋⭕ℝ',
    fallbackAvatar: './assets/connector.jpg'
  },
  {
    steamPath: 'profiles/76561198818012863',
    fallbackName: 'Joseph Sans',
    fallbackAvatar: './assets/joseph-sans.jpg'
  }
];

/* ---------- Наша команда ---------- */
var teamMembers = [
  { steamPath: 'profiles/76561199127820127', fallbackName: 'Участник 1' },
  { steamPath: 'profiles/76561199698819913', fallbackName: 'Участник 2' },
  { steamPath: 'profiles/76561199629864965', fallbackName: 'Участник 3' },
  { steamPath: 'profiles/76561199020147973', fallbackName: 'Участник 4' },
  { steamPath: 'profiles/76561199795101456', fallbackName: 'Участник 5' },
  { steamPath: 'profiles/76561198742435753', fallbackName: 'Участник 6' },
  { steamPath: 'id/PageNotFoundERROR404', fallbackName: 'PageNotFoundERROR404' }
];

function renderList(listElement, items) {
  if (!listElement) return;
  listElement.innerHTML = '';

  items.forEach(function (item) {
    listElement.appendChild(createSteamItem(item.fallbackAvatar || EMPTY_AVATAR, item.fallbackName));
  });

  items.forEach(function (item, index) {
    fetchSteamProfile(item.steamPath, function (profile) {
      applySteamProfile(listElement, index, profile);
    });
  });
}

try {
  var creatorsList = ensureList('creators-list', '.creators[aria-labelledby="creators-title"]');
  var teamList = ensureList('team-list', '.creators.team');
  renderList(creatorsList, owners);
  renderList(teamList, teamMembers);
} catch (e) {
  // Карточки не должны ломать запуск фона
}

/* ---------- Фоны ---------- */
var backgroundCandidates = [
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

/* Дольше держим, сильнее приближаем */
var BG_INTERVAL = 28000;   // полная смена раз в 28 секунд
var BG_FADE = 3200;        // плавное растворение 3.2 секунды
var BG_ZOOM = 20000;       // приближение идёт 20 секунд
var BG_ZOOM_SCALE = 1.65;  // и доходит до масштаба 1.65

var bgPool = [];
var bgPoolIdx = 0;
var validBackgrounds = backgroundCandidates.slice();
var lastBg = null;
var bgTimer = null;

function shuffle(array) {
  var a = array.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function preloadImage(src) {
  return new Promise(function (resolve) {
    var done = false;
    var img = new Image();
    var timer = setTimeout(function () {
      if (!done) { done = true; resolve(null); }
    }, 3500);
    img.onload = function () {
      if (!done) { done = true; clearTimeout(timer); resolve(src); }
    };
    img.onerror = function () {
      if (!done) { done = true; clearTimeout(timer); resolve(null); }
    };
    img.src = src;
  });
}

function startZoom(el) {
  el.style.transition = 'none';
  el.style.transform = 'scale(1)';
  void el.offsetWidth;
  el.style.transition = 'transform ' + BG_ZOOM + 'ms linear';
  el.style.transform = 'scale(' + BG_ZOOM_SCALE + ')';
}

function resetLayer(el) {
  el.style.transition = 'none';
  el.style.opacity = '0';
  el.style.transform = 'scale(1)';
}

function pickNext() {
  if (!bgPool.length) return backgroundCandidates[0];
  if (bgPoolIdx >= bgPool.length) {
    bgPool = shuffle(validBackgrounds);
    bgPoolIdx = 0;
  }
  var next = bgPool[bgPoolIdx++];
  if (validBackgrounds.length > 1 && next === lastBg) {
    if (bgPoolIdx >= bgPool.length) {
      bgPool = shuffle(validBackgrounds);
      bgPoolIdx = 0;
    }
    next = bgPool[bgPoolIdx++];
  }
  lastBg = next;
  return next;
}

function showBackground(src) {
  preloadImage(src).then(function (okSrc) {
    if (!okSrc) {
      showBackground(pickNext());
      return;
    }

    incoming.src = okSrc;
    resetLayer(incoming);
    void incoming.offsetWidth;

    incoming.style.transition =
      'opacity ' + BG_FADE + 'ms ease-in-out, transform ' + BG_ZOOM + 'ms linear';
    incoming.style.opacity = '1';
    incoming.style.transform = 'scale(' + BG_ZOOM_SCALE + ')';

    current.style.transition = 'opacity ' + BG_FADE + 'ms ease-in-out';
    current.style.opacity = '0';

    setTimeout(function () {
      var tmp = current;
      current = incoming;
      incoming = tmp;
      resetLayer(incoming);
    }, BG_FADE + 150);
  });
}

function startBackgroundCycle() {
  bgPool = shuffle(validBackgrounds);
  bgPoolIdx = 1;
  lastBg = bgPool[0];

  current.src = bgPool[0];
  startZoom(current);

  bgTimer = setInterval(function () {
    showBackground(pickNext());
  }, BG_INTERVAL);
}

Promise.all(backgroundCandidates.map(preloadImage)).then(function (results) {
  var valid = results.filter(function (src) { return !!src; });
  if (valid.length) validBackgrounds = valid;
  startBackgroundCycle();
}).catch(function () {
  validBackgrounds = ['./assets/background-01.png'];
  startBackgroundCycle();
});

/* ---------- Подсказки ---------- */
var tips = [
  'Нажми F4, чтобы открыть меню персонажей и классов.',
  'Медик может поднять товарища дефибриллятором.',
  'Разведчик помогает команде увидеть преследующего аниматроника.'
];
var tipIndex = 0;
setInterval(function () {
  tipIndex = (tipIndex + 1) % tips.length;
  var tipEl = document.getElementById('tip');
  if (tipEl) tipEl.textContent = tips[tipIndex];
}, 9500);
