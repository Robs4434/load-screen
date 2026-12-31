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
  if (!musicToggle) return;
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

if (musicToggle) {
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
}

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

function fixHttps(url) {
  if (!url) return null;
  return url.replace(/^http:\/\//i, 'https://');
}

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
      img.src = fixHttps(profile.avatar);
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

function parsePlayerDb(text) {
  try {
    var json = JSON.parse(text);
    var p = json && json.data && json.data.player;
    if (!p) return null;
    return {
      name: p.username || null,
      avatar: p.avatar || null
    };
  } catch (e) {
    return null;
  }
}

function getCleanSteamId(steamPath) {
  if (steamPath.indexOf('profiles/') === 0) return steamPath.slice('profiles/'.length);
  if (steamPath.indexOf('id/') === 0) return steamPath.slice('id/'.length);
  return steamPath;
}

function requestText(url, timeoutMs) {
  return new Promise(function (resolve) {
    var xhr = new XMLHttpRequest();
    var done = false;
    var timer = setTimeout(function () {
      if (!done) {
        done = true;
        try { xhr.abort(); } catch (e) {}
        resolve(null);
      }
    }, timeoutMs || 8000);

    xhr.open('GET', url, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || done) return;
      done = true;
      clearTimeout(timer);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.responseText || '');
      } else {
        resolve(null);
      }
    };
    xhr.onerror = function () {
      if (!done) {
        done = true;
        clearTimeout(timer);
        resolve(null);
      }
    };
    xhr.send();
  });
}

function fetchSteamProfile(steamPath, callback) {
  var cleanId = getCleanSteamId(steamPath);
  var steamXmlUrl = 'https://steamcommunity.com/' + steamPath + '?xml=1';
  var encXml = encodeURIComponent(steamXmlUrl);

  var candidates = [
    {
      kind: 'playerdb',
      url: 'https://playerdb.co/api/player/steam/' + encodeURIComponent(cleanId)
    },
    {
      kind: 'xml',
      url: 'https://api.codetabs.com/v1/proxy?quest=' + encXml
    },
    {
      kind: 'xml',
      url: 'https://api.allorigins.win/raw?url=' + encXml
    },
    {
      kind: 'xml-json',
      url: 'https://api.allorigins.win/get?url=' + encXml
    }
  ];

  var index = 0;

  function next() {
    if (index >= candidates.length) {
      callback(null);
      return;
    }

    var item = candidates[index++];
    requestText(item.url, 8000).then(function (text) {
      if (text) {
        var body = text;

        if (item.kind === 'xml-json') {
          try {
            var wrap = JSON.parse(text);
            body = wrap && wrap.contents ? wrap.contents : '';
          } catch (e) {
            body = '';
          }
        }

        var profile = null;
        if (item.kind === 'playerdb') profile = parsePlayerDb(body);
        else profile = parseSteamXml(body);

        if (profile && (profile.name || profile.avatar)) {
          callback(profile);
          return;
        }
      }
      setTimeout(next, 150);
    });
  }

  next();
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
  { steamPath: 'profiles/76561199852136597', fallbackName: 'Участник 7' },
  { steamPath: 'profiles/76561199195367936', fallbackName: 'Участник 8' }
];

var steamQueue = [];
var steamBusy = false;

function enqueueSteam(listElement, index, steamPath) {
  steamQueue.push({ list: listElement, index: index, path: steamPath });
}

function processSteamQueue() {
  if (steamBusy || !steamQueue.length) return;
  steamBusy = true;

  var job = steamQueue.shift();
  fetchSteamProfile(job.path, function (profile) {
    if (profile) applySteamProfile(job.list, job.index, profile);

    setTimeout(function () {
      steamBusy = false;
      processSteamQueue();
    }, 450);
  });
}

function renderList(listElement, items) {
  if (!listElement) return;
  listElement.innerHTML = '';

  items.forEach(function (item) {
    listElement.appendChild(createSteamItem(item.fallbackAvatar || EMPTY_AVATAR, item.fallbackName));
  });

  items.forEach(function (item, index) {
    enqueueSteam(listElement, index, item.steamPath);
  });
}

