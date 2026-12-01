import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import "./styles.css";

const SYMBOLS=["🍒","🍋","🔔","⭐","💎","7️⃣"];
const PAYOUTS={"🍒":5,"🍋":8,"🔔":12,"⭐":20,"💎":40,"7️⃣":100};
const STOP_TIMES=[850,1050,1250,1450,1650];
const CONFETTI=Array.from({length:22},(_,i)=>i);
const randomSymbol=()=>SYMBOLS[Math.floor(Math.random()*SYMBOLS.length)];
const makeReel=()=>Array.from({length:3},randomSymbol);
const makeReels=()=>Array.from({length:5},makeReel);

function App(){
 const [reels,setReels]=useState(makeReels);
 const [credits,setCredits]=useState(1000);
 const [bet,setBet]=useState(10);
 const [spinning,setSpinning]=useState(false);
 const [stopped,setStopped]=useState([true,true,true,true,true]);
 const [message,setMessage]=useState("Good luck!");
 const [win,setWin]=useState(0);
 const [jackpot,setJackpot]=useState(100);
 const [winningReels,setWinningReels]=useState([]);
 const [muted,setMuted]=useState(false);
 const [celebrating,setCelebrating]=useState(false);
 const timers=useRef([]);
 const audioRef=useRef(null);
 const mutedRef=useRef(false);

 useEffect(()=>{mutedRef.current=muted;},[muted]);
 useEffect(()=>()=>timers.current.forEach(id=>{clearTimeout(id);clearInterval(id);}),[]);

 const canSpin=credits>=bet&&!spinning;

 function audio(){
   if(mutedRef.current)return null;
   const AudioContext=window.AudioContext||window.webkitAudioContext;
   if(!AudioContext)return null;
   if(!audioRef.current)audioRef.current=new AudioContext();
   if(audioRef.current.state==="suspended")audioRef.current.resume();
   return audioRef.current;
 }

 function tone(frequency,duration=.12,wave="sine",volume=.045,delay=0){
   const ctx=audio();
   if(!ctx)return;
   const osc=ctx.createOscillator();
   const gain=ctx.createGain();
   const start=ctx.currentTime+delay;
   osc.type=wave;
   osc.frequency.setValueAtTime(frequency,start);
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(volume,start+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
   osc.connect(gain);gain.connect(ctx.destination);
   osc.start(start);osc.stop(start+duration+.02);
 }

 function playSpin(){tone(180,.22,"sawtooth",.025);tone(260,.2,"triangle",.018,.08);}
 function playStop(index){tone(420+index*75,.075,"square",.025);}
 function playClick(){tone(520,.055,"sine",.025);}
 function playWin(){
   [523,659,784,1047].forEach((frequency,i)=>tone(frequency,.28,"triangle",.06,i*.13));
 }
 function playJackpot(){
   [523,659,784,1047,1319,1568].forEach((frequency,i)=>tone(frequency,.38,"triangle",.07,i*.16));
 }

 function finishSpin(finalReels){
   const counts={};
   finalReels.forEach(reel=>{
     const symbol=reel[1];
     counts[symbol]=(counts[symbol]||0)+1;
   });
   const best=Math.max(...Object.values(counts));
   const winner=Object.keys(counts).find(symbol=>counts[symbol]===best);
   const payout=best>=3?Math.floor(bet*(PAYOUTS[winner]||0)/5):0;
   const jackpotWin=best===5&&winner==="7️⃣";
   const totalWin=payout+(jackpotWin?jackpot:0);
   const winning=winner&&best>=3?finalReels.map(reel=>reel[1]===winner):[];

   setWinningReels(winning);
   setWin(totalWin);
   setCelebrating(totalWin>0);
   if(totalWin){
     setCredits(current=>current+totalWin);
     setMessage(jackpotWin?"💰 JACKPOT! +"+totalWin+" CREDITS":"🎉 BIG WIN! +"+totalWin+" CREDITS");
     if(jackpotWin)playJackpot();else playWin();
   }else{
     setMessage("No win — spin again!");
   }
   setJackpot(current=>Math.min(100,current+Math.max(1,Math.floor(bet/10))));
   setSpinning(false);
 }

 function spin(){
   if(!canSpin)return;
   const finalReels=makeReels();
   timers.current.forEach(id=>{clearTimeout(id);clearInterval(id);});
   timers.current=[];
   setSpinning(true);
   setWin(0);
   setCelebrating(false);
   setWinningReels([]);
   setMessage("Spinning...");
   setCredits(current=>current-bet);
   setStopped([false,false,false,false,false]);
   setReels(makeReels());
   playSpin();

   const active=[true,true,true,true,true];
   const shuffle=setInterval(()=>{
     setReels(current=>current.map((reel,index)=>active[index]?makeReel():reel));
   },75);
   timers.current.push(shuffle);

   STOP_TIMES.forEach((delay,index)=>{
     const timer=setTimeout(()=>{
       active[index]=false;
       setReels(current=>current.map((reel,i)=>i===index?finalReels[index]:reel));
       setStopped(current=>current.map((value,i)=>i===index?true:value));
       playStop(index);
       if(index===STOP_TIMES.length-1){
         clearInterval(shuffle);
         const finishTimer=setTimeout(()=>finishSpin(finalReels),220);
         timers.current.push(finishTimer);
       }
     },delay);
     timers.current.push(timer);
   });
 }

 function changeBet(amount){
   if(spinning)return;
   playClick();
   setBet(current=>Math.min(100,Math.max(1,current+amount)));
 }

 function toggleMute(){
   setMuted(current=>{
     const next=!current;
     mutedRef.current=next;
     if(!next)tone(660,.08,"sine",.025);
     return next;
   });
 }

 return <main className="app">
  {celebrating&&<div className="celebration" aria-hidden="true">
   {CONFETTI.map(index=><span className="confetti" key={index} style={{left:(index*47)%100+"%",animationDelay:(index%8)*.09+"s", "--drift":((index%5)-2)*34+"px"}}>{index%3===0?"💰":index%3===1?"✨":"⭐"}</span>)}
  </div>}
  <header>
   <div className="brand">MAGIC<span>SLOTS</span></div>
   <div className="header-actions">
    <button className="sound-toggle" onClick={toggleMute} aria-label={muted?"Turn sound on":"Mute sound"}>{muted?"🔇":"🔊"} <span>{muted?"SOUND OFF":"SOUND ON"}</span></button>
    <div className="jackpot"><small>JACKPOT</small><strong>${jackpot}</strong></div>
   </div>
  </header>

  <section className="machine">
   <div className="marquee">✨ MAGIC SLOTS ✨</div>
   <div className="reels">
    <div className="win-line"><span>WIN</span></div>
    {reels.map((reel,index)=>
      <div className={"reel "+(!stopped[index]?"reel-spinning":"reel-stopped")+" "+(winningReels[index]?"reel-win":"")} key={index}>
       {reel.map((symbol,row)=><div className={"symbol "+(row===1?"center-symbol":"")} key={row}><span>{symbol}</span></div>)}
      </div>
    )}
   </div>
   <div className={"message "+(win?"winner":"")}>{message}</div>
   <div className="paytable">{SYMBOLS.map(symbol=><span key={symbol}>{symbol} ×{PAYOUTS[symbol]}</span>)}</div>
  </section>

  <section className="controls">
   <div className="balance"><small>CREDITS</small><strong>{credits.toLocaleString()}</strong></div>
   <div className="bet">
    <button aria-label="Decrease bet" disabled={spinning||bet<=1} onClick={()=>changeBet(-1)}>−</button>
    <div><small>BET</small><strong>{bet}</strong></div>
    <button aria-label="Increase bet" disabled={spinning||bet>=100} onClick={()=>changeBet(1)}>+</button>
   </div>
   <button className={"spin "+(spinning?"spin-active":"")} disabled={!canSpin} onClick={spin}><span>{spinning?"SPINNING":"SPIN"}</span></button>
  </section>
  <p className="demo">DEMO PLAY • VIRTUAL CREDITS ONLY</p>
 </main>;
}

createRoot(document.getElementById("root")).render(<App/>);
