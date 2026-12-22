# Usar Open Higgsfield AI sin pagar

El estudio no trae modelos: los pide a un "motor". Muapi, el motor original, cobra por cada generación. Ahora hay dos gratuitos, y AI Horde viene activado por defecto.

| Motor | Coste | Hace | Necesitas |
|---|---|---|---|
| **AI Horde** | Gratis | Imagen y Cinema Studio | Nada |
| **ComfyUI** | Gratis (tu electricidad) | Imagen, Cinema Studio y vídeo | Ordenador con tarjeta gráfica, mejor NVIDIA |
| **Muapi** | De pago | Nano Banana, Kling, Veo... | Clave y saldo |

Los modelos comerciales (Nano Banana, Midjourney, Kling, Veo, Sora) no tienen versión gratuita aquí. Los motores gratuitos usan modelos abiertos.

## 1. Arrancar el estudio

Instala [Node.js](https://nodejs.org) 18 o superior. En la carpeta del proyecto:

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`, escribe lo que quieres ver y pulsa **Generate**.

## 2. Imágenes con AI Horde

Funciona sin cuenta, con ordenadores de voluntarios.

- **Espera:** sin clave, la cola puede pasar de 30 minutos. El botón muestra tu posición. No cierres ni recargues la pestaña o perderás el trabajo.
- **Ir más rápido:** crea una clave gratis en [aihorde.net/register](https://aihorde.net/register) y pégala en **Settings** (icono arriba a la derecha).
- **Privacidad:** los voluntarios pueden ver técnicamente tus textos. No escribas datos personales.
- **Tamaño:** si la red está saturada, la imagen puede salir más pequeña.

## 3. Imágenes y vídeo con ComfyUI

1. Instala [ComfyUI](https://www.comfy.org/download) y ábrelo. El estudio lo busca en `http://127.0.0.1:8188`. Si tu versión usa otro puerto, arranca el estudio con `COMFY_URL=http://127.0.0.1:PUERTO npm run dev`.
2. **Imagen:** pon un modelo completo (`.safetensors`), por ejemplo SDXL, en `ComfyUI/models/checkpoints`.
3. **Vídeo:** descarga estos archivos de [Comfy-Org/Wan_2.1_ComfyUI_repackaged](https://huggingface.co/Comfy-Org/Wan_2.1_ComfyUI_repackaged), sin cambiarles el nombre:

   | Archivo | Carpeta dentro de `ComfyUI/models` |
   |---|---|
   | `wan2.1_t2v_1.3B_fp16.safetensors` | `diffusion_models` |
   | `umt5_xxl_fp8_e4m3fn_scaled.safetensors` | `text_encoders` |
   | `wan_2.1_vae.safetensors` | `vae` |

4. En el estudio, abre **Settings**, elige **ComfyUI** y guarda.

El vídeo sale a 480p y dura hasta 5 segundos. La página de vídeo usa ComfyUI también cuando el motor elegido es AI Horde.

Si escribes una dirección en Settings en vez de usar `COMFY_URL`, arranca ComfyUI con `--enable-cors-header http://localhost:5173`.
