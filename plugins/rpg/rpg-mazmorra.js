/**
 * Mazmorra: combate contra un monstruo.
 * Uso: .rpgmazmorra
 */
import {
  agregarExp,
  ataqueTotal,
  darObjeto,
  defensaTotal,
  esperaDe,
  guardarRpg,
  marcarUso,
  numero,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { aleatorio, elegir, personajeDe, suerte } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgmazmorra",
  alias: ["mazmorrarapg", "rpgguerra", "rpgdungeon"],
  category: "rpg",
  description: "Entra a una mazmorra y pelea contra un monstruo por grandes recompensas",
  usage: ".rpgmazmorra",
  example: ".rpgmazmorra",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 8 * 60 * 1000;
const MONSTRUOS = [
  { nombre: "Gólem de piedra", emoji: "🗿", hp: 120, ataque: 14, defensa: 8 },
  { nombre: "Espectro de sakura", emoji: "👻", hp: 90, ataque: 18, defensa: 4 },
  { nombre: "Lobo sombrío", emoji: "🐺", hp: 100, ataque: 20, defensa: 5 },
  { nombre: "Dragón pequeño", emoji: "🐉", hp: 160, ataque: 24, defensa: 10 },
  { nombre: "Caballero caído", emoji: "⚔️", hp: 140, ataque: 22, defensa: 12 },
];

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta } = personajeDe(m, ctx, 25);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "mazmorra", ESPERA);
  if (espera) return m.reply(`🏚️ La mazmorra está sellada.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  marcarUso(pj, "mazmorra");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const base = elegir(MONSTRUOS);
  const monstruo = {
    ...base,
    hp: Math.round(base.hp * (1 + (nivel - 1) * 0.15)),
    ataque: Math.round(base.ataque * (1 + (nivel - 1) * 0.1)),
    defensa: Math.round(base.defensa * (1 + (nivel - 1) * 0.12)),
  };

  const miAtaque = ataqueTotal(pj);
  const miDefensa = defensaTotal(pj);

  let vidaMonstruo = monstruo.hp;
  let miVida = Number(pj.hp) || pj.hpMax;
  let rondas = 0;

  while (vidaMonstruo > 0 && miVida > 0 && rondas < 40) {
    rondas++;
    const dano = Math.max(1, Math.round((miAtaque + aleatorio(0, 8) - monstruo.defensa * 0.6) * 0.9));
    vidaMonstruo -= dano;
    if (vidaMonstruo <= 0) break;
    const danoRecibido = Math.max(1, Math.round((monstruo.ataque + aleatorio(0, 6) - miDefensa * 0.5) * 0.85));
    miVida -= danoRecibido;
  }

  const gano = vidaMonstruo <= 0 && miVida > 0;
  let recompensaOro = 0;
  let recompensaExp = 0;
  let gema = 0;
  let etiquetas = [];

  if (gano) {
    recompensaOro = aleatorio(300, 650) + nivel * 45;
    recompensaExp = aleatorio(50, 90) + nivel * 5;
    pj.oro = (Number(pj.oro) || 0) + recompensaOro;
    pj.hp = Math.max(1, miVida);
    if (suerte(0.35)) {
      gema = aleatorio(1, 3);
      darObjeto(pj, "gema", gema);
    }
    agregarExp(pj, recompensaExp);
    etiquetas = [
      { texto: `+${numero(recompensaOro)} oro`, tipo: "ok" },
      { texto: `+${numero(recompensaExp)} EXP`, tipo: "ok" },
      ...(gema ? [{ texto: `💎 ${gema}` }] : []),
    ];
  } else {
    pj.hp = 1;
    const perdida = Math.min(Number(pj.oro) || 0, Math.round((Number(pj.oro) || 0) * 0.12));
    pj.oro = Math.max(0, (Number(pj.oro) || 0) - perdida);
    etiquetas = [{ texto: "Derrota", tipo: "bad" }, { texto: `-${numero(perdida)} oro`, tipo: "bad" }];
  }
  guardarRpg();

  const html = htmlEscena({
    emoji: monstruo.emoji,
    titulo: gano ? "¡Victoria!" : "Derrota",
    sub: `${monstruo.nombre} • ${rondas} rondas`,
    arte: gano ? "monedas" : "peligro",
    texto: gano
      ? `Venciste al ${monstruo.nombre} y saqueaste la mazmorra.`
      : `El ${monstruo.nombre} te derrotó. Despertaste en el hospital.`,
    etiquetas,
    datos: [["Vida", `${pj.hp} / ${pj.hpMax}`], ["Oro", numero(pj.oro)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Mazmorra RPG");
  if (!enviado) {
    await m.reply(
      `${gano ? "🏆 Ganaste" : "💀 Perdiste"} contra ${monstruo.nombre}.\n${etiquetas.map((e) => e.texto).join(" • ")}`
    );
  }
}

export { pluginConfig as config, handler };
