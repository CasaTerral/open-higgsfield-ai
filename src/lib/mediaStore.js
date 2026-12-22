// AI Horde deletes its images shortly after delivery, so finished images are
// kept in IndexedDB. History entries carry a `mediaId` pointing here.
const STORE = 'media';
const MAX_ITEMS = 200;

let dbPromise;
function openDb() {
    dbPromise ??= new Promise((resolve, reject) => {
        const req = indexedDB.open('open-higgsfield', 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { autoIncrement: true });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
    return dbPromise;
}

const done = (req) => new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
});

export async function saveMedia(blob) {
    const store = (await openDb()).transaction(STORE, 'readwrite').objectStore(STORE);
    const id = await done(store.add(blob));
    const keys = await done(store.getAllKeys());
    keys.slice(0, -MAX_ITEMS).forEach(key => store.delete(key));
    return id;
}

/** Gives saved history entries a working URL again; drops those whose file is gone. */
export async function restoreMedia(entries) {
    const restored = await Promise.all(entries.map(async (entry) => {
        if (!entry.mediaId) return entry;
        try {
            const store = (await openDb()).transaction(STORE).objectStore(STORE);
            const blob = await done(store.get(entry.mediaId));
            return blob ? { ...entry, url: URL.createObjectURL(blob) } : null;
        } catch {
            return null;
        }
    }));
    return restored.filter(Boolean);
}
