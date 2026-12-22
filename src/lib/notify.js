/** Shows a full error message; the Generate button is too small for one. */
export function notifyError(message) {
    document.getElementById('error-toast')?.remove();
    const toast = document.createElement('div');
    toast.id = 'error-toast';
    toast.setAttribute('role', 'alert');
    toast.className = 'fixed top-20 left-1/2 -translate-x-1/2 z-[90] w-[calc(100vw-2rem)] max-w-lg bg-[#2a1215] border border-red-500/40 text-white text-sm rounded-2xl px-5 py-4 shadow-3xl cursor-pointer';
    toast.textContent = message;
    toast.onclick = () => toast.remove();
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 12000);
}
