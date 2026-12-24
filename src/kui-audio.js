// 『夔雷震野』起手含沈砚短喝和挥袖，后三段各随一轮判定播放。
let kuiBuffers, kuiLoading=false;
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
 }catch{} // 无法解码时，flowChord 沿用原有的击点提示。
 finally{kuiLoading=false}
}
function stopKui(fade=.008){
 for(const [source,gain] of kuiPlaying){
  const t=ac.currentTime;
  gain.setTargetAtTime(0,t,fade);
  source.stop(sound?t+6*fade:t)
 }
 kuiPlaying.clear()
}
function playKui(n){
 if(!sound||!ac)return;
 const source=ac.createBufferSource(),volume=ac.createGain();
 source.buffer=kuiBuffers[n+1];
 volume.gain.value=.76;
 source.connect(volume).connect(ac.destination);
 kuiPlaying.set(source,volume.gain);
 source.onended=()=>kuiPlaying.delete(source);
 source.start()
}
