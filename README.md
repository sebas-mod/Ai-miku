<div align="center">

<img src="https://cdn.zass.in/AQ8Q6HTlMC.jpeg" alt="Ai Miku Banner" width="100%" />

<br><br>

<h1>
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=32&duration=3000&pause=1000&color=FF69B4&center=true&vCenter=true&width=600&lines=%C2%A1Bienvenido+a+Ai+Miku+Bot!;%F0%9F%8E%B5+Tu+asistente+multifuncional;%E2%9C%A8+R%C3%A1pido%2C+moderno+y+en+espa%C3%B1ol" alt="Typing SVG" />
</h1>

<p>
  <img src="https://img.shields.io/badge/Version-1.0.0-ff69b4?style=for-the-badge&logo=semver&logoColor=white" alt="Version" />
  <img src="https://img.shields.io/badge/Node.js-ESM-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node ESM" />
  <img src="https://img.shields.io/badge/WhatsApp-Baileys-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp" />
  <img src="https://img.shields.io/badge/Language-Espa%C3%B1ol-FFD700?style=for-the-badge&logo=googletranslate&logoColor=black" alt="Spanish" />
  <img src="https://img.shields.io/badge/Status-Activo-00C853?style=for-the-badge" alt="Status" />
</p>

<p>
  <a href="https://github.com/sebas-mod/Ai-miku/stargazers">
    <img src="https://img.shields.io/github/stars/sebas-mod/Ai-miku?style=social" alt="Stars" />
  </a>
  <a href="https://github.com/sebas-mod/Ai-miku/fork">
    <img src="https://img.shields.io/github/forks/sebas-mod/Ai-miku?style=social" alt="Forks" />
  </a>
</p>

</div>

---

## 👋 ¡Hola y bienvenido!

¡Bienvenido al repositorio de **Ai Miku Bot**! 🎵  
Este es un bot de WhatsApp multifuncional, rápido y moderno, completamente en **español**, pensado para comunidades, grupos y usuarios que quieren automatizar tareas, crear stickers, jugar, generar imágenes y mucho más — todo desde una sola conversación.

> ✨ *Un bot que crece contigo: RPG, juegos, makers, stickers con audio, menús interactivos y más.*

---

## 👤 Creador

<div align="center">

<a href="https://github.com/sebas-mod">
  <img src="https://avatars.githubusercontent.com/u/169330308?v=4" width="120" height="120" style="border-radius:50%; border: 4px solid #FF69B4;" alt="Sebas-MD" />
</a>

### Sebas-MD
**`@sebas-mod`**

[![GitHub](https://img.shields.io/badge/GitHub-sebas--mod-181717?style=for-the-badge&logo=github)](https://github.com/sebas-mod)

</div>

---

## 📌 Versión

<div align="center">

```
╔══════════════════════════════════════╗
║           Ai Miku Bot v1.0.0          ║
║   Release: Estable · Español · ESM   ║
╚══════════════════════════════════════╝
```

</div>

---

## 🤖 ¿Qué es Ai Miku Bot?

**Ai Miku Bot** es un bot de WhatsApp construido sobre **Baileys** (ESM), con una arquitectura modular de plugins. Incluye:

- 🎮 **Sistema RPG completo** — registro, tienda, inventario, cofre diario, escenas animadas.
- 🕹️ **Minijuegos** — Tetris, Snake, Sudoku, PPT, Trivia y más.
- 🎨 **Makers** — tarjetas estilo Instagram/TikTok, edición de imágenes con IA.
- 🎵 **Stickers con audio** — stickers estáticos o animados con sonido.
- 📋 **Menús interactivos** — navegación por secciones, menú +18 y más.
- 🔧 **Herramientas** — conversión de medios, compresión, blur, etc.

Todo en **español**, con respuestas rápidas y una experiencia cuidada.

---

## ⚡ Comandos más llamativos

<div align="center">

| Comando | Descripción |
|:-------:|:------------|
| 📋 `.menu` | Menú principal con todas las secciones |
| 🎮 `.rpg` | Sistema RPG: registro, tienda, inventario |
| 🎵 `.audiosticker` | Crea stickers con sonido (estáticos o animados) |
| 🖼️ `.igpreview` | Tarjeta estilo publicación de Instagram |
| 💬 `.tiktokkomen` | Imagen estilo comentario de TikTok |
| 🎨 `.editimg` | Edita imágenes con IA a partir de un prompt |
| 🕹️ `.tetris` / `.snake` / `.sudoku` | Minijuegos clásicos |
| 📦 `.sticker` | Convierte imágenes/videos a sticker |

</div>

> 💡 Usa `.help <comando>` para ver la ayuda detallada de cualquier comando.

---

## 🎨 Características destacadas

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&duration=2500&pause=800&color=00C853&center=true&vCenter=true&width=700&lines=%E2%9C%85+Plugins+modulares+y+en+espa%C3%B1ol;%E2%9C%85+Stickers+con+audio+y+exif+personalizado;%E2%9C%85+RPG+con+escenas+animadas+en+HTML;%E2%9C%85+Makers+de+Instagram+y+TikTok;%E2%9C%85+Minijuegos+interactivos;%E2%9C%85+Men%C3%BAs+din%C3%A1micos+y+coloridos" alt="Features SVG" />

</div>

---

## 🚀 Instalación rápida

```bash
# Clonar el repositorio
git clone https://github.com/sebas-mod/Ai-miku.git
cd Ai-miku

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Iniciar el bot
npm start
```

> ⚠️ Requiere **Node.js** (ESM) y **ffmpeg** instalado en el sistema para los stickers con audio.

---

## 📂 Estructura del proyecto

```
Ai-miku/
├── plugins/          # Plugins modulares (ai, rpg, maker, convert, game, ...)
├── src/              # Núcleo del bot (handler, lib, core)
├── config.js         # Configuración central (tarjetas, RPG, etc.)
├── index.js          # Punto de entrada
└── package.json
```

---

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas!  
Abre un **issue** o envía un **pull request** para mejorar el bot.

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia **MIT**.  
Consulta el archivo `LICENSE` para más detalles.

---

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=16&duration=4000&pause=1000&color=FF69B4&center=true&vCenter=true&width=500&lines=Hecho+con+%E2%9D%A4%EF%B8%8F+por+Sebas-MD;Ai+Miku+Bot+%C2%A9+2026" alt="Footer SVG" />

<br>

**⭐ Si te gustó el proyecto, dale una estrella en GitHub ⭐**

</div>
