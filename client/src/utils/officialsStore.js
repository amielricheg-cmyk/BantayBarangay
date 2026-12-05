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
        id: 'off-6',
        name: 'Hon. Jorelle Luna',
        position: 'Barangay Kagawad',
        committee: 'Environmental Management',
        photo: '',
        birthday: 'December 20, 1978',
        contact: '09129873453',
        email: 'kagawad.jorelleluna@gmail.com'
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
    },
    {
        id: 'off-7',
        name: 'May Corto',
        position: 'Barangay Secretary',
        committee: 'Records & Secretariat',
        photo: '',
        birthday: 'July 10, 1980',
        contact: '09171234567',
        email: 'secretary.may@gmail.com'
    }
];

function normalizeOfficialName(name = '') {
    return String(name)
        .toLowerCase()
        .replace(/\bhon\.?\s*/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
}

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
    return [...list].sort((a, b) => {
        const rankDiff = getHierarchyRank(a.position) - getHierarchyRank(b.position);
        if (rankDiff !== 0) return rankDiff;
        return (a._order ?? 999999) - (b._order ?? 999999);
    });
}

function mergeWithDefaults(savedList = []) {
    const items = [];
    let orderCounter = 0;

    for (const def of DEFAULT_DIRECTORY_OFFICIALS) {
        items.push({ ...def, _order: orderCounter++ });
    }

    for (const rawItem of savedList) {
        if (!rawItem || !rawItem.name) continue;
        const normName = normalizeOfficialName(rawItem.name);

        const existingIndex = items.findIndex(
            (existing) => normalizeOfficialName(existing.name) === normName
        );

        if (existingIndex >= 0) {
            const prev = items[existingIndex];
            items[existingIndex] = {
                ...prev,
                ...rawItem,
                id: prev.id,
                photo: rawItem.photo || prev.photo || '',
                _order: prev._order
            };
        } else {
            items.push({
                ...rawItem,
                id: rawItem.id || `off-custom-${orderCounter}-${normName.replace(/\s+/g, '-')}`,
                _order: rawItem._order ?? orderCounter++
            });
        }
    }

    return sortOfficialsByHierarchy(items);
}

function syncLoginLabels(list) {
    const loginLabels = list.map((o) =>
        o.committee ? `${o.name} (${o.position} - ${o.committee})` : `${o.name} (${o.position})`
    );
    localStorage.setItem(CUSTOM_OFFICIALS_KEY, JSON.stringify(loginLabels));
}

export function loadDirectoryOfficials() {
    try {
        const raw = localStorage.getItem(OFFICIALS_DIRECTORY_KEY);
        if (!raw) {
            const initial = mergeWithDefaults([]);
            localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(initial));
            syncLoginLabels(initial);
            return initial;
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            const sorted = sortOfficialsByHierarchy(parsed);
            syncLoginLabels(sorted);
            return sorted;
        }
    } catch {
        // fallback
    }
    const fallback = mergeWithDefaults([]);
    localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(fallback));
    return fallback;
}

export function saveDirectoryOfficials(list) {
    const sorted = sortOfficialsByHierarchy(list);
    localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(sorted));
    syncLoginLabels(sorted);
    return sorted;
}

export function mergeRemoteOfficials(remoteList = []) {
    if (!Array.isArray(remoteList) || remoteList.length === 0) {
        return loadDirectoryOfficials();
    }
    const current = loadDirectoryOfficials();
    const merged = mergeWithDefaults([...current, ...remoteList]);
    return saveDirectoryOfficials(merged);
}

export function upsertDirectoryOfficial(newOfficial) {
    const current = loadDirectoryOfficials();
    const normName = normalizeOfficialName(newOfficial.name);

    const idx = current.findIndex(
        (o) => normalizeOfficialName(o.name) === normName
    );

    const record = {
        id: idx >= 0 ? current[idx].id : newOfficial.id || `off-custom-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name: String(newOfficial.name || '').trim(),
        position: String(newOfficial.position || 'Barangay Official').trim(),
        committee: String(newOfficial.committee || '').trim(),
        photo: newOfficial.photo || (idx >= 0 ? current[idx].photo : '') || '',
        birthday: String(newOfficial.birthday || '').trim(),
        contact: String(newOfficial.contact || '').trim(),
        email: String(newOfficial.email || '').trim(),
        _order: idx >= 0 ? current[idx]._order : current.length + 1
    };

    const nextList = idx >= 0
        ? current.map((item, i) => (i === idx ? { ...item, ...record } : item))
        : [...current, record];

    return saveDirectoryOfficials(nextList);
}

export function deleteDirectoryOfficial(officialId) {
    const current = loadDirectoryOfficials();
    const filtered = current.filter((o) => o.id !== officialId);
    return saveDirectoryOfficials(filtered);
}