try {
  var creatorsList = ensureList('creators-list', '.creators[aria-labelledby="creators-title"]');
  var teamList = ensureList('team-list', '.creators.team');
  renderList(creatorsList, owners);
  renderList(teamList, teamMembers);
  processSteamQueue();
} catch (e) {
  // Карточки не должны ломать запуск фона
}

/* ---------- Фоны: непрерывный плавный зум без предела + растворение ---------- */
var backgroundCandidates = [
  './assets/background-01.png',
  './assets/background-02.png',
  './assets/background-03.png',
  './assets/background-04.png',
  './assets/background-05.png',
  './assets/background-06.png',
  './assets/background-07.png',
  './assets/background-08.png',
  './assets/background-09.png',
  './assets/background-10.png'
];

var bgA = document.getElementById('background-a');
var bgB = document.getElementById('background-b');

var BG_CYCLE = 32000;
var BG_FADE = 3500;
var BG_ZOOM_RATE = 0.016;

var activeLayer = bgA;
var incomingLayer = bgB;

var activeScale = 1;
var incomingScale = 1;
var activeOpacity = 1;
var incomingOpacity = 0;

var fading = false;
var fadeStart = 0;
var nextFadeAt = 0;
var loadingNext = false;
var started = false;
var lastFrame = 0;

var failed = {};
var bgPool = [];
var bgPoolIdx = 0;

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

function easeInOut(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

function setLayer(layer, opacity, scale) {
  layer.style.opacity = String(opacity);
  layer.style.transform = 'scale(' + scale.toFixed(5) + ')';
}

function preloadImage(src) {
  return new Promise(function (resolve) {
    var done = false;
    var img = new Image();
    var timer = setTimeout(function () {
      if (!done) { done = true; resolve(null); }
    }, 4000);
    img.onload = function () {
      if (!done) { done = true; clearTimeout(timer); resolve(src); }
    };
    img.onerror = function () {
      if (!done) { done = true; clearTimeout(timer); failed[src] = true; resolve(null); }
    };
    img.src = src;
  });
}

function buildPool(list) {
  var valid = list.filter(function (src) { return !failed[src]; });
  if (!valid.length) valid = ['./assets/background-01.png'];
  return shuffle(valid);
}

function pickNext() {
  if (!bgPool.length) bgPool = buildPool(backgroundCandidates);
  if (bgPoolIdx >= bgPool.length) {
    bgPool = buildPool(backgroundCandidates);
    bgPoolIdx = 0;
  }
  return bgPool[bgPoolIdx++];
}

function beginFade() {
  if (fading || loadingNext) return;
  loadingNext = true;

  var src = pickNext();
  preloadImage(src).then(function (okSrc) {
    loadingNext = false;
    if (!okSrc) {
      beginFade();
      return;
    }

    incomingLayer.src = okSrc;
    incomingLayer.style.transition = 'none';
    incomingOpacity = 0;
    incomingScale = 1;
    setLayer(incomingLayer, 0, 1);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        fading = true;
        fadeStart = performance.now();
      });
    });
  });
}

function tick(now) {
  if (!started) return;

  var dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
  lastFrame = now;

  var factor = Math.exp(BG_ZOOM_RATE * dt);

  activeScale *= factor;
  if (fading) incomingScale *= factor;

  if (!fading) {
    setLayer(activeLayer, 1, activeScale);
    if (now >= nextFadeAt) beginFade();
  } else {
    var t = (now - fadeStart) / BG_FADE;
    if (t >= 1) {
      var tmp = activeLayer;
      activeLayer = incomingLayer;
      incomingLayer = tmp;

      activeScale = incomingScale;
      incomingScale = 1;
      activeOpacity = 1;
      incomingOpacity = 0;

      setLayer(activeLayer, 1, activeScale);
      setLayer(incomingLayer, 0, 1);

      fading = false;
      nextFadeAt = now + BG_CYCLE;
    } else {
      var eased = easeInOut(t);
      activeOpacity = 1 - eased;
      incomingOpacity = eased;
      setLayer(activeLayer, activeOpacity, activeScale);
      setLayer(incomingLayer, incomingOpacity, incomingScale);
    }
  }

  requestAnimationFrame(tick);
}

