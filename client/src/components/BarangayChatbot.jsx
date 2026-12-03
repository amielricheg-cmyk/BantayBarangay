import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Sparkles, GripHorizontal, RotateCcw } from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Static barangay knowledge (also sent to the AI as context)         */
/* ------------------------------------------------------------------ */

const QUICK_PROMPTS = [
    'Ano kaya mong sagutin?',
    'Magkano ang natitirang pondo?',
    'Requirements sa Barangay Clearance?',
    "What's planned for 2027?",
    'Explain utilization rate'
];

const PLANNED_2027_ITEMS = [
    { quarter: 'Q1 2027', title: 'Solar-Powered CCTV & Flood Early Warning System', budget: 350000 },
    { quarter: 'Q2 2027', title: 'Barangay Digital Health Records & Telemedicine Kiosk', budget: 220000 },
    { quarter: 'Q2 2027', title: 'Pook 1–5 Concrete Drainage Rehabilitation Phase II', budget: 480000 },
    { quarter: 'Q3 2027', title: 'Free Coding & Digital Literacy Hub for Out-of-School Youth', budget: 150000 }
];

const DOCS = [
    {
        name: 'Certificate of Indigency',
        emoji: '📄',
        fee: 'Free (₱0.00)',
        requirements: '1 Valid ID + Proof of Billing o Medical Abstract upon pickup',
        form: 'Age, Civil Status, Est. Monthly Family Income, at Specific Assistance/Purpose',
        keys: ['indigency', 'mahirap', 'medical', 'ospital', 'burial', 'scholarship', 'philhealth']
    },
    {
        name: 'Community Tax Certificate (Cedula)',
        emoji: '🧾',
        fee: 'Starts at ₱5.00 + Income Tax',
        requirements: '1 Valid Government-Issued ID upon pickup & payment',
        form: 'Birthdate, Birthplace, Civil Status & Sex, Occupation, at Gross Annual Income',
        keys: ['cedula', 'community tax', 'buwis', 'income tax']
    },
    {
        name: 'Certificate of Residency',
        emoji: '🏠',
        fee: '₱30.00',
        requirements: 'Valid ID showing Barangay Maunlad address o utility bill',
        form: 'Age, Civil Status, Years Residing in Barangay, at Purpose',
        keys: ['residency', 'tirahan', 'nakatira', 'address', 'purok']
    },
    {
        name: 'Barangay Clearance',
        emoji: '🛡️',
        fee: '₱50.00',
        requirements: '1 Valid ID + Cedula upon pickup at Barangay Hall',
        form: 'Age, Civil Status, Cedula No. (optional), at Purpose',
        keys: ['clearance', 'trabaho', 'employment', 'nbi', 'police', 'bank']
    }
];

const HALL_HOURS = 'Mon–Fri, 8:00 AM – 5:00 PM';

const OFFICIALS = [
    { name: 'Hon. Juan Dela Cruz', position: 'Punong Barangay', focus: 'Overall Governance & Finance' },
    { name: 'Hon. Elena Reyes', position: 'Barangay Kagawad', focus: 'Peace, Order & Disaster Risk Reduction' },
    { name: 'Hon. Pedro Penduko', position: 'Barangay Kagawad', focus: 'Infrastructure & Public Works' },
    { name: 'Hon. Maria Santos', position: 'Barangay Kagawad', focus: 'Health, Sanitation & Social Services' },
    { name: 'Hon. Carlos Lakandula', position: 'SK Chairperson', focus: 'Education, Sports & Youth Development' },
    { name: 'Risa Robredo', position: 'Barangay Secretary', focus: '' }
];

