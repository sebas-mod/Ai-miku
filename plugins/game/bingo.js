import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "bingo",
  alias: ["loteria","carton"],
  category: "game",
  description: "Bingo/Lotería: marca tu cartón y canta BINGO.",
  usage: ".bingo",
  example: ".bingo",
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
              data: Buffer.from(JSON.stringify({"response_id":"0352eee3-a528-449c-bf41-1f11418e19d1","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eee;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:480px;margin:auto;padding:14px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Bingo</div></div>\n<div style=\"text-align:right\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">BOLA</div><div id=\"ball\" style=\"font-size:20px;font-weight:bold;color:#6c5ce7;text-shadow:0 0 10px rgba(108,92,231,.8)\">—</div></div>\n</div>\n<div style=\"padding:14px\">\n<canvas id=\"board\" width=\"440\" height=\"300\" style=\"width:100%;height:auto;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.12);border-radius:12px;display:block\"></canvas>\n<div style=\"display:flex;gap:8px;margin-top:12px\">\n<div id=\"drawBtn\" style=\"flex:1;padding:13px;border-radius:12px;background:linear-gradient(135deg,#6c5ce7,#8e44ad);color:#fff;font-weight:bold;font-size:15px;text-align:center;box-shadow:0 6px 20px rgba(108,92,231,.4)\">🔢 SACAR BOLA</div>\n<div id=\"newBtn\" style=\"flex:1;padding:13px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff;font-weight:bold;font-size:15px;text-align:center\">🔁 NUEVO CARTÓN</div>\n</div>\n<div style=\"display:flex;gap:6px;margin-top:10px\">\n<div id=\"speedBtn\" style=\"flex:1;padding:10px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff;font-weight:bold;font-size:12px;text-align:center\">⚡ VELOCIDAD: Normal</div>\n<div id=\"manualBtn\" style=\"flex:1;padding:10px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff;font-weight:bold;font-size:12px;text-align:center\">✋ Marcar: Auto</div>\n</div>\n<div id=\"stats\" style=\"display:flex;justify-content:space-between;margin-top:8px;font-size:12px;color:rgba(255,255,255,.55)\">\n<div>Sacadas: <span id=\"sacadas\" style=\"color:#fff\">0</span></div><div>Marcadas: <span id=\"marcadas\" style=\"color:#fff\">0</span></div><div>Best: <span id=\"best\" style=\"color:#f1c40f\">—</span></div>\n</div>\n<div id=\"msg\" style=\"text-align:center;margin-top:8px;min-height:22px;font-size:14px;font-weight:bold;color:rgba(255,255,255,.85)\"></div>\n</div>\n<div style=\"text-align:center;padding:8px;border-top:1px solid rgba(255,255,255,.12);font-size:10px;color:rgba(255,255,255,.35)\">Completa una línea y gana • Créditos: Ai Miku</div>\n\n</div></div>\n\n<script>\n\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\n\n\nconst cv=document.getElementById('board'),x=cv.getContext('2d'),ballEl=document.getElementById('ball'),msgEl=document.getElementById('msg'),sacadasEl=document.getElementById('sacadas'),marcadasEl=document.getElementById('marcadas'),bestEl=document.getElementById('best'),drawBtn=document.getElementById('drawBtn'),newBtn=document.getElementById('newBtn'),speedBtn=document.getElementById('speedBtn'),manualBtn=document.getElementById('manualBtn');\nconst ROWS=5,COLS=5;\nconst LETTERS=['B','I','N','G','O'];\nlet grid=[],marked,ballsOut=[],ballCount=0,over=false;let speedMode=0;const SPEEDS=[{name:'Normal',iv:2200},{name:'Rápido',iv:1100},{name:'Turbo',iv:500}];let manualMode=false,speedTimer=null;\nfunction genGrid(){const g=[],used=new Set();for(let r=0;r<ROWS;r++){const row=[];for(let c=0;c<COLS;c++){const lo=c*15+1;let v;do{v=lo+Math.floor(Math.random()*15);}while(used.has(v));used.add(v);row.push(v);}g.push(row);}return g;}\nfunction toggleSpeed(){speedMode=(speedMode+1)%SPEEDS.length;speedBtn.textContent='⚡ VELOCIDAD: '+SPEEDS[speedMode].name;sfx('sine',400+speedMode*200,0.08);if(speedTimer){clearInterval(speedTimer);speedTimer=null;if(speedMode>0)startSpeed();}}\nfunction toggleManual(){manualMode=!manualMode;manualBtn.textContent='✋ Marcar: '+(manualMode?'Manual':'Auto');manualBtn.style.borderColor=manualMode?'#f1c40f':'rgba(255,255,255,.15)';sfx('sine',500,0.08);}\nfunction startSpeed(){if(speedTimer)clearInterval(speedTimer);speedTimer=setInterval(()=>{if(!over)drawBall();if(over&&speedTimer){clearInterval(speedTimer);speedTimer=null;}},SPEEDS[speedMode].iv);}\nfunction resetGame(){grid=genGrid();marked=[];for(let r=0;r<ROWS;r++)marked.push(new Array(COLS).fill(false));marked[2][2]=true;ballsOut=[];ballCount=0;over=false;ballEl.textContent='—';msgEl.innerHTML='';sacadasEl.textContent='0';render();}\nfunction drawBall(){if(over)return;let n;do{n=1+Math.floor(Math.random()*75);}while(ballsOut.includes(n));ballsOut.push(n);sfx('sine',600,0.08);ballCount=ballsOut.length;ballEl.textContent=LETTERS[Math.floor((n-1)/15)]+n;if(!manualMode){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(grid[r][c]===n)marked[r][c]=true;}}updateStats();draw();checkWin();}\nfunction checkWin(){const mark=(r,c)=>marked[r][c];\n  let lines=[];\n  for(let r=0;r<ROWS;r++){let ok=true;for(let c=0;c<COLS;c++)if(!mark(r,c))ok=false;if(ok)lines.push('fila '+(r+1));}\n  for(let c=0;c<COLS;c++){let ok=true;for(let r=0;r<ROWS;r++)if(!mark(r,c))ok=false;if(ok)lines.push('columna '+(c+1));}\n  let d1=true,d2=true;for(let i=0;i<5;i++){if(!mark(i,i))d1=false;if(!mark(i,4-i))d2=false;}if(d1)lines.push('diagonal');if(d2)lines.push('diagonal');\n  if(lines.length){over=true;sfx('sine',1047,0.25);let marca=ballCount;if(loadBest()===null||marca<loadBest())saveBest(marca);updateStats();msgEl.innerHTML='<span style=\"color:#2ecc71\">🎉 ¡BINGO! Línea completa: '+lines.join(' + ')+' en '+ballCount+' bola(s)</span>';draw();}}\nfunction loadBest(){try{const v=localStorage.getItem('bingo_best');return v===null?null:Number(v);}catch(e){return null;}}\nfunction saveBest(v){try{localStorage.setItem('bingo_best',String(v));}catch(e){}}\nfunction updateStats(){sacadasEl.textContent=ballCount;let n=0;for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(marked[r][c])n++;marcadasEl.textContent=n;const b=loadBest();bestEl.textContent=b===null?'—':b;}\nfunction draw(){x.clearRect(0,0,440,300);const x0=6,y0=10,cw=85,ch=44;\n  x.font='bold 12px Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.5)';\n  for(let c=0;c<COLS;c++)x.fillText(LETTERS[c],x0+c*cw+cw/2,y0+ch/2);\n  x.strokeStyle='rgba(255,255,255,.12)';for(let c=0;c<COLS;c++)for(let r=0;r<ROWS;r++){\n    const px=x0+c*cw,py=y0+(r+1)*ch;\n    x.strokeRect(px,py,cw,ch);\n    if(marked[r][c]){x.fillStyle='rgba(46,204,113,.45)';x.fillRect(px+1,py+1,cw-2,ch-2);}\n    x.fillStyle=marked[r][c]?'#2ecc71':'#eaeaea';\n    x.font='bold 16px Arial';x.fillText(grid[r][c],px+cw/2,py+ch/2);\n  }\n  x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,0,440,y0);\n}\nfunction render(){updateStats();draw();}\ntap(drawBtn,e=>{e.preventDefault();drawBall();});\nfunction tap(el,fn){const H=e=>{e.preventDefault();if(H.l)return;H.l=1;setTimeout(()=>{H.l=0},120);let ev=e;const t=e.touches;if(e.clientX===undefined&&t&&t[0]){ev={clientX:t[0].clientX,clientY:t[0].clientY,preventDefault:function(){},target:e.target,touches:t};}fn(ev);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\ntap(newBtn,()=>{resetGame();});\nnewBtn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();resetGame();}});\ndrawBtn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();drawBall();}});\ndrawBtn.setAttribute('tabindex','0');newBtn.setAttribute('tabindex','0');\ntap(cv,e=>{if(!manualMode||over)return;const rect=cv.getBoundingClientRect();const mx=(e.clientX-rect.left)*(440/rect.width);const my=(e.clientY-rect.top)*(300/rect.height);const x0=6,y0=10,cw=85,ch=44;for(let xc=0;xc<COLS;xc++)for(let yr=0;yr<ROWS;yr++){const px=x0+xc*cw,py=y0+(yr+1)*ch;if(mx>=px&&mx<px+cw&&my>=py&&my<py+ch){const ball=grid[yr][xc];if(ballsOut.includes(ball)){marked[yr][xc]=!marked[yr][xc];sfx('sine',marked[yr][xc]?800:400,0.06);updateStats();draw();checkWin();}else{sfx('sawtooth',200,0.1);msgEl.innerHTML='<span style=\"color:#e67e22\">⚠️ La bola '+ball+' aún no salió</span>';setTimeout(()=>{if(!over)msgEl.innerHTML='';},1500);}break;}}});\ntap(speedBtn,()=>{toggleSpeed();});\ntap(manualBtn,()=>{toggleManual();});\nresetGame();\n\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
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
    console.error('Error en bingo:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
