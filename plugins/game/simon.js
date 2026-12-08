import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "simon",
  alias: ["simondice"],
  category: "game",
  description: "Juego de memoria Simón.",
  usage: ".simon",
  example: ".simon",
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
              data: Buffer.from(JSON.stringify({"response_id":"e9fc3972-f583-4e9c-b6a4-f8a7766acc19","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eee;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:620px;margin:auto;padding:16px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Simón Dice</div></div>\n<div style=\"text-align:right\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">RÉCORD</div><div id=\"best\" style=\"font-size:18px;font-weight:bold;color:#6c5ce7;text-shadow:0 0 10px rgba(108,92,231,.8)\">0</div></div>\n</div>\n<div style=\"padding:18px 18px 16px\">\n<div style=\"display:flex;gap:14px;justify-content:center;margin-bottom:12px\">\n<div style=\"text-align:center;flex:1;max-width:120px\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">RONDA</div><div id=\"round\" style=\"font-size:18px;font-weight:bold;color:#fff\">0</div></div>\n<div style=\"text-align:center;flex:1;max-width:120px\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">SECUENCIA</div><div id=\"seqLen\" style=\"font-size:18px;font-weight:bold;color:#fff\">0</div></div>\n</div>\n<canvas id=\"simon\" width=\"320\" height=\"320\" style=\"width:100%;max-width:340px;height:auto;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.12);border-radius:12px;display:block;margin:0 auto;touch-action:manipulation\"></canvas>\n<div id=\"msg\" style=\"text-align:center;margin-top:10px;font-size:15px;font-weight:bold;color:rgba(255,255,255,.85);min-height:22px\">Toca para empezar</div>\n<div style=\"text-align:center;font-size:12px;color:rgba(255,255,255,.55)\">Repite la secuencia</div>\n<div style=\"text-align:center;margin-top:8px;font-size:10px;color:rgba(255,255,255,.35)\">Memoria y reflejos • Créditos: Ai Miku</div>\n</div></div></div>\n\n<script>\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\n\nconst c=document.getElementById('simon'),x=c.getContext('2d'),roundEl=document.getElementById('round'),seqLenEl=document.getElementById('seqLen'),bestEl=document.getElementById('best'),msgEl=document.getElementById('msg');\nfunction tap(el,fn){const H=e=>{e.preventDefault();if(H.l)return;H.l=1;setTimeout(()=>{H.l=0},120);let ev=e;const t=e.touches;if(e.clientX===undefined&&t&&t[0]){ev={clientX:t[0].clientX,clientY:t[0].clientY,preventDefault:function(){},target:e.target,touches:t};}fn.call(el,ev);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\n\n\nconst COLORS=['#e74c3c','#2ecc71','#3498db','#f1c40f'];\nconst COLS_OFF=['#7e2a22','#1c7a44','#1f5f8d','#8a730a'];\nconst N=4,PAD=18,GAP=12,HW=(320-GAP-2*PAD)/2,HH=(320-GAP-2*PAD)/2,FLASH=500;\nlet seq=[],playerIdx=0,playing=false,over=false,active=-1;\nlet best=0;\ntry{best=parseInt(localStorage.getItem('simon_best')||'0',10)||0;}catch(e){}\nbestEl.textContent=best;\nfunction padRect(i){const col=i%2,row=Math.floor(i/2);return [PAD+col*(HW+GAP),PAD+row*(HH+GAP),HW,HH];}\nfunction drawPad(i,on){\n  const r=padRect(i),px=r[0],py=r[1],w=r[2],h=r[3];\n  x.save();\n  x.beginPath();\n  x.moveTo(px+28,py);\n  x.arcTo(px+w,py,px+w,py+h,28);\n  x.arcTo(px+w,py+h,px+w-28,py+h,28);\n  x.arcTo(px,py+h,px,py+h-28,28);\n  x.arcTo(px,py,px+28,py,28);\n  x.closePath();\n  x.fillStyle=on?COLORS[i]:COLS_OFF[i];\n  if(on){x.shadowColor=COLORS[i];x.shadowBlur=28;}\n  x.fill();\n  x.restore();\n  x.save();\n  x.fillStyle='rgba(0,0,0,.28)';\n  x.font='bold 42px Arial';\n  x.textAlign='center';x.textBaseline='middle';\n  x.fillText(i+1,px+w/2,py+h/2);\n  x.restore();\n}\nfunction drawAll(){x.clearRect(0,0,320,320);for(let i=0;i<N;i++)drawPad(i,i===active);}\nfunction padAt(e){\n  const rect=c.getBoundingClientRect();\n  const scale=rect.width?320/rect.width:1;\n  const px=(e.clientX-rect.left)*scale,py=(e.clientY-rect.top)*scale;\n  for(let i=0;i<N;i++){const r=padRect(i);if(px>=r[0]&&px<=r[0]+r[2]&&py>=r[1]&&py<=r[1]+r[3])return i;}\n  return -1;\n}\nfunction render(){drawAll();}\nfunction setMsg(t,col){msgEl.textContent=t;msgEl.style.color=col||'rgba(255,255,255,.85)';}\nfunction flash(i){active=i;drawAll();}\nfunction endRound(){\n  over=true;playing=false;\n  const r=Math.max(0,seq.length-1);\n  roundEl.textContent=r;seqLenEl.textContent=seq.length;\n  if(r>best){best=r;bestEl.textContent=best;try{localStorage.setItem('simon_best',String(best));}catch(e){}}\n  setMsg('💀 Ronda '+r+' · Toca para reiniciar','#e74c3c');\n  ;\n}\nfunction playSeq(idx){\n  if(over)return;\n  playerIdx=0;playing=true;\n  if(idx>=seq.length){setTimeout(function(){playing=false;playerIdx=0;drawAll();},1);return;}\n  flash(seq[idx]);\n  setTimeout(function(){active=-1;drawAll();setTimeout(function(){playSeq(idx+1);},200);},FLASH);\n}\nfunction addStep(){\n  if(over)return;\n  seq.push(Math.floor(Math.random()*N));\n  roundEl.textContent=Math.max(0,seq.length-1);\n  seqLenEl.textContent=seq.length;\n  setTimeout(function(){playSeq(0);},400);\n}\nfunction startGame(){\n  seq=[];playerIdx=0;playing=false;over=false;active=-1;\n  roundEl.textContent=0;seqLenEl.textContent=0;\n  \n  setMsg('Mira la secuencia…','rgba(255,255,255,.85)');\n  drawAll();\n  addStep();\n}\nfunction onTap(i){\n  if(over||playing||seq.length===0)return;\n  sfx(\"sine\",[440,554,659,880][seq[i]]||440,0.15);flash(i);\n  if(i===seq[playerIdx]){\n    playerIdx++;\n    setTimeout(function(){active=-1;drawAll();},200);\n    if(playerIdx>=seq.length){\n      setTimeout(function(){setMsg('¡Bien! +1','#2ecc71');addStep();},350);\n    }\n  }else{\n    setTimeout(function(){active=-1;drawAll();endRound();},200);\n  }\n}\ntap(c,function(e){e.preventDefault();if(over||seq.length===0){startGame();return;}const i=padAt(e);if(i>=0)onTap(i);});\ndrawAll();\nsetMsg('Toca para empezar','rgba(255,255,255,.85)');\n\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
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
    console.error('Error en simon:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