function startBackgrounds() {
  bgPool = buildPool(backgroundCandidates);
  bgPoolIdx = 1;

  var initial = bgPool[0];
  activeLayer.src = initial;
  activeLayer.style.transition = 'none';
  activeScale = 1;
  setLayer(activeLayer, 1, 1);

  incomingLayer.style.transition = 'none';
  incomingScale = 1;
  setLayer(incomingLayer, 0, 1);

  started = true;
  lastFrame = performance.now();
  nextFadeAt = lastFrame + BG_CYCLE;
  requestAnimationFrame(tick);
}

Promise.all(backgroundCandidates.map(preloadImage)).then(function () {
  startBackgrounds();
});

/* ---------- Подсказки Хелпи ---------- */
var tips = [
  'Developers Edition — площадка для авторов портов. Помогаем разработчикам показать свои работы на сервере.',
  'Медик помогает команде аптечкой и дефибриллятором. Держись рядом с товарищами.',
  'Разведчик раскрывает преследующего аниматроника всей команде во время погони.',
  'Менеджер может закрыть и заблокировать дверь на G. Используй это, чтобы выиграть время.',
  'У аниматроников разные способности. Проверь описание персонажа перед выбором.',
  'Монеты за раунды позволяют открывать новые классы и персонажей через F4.',
  'Места некоторых классов ограничены. Если роль занята, попробуй другую.',
  'Камеры и датчик движения помогают следить за охотником. Делись информацией с командой.',
  'После десяти раундов команда выбирает следующую карту. Не забудь отдать свой голос!',
  'Маленькие карты рассчитаны на 1–5 игроков, средние — на 6–11, большие — на компанию от 12 человек.',
  'Хочешь сменить обстановку? В C-меню можно предложить карту через общее голосование.',
  'Купленные предметы ждут в личном инвентаре. Забери нужное во время подготовки за выжившего.',
  'Музыку последнего выжившего можно выбрать в C-меню. Громкость настраивается только для тебя.',
  'Свою модель из Workshop тоже можно добавить через C-меню. Выбирай персонажа по душе!',
  'Кто-то мешает игре? Открой жалобу в C-меню или напиши «репорт» в чат.',
  'Лолбит любит шутить с цифрами в магазине. Я бы пересчитал сдачу… исключительно для спокойствия.',
  'Я проверил двери. Потом проверил ещё раз. Теперь почему-то хочу проверить третью.',
  'В инструкции написано «сохраняйте спокойствие». К инструкции, к сожалению, ноги не прилагаются.',
  'Если за спиной послышались шаги, это ещё не повод паниковать. Повод — когда они ускорились.',
  'Ночь пройдёт быстрее с командой. И ещё быстрее — если не прятаться всем в одном шкафу.'
];

var tipIndex = 0;
var tipEl = document.getElementById('tip');
var tipCounterEl = document.getElementById('tip-counter');
var tipFillEl = document.getElementById('tip-progress-fill');
var TIP_INTERVAL = 9500;

function formatCounter(index, total) {
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  return pad(index) + ' / ' + pad(total);
}

function animateTipBar() {
  if (!tipFillEl) return;
  tipFillEl.style.transition = 'none';
  tipFillEl.style.width = '0%';
  void tipFillEl.offsetWidth;
  tipFillEl.style.transition = 'width ' + TIP_INTERVAL + 'ms linear';
  tipFillEl.style.width = '100%';
}

function showTip(index) {
  if (tipEl) tipEl.textContent = tips[index];
  if (tipCounterEl) tipCounterEl.textContent = formatCounter(index + 1, tips.length);
  animateTipBar();
}

showTip(0);

setInterval(function () {
  tipIndex = (tipIndex + 1) % tips.length;
  showTip(tipIndex);
}, TIP_INTERVAL);
