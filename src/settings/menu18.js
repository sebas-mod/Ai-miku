/**
 * Contenido del menú +18 (videos).
 * Para agregar o quitar un sitio, editá las secciones de abajo:
 *   { name: "Nombre", desc: "Descripción corta", url: "https://..." }
 * El menú solo se puede ver si el dueño lo activó con `.nsfw on`.
 */
export const menu18 = {
  title: "MENÚ +18 · VIDEOS",
  note: "Solo para mayores de 18 años. El bot no aloja este contenido, solo comparte enlaces.",
  sections: [
    {
      emoji: "🎬",
      title: "VIDEOS POPULARES",
      items: [
        { name: "Pornhub", desc: "El catálogo más grande", url: "https://www.pornhub.com" },
        { name: "XVideos", desc: "Videos gratis en HD", url: "https://www.xvideos.com" },
        { name: "XNXX", desc: "Videos cortos y completos", url: "https://www.xnxx.com" },
        { name: "YouPorn", desc: "Categorías por gusto", url: "https://www.youporn.com" },
        { name: "RedTube", desc: "Videos virales", url: "https://www.redtube.com" },
      ],
    },
    {
      emoji: "🎥",
      title: "VIDEOS AMATEUR",
      items: [
        { name: "xHamster", desc: "Amateur y casero", url: "https://xhamster.com" },
        { name: "SpankBang", desc: "Videos largos gratis", url: "https://spankbang.com" },
        { name: "Eporner", desc: "Full HD sin cortes", url: "https://www.eporner.com" },
      ],
    },
    {
      emoji: "🔴",
      title: "EN VIVO / CAMS",
      items: [
        { name: "Chaturbate", desc: "Shows en vivo gratis", url: "https://chaturbate.com" },
        { name: "Stripchat", desc: "Cámaras en vivo", url: "https://stripchat.com" },
      ],
    },
    {
      emoji: "🍥",
      title: "HENTAI Y ANIME",
      items: [
        { name: "Hanime", desc: "Hentai subtitulado", url: "https://hanime.tv" },
        { name: "nHentai", desc: "Cómics +18", url: "https://nhentai.net" },
        { name: "Rule34Video", desc: "Animación +18", url: "https://rule34video.com" },
      ],
    },
  ],
};

/** Clave donde se guarda el estado del menú en la base de datos. */
export const MENU18_SETTING = "menu18";

/** true si el dueño ya activó el menú +18. */
export function isMenu18Enabled(db) {
  try {
    const data = db?.setting?.(MENU18_SETTING);
    return !!data?.enabled;
  } catch {
    return false;
  }
}

export default menu18;
