import { hordeImageModels } from './freeModels.js';
import { PRESETS, dimensionsFor, randomSeed, sleep } from './presets.js';
import { saveMedia } from './mediaStore.js';

const API = 'https://aihorde.net/api/v2';
const ANONYMOUS_KEY = '0000000000';
const POLL_MS = 5000;
// Requests without a registered key have been seen to queue for half an hour.
const TIMEOUT_MS = 90 * 60 * 1000;
// Largest square that requests without kudos are allowed when the Horde is busy.
const NO_KUDOS_AREA = 576;

const formatWait = (seconds) => seconds < 90 ? `${seconds}s` : `${Math.round(seconds / 60)} min`;

/** AI Horde: images rendered for free by volunteers' GPUs. */
export class HordeClient {
    async request(path, options = {}) {
        const res = await fetch(`${API}${path}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Client-Agent': 'open-higgsfield-ai:1.0:unknown',
                apikey: localStorage.getItem('horde_key') || ANONYMOUS_KEY
            }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const error = new Error(`AI Horde: ${data.message || res.statusText || res.status}`);
            error.status = res.status;
            error.code = data.rc;
            throw error;
        }
        return data;
    }

    async generateImage({ model, prompt, negative_prompt, aspect_ratio, seed, onProgress }) {
        const info = hordeImageModels.find(m => m.id === model) || hordeImageModels[0];
        const preset = PRESETS[info.preset];

        const submit = (area) => {
            const [width, height] = dimensionsFor(aspect_ratio, area);
            return this.request('/generate/async', {
                method: 'POST',
                body: JSON.stringify({
                    prompt: negative_prompt ? `${prompt} ### ${negative_prompt}` : prompt,
                    params: {
                        width,
                        height,
                        steps: preset.steps,
                        cfg_scale: preset.cfg,
                        sampler_name: 'k_euler',
                        seed: String(seed > 0 ? seed : randomSeed()),
                        n: 1
                    },
                    models: info.hordeModels,
                    nsfw: false,
                    censor_nsfw: true,
                    r2: true,
                    shared: false
                })
            });
        };

        let job;
        try {
            job = await submit(preset.area);
        } catch (error) {
            if (error.code !== 'KudosUpfront' || preset.area <= NO_KUDOS_AREA) throw error;
            onProgress?.('Queue is busy, using a smaller size');
            job = await submit(NO_KUDOS_AREA);
        }

        await this.waitFor(job.id, onProgress);

        const { generations } = await this.request(`/generate/status/${job.id}`);
        const image = generations?.[0];
        if (!image?.img) throw new Error('AI Horde returned no image. Try again.');
        if (image.censored) throw new Error('AI Horde\'s safety filter blocked this image. Try another prompt.');
        return { id: job.id, ...(await this.keep(image.img)) };
    }

    async waitFor(id, onProgress) {
        const deadline = Date.now() + TIMEOUT_MS;
        let failures = 0;
        while (Date.now() < deadline) {
            await sleep(POLL_MS);
            let check;
            try {
                check = await this.request(`/generate/check/${id}`);
                failures = 0;
            } catch (error) {
                if (error.status === 404 || ++failures >= 5) throw error;
                continue;
            }
            if (check.faulted) throw new Error('AI Horde could not finish this image. Try again.');
            if (check.is_possible === false) {
                this.cancel(id);
                throw new Error('No AI Horde volunteer is running this model now. Pick another model.');
            }
            if (check.done) return;
            onProgress?.(check.queue_position > 0
                ? `Queue #${check.queue_position}, ~${formatWait(check.wait_time)}`
                : 'Rendering...');
        }
        this.cancel(id);
        throw new Error('AI Horde took over 90 minutes. Try later, or add a free key in Settings for a faster queue.');
    }

    cancel(id) {
        this.request(`/generate/status/${id}`, { method: 'DELETE' }).catch(() => {});
    }

    /** Copies the image into the browser, since its URL expires. */
    async keep(img) {
        const source = img.startsWith('http') ? img : `data:image/webp;base64,${img}`;
        try {
            const res = await fetch(source);
            if (!res.ok) throw new Error(`Image download failed: ${res.status}`);
            const blob = await res.blob();
            return { mediaId: await saveMedia(blob), url: URL.createObjectURL(blob) };
        } catch (error) {
            console.warn('[Horde] Could not store the image; its link will expire.', error);
            return { url: source };
        }
    }
}
