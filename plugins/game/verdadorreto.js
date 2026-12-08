import { tituloTarjeta } from "../../src/lib/core/tarjeta.js"
const pluginConfig = {
  name: "verdadorreto",
  alias: ["verdad","reto","vr"],
  category: "game",
  description: "Verdad o reto: juego de fiesta para grupos con cartas aleatorias.",
  usage: ".verdadorreto",
  example: ".verdadorreto",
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
              data: Buffer.from(JSON.stringify({"response_id":"7f527000-919f-445e-b909-c107e6506e08","sections":[{"view_model":{"primitive":{"__typename":"GenAIaeacdsnwHtmlPrimitive","payload":"<style>*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>\n<body style=\"margin:0;background:transparent;font-family:Arial,sans-serif;color:#eaeaea;touch-action:manipulation;cursor:pointer\">\n\n<div style=\"width:100%;max-width:620px;margin:auto;padding:16px;box-sizing:border-box\">\n<div style=\"background:rgba(255,255,255,.06);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.15);border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.35)\">\n<div style=\"padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center\">\n<div><div style=\"font-size:11px;letter-spacing:1.5px;color:rgba(255,255,255,.45)\">Ai Miku</div><div style=\"font-size:21px;font-weight:bold;color:#fff\">Verdad o reto</div></div>\n<div style=\"text-align:right\"><div style=\"font-size:11px;letter-spacing:1px;color:rgba(255,255,255,.5)\">RONDAS</div><div id=\"ronda\" style=\"font-size:18px;font-weight:bold;color:#6c5ce7\">0</div></div>\n</div>\n<div style=\"padding:18px\">\n<div id=\"menu\">\n<div id=\"lbl\" style=\"text-align:center;font-size:14px;font-weight:bold;color:#fff;margin-bottom:14px\">¿Qué vas a elegir?</div>\n<div style=\"display:flex;justify-content:center;gap:10px;margin-bottom:14px\">\n<div id=\"btnV\" style=\"padding:14px 24px;border-radius:12px;background:rgba(52,152,219,.25);border:2px solid #3498db;color:#3498db;font-weight:bold;font-size:16px;text-align:center;flex:1;max-width:200px\">💙 VERDAD</div>\n<div id=\"btnR\" style=\"padding:14px 24px;border-radius:12px;background:rgba(231,76,60,.25);border:2px solid #e74c3c;color:#e74c3c;font-weight:bold;font-size:16px;text-align:center;flex:1;max-width:200px\">🔥 RETO</div>\n</div>\n<div id=\"btnRandom\" style=\"padding:13px;border-radius:12px;background:linear-gradient(135deg,#6c5ce7,#8e44ad);color:#fff;font-weight:bold;font-size:15px;text-align:center;box-shadow:0 6px 20px rgba(108,92,231,.4);cursor:pointer\">🎲 NUEVO</div>\n</div>\n<div id=\"card\" style=\"display:none;text-align:center\">\n<div id=\"cardType\" style=\"font-size:12px;letter-spacing:2px;font-weight:bold;margin-bottom:8px;padding:6px 16px;border-radius:20px;display:inline-block\"></div>\n<div id=\"cardText\" style=\"font-size:16px;font-weight:bold;color:#fff;line-height:1.4;padding:12px 10px;min-height:60px\"></div>\n<div id=\"timer\" style=\"font-size:12px;color:rgba(255,255,255,.5);margin-top:8px\"></div>\n<div id=\"btnNew\" style=\"margin-top:14px;padding:13px;border-radius:12px;background:linear-gradient(135deg,#6c5ce7,#8e44ad);color:#fff;font-weight:bold;font-size:14px;text-align:center;box-shadow:0 6px 20px rgba(108,92,231,.4);cursor:pointer\">🎲 NUEVO</div>\n</div>\n<div style=\"text-align:center;margin-top:8px;font-size:10px;color:rgba(255,255,255,.35)\">Juego de fiesta • Créditos: Ai Miku</div>\n\n</div></div></div>\n\n<script>\n\nfunction sfx(t,v,f,d){try{const a=new(window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator();const g=a.createGain();o.type=t||'square';o.frequency.value=v||440;g.gain.setValueAtTime(0.08,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+(d||0.15));o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+(d||0.15));}catch(e){}}\n\n\n\nconst verdades=[\"¿Cuál es tu mayor miedo que nunca le has contado a nadie?\",\"¿Alguna vez has llorado por una película o canción? ¿Cuál?\",\"¿Qué es lo más vergonzoso que has hecho estando enamorado/a?\",\"¿Cuál es tu mayor arrepentimiento en la vida?\",\"¿Alguna vez has mentido para salir de un compromiso? ¿Qué dijiste?\",\"¿Qué es lo que más te da inseguridad de ti mismo/a?\",\"¿Alguna vez has revisado el celular de alguien sin permiso?\",\"¿Cuál es tu fantasía más atrevida que jamás cumplirías?\",\"¿Alguna vez has tenido celos de tu mejor amigo/a? ¿Por qué?\",\"¿Qué es lo más loco que harías si nadie te juzgara?\",\"¿Alguna vez te has Acostado con alguien del grupo? (sin decir quién)\",\"¿Cuál es la peor cita que has tenido en tu vida?\",\"¿Alguna vez has fingido no saber algo para no ser el/la guía del grupo?\",\"¿Qué es lo más cursi que le has dicho a alguien?\",\"¿Alguna vez te han atrapado en una mentira? ¿Cómo lo resolviste?\",\"¿Cuál es tu mayor secreto que te gustaría que se quedara contigo?\",\"¿Alguna vez has stalkiado a tu ex en redes sociales esta semana?\",\"¿Qué es lo más raro que se te ha ocurrido en la ducha?\",\"¿Alguna vez has cometido un crimen? (sin ser arrestado/a)\",\"¿Cuál es tu mayor fantástica que te gustaría vivir?\",\"¿Alguna vez has compartido un secreto ajeno? ¿De quién?\",\"¿Qué es lo más humiliante que te ha pasado en la escuela/trabajo?\",\"¿Alguna vez has tenido un sueño erótico con alguien del grupo?\",\"¿Cuál es tu款款喜欢 pero que no admitirías fácilmente?\",\"¿Alguna vez te has borrado una foto vergonzosa de alguien del teléfono?\",\"¿Qué es lo más atrevido que has hecho en público?\",\"¿Alguna vez has besado a alguien por lástima?\",\"¿Cuál es tu mayor vergüenza que te da risa ahora?\",\"¿Alguna vez has tenido que soñar con alguien que no te gusta?\",\"¿Qué es lo más dirty que has pensado de alguien del grupo?\"];\nconst retos=[\"Envía un audio cantando tu canción favorita a los 15 segundos\",\"Haz 20 flexiones ahora mismo y graba un video\",\"Cambia tu foto de perfil por la que yo elija por 24 horas\",\"Envía un emoji random al último contacto que tengas en la agenda\",\"Dibuja un autorretrato y compártelo en el grupo\",\"Habla con acento extranjero por los siguientes 5 minutos\",\"Cuenta un chiste sin reírte o toma un shot de agua\",\"Haz una publicación en tus estados diciendo 'Soy increíble'\",\"Llama al contacto #3 de tu agenda y dile que lo quieres mucho\",\"Publica una foto vergonzosa tuya en el grupo\",\"Ponte una prenda al revés por el resto de la tarde\",\"Escribe un poema de 4 versos para alguien del grupo y compártelo\",\"Haz una imitación del moderador del grupo por 3 minutos\",\"Dale like a 5 fotos antiguas de alguien del grupo en Instagram\",\"Dile a alguien del grupo que eres su fan número 1\",\"Baila reguetón por 30 segundos y graba el video\",\"Cuenta tu mayor fracaso amoroso en 3 frases\",\"Inventa un insulto creativo y envíalo al grupo\",\"Escribe con los ojos cerrados 'Me encanta el grupo' y comparte la foto\",\"Pon el último emoji que enviaste como tu foto de perfil por 1 hora\",\"Habla sin usar la letra 'a' por los próximos 3 minutos\",\"Haz 10 saltos de rana y di 'soy una rana' al terminar\",\"Deja que alguien del grupo elija tu foto de perfil por 24 horas\",\"Cuenta algo que nunca nos has contado en 10 segundos\",\"Reparte un cumplido honesto a cada persona del grupo\",\"Dibuja algo con tu dedo y adivinemos qué es\",\"Ponte en el grupo y di 'hola, soy nuevo/a, ¿cómo se juega?'\",\"Haz un TikTok de 15 segundos con el sonido que yo elija\",\"Escribe un mini cuento de terror en 5 líneas\",\"Imita al emoji más usado en el grupo por 2 minutos\"];\n\nconst rondaEl=document.getElementById('ronda');\nconst lblEl=document.getElementById('lbl');\nconst menuEl=document.getElementById('menu');\nconst cardEl=document.getElementById('card');\nconst cardTypeEl=document.getElementById('cardType');\nconst cardTextEl=document.getElementById('cardText');\nconst timerEl=document.getElementById('timer');\nconst btnV=document.getElementById('btnV');\nconst btnR=document.getElementById('btnR');\nconst btnRandom=document.getElementById('btnRandom');\nconst btnNew=document.getElementById('btnNew');\n\nlet rondas=0;\nlet timerId=null;\nlet usedV=new Set();\nlet usedR=new Set();\n\nfunction pick(arr,used){\n  if(used.size>=arr.length)used.clear();\n  let i;\n  do{i=Math.floor(Math.random()*arr.length)}while(used.has(i));\n  used.add(i);\n  return arr[i];\n}\n\nfunction showCard(type,text){sfx('sine',600,0.1);\n  rondas++;\n  rondaEl.textContent=rondas;\n  menuEl.style.display='none';\n  cardEl.style.display='block';\n  cardTypeEl.textContent=type==='verdad'?'💙 VERDAD':'🔥 RETO';\n  cardTypeEl.style.background=type==='verdad'?'rgba(52,152,219,.25)':'rgba(231,76,60,.25)';\n  cardTypeEl.style.color=type==='verdad'?'#3498db':'#e74c3c';\n  cardTextEl.textContent=text;\n  startTimer();\n}\n\nfunction startTimer(){\n  if(timerId)clearInterval(timerId);\n  let sec=30;\n  timerEl.textContent='⏱ '+sec+'s restantes';\n  timerId=setInterval(function(){\n    sec--;\n    if(sec<=0){clearInterval(timerId);timerId=null;timerEl.textContent='⏱ ¡Tiempo!';return;}\n    timerEl.textContent='⏱ '+sec+'s restantes';\n  },1000);\n}\n\nfunction showMenu(){\n  if(timerId){clearInterval(timerId);timerId=null;}\n  cardEl.style.display='none';\n  menuEl.style.display='block';\n}\n\nfunction randomCard(){\n  if(Math.random()<0.5){\n    showCard('verdad',pick(verdades,usedV));\n  }else{\n    showCard('reto',pick(retos,usedR));\n  }\n}\n\nfunction elegirV(){showCard('verdad',pick(verdades,usedV));}\nfunction elegirR(){showCard('reto',pick(retos,usedR));}\n\nfunction tap(el,fn){var H=function(e){e.preventDefault();if(H.l)return;H.l=1;setTimeout(function(){H.l=0},120);fn.call(el,e);};el.addEventListener('pointerdown',H);el.addEventListener('touchstart',H,{passive:false});}\ntap(btnRandom,function(){randomCard();});\ntap(btnV,function(){elegirV();});\ntap(btnR,function(){elegirR();});\ntap(btnNew,function(){showMenu();});\n\nwindow._nuevo=randomCard;\nwindow._elige=function(t){if(t==='verdad')elegirV();else elegirR();};\nwindow._getCard=function(){return cardTextEl.textContent;};\nwindow._getRonda=function(){return rondas;};\nwindow._reset=function(){rondas=0;rondaEl.textContent='0';usedV.clear();usedR.clear();showMenu();};\n\n</script>","trusted_sources":[]},"__typename":"GenAISingleLayoutViewModel"}}]})).toString('base64')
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
    console.error('Error en verdadorreto:', e)
    await sock.sendMessage(from, { text: '❌ Error: ' + e.message }, { quoted: m })
  }
}

export { pluginConfig as config, handler }