const BARANGAY_PROFILE = {
    jurisdiction: 'Pook 1 to Pook 5 (5 Puroks)',
    estimated_population: '14,850 residents (~3,420 households)',
    total_land_area: '42.6 hectares (urban residential & commercial)',
    hall_location: 'Blk. 4 Mabini St., Barangay Maunlad',
    history:
        'Nagsimula ang Barangay Maunlad noong unang bahagi ng dekada 1970 bilang maliit na pamayanan ng mga manggagawa, guro, at maliliit na negosyante. Dahil sa mabilis na paglago ng mga pamilya at aktibong kultura ng bayanihan sa pagtatayo ng mga kalsada, patubig, at paaralan, kinilala itong huwarang barangay noong 1974. Pinili ng mga unang naninirahan ang pangalang "Maunlad" bilang paalala na ang bawat pamilya ay dapat sabay na umunlad sa edukasyon, malinis na kapaligiran, at tapat na pamamahala ng pondo ng bayan.',
    vision:
        'Isang ligtas, luntian, at maunlad na pamayanan kung saan ang bawat mamamayan ay may tiwala sa pamahalaan dahil sa tapat, bukas, at makataong serbisyo publiko.',
    mission:
        'Ipamalagi ang 100% Full Disclosure Policy sa bawat piso ng badyet, pabilisin ang serbisyong pangkalusugan at pangkabuhayan, at hikayatin ang aktibong pakikilahok ng mga residente sa pagpaplano ng barangay.',
    milestones: [
        '1974: Founding of Barangay Maunlad (independent barangay unit)',
        '1998: Construction of Multi-Purpose Hall & Health Center (maternal care, immunization, assembly facilities for Pook 1-5)',
        '2016: Disaster Risk & Flood Mitigation Program (24/7 Barangay Emergency Response Desk, covered court as evacuation hub)',
        '2026: Launch of Bantay-Barangay Digital Transparency Portal (real-time public ledger, immutable audit logs, self-service document pickup under RA 7160)'
    ],
    community_facilities: [
        'Barangay Maunlad Main Hall & Session Room',
        'Barangay Health Center & Lying-In Clinic',
        'Typhoon & Flood Evacuation Center (Covered Court)',
        'Daycare & Youth Digital Literacy Center',
        'Materials Recovery Facility (MRF) & Barangay Outpost'
    ]
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const hasAny = (text, keywords) => keywords.some((kw) => text.includes(kw));

const formatPeso = (val) =>
    `₱${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

const formatDateShort = (dateStr) => {
    if (!dateStr) return 'N/A';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return String(dateStr).split('T')[0];
    return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const docReply = (d) =>
    `${d.emoji} **${d.name}**\n• **Fee:** ${d.fee}\n• **Requirements:** ${d.requirements}\n• **Form Details:** ${d.form}`;

const tryEvaluateMath = (raw) => {
    const cleaned = raw.trim().toLowerCase();

    const pctMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of|ng)\s*(\d+(?:,\d{3})*(?:\.\d+)?)/);
    if (pctMatch) {
        const pct = parseFloat(pctMatch[1]);
        const base = parseFloat(pctMatch[2].replace(/,/g, ''));
        if (!Number.isNaN(pct) && !Number.isNaN(base)) {
            const ans = (pct / 100) * base;
            return `🧮 ${pct}% ng ${base.toLocaleString('en-PH')} = **${ans.toLocaleString('en-PH', { maximumFractionDigits: 2 })}**`;
        }
    }

    const expr = cleaned.replace(/,/g, '').replace(/×|x(?=\s*\d)/g, '*');
    if (/^[0-9+\-*/().\s]+$/.test(expr) && /[+\-*/]/.test(expr) && /\d/.test(expr)) {
        try {
            // eslint-disable-next-line no-new-func
            const result = Function(`"use strict"; return (${expr});`)();
            if (typeof result === 'number' && Number.isFinite(result)) {
                return `🧮 ${expr.trim()} = **${result.toLocaleString('en-PH', { maximumFractionDigits: 4 })}**`;
            }
        } catch {
            return null;
        }
    }
    return null;
};

// Offline-only helper: Wikipedia summary lookup
const searchGeneralKnowledge = async (rawQuestion) => {
    const cleanQuery = rawQuestion
        .replace(
            /^(ano ang|ano yung|ano ba ang|what is|what are|who is|sino si|sino ang|ipaliwanag ang|explain|tell me about|history of)\s+/i,
            ''
        )
        .replace(/\?$/g, '')
        .trim();
    if (cleanQuery.length < 2) return null;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
        const searchRes = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&srlimit=1&format=json&origin=*`,
            { signal: controller.signal }
        );
        if (!searchRes.ok) return null;
        const title = (await searchRes.json())?.query?.search?.[0]?.title;
        if (!title) return null;

        const sumRes = await fetch(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
            { signal: controller.signal }
        );
        if (!sumRes.ok) return null;
        const data = await sumRes.json();
        if (!data?.extract) return null;
        const extract = data.extract.length > 480 ? `${data.extract.slice(0, 480).trim()}...` : data.extract;
        return `🌐 **${data.title}**\n${extract}`;
    } catch {
        return null;
    } finally {
        clearTimeout(timeoutId);
    }
};

