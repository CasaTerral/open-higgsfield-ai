// Sampling settings per model family. `area` is the side of the square with
// the pixel count the family was trained on.
export const PRESETS = {
    sdxl: { area: 1024, steps: 28, cfg: 6 },
    turbo: { area: 1024, steps: 6, cfg: 1.5 },
    zimage: { area: 1024, steps: 9, cfg: 1 },
    schnell: { area: 1024, steps: 4, cfg: 1 },
    flux: { area: 1024, steps: 20, cfg: 1 },
    sd15: { area: 576, steps: 28, cfg: 7 }
};

export function presetForCheckpoint(file) {
    if (/schnell/i.test(file)) return 'schnell';
    if (/flux/i.test(file)) return 'flux';
    if (/turbo|lightning|hyper|lcm/i.test(file)) return 'turbo';
    if (/xl|pony|illustrious|noob/i.test(file)) return 'sdxl';
    return 'sd15';
}

/** Width and height for a "W:H" ratio at roughly area², in multiples of 64. */
export function dimensionsFor(ratio, area) {
    const [w, h] = (ratio || '1:1').split(':').map(Number);
    const r = w > 0 && h > 0 ? w / h : 1;
    const snap = (n) => Math.max(64, Math.round(n / 64) * 64);
    return [snap(area * Math.sqrt(r)), snap(area / Math.sqrt(r))];
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 32);
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
