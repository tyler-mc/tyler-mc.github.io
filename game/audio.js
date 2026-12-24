/* Synthesized Web Audio only. Nothing plays until unlock() runs inside a user gesture. */
export function createAudio(muteKey){
  /* each bed's level, set by measurement so walking between areas does not change the volume (glass, all high tones, sits 3 dB under) */
  const BED={cave:.34,moss:.68,tide:.85,glass:1.13,ember:.44};
  let ac=null,master=null,sfxBus=null,crk=null,rmb=null,rst=null,roar=null,roarF=null,hush=null,ambs={},cur=null,muted=false,drip=0,near=0,hum=null,sweepO=null,sweepG=null;
  try{muted=localStorage.getItem(muteKey)==='1'}catch(_){}
  const now=()=>ac.currentTime;
  function buf(sec,fill){const b=ac.createBuffer(1,Math.floor(ac.sampleRate*sec),ac.sampleRate),d=b.getChannelData(0);fill(d,ac.sampleRate);return b}
  const white=sec=>buf(sec,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  function src(b,loop){const s=ac.createBufferSource();s.buffer=b;s.loop=!!loop;return s}
  function env(g,t,a,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
  function tone(type,f0,f1,dur,vol,t=now()){
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    env(g,t,.005,vol,dur);o.connect(g).connect(sfxBus);o.start(t);o.stop(t+dur+.05);
  }
  function noise(dur,vol,type,f0,f1,q=1,t=now()){
    const s=src(NB),f=ac.createBiquadFilter(),g=ac.createGain();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
    env(g,t,.005,vol,dur);s.connect(f).connect(g).connect(sfxBus);s.start(t,Math.random()*1.5);s.stop(t+dur+.05);
  }
  let NB=null;
  /* a context can be closed while a start or stop is still pending (no sound device): nothing to do about it */
  const shut=()=>{};
  function unlock(){
    if(!ac){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      ac=new AC();master=ac.createGain();master.gain.value=muted?0:.6;master.connect(ac.destination);
      sfxBus=ac.createGain();sfxBus.gain.value=.9;sfxBus.connect(master);
      NB=white(2);
      /* crackle: sparse clicks of random size, looped through a band-pass; its gain follows torch distance */
      const cb=buf(3,(d,sr)=>{for(let i=0;i<d.length;i++){if(Math.random()<.0009){const a=(Math.random()**2)*.9,L=sr*(.0008+Math.random()*.003);for(let k=0;k<L&&i+k<d.length;k++)d[i+k]+=(Math.random()*2-1)*a*(1-k/L)}}});
      const cs=src(cb,true),cf=ac.createBiquadFilter(),cg=ac.createGain();cf.type='bandpass';cf.frequency.value=2400;cf.Q.value=.6;cg.gain.value=0;
      const hiss=src(NB,true),hf=ac.createBiquadFilter(),hg=ac.createGain();hf.type='lowpass';hf.frequency.value=500;hg.gain.value=.08;
      cs.connect(cf).connect(cg).connect(master);hiss.connect(hf).connect(hg).connect(cg);cs.start();hiss.start();crk=cg;
      /* the thorn wall: a low rumble (brown noise under 120 Hz plus a 38 Hz throb) and a dry rustle of thorns (band-passed
         clicks with a fast tremolo); both gains follow how close the wall is, the rustle opening up as it nears */
      {const rb=buf(4,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}});
        const s=src(rb,true),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=120;rmb=ac.createGain();rmb.gain.value=0;
        const o=ac.createOscillator(),og=ac.createGain();o.type='triangle';o.frequency.value=38;og.gain.value=.25;
        s.connect(f).connect(rmb);o.connect(og).connect(rmb);rmb.connect(master);s.start();o.start();
        const cb=buf(2,(d,sr)=>{for(let i=0;i<d.length;i++)if(Math.random()<.004){const L=sr*.002;for(let k=0;k<L&&i+k<d.length;k++)d[i+k]+=(Math.random()*2-1)*(1-k/L)*.8}});
        const c=src(cb,true),cf2=ac.createBiquadFilter();cf2.type='bandpass';cf2.frequency.value=1800;cf2.Q.value=.7;rst=ac.createGain();rst.gain.value=0;
        const tr=ac.createGain();tr.gain.value=.6;const lo=ac.createOscillator(),lg=ac.createGain();lo.frequency.value=7;lg.gain.value=.4;lo.connect(lg).connect(tr.gain);
        c.connect(cf2).connect(tr).connect(rst);rst.connect(master);c.start();lo.start()}
      /* the eel's tide (Flood chase): a roar of deep water, brown noise through a low-pass that opens as the eel nears, its
         loudness heaving slowly like a swell; rumble(v) drives it in the tide's rooms in place of the thorns' rustle */
      {const rb=buf(4,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}});
        const s=src(rb,true);roarF=ac.createBiquadFilter();roarF.type='lowpass';roarF.frequency.value=160;roarF.Q.value=.8;
        const sw=ac.createGain();sw.gain.value=.7;const lo=ac.createOscillator(),lg=ac.createGain();lo.frequency.value=.32;lg.gain.value=.3;lo.connect(lg).connect(sw.gain);
        roar=ac.createGain();roar.gain.value=0;s.connect(roarF).connect(sw).connect(roar);roar.connect(master);s.start();lo.start()}
      /* the hush: three sines (open fifths) with slow swells, silent until he sits on a perch (hush(v)) */
      {const hg=ac.createGain();hg.gain.value=0;hg.connect(master);
        [98,147,196].forEach((f,i)=>{const o=ac.createOscillator(),og=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='sine';o.frequency.value=f*(1+i*.002);og.gain.value=.5/(i+1);
          l.frequency.value=.07+i*.03;lg.gain.value=.25/(i+1);l.connect(lg).connect(og.gain);o.connect(og).connect(hg);o.start();l.start()});hush=hg}
      /* ambiences: cave = brown rumble + low drone; moss = soft band of air with a slow swell */
      const brown=buf(4,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}});
      const mk=(nodes)=>{const g=ac.createGain();g.gain.value=0;g.connect(master);nodes(g);return g};
      ambs.cave=mk(g=>{const s=src(brown,true),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=260;s.connect(f).connect(g);s.start();
        const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=55;og.gain.value=.05;o.connect(og).connect(g);o.start();
        const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.08;lg.gain.value=.03;l.connect(lg).connect(og.gain);l.start()});
      ambs.moss=mk(g=>{const s=src(NB,true),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.4;const sg=ac.createGain();sg.gain.value=.12;
        s.connect(f).connect(sg).connect(g);s.start();const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.13;lg.gain.value=.07;l.connect(lg).connect(sg.gain);l.start();
        const b=src(brown,true),bf=ac.createBiquadFilter();bf.type='lowpass';bf.frequency.value=180;const bg=ac.createGain();bg.gain.value=.5;b.connect(bf).connect(bg).connect(g);b.start()});
      /* tide (Flood): low lapping water, a slow swell of filtered noise under a soft brown floor */
      ambs.tide=mk(g=>{const s=src(NB,true),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=520;const sg=ac.createGain();sg.gain.value=.16;
        s.connect(f).connect(sg).connect(g);s.start();const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.19;lg.gain.value=.12;l.connect(lg).connect(sg.gain);l.start();
        const b=src(brown,true),bf=ac.createBiquadFilter();bf.type='lowpass';bf.frequency.value=140;const bg=ac.createGain();bg.gain.value=.45;b.connect(bf).connect(bg).connect(g);b.start()});
      /* glass (Crystals): a quiet glassy bed, two high sines a ninth apart that shimmer slowly against each other, a thin
         band of high air and a faint low floor */
      ambs.glass=mk(g=>{[[1319,.018,.11],[1480,.012,.07],[1976,.008,.05]].forEach(([f,v,r])=>{const o=ac.createOscillator(),og=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();
          o.type='sine';o.frequency.value=f;og.gain.value=v;l.frequency.value=r;lg.gain.value=v*.9;l.connect(lg).connect(og.gain);o.connect(og).connect(g);o.start();l.start()});
        const s=src(NB,true),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=4200;f.Q.value=3;const sg=ac.createGain();sg.gain.value=.025;s.connect(f).connect(sg).connect(g);s.start();
        const b=src(brown,true),bf=ac.createBiquadFilter();bf.type='lowpass';bf.frequency.value=120;const bg=ac.createGain();bg.gain.value=.22;b.connect(bf).connect(bg).connect(g);b.start()});
      /* ember (Molten): a low roar under a slow heave, and a dry hiss of hot rock; no drips */
      ambs.ember=mk(g=>{const b=src(brown,true),bf=ac.createBiquadFilter();bf.type='lowpass';bf.frequency.value=220;const bg=ac.createGain();bg.gain.value=.8;b.connect(bf).connect(bg).connect(g);b.start();
        const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.11;lg.gain.value=.25;l.connect(lg).connect(bg.gain);l.start();
        const s=src(NB,true),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.7;const sg=ac.createGain();sg.gain.value=.022;s.connect(f).connect(sg).connect(g);s.start()});
      /* a prism beam's hum: a low saw and its octave through a low-pass, silent until he nears a live beam (hum(v)) */
      {const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=110;o2.type='sine';o2.frequency.value=220.6;
        f.type='lowpass';f.frequency.value=700;hum=ac.createGain();hum.gain.value=0;o.connect(f);o2.connect(f);f.connect(hum).connect(master);o.start();o2.start()}
      /* the delete sweep (Crystals chase): a low rising drone; rumble(v) drives it in the glass rooms in place of the thorns' rustle */
      {sweepO=ac.createOscillator();sweepO.type='triangle';sweepO.frequency.value=48;sweepG=ac.createGain();sweepG.gain.value=0;sweepO.connect(sweepG).connect(master);sweepO.start()}
    }
    if(ac.state==='suspended')ac.resume().catch(shut);
  }
  /* o: {lv, reduce} from tick(). vary: a random pitch factor within +-a (none under reduced motion, A12) */
  const vary=(o,a)=>o&&o.reduce?1:1+(Math.random()*2-1)*a;
  const FX={
    jump:o=>{const k=vary(o,.06);tone('square',260*k,520*k,.09,.08)},   /* A9: +-6% */
    root:()=>{noise(.28,.35,'lowpass',1400,120,1.5);tone('sine',110,40,.25,.35)},
    stun:()=>{tone('triangle',700,140,.16,.2);noise(.05,.15,'highpass',3000,2000)},
    unwrap:()=>noise(.18,.08,'bandpass',900,400,2),
    die:()=>{const t=now();for(let i=0;i<7;i++)tone('square',[880,220,660,110,990,330,70][i],[440,880,110,660,220,990,40][i],.04,.09,t+i*.035);noise(.3,.12,'highpass',4000,800)},
    rez:()=>{const t=now();[392,523,784].forEach((f,i)=>tone('sine',f,f,.12,.1,t+i*.05))},
    torch:()=>{noise(.9,.4,'bandpass',300,2600,.8);tone('sine',70,140,1.1,.25)},
    light:()=>noise(.4,.2,'bandpass',400,2200,.9),
    cp:()=>{},
    item:()=>{const t=now();[523,659,784,1047].forEach((f,i)=>tone('square',f,f,.1,.07,t+i*.08))},
    thud:()=>{tone('sine',90,35,.3,.5);noise(.15,.25,'lowpass',600,100)},
    fall:()=>tone('sine',600,180,.7,.04),
    glitch:()=>{const t=now();for(let i=0;i<10;i++)tone('square',100+Math.random()*1800,100+Math.random()*900,.03,.06,t+i*.05)},
    match:()=>{noise(.12,.25,'highpass',2000,5000);const t=now()+.12;noise(.5,.18,'bandpass',600,1500,.8,t)},
    /* A9: by fall speed. Up to 2.2 (the old threshold) a short soft tap; above, the old sound, growing louder, brighter and
       longer toward MAXF, with a low thump on the hardest */
    land:o=>{const lv=o&&Number.isFinite(o.lv)?o.lv:2.3;
      if(lv<=2.2){const u=Math.max(0,(lv-1)/1.2);noise(.03+.015*u,.025+.04*u,'lowpass',500+250*u,180);return}
      const u=Math.min(1,(lv-2.2)/2.4);noise(.06+.04*u,.1+.06*u,'lowpass',800+500*u,200);if(u>.5)tone('sine',100,40,.1,(u-.5)*.2)},
    footstep:o=>{const k=vary(o,.08);noise(.03,.035,'bandpass',1400*k,600*k,1.4)},   /* A10: +-8%, under the jump */
    swim:()=>noise(.15,.08,'bandpass',500,1200,2),
    /* feeding (game/feed.js): a chomp, the spat-out seed, a leaf growing, a flower opening */
    eat:()=>{noise(.07,.12,'lowpass',700,300);tone('square',150,110,.06,.05)},
    spit:()=>{noise(.1,.1,'bandpass',900,2200,1.5);tone('sine',420,260,.12,.06)},
    alert:()=>{tone('square',880,1100,.07,.05)},
    sprout:()=>{const t=now();tone('sine',330,520,.16,.07,t);tone('sine',440,700,.18,.06,t+.1)},
    bloom:()=>{const t=now();[392,523,659].forEach((f,i)=>tone('sine',f,f*1.01,.5,.07,t+i*.09))},
    plate:()=>tone('square',120,90,.08,.1),
    gateOpen:()=>{noise(.35,.15,'lowpass',500,150);tone('square',80,60,.3,.06)},
    gateShut:()=>{tone('sine',70,40,.2,.3);noise(.12,.2,'lowpass',400,100)},
    /* the fragment: lifted off its pedestal (a stone scrape and a low bell), the thorns tearing out of the rock behind */
    piece:()=>{const t=now();noise(.35,.25,'bandpass',300,900,1.2);[196,294,392].forEach((f,i)=>tone('sine',f,f,1.2,.09,t+.05+i*.06))},
    chase_start:()=>{const t=now()+.35;tone('sine',60,30,1.4,.5,t);noise(1.1,.4,'lowpass',900,80,1,t);noise(.6,.25,'bandpass',2200,700,1.5,t+.1)},
    chase_done:()=>{noise(1.4,.25,'bandpass',1400,200,1.2);tone('sine',90,45,1.2,.2)},
    /* the door: the fragment leaves his hands, then sets into its slot with a stone knock and a rising hum that pulses */
    lift:()=>{tone('sine',330,660,.5,.06);noise(.4,.06,'highpass',3000,6000)},
    place:()=>{const t=now();tone('sine',80,50,.25,.5,t);noise(.18,.3,'lowpass',700,120,1,t);
      for(let i=0;i<3;i++){const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),a=t+.12+i*.5;o.type='sine';o2.type='sine';o.frequency.value=110;o2.frequency.value=165.5;
        g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.16-i*.04,a+.12);g.gain.exponentialRampToValueAtTime(.0001,a+.75);o.connect(g);o2.connect(g);g.connect(sfxBus);o.start(a);o2.start(a);o.stop(a+.8);o2.stop(a+.8)}},
    door:()=>{const t=now();tone('sine',55,40,2.5,.5,t);noise(2.4,.35,'lowpass',400,60,1,t)},
    /* a seal giving way a beat after its fragment sets (engine door()): the door's low rumble, short, under a rubble slide */
    unseal:()=>{const t=now();tone('sine',60,38,1.1,.45,t);noise(1,.32,'lowpass',500,70,1,t);noise(.5,.3,'lowpass',1300,140,1,t+.12)},
    /* Flood: the board's whoosh, a wave as it lands on water, a splash in; the crab's shell clack and pinch; the fish's
       bump, its swelling turn, the lunge and the calm after */
    dash:()=>{noise(.18,.22,'bandpass',900,3200,1.2);tone('sine',180,320,.12,.05)},
    surf:()=>{noise(.45,.3,'lowpass',1400,300,1);tone('sine',120,70,.3,.12)},
    splash:()=>noise(.3,.22,'lowpass',1800,250,1),
    shell:()=>{tone('square',520,260,.06,.12);tone('triangle',180,120,.12,.15)},
    emerge:()=>tone('triangle',300,500,.12,.07),
    pinch:()=>{tone('square',900,700,.03,.06);tone('square',1100,800,.03,.06,now()+.05)},
    ram:()=>noise(.15,.15,'bandpass',600,300,2),
    knock:()=>{tone('sine',420,300,.12,.12);noise(.08,.1,'lowpass',700,200)},
    turn:()=>{tone('sine',140,90,.5,.25);tone('square',70,55,.5,.08)},
    hunt:()=>noise(.4,.15,'lowpass',500,900,1),
    lunge:()=>{tone('square',200,60,.18,.18);noise(.12,.25,'lowpass',1200,200)},
    calm:()=>tone('sine',500,700,.15,.06),
    /* the eel (chases.js eelBeats), louder the nearer it is: its head breaking out of the lair (a deep boom, a crash of
       water, a growl); rearing for a lunge (a rising growl, the telegraph); its jaw slamming shut (a click, a thud, a splash) */
    eel_breach:()=>{const t=now();tone('sine',70,30,1.3,.55,t);noise(1,.5,'lowpass',2200,200,1,t);noise(1.4,.28,'bandpass',420,140,1.4,t+.05);tone('sawtooth',58,38,1.1,.1,t+.08)},
    eel_wind:()=>{const k=Math.max(.35,near);noise(.5,.2*k,'bandpass',180,720,1.6);tone('sawtooth',46,72,.5,.08*k)},
    eel_snap:()=>{const k=Math.max(.35,near);tone('square',1700,280,.035,.2*k);tone('sine',150,42,.28,.5*k);noise(.32,.26*k,'lowpass',1600,220,1,now()+.02)},
    /* Molten: the board burning on lava, the save jump off it; the claws biting a wall, a vine shooting up, the wall jump,
       a crack ticking under the drill and the wall crumbling */
    burn:()=>{noise(.5,.3,'highpass',1500,5000,.8);tone('sawtooth',160,60,.35,.06)},
    savejump:o=>{const k=vary(o,.04);tone('square',300*k,640*k,.1,.09)},
    cling:()=>noise(.06,.12,'bandpass',2600,1400,2),
    vine:()=>{noise(.5,.06,'bandpass',600,1800,1.5);tone('sine',220,330,.4,.04)},
    walljump:o=>{const k=vary(o,.06);tone('square',300*k,560*k,.08,.08);noise(.05,.08,'bandpass',2000,900,2)},
    crack:()=>{tone('square',1400,900,.02,.07);noise(.04,.1,'highpass',3000,2000)},
    drill:()=>{noise(.45,.35,'lowpass',1200,120,1);tone('sine',90,40,.3,.3)},
    /* Molten creatures and vents (game/cinders.js, geysers.js; a vent's only when it is near him): a vent cracking and hissing as it
       starts to steam, its eruption (a low whump under a roar of spray), a dormant vent's soft sigh; an ember snuffed
       and relit; the slag beetle's shell knocked open and grinding shut */
    geyser_crack:()=>{tone('square',900,500,.03,.06);noise(.8,.12,'highpass',2500,6000,.7)},
    geyser_erupt:()=>{tone('sine',70,35,.4,.4);noise(.9,.35,'bandpass',500,2400,.6);noise(.6,.15,'highpass',4000,1500,.8,now()+.1)},
    geyser_puff:()=>noise(.5,.04,'highpass',2000,4000,.6),
    ember_out:()=>{noise(.4,.18,'highpass',3000,800,.8);tone('sine',300,120,.2,.04)},
    ember_lit:()=>{noise(.25,.12,'bandpass',800,2600,1);tone('triangle',180,360,.15,.05)},
    beetle_open:()=>{tone('square',220,110,.08,.14);noise(.12,.2,'lowpass',900,200,1.2)},
    beetle_shut:()=>{tone('triangle',140,260,.12,.08);noise(.1,.1,'bandpass',1200,600,1.5)},
    /* Crystals (game/undo.js, crystals.js, echo.js, sweep.js): the rewind's reversed whoosh (it swells and cuts off), an
       empty meter's click and the soft settle as time runs on; a shard step ticking as it cracks and shattering as it
       drops; a drifter's lens breaking; a receiver latching (a rising glass chime) and its lock sliding open; the Echo
       waking (a breath drawn in backwards), wrapped, rammed; the sweep starting (a deep drone) and its edge eating tiles */
    undo_start:()=>{rev(.38,.32,'bandpass',500,3200);rev(.38,.06,'sine',180,640)},
    undo_empty:()=>{tone('square',1900,1300,.018,.07);noise(.02,.05,'highpass',4000,3000)},
    undo_end:()=>tone('sine',700,460,.12,.035),
    shard_crack:()=>{tone('triangle',2600,1900,.03,.06);noise(.04,.06,'highpass',5000,3500)},
    shard_fall:()=>{const t=now();[2637,3136,2349,3520,2794].forEach((f,i)=>tone('sine',f,f*.92,.18,.035,t+i*.03));noise(.45,.14,'highpass',3500,1200,.8,t)},
    prism_shatter:()=>{const t=now();[3951,3136,4699,3520].forEach((f,i)=>tone('triangle',f,f*.9,.14,.04,t+i*.025));noise(.3,.16,'highpass',5000,2000,.8,t);tone('sine',300,120,.15,.06,t)},
    beam_hum:()=>tone('sawtooth',110,108,.25,.03),
    receiver_lock:()=>{const t=now();[784,988,1175,1568].forEach((f,i)=>tone('sine',f,f,.5,.07,t+i*.07))},
    lock_open:()=>{noise(.5,.12,'bandpass',1400,300,1.4);const t=now()+.05;[392,523].forEach((f,i)=>tone('sine',f,f,.6,.06,t+i*.08))},
    echo_wake:()=>{rev(.7,.14,'lowpass',200,900);rev(.7,.05,'sine',98,147)},
    echo_wrap:()=>{tone('triangle',500,180,.2,.12);noise(.08,.1,'bandpass',900,400,2)},
    echo_ram:()=>{tone('sine',380,240,.1,.1);noise(.06,.08,'lowpass',900,300)},
    sweep_rumble:()=>{const t=now();tone('sine',46,30,2.2,.45,t);noise(1.8,.3,'lowpass',500,60,1,t);rev(.9,.08,'sine',60,120)},
    sweep_edge:()=>{const t=now();for(let i=0;i<8;i++)tone('square',2200-i*210,1800-i*200,.025,.03,t+i*.03);noise(.25,.06,'highpass',6000,2500,.7,t)},
  };
  /* reversed: a long swell to the peak, then cut off at once (a sound played backwards); kind 'sine' is a tone, else a noise filter type */
  function rev(dur,vol,kind,f0,f1,t=now()){
    const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.03);
    let s;if(kind==='sine'){s=ac.createOscillator();s.type='sine';s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+dur);s.connect(g)}
    else{s=src(NB);const f=ac.createBiquadFilter();f.type=kind;f.Q.value=1.2;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);s.connect(f).connect(g)}
    g.connect(sfxBus);s.start(t);s.stop(t+dur+.06);
  }
  return {
    unlock,
    muted:()=>muted,
    setMute(v){muted=v;try{localStorage.setItem(muteKey,v?'1':'0')}catch(_){}if(master)master.gain.setTargetAtTime(v?0:.6,now(),.02)},
    sfx(n,o){if(!ac||ac.state!=='running'||muted)return;const f=FX[n];f&&f(o)},
    crackle(v){if(crk)crk.gain.setTargetAtTime(v*.9,now(),.1)},
    /* v: how far the hush has swelled, 0..1 (0 = silent) */
    hush(v){if(hush)hush.gain.setTargetAtTime(v*.16,now(),.8)},
    /* v: the thorn wall's (the eel's) nearness 0..1 (0 = silent) */
    rumble(v){if(!rmb)return;near=v;const w=cur==='tide',gl=cur==='glass',em=cur==='ember';   /* in the Flood the eel's tide roars and builds in place of the thorns' rustle; in Crystals the sweep's drone rises */
      rmb.gain.setTargetAtTime(v*(w?.5:gl?.6:.9),now(),.15);rst.gain.setTargetAtTime(w||gl||em?0:v*v*.5,now(),.1);
      roar.gain.setTargetAtTime(w?v*1.1:0,now(),.25);roarF.frequency.setTargetAtTime(140+760*v*v,now(),.3);
      sweepG.gain.setTargetAtTime(gl?v*.22:0,now(),.2);sweepO.frequency.setTargetAtTime(48+90*v*v,now(),.4)},
    /* v: how near a live prism beam is, 0..1 (crystalart.js beamNear; 0 = silent) */
    hum(v){if(hum)hum.gain.setTargetAtTime(v*v*.07,now(),.08)},
    amb(name){
      if(!ac)return;
      if(name!==cur){for(const k in ambs)ambs[k].gain.setTargetAtTime(k===name?BED[k]:0,now(),.6);cur=name}
      if(name==='moss'&&!muted&&ac.state==='running'&&now()>drip){drip=now()+1.5+Math.random()*4;tone('sine',1200+Math.random()*900,400,.12,.05)}
    },
    suspend(){if(ac&&ac.state==='running')ac.suspend().catch(shut)},
    resume(){if(ac&&ac.state==='suspended')ac.resume().catch(shut)},
    destroy(){if(ac)ac.close().catch(shut);ac=null},
  };
}
