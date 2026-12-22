import { muapi } from './muapi.js';
import { HordeClient } from './horde.js';
import { ComfyClient } from './comfy.js';
import { t2iModels, t2vModels } from './models.js';
import { hordeImageModels, comfyImageModels, comfyVideoModels } from './freeModels.js';

const horde = new HordeClient();
const comfy = new ComfyClient();

export const ENGINES = {
    horde: { client: horde, imageModels: hordeImageModels, cinemaModel: 'horde:auto' },
    comfy: { client: comfy, imageModels: comfyImageModels, cinemaModel: 'comfy:auto' },
    muapi: { client: muapi, imageModels: t2iModels, cinemaModel: 'nano-banana-pro' }
};

/** Free unless the user explicitly picked the paid engine in Settings. */
export function getEngineId() {
    const saved = localStorage.getItem('engine');
    return Object.hasOwn(ENGINES, saved ?? '') ? saved : 'horde';
}

const current = () => ENGINES[getEngineId()];

export const getImageModels = () => current().imageModels;
export const getCinemaModel = () => current().cinemaModel;
// AI Horde has no video, so every free setup makes video with ComfyUI.
export const getVideoModels = () => getEngineId() === 'muapi' ? t2vModels : comfyVideoModels;

// Runs the bundled notebook on Kaggle's free GPUs.
export const FREE_VIDEO_NOTEBOOK = 'https://www.kaggle.com/kernels/welcome?src=https://github.com/CasaTerral/open-higgsfield-ai/blob/main/notebooks/video-gratis.ipynb';

export const needsApiKey = () => getEngineId() === 'muapi' && !localStorage.getItem('muapi_key');

export const generateImage = (params) => current().client.generateImage(params);
export const generateVideo = (params) => (getEngineId() === 'muapi' ? muapi : comfy).generateVideo(params);

if (getEngineId() === 'comfy') {
    comfy.loadModels().catch(error => console.warn('[ComfyUI]', error.message));
}
