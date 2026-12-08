import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "secuencia",
  alias: ["musical", "notas"],
  category: "game",
  description: "Secuencia musical: repite la melodía creciente estilo Simón.",
  usage: ".secuencia",
  example: ".secuencia",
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
              data: Buffer.from(JSON.stringify({"response_id":"fd810fb3-bac6-4ec9-98fd-2f8831c169c8","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eee;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:620px;margin:auto;padding:16px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Secuencia</div></div>\n<div style=\"text-align:right\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">MEJOR</div><div id=\"best\" style=\"font-size:18px;font-weight:bold;color:#fff;text-shadow:0 0 10px rgba(108,92,231,.8)\">0</div></div>\n</div>\n<div style=\"padding:18px\">\n<div id=\"info\" style=\"text-align:center;margin-bottom:12px;font-size:13px;color:rgba(255,255,255,.6)\">Toca INICIAR para comenzar</div>\n<div id=\"round\" style=\"text-align:center;font-size:14px;font-weight:bold;color:#6c5ce7;margin-bottom:14px;display:none\">Ronda: 1</div>\n<canvas id=\"cv\" width=\"360\" height=\"360\" style=\"width:100%;height:auto;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.12);border-radius:12px;display:block;touch-action:manipulation\"></canvas>\n<div id=\"status\" style=\"text-align:center;margin-top:10px;font-size:12px;min-height:18px;font-weight:bold;color:#eaeaea\"></div>\n<div id=\"startBtn\" style=\"margin-top:12px;padding:14px;border-radius:12px;background:linear-gradient(135deg,#6c5ce7,#8e44ad);color:#fff;font-weight:bold;font-size:15px;text-align:center;box-shadow:0 6px 20px rgba(108,92,231,.4)\">🎵 INICIAR</div>\n<div id=\"restart\" style=\"margin-top:12px;padding:13px;border-radius:12px;background:linear-gradient(135deg,#6c5ce7,#8e44ad);color:#fff;font-weight:bold;font-size:15px;text-align:center;box-shadow:0 6px 20px rgba(108,92,231,.4);display:none\">🔄 REINICIAR</div>\n<div style=\"text-align:center;margin-top:8px;font-size:10px;color:rgba(255,255,255,.35)\">Repite la melodía • Créditos: Ai Miku</div>\n</div></div></div>\n\n<script>\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\n(function(){\nvar cv=document.getElementById('cv'),cx=cv.getContext('2d');\nvar info=document.getElementById('info'),roundEl=document.getElementById('round');\nvar statusEl=document.getElementById('status'),startBtn=document.getElementById('startBtn');\nvar restartBtn=document.getElementById('restart'),bestEl=document.getElementById('best');\nfunction tap(el,fn){var H=function(e){e.preventDefault();if(H.l)return;H.l=1;setTimeout(function(){H.l=0},120);var ev=e;var t=e.touches;if(e.clientX===undefined&&t&&t[0]){ev={clientX:t[0].clientX,clientY:t[0].clientY,preventDefault:function(){},target:e.target,touches:t};}fn.call(el,ev);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\n\n\n\nvar W=cv.width,H=cv.height;\nvar COLORS=['#e74c3c','#f1c40f','#2ecc71','#3498db'];\nvar LABELS=['Do','Mi','Sol','La'];\nvar FREQS=[261.63,329.63,392.00,440.00];\nvar PAD_R=52;\nvar pads=[\n {x:W/2,y:H/4,c:COLORS[0],label:LABELS[0],glow:0},\n {x:W*3/4,y:H/2,c:COLORS[1],label:LABELS[1],glow:0},\n {x:W/2,y:H*3/4,c:COLORS[2],label:LABELS[2],glow:0},\n {x:W/4,y:H/2,c:COLORS[3],label:LABELS[3],glow:0}\n];\nvar seq=[],round=1,playing=false,over=false,playerIdx=0;\nvar best=0,showingSeq=false,speed=800;\nvar audioCtx=null;\nfunction getAudio(){if(!audioCtx){try{audioCtx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return audioCtx}\nfunction tone(i,dur){\n try{\n  var a=getAudio();if(!a)return;\n  var o=a.createOscillator(),g=a.createGain();\n  o.type='sine';o.frequency.value=FREQS[i];\n  g.gain.setValueAtTime(0.35,a.currentTime);\n  g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(dur||0.3)/1000);\n  o.connect(g);g.connect(a.destination);\n  o.start();o.stop(a.currentTime+(dur||300)/1000);\n }catch(e){}\n}\nfunction loadBest(){try{var v=localStorage.getItem('secuencia_best');if(v&&!isNaN(parseInt(v,10)))return parseInt(v,10)}catch(e){}return 0}\nfunction saveBest(v){try{localStorage.setItem('secuencia_best',String(v))}catch(e){}}\nbest=loadBest();bestEl.textContent=best;\nfunction draw(){\n cx.clearRect(0,0,W,H);\n for(var i=0;i<pads.length;i++){\n  var p=pads[i];\n  cx.save();\n  if(p.glow>0){cx.shadowColor=p.c;cx.shadowBlur=20+p.glow*15}\n  cx.fillStyle=p.glow>0?p.c:'rgba(255,255,255,.08)';\n  cx.beginPath();cx.arc(p.x,p.y,PAD_R,0,Math.PI*2);cx.fill();\n  cx.strokeStyle=p.glow>0?'rgba(255,255,255,.5)':'rgba(255,255,255,.2)';\n  cx.lineWidth=2;cx.stroke();\n  cx.fillStyle=p.glow>0?'#fff':'rgba(255,255,255,.55)';\n  cx.font='bold 14px Arial';cx.textAlign='center';cx.textBaseline='middle';\n  cx.fillText(p.label,p.x,p.y);\n  cx.restore();\n  pads[i].glow=Math.max(0,pads[i].glow-0.05);\n }\n}\nfunction addNote(){seq.push(Math.floor(Math.random()*4))}\nfunction showSequence(){sfx(\"sine\",523,0.1);\n showingSeq=true;playing=false;playerIdx=0;\n info.textContent='Escucha...';\n statusEl.textContent='';\n var idx=0;\n function next(){\n  if(idx>=seq.length){showingSeq=false;playing=true;info.textContent='Tu turno';return}\n  var pi=seq[idx];\n  pads[pi].glow=1;tone(pi,speed*0.6);\n  setTimeout(function(){pads[pi].glow=0;idx++;setTimeout(next,speed*0.35)},speed*0.6);\n }\n next();\n}\n function startGame(){\n seq=[];round=1;over=false;playerIdx=0;playing=false;showingSeq=false;\n addNote();speed=800;\n info.textContent='Ronda 1';roundEl.style.display='block';roundEl.textContent='Ronda: 1';\n statusEl.textContent='Escucha la secuencia...';\n startBtn.style.display='none';restartBtn.style.display='none';\n draw();\n setTimeout(showSequence,600);\n}\nfunction padHit(i){\n if(!playing||over||showingSeq)return;\n tone(i,250);pads[i].glow=1;\n if(i===seq[playerIdx]){\n  playerIdx++;\n  if(playerIdx>=seq.length){\n   playing=false;\n   if(round>=best){best=round;saveBest(best);bestEl.textContent=best}\n   round++;playerIdx=0;addNote();\n   speed=Math.max(300,800-round*40);\n   info.textContent='¡Correcto!';\n   statusEl.textContent='';\n   roundEl.textContent='Ronda: '+round;\n   setTimeout(showSequence,1000);\n  }\n } else {\n  over=true;playing=false;\n  info.textContent='Game Over';\n  statusEl.textContent='Ronda alcanzada: '+(round);\n  restartBtn.style.display='block';startBtn.style.display='none';\n  ;\n }\n}\nfunction padAt(px,py){\n for(var i=0;i<pads.length;i++){\n  var dx=px-pads[i].x,dy=py-pads[i].y;\n  if(Math.sqrt(dx*dx+dy*dy)<=PAD_R)return i;\n }\n return -1;\n}\ntap(cv,function(e){\n e.preventDefault();\n if(over||showingSeq||!playing)return;\n var r=cv.getBoundingClientRect();\n var px=(e.clientX-r.left)*(W/r.width),py=(e.clientY-r.top)*(H/r.height);\n var idx=padAt(px,py);\n if(idx>=0)padHit(idx);\n});\ntap(startBtn,function(){startGame()});\ntap(restartBtn,function(){startGame()});\ndraw();\nwindow._playSeq=function(){showSequence()};\nwindow._tapPad=function(i){padHit(i)};\nwindow._state=function(){return{seq:seq.slice(),round:round,playing:playing,over:over,showingSeq:showingSeq,playerIdx:playerIdx,best:best,speed:speed}};\nwindow._start=function(){startGame()};\nwindow._reset=function(){seq=[];round=1;over=false;playing=false;showingSeq=false;playerIdx=0;speed=800;info.textContent='Toca INICIAR para comenzar';roundEl.style.display='none';statusEl.textContent='';startBtn.style.display='block';restartBtn.style.display='none';draw()};\n})();\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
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
    console.error('Error en secuencia:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
