class ReasonSpectrumProcessor extends AudioWorkletProcessor {
  constructor(){
    super();
    this.params={enabled:1,threshold:-24,range:-6,attack:15,release:180,pre:1};
    this.bands=[
      {freq:120,gain:0,q:0.8,threshold:-24,range:-6,attack:15,release:180,enabled:1,env:0,z1:0,z2:0},
      {freq:500,gain:0,q:1,threshold:-24,range:-6,attack:15,release:180,enabled:1,env:0,z1:0,z2:0},
      {freq:2500,gain:0,q:1,threshold:-24,range:-6,attack:15,release:180,enabled:1,env:0,z1:0,z2:0},
      {freq:9000,gain:0,q:0.8,threshold:-24,range:-6,attack:15,release:180,enabled:1,env:0,z1:0,z2:0}
    ];
    this.port.onmessage=e=>{
      const d=e.data||{};
      if(d.type==="params") Object.assign(this.params,d.values||{});
      if(d.type==="band" && this.bands[d.index]) Object.assign(this.bands[d.index],d.values||{});
      if(d.type==="reset") this.bands.forEach(b=>{b.env=0;b.z1=0;b.z2=0;});
    };
  }
  coeff(b){
    const f=Math.max(20,Math.min(sampleRate*.45,b.freq)), A=Math.pow(10,b.gain/40), w=2*Math.PI*f/sampleRate;
    const alpha=Math.sin(w)/(2*Math.max(.1,b.q)), c=Math.cos(w);
    const a0=1+alpha/A;
    return [(1+alpha*A)/a0,(-2*c)/a0,(1-alpha*A)/a0,(-2*c)/a0,(1-alpha/A)/a0];
  }
  process(inputs,outputs){
    const input=inputs[0], output=outputs[0];
    if(!input||!input.length||!output.length)return true;
    for(let ch=0;ch<output.length;ch++){
      const src=input[Math.min(ch,input.length-1)], dst=output[ch];
      for(let n=0;n<dst.length;n++){
        let x=src[n]||0;
        if(this.params.enabled){
          for(const b of this.bands){
            const k=this.coeff(b), y=k[0]*x+k[1]*b.z1+k[2]*b.z2-k[3]*(b.y1||0)-k[4]*(b.y2||0);
            b.z2=b.z1;b.z1=x;b.y2=b.y1||0;b.y1=y;
            const level=20*Math.log10(Math.max(1e-7,Math.abs(y)));
            const tc=level>b.env?Math.max(1,b.attack):Math.max(1,b.release);
            const a=Math.exp(-1/(sampleRate*tc/1000));
            b.env=a*b.env+(1-a)*Math.abs(y);
            const envDb=20*Math.log10(Math.max(1e-7,b.env));
            const over=Math.max(0,envDb-b.threshold);
            const reduction=b.enabled?Math.max(b.range,-over*.65):0;
            x=y*Math.pow(10,reduction/20);
          }
        }
        dst[n]=x;
      }
    }
    return true;
  }
}
registerProcessor("reason-spectrum-processor",ReasonSpectrumProcessor);