/* ------------------------------------------------------------------ */
/*  Rich text: **bold**, *italic*, `code`, bullets, numbered lists     */
/* ------------------------------------------------------------------ */

function renderInline(text, keyBase) {
    return String(text)
        .split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g)
        .map((t, i) => {
            const key = `${keyBase}-${i}`;
            if (/^\*\*[^*]+\*\*$/.test(t)) return <strong key={key} className="font-bold">{t.slice(2, -2)}</strong>;
            if (/^\*[^*]+\*$/.test(t)) return <em key={key}>{t.slice(1, -1)}</em>;
            if (/^`[^`]+`$/.test(t))
                return (
                    <code key={key} className="px-1 py-0.5 rounded bg-slate-100 text-[11px] font-mono text-slate-700">
                        {t.slice(1, -1)}
                    </code>
                );
            return <React.Fragment key={key}>{t}</React.Fragment>;
        });
}

function RichText({ text }) {
    const lines = String(text || '').split('\n');
    return (
        <div className="space-y-1">
            {lines.map((line, i) => {
                if (!line.trim()) return <div key={i} className="h-1" />;

                const bullet = line.match(/^\s*[•\-*]\s+(.*)$/);
                if (bullet) {
                    return (
                        <div key={i} className="flex gap-2 pl-0.5">
                            <span className="text-emerald-600 leading-relaxed">•</span>
                            <span className="flex-1">{renderInline(bullet[1], i)}</span>
                        </div>
                    );
                }

                const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
                if (numbered) {
                    return (
                        <div key={i} className="flex gap-2 pl-0.5">
                            <span className="font-bold text-emerald-700 tabular-nums">{numbered[1]}.</span>
                            <span className="flex-1">{renderInline(numbered[2], i)}</span>
                        </div>
                    );
                }

                return <div key={i}>{renderInline(line, i)}</div>;
            })}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Mascot                                                             */
/* ------------------------------------------------------------------ */

function BantayAiFace({ size = 34 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-label="Bantay-AI Mascot Face"
        >
            <circle cx="32" cy="32" r="30" fill="#09132B" stroke="#34D399" strokeWidth="2.5" />
            <path d="M12 24C18 12 46 12 52 24C44 21 20 21 12 24Z" fill="#F59E0B" stroke="#FDE68A" strokeWidth="1.5" />
            <circle cx="32" cy="14" r="3" fill="#EF4444" />
            <rect x="17" y="23" width="30" height="26" rx="13" fill="#FEF3C7" />
            <rect x="19" y="29" width="26" height="10" rx="5" fill="#1D4ED8" />
            <circle cx="26" cy="34" r="2.7" fill="#34D399" />
            <circle cx="38" cy="34" r="2.7" fill="#34D399" />
            <circle cx="26.8" cy="33.2" r="0.9" fill="#FFFFFF" />
            <circle cx="38.8" cy="33.2" r="0.9" fill="#FFFFFF" />
            <circle cx="21.5" cy="40.5" r="2" fill="#FDA4AF" opacity="0.85" />
            <circle cx="42.5" cy="40.5" r="2" fill="#FDA4AF" opacity="0.85" />
            <path d="M27 42.5C29 45 35 45 37 42.5" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M47 34C49 34 50 36 50 38C50 41 47 43 43 43.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
            <circle cx="42.5" cy="43.5" r="1.8" fill="#38BDF8" />
        </svg>
    );
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

const INITIAL_MESSAGES = [
    {
        sender: 'ai',
        text:
            'Hi! Ako si **Bantay-AI** 👋\n' +
            'Kumusta ka? Itanong mo sa akin ang tungkol sa **pondo, proyekto, at dokumento** ng Barangay Maunlad — o kahit anong general question, English man o Tagalog!'
    }
];

export default function BarangayChatbot({
    summary = {},
    projects = [],
    sectorBreakdown = [],
    comments = [],
    docRequests = [],
    officials = [] // optional: pass your real officials list (e.g. [{ name, position }])
}) {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [thinking, setThinking] = useState(false);
    const [aiOnline, setAiOnline] = useState(true);
    const [messages, setMessages] = useState(INITIAL_MESSAGES);

    const [offset, setOffset] = useState({ x: 0, y: -56 });
    const [isDragging, setIsDragging] = useState(false);

    const dragStateRef = useRef({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });
    const scrollRef = useRef(null);
    const inputRef = useRef(null);

    // scroll only the chat box (not the whole page)
    useEffect(() => {
        if (open && scrollRef.current) {
            scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
        }
    }, [messages, thinking, open]);

    useEffect(() => {
        if (open && !thinking) inputRef.current?.focus();
    }, [open, thinking]);

    /* ---------- drag the launcher ---------- */

    const clampOffset = (nextX, nextY) => {
        if (typeof window === 'undefined') return { x: nextX, y: nextY };
        return {
            x: Math.min(0, Math.max(-(window.innerWidth - 180), nextX)),
            y: Math.min(-12, Math.max(-(window.innerHeight - 120), nextY))
        };
    };

    const handlePointerDown = (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        dragStateRef.current = {
            active: true,
            moved: false,
            startX: e.clientX,
            startY: e.clientY,
            originX: offset.x,
            originY: offset.y
        };
        setIsDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e) => {
        const s = dragStateRef.current;
        if (!s.active) return;
        const dx = e.clientX - s.startX;
        const dy = e.clientY - s.startY;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) s.moved = true;
        if (s.moved) setOffset(clampOffset(s.originX + dx, s.originY + dy));
    };

    const handlePointerUp = (e) => {
        const s = dragStateRef.current;
        if (!s.active) return;
        const wasMoved = s.moved;
        s.active = false;
        setIsDragging(false);
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        if (!wasMoved) setOpen((prev) => !prev);
    };

    /* ---------- numbers shared by AI context + offline engine ---------- */

    const allocated = Number(summary.total_allocated || 0);
    const spent = Number(summary.total_spent || 0);
    const remaining = allocated - spent;
    const utilization = allocated > 0 ? ((spent / allocated) * 100).toFixed(1) : '0.0';
    const doneProjects = projects.filter((p) => p.status === 'Done');
    const ongoingProjects = projects.filter((p) => p.status === 'Ongoing');

    /* ---------- AI (via /api/chat) ---------- */

    const buildContext = () => ({
        today: new Date().toLocaleDateString('en-PH', { dateStyle: 'full' }),
        barangay: 'Barangay Maunlad',
        slogan: 'Pondo Natin, Karapatan Natin, Kinabukasan Natin',
        legal_basis: 'RA 7160 (Local Government Code) full disclosure policy',
        puroks: 'Pook 1 to Pook 5',
        hall_hours: HALL_HOURS,
        developer: 'Amiel Riche Laurio Guteza (BSIT-3A, TUP-Manila)',
        officials: officials.length ? officials : OFFICIALS,
        barangay_profile: BARANGAY_PROFILE,
        fiscal_2026: {
            total_allocated: allocated,
            total_spent: spent,
            remaining,
            utilization_percent: Number(utilization)
        },
        projects: projects.map((p) => ({
            title: p.project_title,
            status: p.status,
            sector: p.sector,
            lead_kagawad: p.kagawad,
            beneficiaries: p.target_beneficiaries,
            start_date: p.start_date,
            target_date: p.target_date,
            budget_allocated: p.budget_allocated,
            budget_spent: p.budget_spent
        })),
        sector_breakdown: sectorBreakdown,
        resident_feedback_count: Array.isArray(comments) ? comments.length : 0,
        document_requests_in_queue: Array.isArray(docRequests)
            ? docRequests.filter((r) => r.status !== 'Picked Up' && r.status !== 'Done').length
            : 0,
        documents: DOCS.map(({ name, fee, requirements, form }) => ({ name, fee, requirements, form_details: form })),
        pickup_steps: [
            'Open Request Barangay Docs and choose the document',
            'Pick a Preferred Pickup Date and Time Slot (8-11 AM, 1-4 PM, or 4-5 PM)',
            'Save the Claim Code ID (BM-2026-XXXX) and bring it with a valid ID to the Barangay Hall',
            'Admin marks it as Picked Up / Done once claimed'
        ],
        planned_2027_aip: PLANNED_2027_ITEMS.map((i) => ({ quarter: i.quarter, title: i.title, budget: i.budget })),
        portal_tabs: ['Barangay Info', 'Portal / Dashboard', 'Hotlines', 'Officials', 'Audit Logs']
    });

    const askAI = async (history) => {
        const payload = history
            .filter((m) => m !== INITIAL_MESSAGES[0])
            .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }))
            .slice(-12);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);
        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: payload, context: buildContext() }),
                signal: controller.signal
            });
            if (!res.ok) {
                let detail = '';
                try {
                    detail = (await res.json())?.error || '';
                } catch {
                    /* ignore */
                }
                throw new Error(`HTTP ${res.status} ${detail}`.trim());
            }
            const data = await res.json();
            if (!data?.reply) throw new Error('Empty reply');
            return data.reply;
        } finally {
            clearTimeout(timeoutId);
        }
    };

    /* ---------- offline fallback (used only if the AI endpoint fails) ---------- */

    const localReply = async (rawQuestion) => {
        const q = rawQuestion.toLowerCase().trim();
        const wordsOnly = q.replace(/[^a-z\s]/g, '').trim();

        const greetings = ['hi', 'hey', 'hello', 'yo', 'kumusta', 'kamusta', 'musta', 'sup'];
        if (greetings.includes(wordsOnly) || (q.length <= 15 && hasAny(q, ['good morning', 'good afternoon', 'good evening']))) {
            return `Hi! Kumusta ka? 👋\nNaka-sync ang **${projects.length} projects** (${doneProjects.length} Done, ${ongoingProjects.length} Ongoing) at **${formatPeso(remaining)}** remaining budget.`;
        }

        const mathAns = tryEvaluateMath(rawQuestion);
        if (mathAns) return mathAns;

        if (hasAny(q, ['kapitan', 'punong', 'official', 'opisyal', 'kagawad', 'council', 'namumuno', 'secretary', 'sekretarya', 'sk chair'])) {
            return `🏛️ **Barangay Council:**\n${OFFICIALS.map((o) => `• **${o.name}** — ${o.position}${o.focus ? ` (${o.focus})` : ''}`).join('\n')}`;
        }

        if (
            hasAny(q, ['history', 'kasaysayan', 'profile', 'vision', 'mission', 'populasyon', 'population', 'saan matatagpuan', 'location', 'hectare', 'facilities', 'itinatag', 'founded', 'pinagmulan']) &&
            !hasAny(q, ['proyekto', 'project', 'clearance', 'residency', 'indigency', 'cedula'])
        ) {
            const P = BARANGAY_PROFILE;
            return `🏛️ **Barangay Maunlad:**\n• **Nasasakupan:** ${P.jurisdiction}\n• **Populasyon:** ${P.estimated_population}\n• **Sukat:** ${P.total_land_area}\n• **Barangay Hall:** ${P.hall_location}\n• **Itinatag:** 1974\n• **Vision:** ${P.vision}`;
        }

        if (hasAny(q, ['hotline', 'emergency', 'sunog', 'pulis', 'ambulansya'])) {
            return '📞 Buksan ang **Hotlines** tab sa navigation bar para sa emergency at quick response numbers.';
        }

        if (hasAny(q, ['developer', 'gumawa', 'creator', 'programmer'])) {
            return '💻 Ang **Bantay-Barangay Transparency Portal** ay binuo ni **Amiel Riche Laurio Guteza** (BSIT-3A, TUP-Manila).';
        }

        const doc = DOCS.find((d) => hasAny(q, d.keys));
        if (doc) return docReply(doc);

        if (hasAny(q, ['dokumento', 'document', 'requirements', 'fee', 'bayad', 'certificate'])) {
            return `📋 **Mga Dokumento:**\n${DOCS.map((d) => `• **${d.name}** — ${d.fee}`).join('\n')}`;
        }

        if (hasAny(q, ['2027', 'aip', 'planned', 'plano'])) {
            const total = PLANNED_2027_ITEMS.reduce((s, i) => s + i.budget, 0);
            return `🗓️ **Proposed FY 2027 AIP (${formatPeso(total)}):**\n${PLANNED_2027_ITEMS.map((i) => `• **${i.quarter}:** ${i.title} (${formatPeso(i.budget)})`).join('\n')}`;
        }

        if (hasAny(q, ['savings', 'ipon', 'natitira', 'remaining', 'pondo', 'budget', 'allocated', 'spent', 'nagastos', 'utilization'])) {
            return `📊 **Live Fiscal Summary:**\n• **Allocated:** ${formatPeso(allocated)}\n• **Spent:** ${formatPeso(spent)} (${utilization}%)\n• **Remaining:** ${formatPeso(remaining)}`;
        }

        if (hasAny(q, ['proyekto', 'project', 'ongoing', 'done', 'tapos', 'schedule', 'kailan', 'when'])) {
            if (!projects.length) return 'Wala pang naka-load na proyekto sa ledger.';
            return `🏗️ **Mga Proyekto (${projects.length}):**\n${projects
                .map((p) => `• **${p.project_title}** [${p.status}] — ${formatPeso(p.budget_spent)} / ${formatPeso(p.budget_allocated)} (${formatDateShort(p.start_date)} → ${formatDateShort(p.target_date)})`)
                .join('\n')}`;
        }

        if (hasAny(q, ['oras', 'hours', 'bukas', 'hall'])) {
            return `📞 Bukas ang **Barangay Hall** ${HALL_HOURS}.`;
        }

        const wiki = hasAny(q, ['barangay', 'brgy', 'maunlad']) ? null : await searchGeneralKnowledge(rawQuestion);
        if (wiki) return wiki;

        return `🤔 Medyo **busy ang AI** ngayon. Subukan ulit pagkatapos ng ilang segundo, o itanong ang tungkol sa **pondo, proyekto, dokumento, o 2027 plan**.`;
    };

    /* ---------- send ---------- */

    const handleSend = async (textToSend) => {
        const trimmed = (typeof textToSend === 'string' ? textToSend : input).trim();
        if (!trimmed || thinking) return;

        const history = [...messages, { sender: 'user', text: trimmed }];
        setMessages(history);
        setInput('');
        setThinking(true);

        // try the AI, and retry once after a short pause (free-tier limits are per-minute)
        let replyText;
        for (let attempt = 1; attempt <= 2 && !replyText; attempt += 1) {
            try {
                replyText = await askAI(history);
                setAiOnline(true);
            } catch (err) {
                console.warn(`Bantay-AI: AI endpoint unavailable (attempt ${attempt}).`, err);
                if (attempt === 1) await new Promise((r) => setTimeout(r, 2500));
            }
        }
        if (!replyText) {
            setAiOnline(false);
            replyText = await localReply(trimmed);
        }

        setThinking(false);
        setMessages((prev) => [...prev, { sender: 'ai', text: replyText }]);
    };

    const handleResetChat = () => {
        setMessages(INITIAL_MESSAGES);
        setInput('');
    };

    /* ---------- UI ---------- */

    return (
        <div
            style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`, touchAction: 'none' }}
            className="fixed bottom-5 right-5 z-50 select-none"
        >
            {open && (
                <div className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[26rem] rounded-3xl bg-white shadow-2xl border border-slate-200/90 overflow-hidden touch-auto ring-1 ring-slate-900/5">
                    {/* Header */}
                    <div className="px-4 py-3.5 bg-gradient-to-r from-[#0B1736] via-blue-900 to-emerald-900 text-white flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <BantayAiFace size={40} />
                                <span
                                    title={aiOnline ? 'Online' : 'Offline mode'}
                                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-[#0B1736] ${
                                        aiOnline ? 'bg-emerald-400' : 'bg-amber-400'
                                    }`}
                                />
                            </div>
                            <div>
                                <div className="text-sm font-extrabold flex items-center gap-1.5">
                                    Bantay-AI
                                    <Sparkles size={12} className="text-amber-300" />
                                </div>
                                <div className="text-[11px] text-blue-100/90">
                                    {aiOnline ? 'Tanong ka lang, English o Tagalog' : 'Busy ang AI — limited answers muna'}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={handleResetChat}
                                title="New chat"
                                aria-label="New chat"
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                            >
                                <RotateCcw size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                title="Close chat"
                                aria-label="Close chat"
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div
                        ref={scrollRef}
                        className="p-3.5 h-[22rem] sm:h-[26rem] max-h-[55vh] overflow-y-auto space-y-3 bg-slate-50 text-[13px] select-text"
                    >
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex items-start gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                {msg.sender === 'ai' && <BantayAiFace size={28} />}
                                <div
                                    className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 leading-relaxed break-words ${
                                        msg.sender === 'user'
                                            ? 'bg-[#0B1736] text-white font-medium rounded-tr-sm'
                                            : 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm'
                                    }`}
                                >
                                    <RichText text={msg.text} />
                                </div>
                            </div>
                        ))}

                        {thinking && (
                            <div className="flex items-start gap-2">
                                <BantayAiFace size={28} />
                                <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-white border border-slate-200 flex items-center gap-1">
                                    {[0, 150, 300].map((d) => (
                                        <span
                                            key={d}
                                            className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce"
                                            style={{ animationDelay: `${d}ms` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Quick prompts: one scrolling row, never eats chat space */}
                    <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
                        {QUICK_PROMPTS.map((prompt) => (
                            <button
                                key={prompt}
                                type="button"
                                disabled={thinking}
                                onClick={() => handleSend(prompt)}
                                className="shrink-0 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 transition disabled:opacity-50"
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>

                    {/* Input */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSend();
                        }}
                        className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
                    >
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            disabled={thinking}
                            maxLength={500}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Mag-hi o magtanong ng kahit ano..."
                            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-3 py-2.5 text-[13px] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 transition"
                        />
                        <button
                            type="submit"
                            disabled={thinking || !input.trim()}
                            className="p-2.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 disabled:opacity-50 text-white transition"
                            aria-label="Send message"
                        >
                            <Send size={15} />
                        </button>
                    </form>
                </div>
            )}

            {/* Launcher (drag to move, click to open) */}
            <button
                type="button"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className={`ml-auto flex items-center gap-2 pl-2 pr-3.5 py-2 rounded-full bg-[#0B1736] hover:bg-blue-900 border border-emerald-400/50 text-white font-bold text-xs shadow-xl transition ${
                    isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
                }`}
            >
                <GripHorizontal size={14} className="text-slate-400" />
                <BantayAiFace size={28} />
                <span>{open ? 'Close Bantay-AI' : 'Ask Bantay-AI'}</span>
            </button>
        </div>
    );
}