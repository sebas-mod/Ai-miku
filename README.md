<div align="center">

<img src="https://cdn.zass.in/AQ8Q6HTlMC.jpeg" alt="Ai Miku Bot" width="100%" />

<br>

# Ai Miku Bot

**Bot de WhatsApp multifuncional, rápido y moderno — completamente en español.**

[![Version](https://img.shields.io/badge/version-1.0.0-ff69b4?style=flat-square)](https://github.com/sebas-mod/Ai-miku/releases)
[![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-Baileys-25D366?style=flat-square&logo=whatsapp&logoColor=white)](https://github.com/WhiskeySockets/Baileys)
[![Language](https://img.shields.io/badge/Language-Español-FFD700?style=flat-square)](https://github.com/sebas-mod/Ai-miku)
[![License](https://img.shields.io/badge/License-MIT-00C853?style=flat-square)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Activo-00C853?style=flat-square)](https://github.com/sebas-mod/Ai-miku)

<br>

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=500&size=16&duration=3000&pause=1000&color=FF69B4&center=true&vCenter=true&width=600&lines=Automatiza+%C2%B7+Crea+%C2%B7+Juega+%C2%B7+Disfruta;800%2B+plugins+modulares+en+espa%C3%B1ol;R%C3%A1pido+%C2%B7+Moderno+%C2%B7+Escalable" alt="Typing" />

</div>

---

## Tabla de contenidos

- [Descripción](#descripción)
- [Características](#características)
- [Creador](#creador)
- [Versión](#versión)
- [Comandos](#comandos)
- [Instalación](#instalación)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Tecnologías](#tecnologías)
- [Contribuciones](#contribuciones)
- [Licencia](#licencia)

---

## Descripción

**Ai Miku Bot** es un bot de WhatsApp construido sobre **Baileys** (ESM) con una arquitectura modular de plugins. Está diseñado para comunidades, grupos y usuarios que buscan automatizar tareas, crear stickers, jugar, generar imágenes y gestionar un sistema RPG completo — todo desde una sola conversación y completamente en español.

El proyecto cuenta con más de **800 plugins** organizados por categorías, menús interactivos, escenas animadas en HTML y una experiencia cuidada de principio a fin.

---

## Características

| Categoría | Descripción |
|:----------|:------------|
| 🎮 **RPG** | Sistema completo: registro, tienda, inventario, cofre diario, escenas animadas (mina, atraco), aventuras y batallas. |
| 🕹️ **Minijuegos** | Tetris, Snake, Sudoku, Piedra-Papel-Tijera, Trivia, Memorama, Ahorcado, Ruleta y más. |
| 🎨 **Makers** | Tarjetas estilo Instagram/TikTok, edición de imágenes con IA, conversión a sticker. |
| 🎵 **Stickers con audio** | Stickers estáticos o animados con sonido, hasta 25 segundos, con exif personalizado. |
| 📋 **Menús interactivos** | Navegación por secciones, menú principal, submenús por categoría y ayuda detallada. |
| 🔧 **Herramientas** | Conversión de medios, compresión, blur, extracción de audio, conversión a video. |
| 🌐 **HTML animado** | Escenas y tarjetas renderizadas con HTML y CSS para una experiencia visual rica. |

---

## Creador

<div align="center">

<a href="https://github.com/sebas-mod">
  <img src="https://avatars.githubusercontent.com/u/169330308?v=4" width="110" height="110" style="border-radius:50%; border: 3px solid #FF69B4;" alt="Sebas-MD" />
</a>

### Sebas-MD

**`@sebas-mod`** · Desarrollador y creador de Ai Miku Bot

[![GitHub](https://img.shields.io/badge/GitHub-sebas--mod-181717?style=flat-square&logo=github)](https://github.com/sebas-mod)
[![Followers](https://img.shields.io/github/followers/sebas-mod?style=flat-square&logo=github&label=Seguidores)](https://github.com/sebas-mod)

</div>

---

## Versión

```
╔══════════════════════════════════════════════╗
║              Ai Miku Bot v1.0.0              ║
║   Release: Estable · Español · ESM           ║
║   Plugins: 800+ · Baileys · Node.js          ║
╚══════════════════════════════════════════════╝
```

**v1.0.0** — Primera release estable. Listo para producción y comunidades.

---

## Comandos

### Sistema RPG

| Comando | Descripción |
|:--------|:------------|
| `.rpg` / `.menu rpg` | Abre el menú del RPG con todas las opciones |
| `.registrar` | Crea tu personaje (nombre, edad, imagen) |
| `.perfil` | Muestra tu ficha de personaje |
| `.tienda` | Compra armas, pociones y equipo |
| `.inventario` | Revisa tus objetos y equipo |
| `.mina` | Escena animada de minería (gana recursos) |
| `.atraco` | Escena animada de atraco (riesgo/recompensa) |
| `.cofre` | Abre el cofre diario (recompensa diaria) |
| `.aventura` | Inicia una aventura con enemigos |
| `.batalla` | Combate contra otros jugadores |

### Makers (creación de imágenes)

| Comando | Descripción |
|:--------|:------------|
| `.igpreview <texto>` | Tarjeta estilo publicación de Instagram (responde a una foto) |
| `.tiktokkomen <texto>` | Imagen estilo comentario de TikTok |
| `.editimg <prompt>` | Edita una imagen con IA a partir de un prompt |
| `.sticker` | Convierte imagen/video a sticker (WebP) |
| `.audiosticker` | Crea sticker con sonido (estático o animado, hasta 25s) |

### Minijuegos

| Comando | Descripción |
|:--------|:------------|
| `.tetris` | Juega Tetris en el chat |
| `.snake` | Juega Snake en el chat |
| `.sudoku` | Resuelve un Sudoku |
| `.ppt` | Piedra, papel o tijera |
| `.trivia` | Trivia de conocimiento general |
| `.memorama` | Juego de memoria |
| `.ahorcado` | Ahorcado clásico |
| `.ruleta` | Ruleta de la fortuna |

### Menús

| Comando | Descripción |
|:--------|:------------|
| `.menu` | Menú principal con todas las secciones |
| `.menu rpg` | Menú del sistema RPG |
| `.menu maker` | Menú de creadores de imágenes |
| `.menu game` | Menú de minijuegos |
| `.menu sticker` | Menú de stickers y conversión |
| `.menu tools` | Menú de herramientas |
| `.help <cmd>` | Ayuda detallada de un comando |

### Herramientas

| Comando | Descripción |
|:--------|:------------|
| `.toimg` | Convierte sticker a imagen |
| `.compress` | Comprime imágenes o videos |
| `.blur` | Aplica efecto blur a una imagen |
| `.tomp3` | Extrae audio de un video |
| `.tovideo` | Convierte a video |

> 💡 Usa `.help <comando>` para ver la ayuda detallada de cualquier comando.

---

## Instalación

### Requisitos previos

- **Node.js** (versión con soporte ESM)
- **ffmpeg** instalado en el sistema (para stickers con audio)
- **Git**

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/sebas-mod/Ai-miku.git
cd Ai-miku

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus valores

# 4. Iniciar el bot
npm start
```

> ⚠️ El bot requiere **ffmpeg** en el PATH del sistema para la creación de stickers con audio.

---

## Estructura del proyecto

```
Ai-miku/
├── plugins/          # Plugins modulares organizados por categoría
│   ├── ai/           # Inteligencia artificial
│   ├── rpg/          # Sistema RPG
│   ├── maker/        # Creadores de imágenes
│   ├── convert/      # Conversión de medios
│   ├── game/         # Minijuegos
│   ├── sticker/      # Stickers
│   ├── tools/        # Herramientas
│   └── ...
├── src/              # Núcleo del bot
│   ├── handler.js    # Manejador de mensajes
│   └── lib/          # Librerías y utilidades
├── config.js         # Configuración central
├── index.js          # Punto de entrada
└── package.json
```

---

## Tecnologías

| Tecnología | Uso |
|:-----------|:----|
| [Node.js](https://nodejs.org/) | Runtime (ESM) |
| [Baileys](https://github.com/WhiskeySockets/Baileys) | Conexión con WhatsApp |
| [ffmpeg](https://ffmpeg.org/) | Conversión de medios y stickers con audio |
| [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) | Renderizado de imágenes y escenas |
| [sharp](https://sharp.pixelplumbing.com/) | Procesamiento de imágenes |

---

## Contribuciones

Las contribuciones son bienvenidas. Para contribuir:

1. Haz un **fork** del repositorio.
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`).
3. Realiza tus cambios y haz commit (`git commit -m 'feat: descripción'`).
4. Haz push a tu rama (`git push origin feature/nueva-funcionalidad`).
5. Abre un **Pull Request**.

> Por favor, mantén el estilo de código existente y asegúrate de que los plugins sigan el formato nativo (`pluginConfig` + `export`).

---

## Licencia

Este proyecto se distribuye bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más detalles.

---

<div align="center">

**Ai Miku Bot** © 2026 · Creado por [Sebas-MD](https://github.com/sebas-mod)

⭐ Si te gustó el proyecto, dale una estrella en GitHub ⭐

</div>
