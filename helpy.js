(function () {
 'use strict';
 var canvas=document.getElementById('helpy'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 // Original poses stay on screen while continuous transforms animate them.
 // No rapid swapping between unrelated sparse FFPS frames.
 var poses={
  167:{box:[116,26,205,367]},132:{box:[113,27,213,366]},
  170:{box:[60,24,289,369]},169:{box:[46,5,302,349]},
  657:{box:[101,49,209,344]},2021:{box:[134,203,313,171]}
 };
 var clips={idle:6000,greet:3800,talk:3400,dance:4800,jump:3000,shy:3400,tumble:4000};
 var sequence=['idle','talk','idle','dance','idle','jump','idle','shy','idle','tumble'],next=0;
 var images={},ready=false,state='greet',since=0,lastTime=0,pose=167,poseSince=0;
 var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 var oldLayer=document.createElement('canvas'),newLayer=document.createElement('canvas');
 oldLayer.width=newLayer.width=400;oldLayer.height=newLayer.height=400;
 var oldCtx=oldLayer.getContext('2d'),newCtx=newLayer.getContext('2d');
 var motion={x:0,y:0,angle:0,scale:1};
 function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
 function makePose(id,target){
  var img=images[id],box=poses[id].box;
  target.clearRect(0,0,400,400);
  if(img&&img.naturalWidth)target.drawImage(img,200-box[0]-box[2]/2,393-box[1]-box[3]);
 }
 function blend(target,now){
  var a=ease((now-poseSince)/550);
  target.globalAlpha=1-a;target.drawImage(oldLayer,0,0);
  target.globalCompositeOperation='lighter';target.globalAlpha=a;target.drawImage(newLayer,0,0);
  target.globalAlpha=1;target.globalCompositeOperation='source-over';
 }
 function switchPose(id,now){
  if(id===pose)return;
  // Freeze the visible blend, allowing interrupted transitions to remain continuous.
  var snapshot=document.createElement('canvas');snapshot.width=snapshot.height=400;
  blend(snapshot.getContext('2d'),now);oldCtx.clearRect(0,0,400,400);oldCtx.drawImage(snapshot,0,0);
  makePose(id,newCtx);pose=id;poseSince=now;
 }
 function start(name,now){state=name;since=now;}
 function play(name,force){
  if(!clips[name]||!ready||reduced.matches)return;
  // A new download/tip never cuts off a dance, jump or fall halfway through.
  if(!force&&state!=='idle')return;
  start(name,performance.now());
 }
 function targetMotion(t){
  var p=Math.min(1,t/clips[state]),envelope=Math.sin(Math.PI*p),id=167;
  var target={x:0,y:Math.sin(t/900)*.7,angle:Math.sin(t/1300)*.35,scale:1+Math.sin(t/950)*.003};
  if(state==='greet'){target.angle=Math.sin(p*Math.PI*4)*2.5*envelope;}
  if(state==='talk'){id=132;target.angle=Math.sin(t/430)*1.1*envelope;target.y=Math.sin(t/280)*1.2;}
  if(state==='dance'){id=170;target.x=Math.sin(t/540)*5*envelope;target.angle=Math.sin(t/540)*5*envelope;target.y=-Math.pow(Math.sin(t/540),2)*4*envelope;}
  if(state==='jump'){id=169;target.y=-Math.pow(Math.sin(p*Math.PI),2)*48;target.angle=Math.sin(p*Math.PI*2)*2;}
  if(state==='shy'){id=657;target.angle=Math.sin(p*Math.PI)*3;target.y=2*envelope;}
  if(state==='tumble'){
   id=p<.35?169:2021;
   target.x=Math.sin(p*Math.PI)*5;
   target.y=-Math.sin(Math.min(1,p/.5)*Math.PI)*20;
   target.angle=p<.35?-ease(p/.35)*18:-18*(1-ease((p-.35)/.25));
  }
  return {pose:id,motion:target};
 }
 function draw(now){
  ctx.clearRect(0,0,400,400);ctx.save();
  ctx.translate(200+motion.x,393+motion.y);ctx.rotate(motion.angle*Math.PI/180);ctx.scale(motion.scale,motion.scale);ctx.translate(-200,-393);
  blend(ctx,now);ctx.restore();
 }
 function tick(now){
  if(ready&&!document.hidden){
   if(reduced.matches){
    makePose(167,ctx);canvas.dataset.animation='still';
   }else{
    if(now-since>=clips[state])start(sequence[next++%sequence.length],now);
    var target=targetMotion(now-since);switchPose(target.pose,now);
    // Exponential damping is independent of refresh rate and limits frame-to-frame motion.
    var dt=Math.min(64,Math.max(0,now-lastTime)),a=1-Math.exp(-dt/95);
    Object.keys(motion).forEach(function(k){motion[k]+=(target.motion[k]-motion[k])*a;});
    draw(now);canvas.dataset.animation=state;canvas.dataset.frame=String(pose);
   }
  }
  lastTime=now;requestAnimationFrame(tick);
 }
 Promise.all(Object.keys(poses).map(function(id){return new Promise(function(resolve){var img=new Image();images[id]=img;img.onload=resolve;img.onerror=resolve;img.src='assets/helpy/'+('00000'+id).slice(-5)+'.png';});})).then(function(){ready=true;since=lastTime=performance.now();poseSince=since-550;makePose(167,newCtx);draw(since);requestAnimationFrame(tick);});
 document.addEventListener('visibilitychange',function(){if(!document.hidden){since=lastTime=performance.now();}});
 var mediaChanged=function(){if(!reduced.matches){since=performance.now();lastTime=since;}};
 if(reduced.addEventListener)reduced.addEventListener('change',mediaChanged);else if(reduced.addListener)reduced.addListener(mediaChanged);
 window.FHHelpy={play:play,getState:function(){return {animation:state,frame:pose,ready:ready,motion:{x:motion.x,y:motion.y,angle:motion.angle,scale:motion.scale}};}};
}());
