import { comfyImageModels, comfyCheckpointModel } from './freeModels.js';
import { PRESETS, presetForCheckpoint, dimensionsFor, randomSeed, sleep } from './presets.js';

const POLL_MS = 1500;
const TIMEOUT_MS = 60 * 60 * 1000;
const WAN_FPS = 16;

function imageGraph({ checkpoint, prompt, negative, width, height, seed }) {
    const name = presetForCheckpoint(checkpoint);
    const { steps, cfg } = PRESETS[name];
    const isFlux = name === 'flux' || name === 'schnell';
    return {
        1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: checkpoint } },
        2: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['1', 1] } },
        3: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['1', 1] } },
        4: { class_type: isFlux ? 'EmptySD3LatentImage' : 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
        5: {
            class_type: 'KSampler',
            inputs: {
                model: ['1', 0], positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0],
                seed, steps, cfg, denoise: 1,
                sampler_name: name === 'sdxl' || name === 'sd15' ? 'dpmpp_2m' : 'euler',
                scheduler: name === 'sdxl' || name === 'sd15' ? 'karras' : 'simple'
            }
        },
        6: { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
        7: { class_type: 'SaveImage', inputs: { images: ['6', 0], filename_prefix: 'open-higgsfield/image' } }
    };
}

// ComfyUI's stock Wan 2.1 text-to-video graph; needs no custom nodes.
function wanGraph({ prompt, width, height, frames, seed }) {
    return {
        1: { class_type: 'UNETLoader', inputs: { unet_name: 'wan2.1_t2v_1.3B_fp16.safetensors', weight_dtype: 'default' } },
        2: { class_type: 'CLIPLoader', inputs: { clip_name: 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', type: 'wan' } },
        3: { class_type: 'VAELoader', inputs: { vae_name: 'wan_2.1_vae.safetensors' } },
        4: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['2', 0] } },
        5: {
            class_type: 'CLIPTextEncode',
            inputs: { text: 'overexposed, static, blurry details, subtitles, worst quality, low quality, deformed, extra fingers, still frame', clip: ['2', 0] }
        },
        6: { class_type: 'ModelSamplingSD3', inputs: { model: ['1', 0], shift: 8 } },
        7: { class_type: 'EmptyHunyuanLatentVideo', inputs: { width, height, length: frames, batch_size: 1 } },
        8: {
            class_type: 'KSampler',
            inputs: {
                model: ['6', 0], positive: ['4', 0], negative: ['5', 0], latent_image: ['7', 0],
                seed, steps: 30, cfg: 6, sampler_name: 'uni_pc', scheduler: 'simple', denoise: 1
            }
        },
        9: { class_type: 'VAEDecode', inputs: { samples: ['8', 0], vae: ['3', 0] } },
        10: { class_type: 'CreateVideo', inputs: { images: ['9', 0], fps: WAN_FPS } },
        11: { class_type: 'SaveVideo', inputs: { video: ['10', 0], filename_prefix: 'open-higgsfield/video', format: 'mp4', codec: 'h264' } }
    };
}

/** A ComfyUI server, normally on this computer. */
export class ComfyClient {
    /** Empty setting = the /comfy proxy in vite.config.js, which avoids CORS. */
    get baseUrl() {
        return (localStorage.getItem('comfy_url') || '/comfy').replace(/\/+$/, '');
    }

    async request(path, options) {
        let res;
        try {
            res = await fetch(`${this.baseUrl}${path}`, options);
        } catch {
            throw new Error('Cannot reach ComfyUI. Start it, then check its address in Settings.');
        }
        const text = await res.text();
        let data;
        try { data = JSON.parse(text); } catch { /* not ComfyUI, or an empty error */ }
        if (!res.ok) {
            if (!data) throw new Error(`Cannot reach ComfyUI (HTTP ${res.status}). Start it, then check its address in Settings.`);
            const details = Object.values(data.node_errors || {})
                .flatMap(node => node.errors || [])
                .map(e => `${e.message}: ${e.details}`)
                .join('; ');
            throw new Error(`ComfyUI: ${details || data.error?.message || res.status}`);
        }
        if (!data) throw new Error('That address is not a ComfyUI server. Check it in Settings.');
        return data;
    }

    async checkpoints() {
        const info = await this.request('/object_info/CheckpointLoaderSimple');
        const spec = info.CheckpointLoaderSimple?.input?.required?.ckpt_name;
        // Older servers send [[files], {}]; newer ones send ['COMBO', { options }].
        return (Array.isArray(spec?.[0]) ? spec[0] : spec?.[1]?.options) || [];
    }

    async loadModels() {
        const files = await this.checkpoints();
        comfyImageModels.splice(1, Infinity, ...files.map(comfyCheckpointModel));
    }

    async generateImage({ model, prompt, negative_prompt, aspect_ratio, seed, onProgress }) {
        const checkpoint = comfyImageModels.find(m => m.id === model)?.checkpoint
            || (await this.checkpoints())[0];
        if (!checkpoint) throw new Error('ComfyUI has no models. Put one in ComfyUI/models/checkpoints.');

        const [width, height] = dimensionsFor(aspect_ratio, PRESETS[presetForCheckpoint(checkpoint)].area);
        return this.run(imageGraph({
            checkpoint, prompt, width, height,
            negative: negative_prompt || '',
            seed: seed > 0 ? seed : randomSeed()
        }), onProgress);
    }

    async generateVideo({ prompt, aspect_ratio, duration, onProgress }) {
        const sizes = { '16:9': [832, 480], '9:16': [480, 832], '1:1': [624, 624] };
        const [width, height] = sizes[aspect_ratio] || sizes['16:9'];
        const frames = (duration || 5) * WAN_FPS + 1; // Wan needs 4n + 1 frames
        return this.run(wanGraph({ prompt, width, height, frames, seed: randomSeed() }), onProgress);
    }

    async run(graph, onProgress) {
        const { prompt_id: id } = await this.request('/prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: graph })
        });

        const started = Date.now();
        let failures = 0;
        while (Date.now() - started < TIMEOUT_MS) {
            await sleep(POLL_MS);
            onProgress?.(`Rendering ${Math.round((Date.now() - started) / 1000)}s`);
            let job;
            try {
                job = (await this.request(`/history/${id}`))[id];
                failures = 0;
            } catch (error) {
                if (++failures >= 5) throw error;
                continue;
            }
            if (!job) continue;
            if (job.status?.status_str === 'error') {
                const failure = job.status.messages?.find(([type]) => type === 'execution_error')?.[1];
                throw new Error(`ComfyUI: ${failure?.exception_message || 'the workflow failed'}`);
            }
            const file = Object.values(job.outputs || {}).flatMap(o => Object.values(o).flat()).find(f => f?.filename);
            if (!file) throw new Error('ComfyUI finished without an output file.');
            const query = new URLSearchParams({ filename: file.filename, subfolder: file.subfolder || '', type: file.type || 'output' });
            return { id, url: `${this.baseUrl}/view?${query}` };
        }
        throw new Error('ComfyUI took over an hour. Check its window for errors.');
    }
}
