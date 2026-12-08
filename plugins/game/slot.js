import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "slot",
  alias: ["tragaperras","tragamonedas","casino","slotmachine"],
  category: "game",
  description: "Máquina tragamonedas: gira y gana.",
  usage: ".slot",
  example: ".slot",
  isOwner: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  isEnabled: true,
}

async function handler(m, { sock }) {
  const from = m.chat
  try {
    const msgContent = {
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2,
        botMetadata: {
          pluginMetadata: {},
          richResponseSourcesMetadata: { sources: [] }
        },
        },
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            messageType: 1,
            submessages: [
              {
                messageType: 2,
                messageText: tituloTarjeta()
              }
            ],
            unifiedResponse: {
              data: Buffer.from(JSON.stringify({"response_id":"5cfae293-4a38-420a-9f57-ed497252ee9b","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eee;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:620px;margin:auto;padding:16px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Slot Machine</div></div>\n<div style=\"text-align:right\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">APUESTA</div><div id=\"betHead\" style=\"font-size:18px;font-weight:bold;color:#f1c40f\">10 🪙</div></div>\n</div>\n<div style=\"padding:18px\">\n<canvas id=\"reels\" width=\"420\" height=\"360\" style=\"width:100%;height:auto;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.12);border-radius:12px;display:block\"></canvas>\n<div id=\"betRow\" style=\"display:flex;gap:8px;margin-bottom:12px;justify-content:center\">\n<span style=\"font-size:12px;color:rgba(255,255,255,.6);align-self:center\">APUESTA</span>\n<div id=\"b10\" class=\"betBtn\" style=\"padding:8px 14px;border-radius:10px;background:rgba(255,255,255,.08);border:2px solid rgba(108,92,231,.7);color:#fff;font-size:13px;font-weight:bold;text-align:center\">10</div>\n<div id=\"b25\" class=\"betBtn\" style=\"padding:8px 14px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.7);font-size:13px;font-weight:bold;text-align:center\">25</div>\n<div id=\"b50\" class=\"betBtn\" style=\"padding:8px 14px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.7);font-size:13px;font-weight:bold;text-align:center\">50</div>\n</div>\n<div style=\"display:flex;justify-content:space-between;margin-top:12px;gap:10px\">\n<div><span style=\"font-size:11px;color:rgba(255,255,255,.5)\">SALDO</span><div id=\"coins\" style=\"font-size:20px;font-weight:bold;color:#2ecc71\">100</div></div>\n<div style=\"flex:1;text-align:center\"><span style=\"font-size:11px;color:rgba(255,255,255,.5)\">MEJOR PREMIO</span><div id=\"best\" style=\"font-size:20px;font-weight:bold;color:#f1c40f\">0</div></div>\n<div style=\"text-align:right\"><span style=\"font-size:11px;color:rgba(255,255,255,.5)\">MULTIPLICADORES</span><div style=\"font-size:11px;color:#eaeaea;line-height:1.7\">🍒x2 🔔x3 ⭐x5 💎x8<br>🃏x15 7️⃣x40 💣x100</div></div>\n</div>\n<div id=\"msg\" style=\"text-align:center;margin-top:10px;min-height:22px;font-size:14px;font-weight:bold;color:#eaeaea\"></div>\n<div id=\"spinBtn\" style=\"padding:16px;border-radius:12px;background:linear-gradient(135deg,#6c5ce7,#8e44ad);color:#fff;font-weight:bold;font-size:17px;text-align:center;box-shadow:0 6px 20px rgba(108,92,231,.4)\">🎰 GIRAR</div>\n<div id=\"resetBtn\" style=\"margin-top:8px;padding:10px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:#eaeaea;font-size:12px;text-align:center\">🔄 Reiniciar</div>\n</div>\n<div style=\"text-align:center;padding:10px;font-size:10px;color:rgba(255,255,255,.35)\">Toca para girar • Créditos: Ai Miku</div>\n\n</div></div>\n\n<script>\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\n\nconst cv=document.getElementById('reels'),ctx=cv.getContext('2d');\nconst coinsEl=document.getElementById('coins'),bestEl=document.getElementById('best'),msgEl=document.getElementById('msg'),spinBtn=document.getElementById('spinBtn'),resetBtn=document.getElementById('resetBtn'),betHead=document.getElementById('betHead'),b10=document.getElementById('b10'),b25=document.getElementById('b25'),b50=document.getElementById('b50');\nconst W=cv.width,H=cv.height;\nconst SYMS=['🍒','🔔','⭐','💎','🃏','7️⃣','💣'];\nconst MULT={'🍒':2,'🔔':3,'⭐':5,'💎':8,'🃏':15,'7️⃣':40,'💣':100};\nconst BETS=[10,25,50];\nlet bet=10,coins=100,best=0,winAmt=0,spinning=false,result=[null,null,null],lastLine='',forcedArr=null,freeSpins=0,streak=0,shine=0;\nfunction rs(){return SYMS[Math.floor(Math.random()*SYMS.length)];}\nfunction payOf(a,b,c){\n  const bombs=(a==='💣'?1:0)+(b==='💣'?1:0)+(c==='💣'?1:0);\n  if(bombs>=2)return{m:1,multi:bombs===3?100:15,line:bombs===3?'💣💣💣 ¡BOMBA TOTAL! x100':'💣💣 ¡BOMBA! x15'};\n  if(bombs===1)return{m:1,multi:2,line:'💣 ¡BOOM! x2'};\n  if(a===b&&b===c)return{m:1,multi:MULT[a]||5,line:'🎯 '+a+a+a+' ¡3 IGUALES! x'+(MULT[a]||5)};\n  if(a===b||b===c)return{m:1,multi:2,line:'🎲 Pareja • x2'};\n  return{m:0,multi:0,line:'💤 Sin premio'};\n}\nfunction rr(x0,y0,x1,y1,r){ctx.beginPath();ctx.moveTo(x0+r,y0);ctx.arcTo(x1,y0,x1,y1,r);ctx.arcTo(x1,y1,x0,y1,r);ctx.arcTo(x0,y1,x0,y0,r);ctx.arcTo(x0,y0,x1,y0,r);ctx.closePath();}\nfunction draw(){\n  ctx.clearRect(0,0,W,H);\n  ctx.fillStyle='rgba(255,255,255,.04)';rr(10,10,W-20,H-20,18);ctx.fill();\n  ctx.fillStyle='rgba(108,92,231,.10)';rr(30,90,W-30,270,20);ctx.fill();\n  ctx.strokeStyle='rgba(108,92,231,.30)';ctx.lineWidth=2;rr(30,90,W-30,270,20);ctx.stroke();\n  const colW=104,startX=54,topY=110,rowH=140,gap=16;\n  for(let i=0;i<3;i++){\n    const x=startX+i*(colW+gap);\n    ctx.fillStyle='rgba(255,255,255,.07)';rr(x,topY,x+colW,topY+rowH,14);ctx.fill();\n    ctx.strokeStyle=result[i]?'rgba(108,92,231,.95)':'rgba(255,255,255,.18)';ctx.lineWidth=2;rr(x,topY,x+colW,topY+rowH,14);ctx.stroke();\n    let sym=result[i];if(sym===null)sym=SYMS[Math.floor(Math.random()*SYMS.length)];\n    ctx.font='70px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';\n    ctx.fillText(sym,x+colW/2,topY+rowH/2);\n  }\n  if(shine>0){ctx.fillStyle='rgba(255,255,255,'+(shine/40*0.35)+')';ctx.fillRect(30,90,W-60,180);shine--;}\n}\nfunction updateHUD(){coinsEl.textContent=coins;bestEl.textContent=best;betHead.textContent=bet+' 🪙';[b10,b25,b50].forEach(function(b){b.style.borderColor=parseInt(b.getAttribute('data-v'))===bet?'rgba(108,92,231,.95)':'rgba(255,255,255,.14)';b.style.color=parseInt(b.getAttribute('data-v'))===bet?'#fff':'rgba(255,255,255,.7)';});}\nfunction setBet(v){if(spinning)return;bet=v;updateHUD();sfx('sine',v*10+200,0.08);}\nfunction spinOutcome(arr){forcedArr=arr&&arr.length===3?arr.slice():null;}\nfunction doSpin(){\n  if(spinning)return;\n  if(coins<bet){lastLine='❌ No tienes monedas';msgEl.textContent=lastLine;return;}\n  coins-=bet;spinning=true;sfx('square',300,0.08);msgEl.textContent='🎰 Girando...';\n  const land=forcedArr||[rs(),rs(),rs()];forcedArr=null;\n  for(let i=0;i<3;i++){setTimeout(function(){result[i]=land[i];draw();},i*150);}\n  setTimeout(function(){\n    spinning=false;\n    const p=payOf(land[0],land[1],land[2]);\n    let won=0;\n    if(p.m>0){\n      won=bet*(p.multi||0);\n      if(land[0]==='7️⃣'&&land[1]==='7️⃣'&&land[2]==='7️⃣'){freeSpins+=3;won+=bet*5;}\n      streak=0;shine=40;\n    }else{\n      streak++;\n      if(streak>=3){won=bet;streak=0;shine=30;}\n    }\n    winAmt=won;\n    coins+=won;lastLine=p.line+(won>0?'  +'+won+' 🪙':'');\n    if(won>best){best=won;try{localStorage.setItem('slot_best',String(best));}catch(e){}}\n    msgEl.textContent=lastLine;updateHUD();draw();\n    if(won>0){sfx('sine',800,0.2);setTimeout(function(){sfx('sine',1100,0.2)},120);}else{sfx('sine',200,0.15);}\n  },500);\n}\nfunction resetSlot(){coins=100;winAmt=0;spinning=false;result=[null,null,null];forcedArr=null;lastLine='';freeSpins=0;streak=0;msgEl.textContent='';updateHUD();draw();}\nfunction tap(el,fn){const H=e=>{e.preventDefault();if(H.l)return;H.l=1;setTimeout(()=>{H.l=0},120);fn.call(el,e);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\n[b10,b25,b50].forEach(function(b,i){b.setAttribute('data-v',BETS[i]);tap(b,function(e){e.stopPropagation();setBet(BETS[i]);});});\ntap(spinBtn,function(){doSpin();});\ntap(resetBtn,function(){resetSlot();});\nwindow.addEventListener('keydown',function(e){if(e.key===' '||e.code==='Space'){e.preventDefault();doSpin();}});\n(function(){let s=null;try{s=localStorage.getItem('slot_best');}catch(e){}if(s){best=parseInt(s,10)||0;}updateHUD();draw();})();\nwindow.spinOutcome=spinOutcome;\nwindow.spin=doSpin;\nwindow.resetSlot=resetSlot;\nwindow.payOf=payOf;\nwindow.SYMS=SYMS;\nwindow.BET=bet;window.BETS=BETS;window.setBet=setBet;\nwindow.getState=function(){return{coins:coins,best:best,winAmt:winAmt,spinning:spinning,result:result.slice(),line:lastLine};};\n\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
            },
            contextInfo: {
              forwardingScore: 1,
              isForwarded: true,
              forwardedAiBotMessageInfo: { botJid: "0@bot", botName: tituloTarjeta() },
              forwardOrigin: 4,
            }
          }
        }
      }
    }
    await sock.relayMessage(from, msgContent, {})
  } catch (e) {
    console.error('Error en slot:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
