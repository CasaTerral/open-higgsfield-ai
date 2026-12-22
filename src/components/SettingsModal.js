import { getEngineId } from '../lib/engine.js';

const FIELD = 'w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-muted focus:outline-none focus:border-primary/50';

const option = (id, title, badge, description, field) => `
    <label class="block border border-white/10 rounded-2xl p-4 cursor-pointer hover:bg-white/5">
        <span class="flex items-center gap-3">
            <input type="radio" name="engine" value="${id}" class="accent-[#d9ff00]">
            <span class="font-bold text-white text-sm">${title}</span>
            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${badge === 'Free' ? 'bg-primary/10 text-primary' : 'bg-white/10 text-secondary'}">${badge}</span>
        </span>
        <span class="block text-xs text-secondary mt-2 mb-3">${description}</span>
        ${field}
    </label>
`;

export function SettingsModal(onClose) {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4';

    const modal = document.createElement('form');
    modal.className = 'w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar bg-panel-bg border border-white/10 rounded-3xl p-6 flex flex-col gap-3';
    modal.innerHTML = `
        <h2 class="text-xl font-black text-white mb-1">Generation engine</h2>
        ${option('horde', 'AI Horde', 'Free',
            'Images made by volunteers\' GPUs. No account, no GPU. The queue can take 30 minutes or more without a key, and volunteers can technically see your prompts, so keep private data out.',
            `<input name="horde_key" type="password" autocomplete="off" aria-label="AI Horde key" placeholder="Optional free key from aihorde.net/register" class="${FIELD}">`)}
        ${option('comfy', 'ComfyUI', 'Free',
            'Images and video on your own graphics card. Private and unlimited. ComfyUI must be running.',
            `<input name="comfy_url" type="url" aria-label="ComfyUI address" placeholder="Default: http://127.0.0.1:8188" class="${FIELD}">`)}
        ${option('muapi', 'Muapi.ai', 'Paid',
            'Commercial models such as Nano Banana, Kling and Veo. Muapi charges you for each generation.',
            `<input name="muapi_key" type="password" autocomplete="off" aria-label="Muapi key" placeholder="Muapi API key" class="${FIELD}">`)}
        <div class="flex justify-end gap-2 mt-2">
            <button type="button" data-cancel class="px-5 py-2.5 rounded-xl text-sm text-white hover:bg-white/5">Cancel</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-sm bg-primary text-black font-bold">Save</button>
        </div>
    `;
    overlay.appendChild(modal);

    const fields = ['horde_key', 'comfy_url', 'muapi_key'];
    fields.forEach(name => { modal.elements[name].value = localStorage.getItem(name) || ''; });
    modal.elements.engine.value = getEngineId();

    const close = () => {
        overlay.remove();
        if (onClose) onClose();
    };

    modal.onsubmit = (e) => {
        e.preventDefault();
        fields.forEach(name => {
            const value = modal.elements[name].value.trim();
            if (value) localStorage.setItem(name, value);
            else localStorage.removeItem(name);
        });
        localStorage.setItem('engine', modal.elements.engine.value);
        window.location.reload(); // the studios read the engine when they are built
    };
    modal.querySelector('[data-cancel]').onclick = close;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    return overlay;
}
