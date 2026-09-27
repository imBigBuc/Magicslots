import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import "./styles.css";

const SYMBOLS=["🍒","🍋","🔔","⭐","💎","7️⃣"];
const PAYOUTS={"🍒":5,"🍋":8,"🔔":12,"⭐":20,"💎":40,"7️⃣":100};
const randomSymbol=()=>SYMBOLS[Math.floor(Math.random()*SYMBOLS.length)];
const makeReel=()=>Array.from({length:3},randomSymbol);
const makeReels=()=>Array.from({length:5},makeReel);
const STOP_TIMES=[850,1050,1250,1450,1650];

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
 const timers=useRef([]);

 useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);

 const canSpin=credits>=bet&&!spinning;

 function finishSpin(finalReels){
   const counts={};
   finalReels.forEach(reel=>{
     const symbol=reel[1];
     counts[symbol]=(counts[symbol]||0)+1;
   });
   const best=Math.max(...Object.values(counts));
   const winner=Object.keys(counts).find(s=>counts[s]===best);
   const payout=best>=3?Math.floor(bet*(PAYOUTS[winner]||0)/5):0;
   const jackpotWin=best===5&&winner==="7️⃣";
   const totalWin=payout+(jackpotWin?jackpot:0);
   const winning=winner&&best>=3?finalReels.map(reel=>reel[1]===winner):[];

   setWinningReels(winning);
   setWin(totalWin);
   if(totalWin){
     setCredits(c=>c+totalWin);
     setMessage(jackpotWin?"💰 JACKPOT! +"+totalWin+" CREDITS":"🎉 BIG WIN! +"+totalWin+" CREDITS");
   }else{
     setMessage("No win — spin again!");
   }
   setJackpot(j=>Math.min(100,j+Math.max(1,Math.floor(bet/10))));
   setSpinning(false);
 }

 function spin(){
   if(!canSpin)return;
   const finalReels=makeReels();
   timers.current.forEach(clearTimeout);
   timers.current=[];
   setSpinning(true);
   setWin(0);
   setWinningReels([]);
   setMessage("Spinning...");
   setCredits(c=>c-bet);
   setStopped([false,false,false,false,false]);
   setReels(makeReels());

   const active=[true,true,true,true,true];
   const shuffle=setInterval(()=>{
     setReels(current=>current.map((reel,i)=>active[i]?makeReel():reel));
   },75);
   timers.current.push(shuffle);

   STOP_TIMES.forEach((delay,i)=>{
     const timer=setTimeout(()=>{
       active[i]=false;
       setReels(current=>current.map((reel,index)=>index===i?finalReels[i]:reel));
       setStopped(current=>current.map((value,index)=>index===i?true:value));
       if(i===STOP_TIMES.length-1){
         clearInterval(shuffle);
         setTimeout(()=>finishSpin(finalReels),220);
       }
     },delay);
     timers.current.push(timer);
   });
 }

 return <main className="app">
  <header>
   <div className="brand">MAGIC<span>SLOTS</span></div>
   <div className="jackpot"><small>JACKPOT</small><strong>${jackpot}</strong></div>
  </header>

  <section className="machine">
   <div className="marquee">✨ MAGIC SLOTS ✨</div>
   <div className="reels">
    <div className="win-line"><span>WIN</span></div>
    {reels.map((reel,i)=>
      <div className={"reel "+(!stopped[i]?"reel-spinning":"reel-stopped")+" "+(winningReels[i]?"reel-win":"")} key={i}>
       {reel.map((symbol,j)=>
        <div className={"symbol "+(j===1?"center-symbol":"")} key={j}><span>{symbol}</span></div>
       )}
      </div>
    )}
   </div>
   <div className={"message "+(win?"winner":"")}>{message}</div>
   <div className="paytable">{SYMBOLS.map(symbol=><span key={symbol}>{symbol} ×{PAYOUTS[symbol]}</span>)}</div>
  </section>

  <section className="controls">
   <div className="balance"><small>CREDITS</small><strong>{credits.toLocaleString()}</strong></div>
   <div className="bet">
    <button aria-label="Decrease bet" onClick={()=>setBet(Math.max(1,bet-1))}>−</button>
    <div><small>BET</small><strong>{bet}</strong></div>
    <button aria-label="Increase bet" onClick={()=>setBet(Math.min(100,bet+1))}>+</button>
   </div>
   <button className={"spin "+(spinning?"spin-active":"")} disabled={!canSpin} onClick={spin}><span>{spinning?"SPINNING":"SPIN"}</span></button>
  </section>
  <p className="demo">DEMO PLAY • VIRTUAL CREDITS ONLY</p>
 </main>;
}

createRoot(document.getElementById("root")).render(<App/>);
