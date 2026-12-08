<div align="center">

<img src="../images/logo.svg" width="96" height="96" alt="DualCue logo">

# DualCue

**Aprende idiomas con cualquier vídeo de YouTube.**<br>
Subtítulos dobles · palabras de tu nivel · diccionario al pasar el ratón · vocabulario · tarjetas

[English](../../README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español**

<img src="../images/demo.gif" alt="DualCue demo" width="788">

</div>

DualCue es una extensión de navegador gratuita y de código abierto que convierte YouTube en un curso de idiomas. Pulsa un botón en el reproductor y verás el subtítulo original con la traducción debajo, las palabras que vale la pena aprender resaltadas mientras se dicen, una tarjeta de diccionario al pasar el ratón y un vocabulario que repasas con tarjetas.

**Sin cuenta. Sin clave de API. Sin servidor.** Todo se queda en tu navegador. Si quieres sincronizar entre dispositivos, puedes montar tu propio servidor gratis.

## ✨ Funciones

- 🎬 **Subtítulos dobles** con estilo independiente (tamaño, color, altura). Funciona en pantalla completa.
- 🧠 **Palabras para tu nivel** (A2–C1) con listas de frecuencia de 13 idiomas.
- 🖱️ **Diccionario al pasar el ratón**: significado, fonética, definiciones y ejemplos. El vídeo se pausa mientras lees.
- ⭐ **Vocabulario**: guarda palabras, expresiones o frases con un clic, enlazadas al momento exacto del vídeo.
- 🃏 **Tarjetas**: desliza a la derecha si lo sabías, a la izquierda para repetir. Repetición espaciada.
- 🌍 **16 idiomas para aprender × 17 para traducir**, interfaz en 6 idiomas.
- 🔌 **Elige tu traductor**: IA integrada del navegador (sin conexión), Google Translate (gratis), DeepL o cualquier LLM compatible con OpenAI (incluido Ollama local).
- ☁️ **Sincronización opcional autoalojada**: despliegue en Cloudflare con un clic o `docker compose up`. Repasa también en el móvil.
- 📤 **Exporta** a JSON, CSV o Anki.

## 🚀 Inicio rápido

1. Descarga `dualcue-chrome-x.y.z.zip` de la [última versión](https://github.com/AlvinChange14/dualcue/releases/latest) y descomprímelo.
2. Abre `chrome://extensions` (Edge: `edge://extensions`) y activa el **modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta.
4. En la página de bienvenida, elige el idioma que aprendes y el tuyo.
5. Abre un vídeo de YouTube con subtítulos y pulsa el **botón DualCue** en el reproductor.

Firefox: en `about:debugging#/runtime/this-firefox`, **Cargar complemento temporal** y elige `dualcue-firefox-x.y.z.zip`.

## ☁️ Autoalojamiento (opcional)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AlvinChange14/dualcue) o Docker:

```bash
git clone https://github.com/AlvinChange14/dualcue && cd dualcue
echo "ACCESS_TOKENS=me:$(openssl rand -hex 24)" > .env
docker compose up -d
```

Guía completa: [docs/self-hosting.md](../self-hosting.md) (en inglés).

## 🤝 Contribuir

Se agradecen informes de errores, traducciones y pull requests: consulta [CONTRIBUTING.md](../../CONTRIBUTING.md). Si DualCue te ayuda, ¡una ⭐ ayuda a otros a encontrarlo!

## 📄 Licencia

Código bajo [MIT](../../LICENSE). Listas de frecuencia de [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0). DualCue no está afiliado a YouTube ni a Google.
