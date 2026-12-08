import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "piano",
  alias: ["teclado","musica"],
  category: "game",
  description: "Piano interactivo con 2 octavas, modo libre y modo secuencia.",
  usage: ".piano",
  example: ".piano",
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
              data: Buffer.from(JSON.stringify({"response_id":"95416d12-2a5b-4e01-9b5b-3e5d4b81a821","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eee;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:620px;margin:auto;padding:16px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Piano</div></div>\n<div style=\"text-align:right\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">RÉCORD</div><div id=\"best\" style=\"font-size:18px;font-weight:bold;color:#fff;text-shadow:0 0 10px rgba(108,92,231,.8)\">0</div></div>\n</div>\n<div style=\"padding:18px\">\n<div id=\"info\" style=\"text-align:center;font-size:13px;font-weight:bold;color:#eaeaea;margin-bottom:14px\">Elige un modo y toca las teclas</div>\n<div style=\"display:flex;justify-content:center;gap:10px;margin-bottom:16px\">\n<div id=\"modeFree\" style=\"padding:12px 20px;border-radius:12px;background:rgba(108,92,231,.35);border:2px solid #6c5ce7;color:#fff;font-weight:bold;font-size:14px;text-align:center;flex:1;max-width:200px\">🎹 Libre</div>\n<div id=\"modeSeq\" style=\"padding:12px 20px;border-radius:12px;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.15);color:#fff;font-weight:bold;font-size:14px;text-align:center;flex:1;max-width:200px\">🎵 Secuencia</div>\n</div>\n<div id=\"seqBar\" style=\"display:none;text-align:center;margin-bottom:12px;padding:10px;border-radius:10px;background:rgba(108,92,231,.15);border:1px solid rgba(108,92,231,.3)\">\n<div id=\"seqInfo\" style=\"font-size:13px;color:#eaeaea\"></div>\n</div>\n<div id=\"pianoWrap\" style=\"position:relative;width:100%;overflow:hidden;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:#111\"></div>\n<div id=\"msg\" style=\"text-align:center;margin-top:10px;font-size:12px;min-height:18px;font-weight:bold;color:#6c5ce7\"></div>\n<div style=\"text-align:center;margin-top:8px;font-size:10px;color:rgba(255,255,255,.35)\">2 octavas táctiles • Créditos: Ai Miku</div>\n</div></div></div>\n\n<script>\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\n\n(function(){\nvar NOTES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];\nvar FREQS=[261.63,277.18,293.66,311.13,329.63,349.23,369.99,392.00,415.30,440.00,466.16,493.88,523.25,554.37,587.33,622.25,659.26,698.46,739.99,783.99,830.61,880.00,932.33,987.77,1046.50];\nvar WHITE=[0,2,4,5,7,9,11,12,14,16,17,19,21,23];\nvar BLACK=[1,3,6,8,10,13,15,18,20,22];\nvar BLACKPOS=[0.55,1.55,3.15,4.15,5.15,7.55,8.55,10.15,11.15,12.15];\nvar FREQ={};for(var i=0;i<FREQS.length;i++)FREQ[NOTES[i%12]+(i<12?4:5)]=FREQS[i];\n\nvar wrap=document.getElementById('pianoWrap');\nvar mode='free',seq=[],playerIdx=0,round=0,hits=0,best=0,gameActive=false,locked=false;\nvar audioCtx=null;\n\nfunction tap(el,fn){var H=function(e){e.preventDefault();if(H.l)return;H.l=1;setTimeout(function(){H.l=0},120);fn.call(el,e);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\n\n\n\n\nfunction getAudio(){if(!audioCtx)try{audioCtx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}return audioCtx}\n\nfunction tone(freq,dur){\n  try{\n    var ac=getAudio();if(!ac)return;\n    var o=ac.createOscillator(),g=ac.createGain();\n    o.type='sine';o.frequency.value=freq;\n    g.gain.setValueAtTime(.35,ac.currentTime);\n    g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+(dur||.45));\n    o.connect(g);g.connect(ac.destination);\n    o.start();o.stop(ac.currentTime+(dur||.45));\n  }catch(e){}\n}\n\nfunction playNote(i){if(i>=0&&i<FREQS.length)tone(FREQS[i])}\n\nfunction buildKeys(){\n  wrap.innerHTML='';\n  var wCount=WHITE.length;\n  var wW=Math.floor(100/wCount);\n  for(var wi=0;wi<WHITE.length;wi++){\n    var idx=WHITE[wi];\n    var el=document.createElement('div');\n    el.id='kw_'+wi;\n    el.setAttribute('data-idx',idx);\n    el.setAttribute('data-wi',wi);\n    el.style.cssText='position:absolute;bottom:0;left:'+wi*wW+'%;width:'+wW+'%;height:70%;background:linear-gradient(180deg,#f5f5f0,#ddd);border:1px solid #999;border-radius:0 0 6px 6px;z-index:1;box-sizing:border-box;';\n    tap(el,function(){onKey(parseInt(this.getAttribute('data-idx')),this,wi)});\n    wrap.appendChild(el);\n  }\n  for(var bi=0;bi<BLACK.length;bi++){\n    var idx2=BLACK[bi];\n    var leftPct=BLACKPOS[bi]*wW;\n    var el2=document.createElement('div');\n    el2.id='kb_'+bi;\n    el2.setAttribute('data-idx',idx2);\n    el2.setAttribute('data-bi',bi);\n    el2.style.cssText='position:absolute;bottom:0;left:'+leftPct+'%;width:'+wW*.65+'%;height:44%;background:linear-gradient(180deg,#333,#111);border:1px solid #000;border-radius:0 0 4px 4px;z-index:2;box-sizing:border-box;';\n    tap(el2,function(){onKey(parseInt(this.getAttribute('data-idx')),this,-1)});\n    wrap.appendChild(el2);\n  }\n  wrap.style.height='180px';\n}\n\nfunction flash(el,dur){\n  var orig=el.style.background;\n  el.style.background='linear-gradient(180deg,#a29bfe,#6c5ce7)';\n  setTimeout(function(){el.style.background=orig},dur||200);\n}\n\nvar msgEl=document.getElementById('msg');\nvar infoEl=document.getElementById('info');\nvar seqBar=document.getElementById('seqBar');\nvar seqInfo=document.getElementById('seqInfo');\nvar bestEl=document.getElementById('best');\nvar modeFree=document.getElementById('modeFree');\nvar modeSeq=document.getElementById('modeSeq');\n\nfunction loadBest(){try{var v=localStorage.getItem('piano_best');if(v&&!isNaN(parseInt(v,10)))return parseInt(v,10)}catch(e){}return 0}\nfunction saveBest(v){try{localStorage.setItem('piano_best',String(v))}catch(e){}}\nbest=loadBest();bestEl.textContent=best;\n\nfunction onKey(idx,el,wi){\n  if(locked)return;\n  playNote(idx);\n  flash(el);\n  if(mode==='seq'&&gameActive){\n    if(idx===seq[playerIdx]){\n      hits++;playerIdx++;\n      seqInfo.textContent='✅ Acierto! '+playerIdx+'/'+seq.length;\n      if(playerIdx>=seq.length){\n        round++;hits=0;playerIdx=0;\n        seqInfo.textContent='Ronda '+round+' completada!';\n        setTimeout(nextRound,800);\n      }\n    }else{\n      gameActive=false;\n      if(round>best){best=round;saveBest(best);bestEl.textContent=best}\n      msgEl.textContent='❌ Fallaste! Ronda: '+round;\n      infoEl.textContent='Toca Secuencia para reintentar';\n      seqBar.style.display='none';\n      ;\n    }\n  }\n}\n\nfunction pickWhite(){return WHITE[Math.floor(Math.random()*WHITE.length)]}\nfunction nextRound(){\n  if(!gameActive)return;\n  if(round>=20){\n    gameActive=false;\n    if(round>best){best=round;saveBest(best);bestEl.textContent=best}\n    msgEl.textContent='🏆 Completaste todas las rondas!';\n    infoEl.textContent='Toca Libre para tocar o Secuencia para otra partida';\n    seqBar.style.display='none';\n    ;\n    return;\n  }\n  seq.push(pickWhite());\n  playerIdx=0;hits=0;\n  seqInfo.textContent='Ronda '+(round+1)+' · Observa y repite';\n  msgEl.textContent='';\n  locked=true;\n  var i=0;\n  function playNext(){\n    if(i>=seq.length){locked=false;playerIdx=0;return}\n    var idx=seq[i];\n    var el=keyEl(idx);\n    playNote(idx);if(el)flash(el,250);\n    i++;\n    setTimeout(playNext,350);\n  }\n  playNext();\n}\n\nfunction keyEl(idx){\n  var wp=WHITE.indexOf(idx);\n  if(wp>=0)return document.getElementById('kw_'+wp);\n  var bp=BLACK.indexOf(idx);\n  if(bp>=0)return document.getElementById('kb_'+bp);\n  return null;\n}\nfunction wrappedNote(i){\n  if(i<0||i>=FREQS.length)return;\n  var el=keyEl(i)||{style:{}};\n  onKey(i,el,-1);\n}\nwindow._note=wrappedNote;\nwindow._state=function(){return{mode:mode,round:round,hits:hits,best:best,gameActive:gameActive,locked:locked,seq:seq.slice(),seqLen:seq.length,playerIdx:playerIdx}};\nwindow._startSeq=function(){mode='seq';seq=[];round=0;hits=0;playerIdx=0;gameActive=true;locked=false;msgEl.textContent='';infoEl.textContent='Escucha y repite la secuencia';seqBar.style.display='block';nextRound()};\n\ntap(modeFree,function(){mode='free';gameActive=false;msgEl.textContent='';infoEl.textContent='Toca las teclas libremente';seqBar.style.display='none';modeFree.style.background='rgba(108,92,231,.35)';modeFree.style.borderColor='#6c5ce7';modeSeq.style.background='rgba(255,255,255,.08)';modeSeq.style.borderColor='rgba(255,255,255,.15)'});\ntap(modeSeq,function(){window._startSeq();modeFree.style.background='rgba(255,255,255,.08)';modeFree.style.borderColor='rgba(255,255,255,.15)';modeSeq.style.background='rgba(108,92,231,.35)';modeSeq.style.borderColor='#6c5ce7'});\n\nbuildKeys();\n})();\n\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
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
    console.error('Error en piano:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
