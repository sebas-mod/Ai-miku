/**
 * Explorar el mundo: cofres, materiales, trampas y sorpresas.
 * Uso: .rpgexplorar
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
  name: "rpgexplorar",
  alias: ["explorarrpg", "rpgviajar", "rpgaventura"],
  category: "rpg",
  description: "Explora el mundo RPG y encuentra recompensas o peligros",
  usage: ".rpgexplorar",
  example: ".rpgexplorar",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 6 * 60 * 1000;
const LUGARES = [
  "las ruinas del templo",
  "la cueva de los susurros",
  "el bosque de cristal",
  "el desierto de ceniza",
  "la torre abandonada",
  "el muelle viejo",
];

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta } = personajeDe(m, ctx, 10);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "explorar", ESPERA);
  if (espera) return m.reply(`🧭 Estás recuperando fuerzas.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  marcarUso(pj, "explorar");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const lugar = elegir(LUGARES);
  const dado = Math.random();

  let texto = "";
  let etiquetas = [];
  let datos = [];

  if (dado < 0.45) {
    const oro = aleatorio(150, 400) + nivel * 25;
    pj.oro = (Number(pj.oro) || 0) + oro;
    const exp = aleatorio(20, 45);
    agregarExp(pj, exp);
    texto = `Encontraste un cofre escondido en ${lugar}.`;
    etiquetas = [{ texto: `+${numero(oro)} oro`, tipo: "ok" }, { texto: `+${numero(exp)} EXP` }];
  } else if (dado < 0.7) {
    const material = elegir(["hierro", "cuerda", "madera", "planta", "gema"]);
    const cant = material === "gema" ? 1 : aleatorio(1, 3);
    darObjeto(pj, material, cant);
    const exp = aleatorio(10, 25);
    agregarExp(pj, exp);
    texto = `Recorriste ${lugar} y juntaste materiales.`;
    etiquetas = [{ texto: `${material} x${cant}`, tipo: "ok" }, { texto: `+${numero(exp)} EXP` }];
  } else if (dado < 0.9) {
    const exp = aleatorio(30, 60);
    agregarExp(pj, exp);
    texto = `Exploraste ${lugar} y aprendiste algo nuevo.`;
    etiquetas = [{ texto: `+${numero(exp)} EXP` }];
  } else {
    const dano = aleatorio(15, 35);
    pj.hp = Math.max(1, (Number(pj.hp) || 1) - dano);
    const oroPerdido = Math.min(Number(pj.oro) || 0, aleatorio(50, 150));
    pj.oro = Math.max(0, (Number(pj.oro) || 0) - oroPerdido);
    texto = `Una trampa en ${lugar} te lastimó.`;
    etiquetas = [{ texto: `-${numero(dano)} vida`, tipo: "bad" }, { texto: `-${numero(oroPerdido)} oro`, tipo: "bad" }];
  }

  guardarRpg();
  datos = [["Vida", `${pj.hp} / ${pj.hpMax}`], ["Oro", numero(pj.oro)]];

  const html = htmlEscena({
    emoji: "🧭",
    titulo: "Exploración",
    sub: lugar,
    arte: dado >= 0.9 ? "peligro" : "bosque",
    texto,
    etiquetas,
    datos,
  });

  const enviado = await enviarHtml(sock, m, html, "Exploración RPG");
  if (!enviado) await m.reply(`${texto}\n${etiquetas.map((e) => e.texto).join(" • ")}`);
}

export { pluginConfig as config, handler };
