/**
 * Misión: encargo con recompensa y riesgo.
 * Uso: .rpgmision
 */
import {
  agregarExp,
  darObjeto,
  esperaDe,
  guardarRpg,
  marcarUso,
  numero,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { aleatorio, elegir, personajeDe, suerte } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgmision",
  alias: ["misionrpg", "rpgquest", "rpgmisiones"],
  category: "rpg",
  description: "Cumple una misión del tablón y gana oro, EXP y objetos",
  usage: ".rpgmision",
  example: ".rpgmision",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 15 * 60 * 1000;
const MISIONES = [
  { titulo: "Escolta al mercader", lugar: "camino del norte" },
  { titulo: "Busca la flor perdida", lugar: "jardín de sakura" },
  { titulo: "Espanta a los cuervos", lugar: "campos de arroz" },
  { titulo: "Repara el puente", lugar: "río de cristal" },
  { titulo: "Entrega una carta", lugar: "pueblo vecino" },
  { titulo: "Investiga las luces", lugar: "colina nocturna" },
  { titulo: "Recoge hierbas raras", lugar: "bosque profundo" },
];

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta } = personajeDe(m, ctx, 10);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "mision", ESPERA);
  if (espera) return m.reply(`📜 Ya cumpliste tu misión.\n\n> El tablón se renueva en *${textoEspera(espera)}*.`);

  marcarUso(pj, "mision");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const mision = elegir(MISIONES);
  const exito = suerte(0.82);

  let etiquetas = [];
  let texto = "";
  if (exito) {
    const oro = aleatorio(250, 520) + nivel * 40;
    const exp = aleatorio(60, 110) + nivel * 6;
    pj.oro = (Number(pj.oro) || 0) + oro;
    agregarExp(pj, exp);
    const objetoExtra = suerte(0.4) ? elegir(["pocion", "hierro", "planta", "gema"]) : null;
    if (objetoExtra) darObjeto(pj, objetoExtra, objetoExtra === "gema" ? 1 : aleatorio(1, 2));
    texto = `Completaste *${mision.titulo}* en ${mision.lugar}.`;
    etiquetas = [
      { texto: `+${numero(oro)} oro`, tipo: "ok" },
      { texto: `+${numero(exp)} EXP`, tipo: "ok" },
      ...(objetoExtra ? [{ texto: `${objetoExtra}` }] : []),
    ];
  } else {
    const dano = aleatorio(45, 90);
    pj.oro = Math.max(0, (Number(pj.oro) || 0) - dano);
    pj.hp = Math.max(1, (Number(pj.hp) || 1) - aleatorio(10, 22));
    texto = `La misión *${mision.titulo}* salió mal y perdiste equipo.`;
    etiquetas = [{ texto: `-${numero(dano)} oro`, tipo: "bad" }];
  }
  guardarRpg();

  const html = htmlEscena({
    emoji: "📜",
    titulo: mision.titulo,
    sub: mision.lugar,
    arte: exito ? "bosque" : "peligro",
    texto,
    etiquetas,
    datos: [["Oro", numero(pj.oro)], ["Vida", `${pj.hp} / ${pj.hpMax}`]],
  });

  const enviado = await enviarHtml(sock, m, html, "Misión RPG");
  if (!enviado) await m.reply(`${texto}\n${etiquetas.map((e) => e.texto).join(" • ")}`);
}

export { pluginConfig as config, handler };
