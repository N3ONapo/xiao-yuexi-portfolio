"use strict";

const {layout, lessons, catalog, phrase, iconSvg, C, screenNames} = Study;
const screen = document.querySelector("#screen");
const notice = document.querySelector("#notice");
const storage = {
  done:"shishuo-harbor-progress-v1", reviewed:"shishuo-harbor-reviewed-v1", speed:"shishuo-harbor-speed-v1"
};
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { report("此浏览器禁用了本地保存，本次进度仍可继续。"); }
}
const numbers = read(storage.done, []);
const savedReviews = read(storage.reviewed, []);
const state = {
  page:1, station:1, flow:"lesson", phrase:null, reviewOffset:0, reviewBatch:[],
  done:[...new Set([0,...(Array.isArray(numbers)?numbers.filter(i=>Number.isInteger(i)&&lessons[i]):[])])],
  reviewed:Array.isArray(savedReviews)?savedReviews.filter(id=>typeof id==="string"&&/^[0-3]-[qa]$/.test(id)):[],
  speed:read(storage.speed,1)===.65?.65:1, permission:"未开启",
  pending:false, time:"00:00"
};
const viewport = document.querySelector("#app");
const uiStack = [];
let playback, audioUrl="", activeButton, speechId=0, micRequest=0;
let capture, stream, clock, started, noticeTimer, demoOrigin;
let audioContext, analyser, meterSamples;
const waveHeights = [4,8,6,16,11,22,16,31,10,20,33,16,43,21,9,19,32,16,12,29,45,17,11,8,17,31,13,23,35,23,18,29,15,9,24,14,21,13,8,15,9,8,5,9,5,4,7,4];

function report(message) {
  clearTimeout(noticeTimer);
  notice.textContent=message;
  if(message)noticeTimer=setTimeout(()=>{notice.textContent="";},5500);
}
function nodeText(node, copy, emphasizing) {
  if (!emphasizing || !copy.includes(emphasizing)) { node.textContent=copy; return; }
  const index=copy.indexOf(emphasizing), span=document.createElement("span"), em=document.createElement("em");
  em.textContent=emphasizing;
  span.append(copy.slice(0,index),em,copy.slice(index+emphasizing.length));
  node.append(span);
}
function build(p) {
  const el=document.createElement(p.kind==="button"?"button":p.kind==="art"?"img":"div");
  el.className="node "+({button:"btn "+p.variant,box:"box",art:"art",text:"text"+(p.serif?" serif":"")+(p.align?" align-"+p.align:""),icon:"icon",timer:"text align-center",wave:"wave-box"}[p.kind]);
  Object.assign(el.style,{left:p.x+"px",top:p.y+"px",width:p.w+"px",height:p.h+"px"});
  if(p.kind==="box"){
    el.style.background=p.fill;el.style.borderRadius=p.radius+"px";
    if(p.stroke)el.style.border="1px solid "+p.stroke;
    el.setAttribute("aria-hidden","true");
  }else if(p.kind==="art"){
    el.alt="";el.draggable=false;el.src="assets/"+p.asset+".svg";
  }else if(p.kind==="icon"){
    el.style.color=p.ink||C.blue;el.innerHTML=iconSvg(p.symbol,p.w,p.h);
  }else if(p.kind==="text"||p.kind==="timer"){
    el.style.fontSize=(p.size??40)+"px";el.style.color=p.ink??C.navy;
    el.style.setProperty("--weight",p.bold||p.kind==="timer"?700:500);
    if(p.kind==="timer"){el.id="clock";el.setAttribute("aria-label","录音时长");}
    nodeText(el,p.text,p.emphasis);
  }else if(p.kind==="wave"){
    el.id="waveform";el.setAttribute("aria-hidden","true");
    el.innerHTML='<svg class="wave" viewBox="0 0 310 48" fill="none" xmlns="http://www.w3.org/2000/svg">'+
      waveHeights.map((h,i)=>'<path d="M'+(i*6.5+2)+' '+(24-h/2)+'v'+h+'" stroke="#0641dd" stroke-width="2" stroke-linecap="round"/>').join("")+'</svg>';
  }else {
    el.type="button";el.dataset.action=p.action;
    if(p.label)el.setAttribute("aria-label",p.label);
    if(p.disabled||!p.action)el.disabled=true;
    if(p.active)el.setAttribute("aria-current","page");
    if(p.symbol)el.innerHTML=iconSvg(p.symbol);
    if(p.text){const label=document.createElement("span");label.textContent=p.text;el.append(label);}
  }
  return el;
}
function pendingPhrases(){return catalog(state.done).filter(item=>!state.reviewed.includes(item.id));}
function render(moveFocus=false) {
  const items=layout({...state,queue:pendingPhrases()});
  screen.setAttribute("aria-label",screenNames[state.page-1]);
  screen.dataset.page=String(state.page);
  screen.replaceChildren(...items.map(build));
  if(moveFocus){screen.focus({preventScroll:true});window.scrollTo({top:0});}
}
function resize(){screen.style.zoom=String(viewport.clientWidth/390);}
new ResizeObserver(resize).observe(viewport);

