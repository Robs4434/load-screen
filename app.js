(function () {
 'use strict';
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
 var tipIndex=0, total=0, needed=null, started=Date.now(), currentID='';
 function el(id){return document.getElementById(id);}
 function put(id,value){el(id).textContent=String(value);}
 function identity(id){
  id=String(id||'');if(!/^7656119\d{10}$/.test(id))return;currentID=id;
  el('player').title='SteamID64: '+id;
 }
 function progress(){
  if(!total||needed===null){el('progress').className='progress indeterminate';return;}
  var done=Math.max(0,total-needed), percent=Math.min(100,Math.floor(done/total*100));
  el('progress').className='progress';el('bar').style.width=percent+'%';el('progress').setAttribute('aria-valuenow',percent);put('percent',percent+'%');
  put('files',done+' / '+total+' файлов');
  if(needed===0){put('status','Ресурсы загружены · подготовка игры');put('file','Ожидаем завершения подключения');}
 }
 window.GameDetails=function(serverName,serverURL,mapName,maxPlayers,steamID){put('map',mapName||'Карта уточняется');identity(steamID);};
 window.SetFilesTotal=function(n){total=Math.max(0,Number(n)||0);progress();};
 window.SetFilesNeeded=function(n){needed=Math.max(0,Number(n)||0);progress();};
 window.DownloadingFile=function(name){put('file',name);put('status','Загружаем ресурсы сервера');};
 window.SetStatusChanged=function(status){put('status',status);};
 function render(list){
  ['owners','developers'].forEach(function(group){
   var root=el(group);root.textContent='';
   var rows=list.filter(function(p){return group==='owners'?p.rank==='owner':p.rank==='devel'||p.rank==='develplus';});
   if(!rows.length){var empty=document.createElement('p');empty.className='empty';empty.textContent=group==='owners'?'Состав команды уточняется':'Пока нет назначенных разработчиков';root.appendChild(empty);}
   rows.forEach(function(p){
    var card=document.createElement('div');card.className='person '+p.rank;
    var img=document.createElement('img');img.src='assets/avatar.svg';img.alt='';var info=document.createElement('div'),name=document.createElement('strong'),rank=document.createElement('small');
    name.textContent=p.name||p.id;rank.textContent=({owner:'Владелец',devel:'Devel',develplus:'Devel+'})[p.rank];info.appendChild(name);info.appendChild(rank);card.appendChild(img);card.appendChild(info);root.appendChild(card);
    if(p.avatar)img.src=p.avatar;img.onerror=function(){this.onerror=null;this.src='assets/avatar.svg';};
   });
  });
 }
 el('avatar').onerror=function(){this.onerror=null;this.src='assets/avatar.svg';};
 setInterval(function(){var sec=Math.floor((Date.now()-started)/1000);put('clock',('0'+Math.floor(sec/60)).slice(-2)+':'+('0'+sec%60).slice(-2));},1000);
 put('tip-count','01 / '+tips.length);
 setInterval(function(){tipIndex=(tipIndex+1)%tips.length;put('tip',tips[tipIndex]);put('tip-count',('0'+(tipIndex+1)).slice(-2)+' / '+tips.length);if(window.FHHelpy)window.FHHelpy.play('talk');},10000);
 var query=new URLSearchParams(window.location.search);identity(query.get('steamid'));if(query.get('map'))put('map',query.get('map'));
 var config=window.FH_LOADING||{};put('player',config.playerLabel||'Новый сотрудник');render(Array.isArray(config.staff)?config.staff:[]);
}());
