// Models for the two engines that cost nothing: AI Horde and a local ComfyUI.
// Same shape as models.js so the studio pickers work unchanged.

const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'];

const imageModel = (id, name, extra) => ({
    id,
    name,
    inputs: { aspect_ratio: { enum: ASPECT_RATIOS, default: '1:1' } },
    ...extra
});

const horde = (name, preset) => imageModel(`horde:${name}`, name, { hordeModels: [name], preset });

// `preset` picks resolution, steps and CFG; see PRESETS in presets.js.
const hordeNamed = [
    horde('AlbedoBase XL (SDXL)', 'sdxl'),
    horde('AlbedoBase XL 3.1', 'sdxl'),
    horde('Juggernaut XL', 'sdxl'),
    horde('ICBINP XL', 'sdxl'),
    horde('Z-Image-Turbo', 'zimage'),
    horde('Flux.1-Schnell fp8 (Compact)', 'schnell'),
    horde('Dreamshaper', 'sd15'),
    horde('Deliberate', 'sd15'),
    horde('ICBINP - I Can\'t Believe It\'s Not Photography', 'sd15')
];

export const hordeImageModels = [
    // Any worker that has one of these may take the job, which shortens the queue.
    imageModel('horde:auto', 'Auto (free)', {
        hordeModels: hordeNamed.filter(m => m.preset === 'sdxl').flatMap(m => m.hordeModels),
        preset: 'sdxl'
    }),
    ...hordeNamed
];

// Installed checkpoints are appended at runtime by ComfyClient.loadModels().
export const comfyImageModels = [
    imageModel('comfy:auto', 'Auto (first checkpoint)', { checkpoint: null })
];

export const comfyCheckpointModel = (file) =>
    imageModel(`comfy:${file}`, file.replace(/\.(safetensors|ckpt)$/i, '').replace(/[<>&"]/g, ''), { checkpoint: file });

export const comfyVideoModels = [
    {
        id: 'comfy:wan2.1-t2v-1.3b',
        name: 'Wan 2.1 1.3B (local)',
        inputs: {
            aspect_ratio: { enum: ['16:9', '9:16', '1:1'], default: '16:9' },
            duration: { enum: [5, 3, 2], default: 5 }
        }
    }
];