function stopPlayback(){
  speechId++;
  window.speechSynthesis?.cancel();
  playback?.pause();playback=null;
  activeButton?.removeAttribute("aria-pressed");activeButton=null;
}
function revoke(){if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl="";}
function release(){
  stream?.getTracks().forEach(track=>track.stop());stream=null;
  audioContext?.close().catch(()=>{});
  audioContext=null;analyser=null;meterSamples=null;
}
function monitor(mic){
  if(!window.AudioContext)return;
  try{
    audioContext=new AudioContext();
    analyser=audioContext.createAnalyser();
    analyser.fftSize=256;
    meterSamples=new Uint8Array(analyser.fftSize);
    audioContext.createMediaStreamSource(mic).connect(analyser);
    audioContext.resume().catch(()=>{});
  }catch{}
}
function discard(){
  micRequest++;clearInterval(clock);state.pending=false;
  if(capture?.state==="recording")capture.stop();
  capture=null;release();revoke();
}
function go(page,{keepAudio=false,remember=true}={}){
  stopPlayback();report("");
  if(!keepAudio)discard();
  if(remember&&state.page!==page)uiStack.push({page:state.page,flow:state.flow,station:state.station,phrase:state.phrase});
  state.page=page;render(true);
}
function reset(page){uiStack.length=0;go(page,{remember:false});}
function back(){
  if(state.page===4){cancelRecording();return;}
  const previous=uiStack.pop();
  if(!previous){reset(state.flow==="review"?7:1);return;}
  Object.assign(state,previous);
  go(previous.page,{remember:false});
}
function sample(){
  return (state.flow==="review"||state.page===8)&&state.phrase?state.phrase.english:lessons[state.station].answer;
}
function speak(button,text,rate=1){
  const same=activeButton===button;
  stopPlayback();
  if(same)return;
  const gen=speechId;
  const done=message=>{
    if(gen!==speechId)return;
    button.removeAttribute("aria-pressed");activeButton=null;
    if(message)report(message);
  };
  if(text===null&&!audioUrl){done("没有可回听的录音。");return;}
  if(text!==null&&(!window.speechSynthesis||!window.SpeechSynthesisUtterance)){
    done("此浏览器没有可用的英语系统语音。");return;
  }
  activeButton=button;button.setAttribute("aria-pressed","true");
  if(text===null){
    playback=new Audio(audioUrl);
    playback.onended=()=>done("");
    playback.play().catch(()=>done("本机录音暂时无法播放。"));
  }else{
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang="en-US";utterance.rate=rate;
    utterance.onend=()=>done("");
    utterance.onerror=e=>done(e.error==="canceled"||e.error==="interrupted"?"":"示范暂时无法播放，请检查系统英语语音。");
    window.speechSynthesis.speak(utterance);
  }
}
function tick(){
  const seconds=Math.min(60,Math.floor((performance.now()-started)/1000));
  state.time=seconds===60?"01:00":"00:"+String(seconds).padStart(2,"0");
  const timer=document.querySelector("#clock");if(timer)timer.textContent=state.time;
  if(analyser){
    analyser.getByteTimeDomainData(meterSamples);
    document.querySelectorAll("#waveform path").forEach((path,i)=>{
      const first=Math.floor(i*meterSamples.length/waveHeights.length);
      const last=Math.floor((i+1)*meterSamples.length/waveHeights.length);
      let peak=0;
      for(let s=first;s<last;s++)peak=Math.max(peak,Math.abs(meterSamples[s]-128));
      const h=Math.max(3,Math.min(44,peak*.55));
      path.setAttribute("d","M"+(i*6.5+2)+" "+(24-h/2)+"v"+h);
    });
  }
  if(seconds===60)finishRecording();
}
async function record(){
  discard();stopPlayback();report("");
  const token=micRequest;
  const prior=state.flow==="review"?9:3;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    report("打开 localhost 版可使用麦克风。当前仍可试用免麦克风演示。");
    return;
  }
  state.pending=true;render();
  try {
    const mic=await navigator.mediaDevices.getUserMedia({audio:true});
    if(token!==micRequest){mic.getTracks().forEach(track=>track.stop());return;}
    stream=mic;state.permission="已允许";
    const recorder=new MediaRecorder(mic), parts=[];
    capture=recorder;
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
    recorder.onstop=()=>{
      if(token!==micRequest)return;
      release();capture=null;
      if(parts.length)audioUrl=URL.createObjectURL(new Blob(parts,{type:recorder.mimeType}));
      if(!audioUrl){go(prior,{remember:false});report("本次没有录到声音，可以重试。");return;}
      go(state.flow==="review"?14:5,{keepAudio:true,remember:false});
    };
    recorder.onerror=()=>{
      if(token!==micRequest)return;
      go(prior,{remember:false});report("录音遇到问题。可以重试，或使用演示。");
    };
    recorder.start();monitor(mic);state.pending=false;state.time="00:00";
    go(4,{keepAudio:true,remember:state.page===prior});
    started=performance.now();clock=setInterval(tick,100);
  }catch{
    if(token!==micRequest)return;
    release();capture=null;state.pending=false;state.permission="未开启";
    go(prior,{remember:false});report("麦克风未启用，仍可听题或使用免麦克风演示。");
  }
}
function finishRecording(){
  clearInterval(clock);
  if(capture?.state!=="recording")return;
  const stop=screen.querySelector('[data-action="finish"]');if(stop)stop.disabled=true;
  capture.stop();
}
function cancelRecording(){
  if(uiStack.at(-1)?.page===(state.flow==="review"?9:3))uiStack.pop();
  go(state.flow==="review"?9:3,{remember:false});
}
function complete(){
  if(state.flow==="review"){
    if(!state.reviewed.includes(state.phrase.id))state.reviewed.push(state.phrase.id);
    write(storage.reviewed,state.reviewed);
    const next=state.reviewBatch.shift();
    if(next){state.phrase=next;state.station=next.lesson;go(9,{remember:false});return;}
    state.reviewOffset=0;reset(7);return;
  }
  if(!state.done.includes(state.station))state.done.push(state.station);
  write(storage.done,state.done);reset(state.done.includes(1)?6:1);
}
function launchPhrase(id,full=false){
  state.flow="review";state.phrase=phrase(id);state.station=state.phrase.lesson;
  state.reviewBatch=full?pendingPhrases().filter(entry=>entry.id!==id):[];
  go(9);
}
async function refreshPermission(){
  try{
    const p=await navigator.permissions.query({name:"microphone"});
    state.permission=p.state==="granted"?"已允许":p.state==="denied"?"已拒绝":"未开启";
    if(state.page===13)render();
  }catch{}
}
screen.addEventListener("click",event=>{
  const button=event.target.closest("button");
  const action=button?.dataset.action;
  if(!action||button.disabled)return;
  const [op,val]=action.split(":");
  const l=lessons[state.station];
  switch(op){
    case "tab":
      state.flow=val==="1"?"review":"lesson";state.reviewOffset=0;
      reset([state.done.includes(1)?6:1,7,10][Number(val)]);break;
    case "station":
      state.station=Number(val);state.flow="lesson";go(2);break;
    case "start":
      state.station=Number(val);state.flow="lesson";go(3);break;
    case "listen":state.flow="lesson";go(3);break;
    case "page":
      go(Number(val));if(val==="13")refreshPermission();break;
    case "back":back();break;
    case "question":speak(button,l.question,state.speed);break;
    case "slow":speak(button,l.question,.65);break;
    case "sample":speak(button,sample(),state.speed);break;
    case "beat":speak(button,l.sounds[Number(val)],.8);break;
    case "preview":speak(button,phrase(val).english,state.speed);break;
    case "replay":speak(button,null);break;
    case "record":record();break;
    case "cancel":cancelRecording();break;
    case "finish":finishRecording();break;
    case "complete":complete();break;
    case "demo":
      demoOrigin={page:state.page,flow:state.flow};
      if(state.page===13){state.flow="lesson";state.station=1;}
      go(15);break;
    case "demo-end":
      if(demoOrigin?.page===13){back();break;}
      reset(demoOrigin?.flow==="review"?7:state.done.includes(1)?6:1);break;
    case "phrase":
      state.flow="review";state.phrase=phrase(val);state.station=state.phrase.lesson;go(8);break;
    case "source-course":
      state.station=state.phrase.lesson;state.flow="lesson";go(2);break;
    case "practice":launchPhrase(state.phrase.id);break;
    case "review-start":{
      const item=pendingPhrases()[0];if(item)launchPhrase(item.id,true);break;
    }
    case "review-prev":state.reviewOffset=Math.max(0,state.reviewOffset-3);render();break;
    case "review-next":state.reviewOffset+=3;render();break;
    case "speed":state.speed=Number(val);write(storage.speed,state.speed);back();break;
    case "permission":
      if(/Windows/i.test(navigator.userAgent)){
        const a=document.createElement("a");a.href="ms-settings:privacy-microphone";a.click();
      }
      report("请在设备或浏览器的麦克风权限里允许此页面，然后返回。");break;
  }
});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&![1,6,7,10].includes(state.page)) back();});
window.addEventListener("focus",()=>{if(state.page===13)refreshPermission();});
window.addEventListener("pagehide",()=>{discard();stopPlayback();});
state.page=state.done.includes(1)?6:1;
resize();render();
