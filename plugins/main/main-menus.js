/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../config.js";
import { runMenuLoading } from "../../src/lib/core/menu-loading.js";
import { sendMikuNativeMenu } from "../../src/lib/core/native-menu.js";

const pluginConfig = {
  name: "menus",
  alias: ["listamenus", "todoslosmenus", "centromenus"],
  category: "main",
  description: "Apartado con todos los menús del bot en un solo lugar",
  usage: ".menus",
  example: ".menus",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

function buildSections(prefix) {
  return [
    {
      title: "MENÚS PRINCIPALES",
      rows: [
        {
          title: "◆ Menú principal",
          description: "Inicio del bot: perfil, sistema y accesos rápidos",
          id: `${prefix}menu`,
        },
        {
          title: "◆ Todos los comandos",
          description: "Lista completa de funciones agrupadas por categoría",
          id: `${prefix}allmenu`,
        },
      ],
    },
    {
      title: "MENÚS ESPECIALES",
      rows: [
        {
          title: "◆ Menú +18",
          description: "Contenido adulto (solo el dueño puede activarlo)",
          id: `${prefix}menu18`,
        },
        {
          title: "◆ Menú de audios",
          description: "Audios automáticos y lista de audios del grupo",
          id: `${prefix}menuaudios`,
        },
        {
          title: "◆ Menú multimedia",
          description: "Funciones de multimedia: IQC, VOS y VOSV2",
          id: `${prefix}menumedia`,
        },
        {
          title: "◆ Menús de grupo",
          description: "Todas las funciones de grupo con su descripción",
          id: `${prefix}listmenu`,
        },
        {
          title: "◆ Menú de juegos",
          description: "Juegos y ranking de Rich",
          id: `${prefix}richmenu`,
        },
      ],
    },
  ];
}

async function handler(m, { sock }) {
  const prefix = m.prefix || config.command?.prefix || ".";
  const botName = config.bot?.name || "Ai Miku";

  await runMenuLoading(sock, m.chat, "apartado de menús");

  const sections = buildSections(prefix);

  const body = [
    `╭─〔 ☰ APARTADO DE MENÚS 〕─⬣`,
    `│ ${botName} • todos los menús en un solo lugar`,
    `│ Elige el menú que quieras abrir.`,
    `╰─⬣`,
  ].join("\n");

  return sendMikuNativeMenu(sock, m, {
    buttonId: "pilihan_menus",
    pickerTitle: "☰ LISTA DE MENÚS",
    sections,
    contentText: body,
    footerText: `${botName} • Menús`,
    address: "APARTADO DE MENÚS",
    thumbKey: "listmenu",
  });
}

export { pluginConfig as config, handler };
