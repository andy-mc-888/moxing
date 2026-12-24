// 『夔雷震野』起手含沈砚短喝和挥袖，后三段各随一轮判定播放。
let kuiBuffers, kuiCue, kuiLoading=false;
const kuiPlaying=new Map();
async function prepareKui(audio){
 if(kuiBuffers||kuiLoading)return;
 kuiLoading=true;
 try{
  const clips=[/*KUI-SOUNDS*/];
  kuiBuffers=await Promise.all(clips.map(data=>{
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   return audio.decodeAudioData(bytes.buffer)
  }))
 }catch{} // 未就绪的击点跳过，避免补播时与下一轮落雷重叠。
 finally{kuiLoading=false}
}
function stopKui(fade=.008){
 kuiCue=null;
 for(const [source,gain] of kuiPlaying){
  const t=ac.currentTime;
  gain.setTargetAtTime(0,t,fade);
  source.stop(sound?t+6*fade:t)
 }
 kuiPlaying.clear()
}
// 预闪期间只看下一击，抵消设备输出延迟。卡帧越过预闪时仍由命中帧触发。
function cueKui(f,rate){
 if(f.i!==5||!sound||!ac||!kuiBuffers||kuiCue===f||f.beat>=f.times.length)return;
 const lead=Math.min(.075,ac.outputLatency||0);
 if(f.times[f.beat]-f.age<=lead*rate){
  playKui(f.beat);
  kuiCue=f
 }
}
function playKui(n){
 if(!sound||!ac||!kuiBuffers)return;
 const source=ac.createBufferSource(),volume=ac.createGain();
 source.buffer=kuiBuffers[n+1];
 volume.gain.value=.76;
 source.connect(volume).connect(ac.destination);
 kuiPlaying.set(source,volume.gain);
 source.onended=()=>kuiPlaying.delete(source);
 source.start()
}
