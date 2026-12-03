export const OFFICIALS_DIRECTORY_KEY = 'bb_officials_directory_v1';
export const CUSTOM_OFFICIALS_KEY = 'bb_custom_officials';

export const DEFAULT_DIRECTORY_OFFICIALS = [
    {
        id: 'off-1',
        name: 'Hon. Juan Dela Cruz',
        position: 'Punong Barangay',
        committee: 'Overall Governance & Finance',
        photo: '',
        birthday: 'May 14, 1978',
        contact: '0917-555-0101',
        email: 'kapitan.juandelacruz@gmail.com'
    },
    {
        id: 'off-2',
        name: 'Hon. Elena Reyes',
        position: 'Barangay Kagawad',
        committee: 'Peace, Order & Disaster Risk Reduction',
        photo: '',
        birthday: 'August 22, 1983',
        contact: '0917-555-0102',
        email: 'kagawad.elenareyes@gmail.com'
    },
    {
        id: 'off-3',
        name: 'Hon. Pedro Penduko',
        position: 'Barangay Kagawad',
        committee: 'Infrastructure & Public Works',
        photo: '',
        birthday: 'November 9, 1980',
        contact: '0917-555-0103',
        email: 'kagawad.pedropenduko@gmail.com'
    },
    {
        id: 'off-4',
        name: 'Hon. Maria Santos',
        position: 'Barangay Kagawad',
        committee: 'Health, Sanitation & Social Services',
        photo: '',
        birthday: 'February 18, 1985',
        contact: '0917-555-0104',
        email: 'kagawad.mariasantos@gmail.com'
    },
    {
        id: 'off-5',
        name: 'Hon. Carlos Lakandula',
        position: 'SK Chairperson',
        committee: 'Education, Sports & Youth Development',
        photo: '',
        birthday: 'July 4, 2002',
        contact: '0917-555-0105',
        email: 'sk.carloslakandula@gmail.com'
    }
];

export function getHierarchyRank(position = '') {
    const p = position.toLowerCase();
    if (p.includes('punong') || p.includes('captain') || p.includes('kapitan')) return 1;
    if (p.includes('kagawad') || p.includes('councilor')) return 2;
    if (p.includes('sk') || p.includes('sangguniang kabataan')) return 3;
    if (p.includes('secretary') || p.includes('kalihim')) return 4;
    if (p.includes('treasurer') || p.includes('ingat-yaman')) return 5;
    return 6;
}

export function sortOfficialsByHierarchy(list = []) {
    // Unlimited entries per tier; preserves insertion order within the same rank
    return [...list].sort((a, b) => {
        const rankDiff = getHierarchyRank(a.position) - getHierarchyRank(b.position);
        if (rankDiff !== 0) return rankDiff;
        return (a._order ?? 999999) - (b._order ?? 999999);
    });
}

function mergeWithDefaults(savedList = []) {
    const items = [];
    let orderCounter = 0;

    // Seed defaults with initial order
    for (const def of DEFAULT_DIRECTORY_OFFICIALS) {
        items.push({ ...def, _order: orderCounter++ });
    }

    // Merge all saved/custom items without capping count
    for (const rawItem of savedList) {
        if (!rawItem || !rawItem.name) continue;
        const normName = String(rawItem.name).trim().toLowerCase();

        const existingIndex = items.findIndex(
            (existing) =>
                (rawItem.id && existing.id === rawItem.id) ||
                existing.name.trim().toLowerCase() === normName
        );

        if (existingIndex >= 0) {
            const prev = items[existingIndex];
            items[existingIndex] = {
                ...prev,
                ...rawItem,
                id: prev.id || rawItem.id,
                photo: rawItem.photo || prev.photo || '',
                _order: prev._order
            };
        } else {
            items.push({
                ...rawItem,
                id: rawItem.id || `off-${Date.now()}-${orderCounter}`,
                _order: rawItem._order ?? orderCounter++
            });
        }
    }

    return sortOfficialsByHierarchy(items);
}

export function loadDirectoryOfficials() {
    try {
        const raw = localStorage.getItem(OFFICIALS_DIRECTORY_KEY);
        if (!raw) {
            const initial = mergeWithDefaults([]);
            localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(initial));
            return initial;
        }
        const parsed = JSON.parse(raw);
        return mergeWithDefaults(Array.isArray(parsed) ? parsed : []);
    } catch {
        return mergeWithDefaults([]);
    }
}

export function saveDirectoryOfficials(list) {
    const merged = mergeWithDefaults(list);
    localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(merged));

    const loginLabels = merged.map((o) =>
        o.committee ? `${o.name} (${o.position} - ${o.committee})` : `${o.name} (${o.position})`
    );
    localStorage.setItem(CUSTOM_OFFICIALS_KEY, JSON.stringify(loginLabels));
    return merged;
}

export function upsertDirectoryOfficial(newOfficial) {
    const current = loadDirectoryOfficials();
    const normName = String(newOfficial.name || '').trim().toLowerCase();
    const idx = current.findIndex(
        (o) =>
            (newOfficial.id && o.id === newOfficial.id) ||
            o.name.trim().toLowerCase() === normName
    );

    const record = {
        id: idx >= 0 ? current[idx].id : newOfficial.id || `off-${Date.now()}`,
        name: String(newOfficial.name || '').trim(),
        position: String(newOfficial.position || 'Barangay Official').trim(),
        committee: String(newOfficial.committee || '').trim(),
        photo: newOfficial.photo || (idx >= 0 ? current[idx].photo : '') || '',
        birthday: String(newOfficial.birthday || '').trim(),
        contact: String(newOfficial.contact || '').trim(),
        email: String(newOfficial.email || '').trim(),
        _order: idx >= 0 ? current[idx]._order : current.length + 1
    };

    if (idx >= 0) {
        current[idx] = { ...current[idx], ...record };
    } else {
        current.push(record);
    }

    return saveDirectoryOfficials(current);
}
