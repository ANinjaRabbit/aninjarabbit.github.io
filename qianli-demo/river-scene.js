export function makeRiverAudio() {
  let audio, master, recording, current, pan, creek, creekPan, enabled=false;
  let volume=.85;
  function setVolume(value) {
    volume=value;
    if(master)master.gain.setTargetAtTime(enabled ? volume : 0,audio.currentTime,.05);
  }
  function sound(duration, envelope, filter, frequency, gain, output) {
    const buffer=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*envelope(i/data.length);
    const source=audio.createBufferSource();
    source.buffer=buffer;
    const tone=audio.createBiquadFilter();
    tone.type=filter;
    tone.frequency.value=frequency;
    const volume=audio.createGain();
    volume.gain.value=gain;
    source.connect(tone).connect(volume).connect(output);
    source.start();
    return {source,volume};
  }
  async function toggle(force) {
    if(!audio){
      audio=new AudioContext();
      master=audio.createGain();
      recording=audio.createMediaStreamDestination();
      master.connect(audio.destination);
      master.connect(recording);
      pan=audio.createStereoPanner();
      pan.connect(master);
      const wind=sound(5, t=>.72+.28*Math.cos(Math.PI*10*t),'lowpass',355,.20,master);
      wind.source.loop=true;
      const lapping=sound(4,t=>.15+.85*Math.sin(Math.PI*6*t)**4,'bandpass',690,.15,master);
      lapping.source.loop=true;
      current=lapping.volume;
      creekPan=audio.createStereoPanner();
      creekPan.connect(master);
      creek=sound(5,t=>.84+.16*Math.cos(Math.PI*8*t),'bandpass',1560,0,creekPan);
      creek.source.loop=true;
    }
    enabled=force ?? !enabled;
    setVolume(volume);
    await audio.resume();
    return enabled;
  }
  function stroke(side,speed) {
    if(!enabled)return;
    pan.pan.value=side*.53;
    sound(.44,t=>Math.min(t*28,1)*(1-t)**2,'bandpass',1100+300*speed,.42,pan);
    sound(.38,t=>Math.min(t*16,1)*(1-t)**3,'lowpass',390,.34,pan);
  }
  let lastBird=-100;
  function update(speed,x,time,creekDistance,creekDirection){
    if(!enabled)return;
    current.gain.setTargetAtTime(.10+.14*speed,audio.currentTime,.14);
    creek.volume.gain.setTargetAtTime(.14*Math.exp(-3.1*creekDistance**2),audio.currentTime,.18);
    creekPan.pan.setTargetAtTime(creekDirection*.72,audio.currentTime,.12);
    if(x < -1.9 || x > -.5 || time-lastBird<12)return;
    lastBird=time;
    for(let i=0;i<3;i++){
      const start=audio.currentTime+.18*i;
      const voice=audio.createOscillator();
      const volume=audio.createGain();
      voice.frequency.setValueAtTime(1250+185*i,start);
      voice.frequency.exponentialRampToValueAtTime(1950+130*i,start+.12);
      volume.gain.setValueAtTime(0,start);
      volume.gain.linearRampToValueAtTime(.014,start+.025);
      volume.gain.exponentialRampToValueAtTime(.0001,start+.15);
      voice.connect(volume).connect(master);
      voice.start(start);
      voice.stop(start+.16);
    }
  }
  return {toggle,setVolume,stroke,update,get stream(){return recording?.stream;}};
}
