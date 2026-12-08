import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "tateti",
  alias: ["tres_en_raya","ttt"],
  category: "game",
  description: "Juego Tateti (tres en raya) interactivo: de a 2 o contra el bot.",
  usage: ".tateti",
  example: ".tateti",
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
              data: Buffer.from(JSON.stringify({"response_id":"6a33a496-50a6-4a71-a419-3aeda45e98a7","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eee;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:620px;margin:auto;padding:16px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Tateti</div></div>\n<div style=\"text-align:right\"><div id=\"turn\" style=\"font-size:16px;font-weight:bold;color:#6c5ce7;text-shadow:0 0 10px rgba(108,92,231,.85)\">Turno: X</div><div id=\"result\" style=\"font-size:10px;color:rgba(255,255,255,.4);margin-top:2px\">Elige modo y toca una celda</div></div>\n</div>\n<div style=\"padding:18px\">\n<div style=\"display:flex;gap:8px;margin-bottom:12px;justify-content:center\">\n<div id=\"btn2p\" style=\"flex:1;text-align:center;padding:10px 8px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);font-weight:bold;font-size:14px;color:#fff\">👥 De a 2</div>\n<div id=\"btnBot\" style=\"flex:1;text-align:center;padding:10px 8px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);font-weight:bold;font-size:14px;color:#fff\">🤖 Vs Bot</div>\n</div>\n<canvas id=\"game\" width=\"450\" height=\"450\" style=\"width:100%;height:auto;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.12);border-radius:12px;display:block;touch-action:none\"></canvas>\n<div id=\"restart\" style=\"text-align:center;padding:11px 8px;margin-top:12px;border-radius:10px;background:rgba(108,92,231,.22);border:1px solid rgba(108,92,231,.5);font-weight:bold;font-size:15px;color:#fff\">🔄 Reiniciar</div>\n<div style=\"text-align:center;margin-top:10px;font-size:12px;color:rgba(255,255,255,.55)\">X ➤ Ai Miku &nbsp;|&nbsp; O ➤ rival</div>\n<div style=\"text-align:center;margin-top:8px;font-size:10px;color:rgba(255,255,255,.35)\">Toca para jugar • Créditos: Ai Miku</div>\n\n</div></div></div>\n\n<script>\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\nconst c=document.getElementById('game'),x=c.getContext('2d'),turnEl=document.getElementById('turn'),resEl=document.getElementById('result');\nconst btn2p=document.getElementById('btn2p'),btnBot=document.getElementById('btnBot'),rBtn=document.getElementById('restart');\nconst SIZE=450,G=150,pad=8;\nlet board,player,over,winnerLine,flash,mode='2p',botTurn=false;\nfunction setBtn(){btn2p.style.outline=mode==='2p'?'3px solid #6c5ce7':'3px solid transparent';btnBot.style.outline=mode==='bot'?'3px solid #6c5ce7':'3px solid transparent'}\nfunction turnText(){return player==='X'?'Turno: X':'Le toca al círculo (O)'}\nfunction turnColor(){return player==='X'?'#eaeaea':'#6c5ce7'}\nfunction reset(){board=Array(9).fill(null);player='X';over=false;winnerLine=null;flash=0;botTurn=false;turnEl.textContent=turnText();turnEl.style.color=turnColor();resEl.textContent='Toca una celda para jugar'}\nfunction checkWinner(b){const w=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];for(const tri of w){const[a,bb,cc]=tri;if(b[a]&&b[a]===b[bb]&&b[a]===b[cc])return tri}return null}\nfunction emptyCells(){const r=[];for(let i=0;i<9;i++)if(!board[i])r.push(i);return r}\nfunction draw(){\nx.clearRect(0,0,SIZE,SIZE);\nif(flash>0)x.fillStyle='rgba(108,92,231,'+(flash*.15)+')';else x.fillStyle='rgba(255,255,255,.02)';\nx.fillRect(0,0,SIZE,SIZE);\nx.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=3;\nfor(let i=1;i<3;i++){x.beginPath();x.moveTo(i*G,pad);x.lineTo(i*G,SIZE-pad);x.stroke();x.beginPath();x.moveTo(pad,i*G);x.lineTo(SIZE-pad,i*G);x.stroke()}\nfor(let i=0;i<9;i++){const col=i%3,row=Math.floor(i/3),cx=col*G+G/2,cy=row*G+G/2;\nif(board[i]==='X'){x.strokeStyle='#eaeaea';x.lineWidth=10;x.lineCap='round';x.beginPath();x.moveTo(cx-38,cy-38);x.lineTo(cx+38,cy+38);x.moveTo(cx+38,cy-38);x.lineTo(cx-38,cy+38);x.stroke()}\nelse if(board[i]==='O'){x.strokeStyle='#6c5ce7';x.lineWidth=10;x.beginPath();x.arc(cx,cy,44,0,Math.PI*2);x.stroke()}}\nif(winnerLine){x.strokeStyle='rgba(108,92,231,.9)';x.lineWidth=6;const[a,bb]=[winnerLine[0],winnerLine[2]],ax=(a%3)*G+G/2,ay=Math.floor(a/3)*G+G/2,bx=(bb%3)*G+G/2,by=Math.floor(bb/3)*G+G/2;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke()}}\nfunction bounce(index){const col=index%3,row=Math.floor(index/3),cx=col*G+G/2,cy=row*G+G/2;for(let t=0;t<=30;t++){setTimeout(()=>{const p=t/30,s=1-Math.pow(1-p,3),r=Math.abs(s-0.6)*90;x.save();x.translate(cx,cy);x.scale(0.4+0.6*s,0.4+0.6*s);x.globalAlpha=1-p;x.strokeStyle=board[index]==='X'?'#eaeaea':'#6c5ce7';x.lineWidth=10;x.lineCap='round';if(board[index]==='X'){x.beginPath();x.moveTo(-26,-26);x.lineTo(26,26);x.moveTo(26,-26);x.lineTo(-26,26);x.stroke()}else{x.beginPath();x.arc(0,0,32,0,Math.PI*2);x.stroke()}x.restore();if(t===30){flash=0;draw()}},t*16)}}\nfunction refreshTurn(){turnEl.textContent=turnText();turnEl.style.color=turnColor();resEl.textContent=player+' ➤ '+(player==='X'?'Ai Miku':'rival')}\nfunction place(i,p){board[i]=p;sfx(\"sine\",500,0.06);bounce(i);flash=1;const w=checkWinner(board);if(w){over=true;winnerLine=w;const win=board[w[0]];turnEl.textContent='¡Gana '+win+'!';turnEl.style.color=win==='X'?'#eaeaea':'#6c5ce7';resEl.textContent='Toca para reiniciar';setTimeout(()=>{draw()},500);return true}if(board.every(v=>v)){over=true;turnEl.textContent='¡Empate!';turnEl.style.color='#eee';resEl.textContent='Toca para reiniciar';return true}return false}\nfunction doBot(){const e=emptyCells();if(!e.length)return;let pick=null;for(const i of e){board[i]='O';if(checkWinner(board)){pick=i;board[i]=null;break}board[i]=null}if(pick==null)for(const i of e){board[i]='X';if(checkWinner(board)){pick=i;board[i]=null;break}board[i]=null}if(pick==null)pick=e.includes(4)?4:e[Math.floor(Math.random()*e.length)];const done=place(pick,'O');if(!done){player='X';refreshTurn()}draw()}\nfunction play(i){if(over||botTurn||board[i])return;const who=player;const done=place(i,who);if(done)return;if(mode==='2p'){player=who==='X'?'O':'X';refreshTurn();draw()}else{player='O';refreshTurn();draw();botTurn=true;setTimeout(()=>{if(!over)botTurn=false;if(!over)doBot()},650)}}\nfunction tap(el,fn){const H=e=>{e.preventDefault();if(H.l)return;H.l=1;setTimeout(()=>{H.l=0},120);let ev=e;const t=e.touches;if(e.clientX===undefined&&t&&t[0]){ev={clientX:t[0].clientX,clientY:t[0].clientY,preventDefault:function(){},target:e.target,touches:t};}fn.call(el,ev);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\ntap(btn2p,()=>{mode='2p';setBtn();reset();draw()});\ntap(btnBot,()=>{mode='bot';setBtn();reset();draw()});\ntap(rBtn,()=>{reset();draw()});\ntap(c,e=>{e.preventDefault();if(over){reset();draw();return}if(botTurn)return;const r=c.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*SIZE,py=(e.clientY-r.top)/r.height*SIZE;const col=Math.floor(px/G),row=Math.floor(py/G);if(col<0||col>2||row<0||row>2)return;play(row*3+col)});\nsetBtn();reset();draw();\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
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
    console.error('Error en tateti:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
