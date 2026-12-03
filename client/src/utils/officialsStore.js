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
    return [...list].sort((a, b) => {
        const rankDiff = getHierarchyRank(a.position) - getHierarchyRank(b.position);
        if (rankDiff !== 0) return rankDiff;
        return String(a.id || '').localeCompare(String(b.id || ''));
    });
}

export function loadDirectoryOfficials() {
    try {
        const raw = localStorage.getItem(OFFICIALS_DIRECTORY_KEY);
        if (!raw) {
            localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(DEFAULT_DIRECTORY_OFFICIALS));
            return sortOfficialsByHierarchy(DEFAULT_DIRECTORY_OFFICIALS);
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
            return sortOfficialsByHierarchy(parsed);
        }
    } catch {
        // fallback
    }
    return sortOfficialsByHierarchy(DEFAULT_DIRECTORY_OFFICIALS);
}

export function saveDirectoryOfficials(list) {
    const sorted = sortOfficialsByHierarchy(list);
    localStorage.setItem(OFFICIALS_DIRECTORY_KEY, JSON.stringify(sorted));

    const loginLabels = sorted.map((o) =>
        o.committee ? `${o.name} (${o.position} - ${o.committee})` : `${o.name} (${o.position})`
    );
    localStorage.setItem(CUSTOM_OFFICIALS_KEY, JSON.stringify(loginLabels));
    return sorted;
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
        id: newOfficial.id || `off-${Date.now()}`,
        name: String(newOfficial.name || '').trim(),
        position: String(newOfficial.position || 'Barangay Official').trim(),
        committee: String(newOfficial.committee || '').trim(),
        photo: newOfficial.photo || '',
        birthday: String(newOfficial.birthday || '').trim(),
        contact: String(newOfficial.contact || '').trim(),
        email: String(newOfficial.email || '').trim()
    };

    if (idx >= 0) {
        current[idx] = { ...current[idx], ...record, photo: record.photo || current[idx].photo };
    } else {
        current.push(record);
    }

    return saveDirectoryOfficials(current);
}
