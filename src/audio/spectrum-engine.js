const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number(v)));
export class ReasonSpectrumEngine{
 constructor(){this.context=null;this.channels=new Map();}
 async ensureContext(){if(!this.context){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error("Web Audio no disponible");this.context=new C();}if(this.context.state==="suspended")await this.context.resume();return this.context;}
 async createChannel(id,{destination=null}={}){
  const ctx=await this.ensureContext();if(this.channels.has(id))return this.channels.get(id);
  const input=ctx.createGain(),hpf=ctx.createBiquadFilter(),lpf=ctx.createBiquadFilter(),bands=[
   ctx.createBiquadFilter(),ctx.createBiquadFilter(),ctx.createBiquadFilter(),ctx.createBiquadFilter()
  ],analyser=ctx.createAnalyser(),fader=ctx.createGain(),output=ctx.createGain();
  hpf.type="highpass";hpf.frequency.value=20;hpf.Q.value=.707;
  lpf.type="lowpass";lpf.frequency.value=20000;lpf.Q.value=.707;
  const defaults=[{frequency:11750,gain:0,q:.8,type:"highshelf"},{frequency:3800,gain:0,q:1.6,type:"peaking"},{frequency:1100,gain:0,q:1.6,type:"peaking"},{frequency:320,gain:0,q:.8,type:"lowshelf"}];
  bands.forEach((node,i)=>{const d=defaults[i];node.type=d.type;node.frequency.value=d.frequency;node.gain.value=d.gain;node.Q.value=d.q;});
  analyser.fftSize=4096;analyser.smoothingTimeConstant=.8;
  const monitor=ctx.createGain();monitor.gain.value=1;\n  const state={id,input,hpf,lpf,bands,analyser,fader,monitor,output,source:null,destination:destination||ctx.destination,eqOn:true,hpfOn:false,lpfOn:false,bypass:false,filtersToSidechain:false};
  this.channels.set(id,state);this.route(state);return state;
 }
 route(s){[s.input,s.hpf,s.lpf,...s.bands,s.analyser,s.fader,s.monitor,s.output].forEach(n=>{try{n.disconnect();}catch{}});
  let node=s.input;if(s.hpfOn&&!s.filtersToSidechain){node.connect(s.hpf);node=s.hpf;}if(s.lpfOn&&!s.filtersToSidechain){node.connect(s.lpf);node=s.lpf;}
  if(s.eqOn&&!s.bypass){for(const b of s.bands){node.connect(b);node=b;}}
  node.connect(s.analyser);s.analyser.connect(s.fader);s.fader.connect(s.monitor);s.monitor.connect(s.output);s.output.connect(s.destination);
 }
 async connectSource(id,sourceNode,options={}){const s=await this.createChannel(id,options);if(s.source){try{s.source.disconnect(s.input);}catch{}}s.source=sourceNode;sourceNode.connect(s.input);return s;}
 setBand(id,index,v){const s=this.channels.get(id),b=s?.bands[index];if(!b)return;if(v.frequency!==undefined)b.frequency.setTargetAtTime(clamp(v.frequency,20,22000),this.context.currentTime,.01);if(v.gain!==undefined)b.gain.setTargetAtTime(clamp(v.gain,-20,20),this.context.currentTime,.01);if(v.q!==undefined)b.Q.setTargetAtTime(clamp(v.q,.7,2.5),this.context.currentTime,.01);if(v.type)b.type=v.type;}
 setFilter(id,key,values){const s=this.channels.get(id);if(!s)return;Object.assign(s,{...values});if(key==="hpf"){s.hpfOn=!!values.enabled;if(values.frequency)s.hpf.frequency.value=clamp(values.frequency,20,4000);}if(key==="lpf"){s.lpfOn=!!values.enabled;if(values.frequency)s.lpf.frequency.value=clamp(values.frequency,100,20000);}if(key==="eq")s.eqOn=!!values.enabled;this.route(s);}
 setFader(id,db){const s=this.channels.get(id);if(s)s.fader.gain.setTargetAtTime(Math.pow(10,Number(db)/20),this.context.currentTime,.012);}
 setBypass(id,bypass){const s=this.channels.get(id);if(s){s.bypass=!!bypass;this.route(s);}}\n setMonitor(id,enabled){const s=this.channels.get(id);if(s)s.monitor.gain.setTargetAtTime(enabled?1:0,this.context.currentTime,.01);}
 getAnalyser(id){return this.channels.get(id)?.analyser||null;}
 getContext(){return this.context;}
}
export const reasonSpectrum=new ReasonSpectrumEngine();