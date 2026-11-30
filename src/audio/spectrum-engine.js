const WORKLET_URL = new URL("./spectrum-processor.js", import.meta.url);
const dbToGain = db => Math.pow(10, Number(db || 0) / 20);

export class ReasonSpectrumEngine {
  constructor(){
    this.context=null;
    this.channels=new Map();
    this.workletReady=null;
  }
  async ensureContext(){
    if(!this.context){
      const Ctx=window.AudioContext||window.webkitAudioContext;
      if(!Ctx) throw new Error("Web Audio no está disponible en este navegador.");
      this.context=new Ctx();
      this.workletReady=this.context.audioWorklet.addModule(WORKLET_URL);
    }
    await this.workletReady;
    if(this.context.state==="suspended") await this.context.resume();
    return this.context;
  }
  async createChannel(id,{destination=null}={}){
    const ctx=await this.ensureContext();
    if(this.channels.has(id)) return this.channels.get(id);
    const input=ctx.createGain(), fader=ctx.createGain(), processor=new AudioWorkletNode(ctx,"reason-spectrum-processor",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]}), analyser=ctx.createAnalyser(), output=ctx.createGain();
    analyser.fftSize=4096;analyser.smoothingTimeConstant=.78;
    const state={id,input,fader,processor,analyser,output,source:null,position:"PRE",bypass:false};
    this.channels.set(id,state);
    this.route(state,destination||ctx.destination);
    return state;
  }
  route(state,destination=this.context.destination){
    for(const node of [state.input,state.fader,state.processor,state.analyser,state.output]){try{node.disconnect();}catch{}}
    if(state.position==="PRE"){
      state.input.connect(state.processor);state.processor.connect(state.fader);state.fader.connect(state.analyser);
    }else{
      state.input.connect(state.fader);state.fader.connect(state.processor);state.processor.connect(state.analyser);
    }
    state.analyser.connect(state.output);state.output.connect(destination);
    state.processor.port.postMessage({type:"params",values:{enabled:state.bypass?0:1}});
  }
  async connectSource(id,sourceNode,options={}){
    const state=await this.createChannel(id,options);
    if(state.source){try{state.source.disconnect(state.input);}catch{}}
    state.source=sourceNode;sourceNode.connect(state.input);
    return state;
  }
  setPosition(id,position){const s=this.channels.get(id);if(!s)return;s.position=position==="POST"?"POST":"PRE";this.route(s);}
  setFader(id,value){const s=this.channels.get(id);if(s)s.fader.gain.setTargetAtTime(dbToGain(value),this.context.currentTime,.012);}
  setBypass(id,bypass){const s=this.channels.get(id);if(!s)return;s.bypass=!!bypass;s.processor.port.postMessage({type:"params",values:{enabled:s.bypass?0:1}});}
  setBand(id,index,values){this.channels.get(id)?.processor.port.postMessage({type:"band",index,values});}
  getAnalyser(id){return this.channels.get(id)?.analyser||null;}
  getContext(){return this.context;}
}
export const reasonSpectrum = new ReasonSpectrumEngine();
