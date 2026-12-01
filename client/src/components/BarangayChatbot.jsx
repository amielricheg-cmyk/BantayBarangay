import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Sparkles, GripHorizontal, Bot, RotateCcw } from 'lucide-react';

const QUICK_PROMPTS = [
    'Hi! Ano kaya mong sagutin?',
    'History at profile ng Barangay Maunlad?',
    'Magkano ang natitirang pondo at utilization rate?',
    'Ano requirements sa Barangay Clearance?'
];

const PLANNED_2027_ITEMS = [
    {
        quarter: 'Q1 2027',
        title: 'Solar-Powered CCTV & Flood Early Warning System',
        budget: 350000
    },
    {
        quarter: 'Q2 2027',
        title: 'Barangay Digital Health Records & Telemedicine Kiosk',
        budget: 220000
    },
    {
        quarter: 'Q2 2027',
        title: 'Pook 1–5 Concrete Drainage Rehabilitation Phase II',
        budget: 480000
    },
    {
        quarter: 'Q3 2027',
        title: 'Free Coding & Digital Literacy Hub for Out-of-School Youth',
        budget: 150000
    }
];

const DOC_GUIDES = [
    {
        keys: ['indigency', 'mahirap', 'medical', 'ospital', 'burial', 'scholarship', 'philhealth'],
        reply:
            '📄 **Certificate of Indigency**\n' +
            '• **Fee:** Free (₱0.00)\n' +
            '• **Requirements:** 1 Valid ID + Proof of Billing o Medical Abstract upon pickup\n' +
            '• **Form Details:** Age, Civil Status, Est. Monthly Family Income, at Specific Assistance/Purpose'
    },
    {
        keys: ['cedula', 'community tax', 'buwis', 'income tax'],
        reply:
            '🧾 **Community Tax Certificate (Cedula)**\n' +
            '• **Fee:** Starts at ₱5.00 + Income Tax\n' +
            '• **Requirements:** 1 Valid Government-Issued ID upon pickup & payment\n' +
            '• **Form Details:** Birthdate, Birthplace, Civil Status & Sex, Occupation, at Gross Annual Income'
    },
    {
        keys: ['residency', 'tirahan', 'nakatira', 'address', 'purok'],
        reply:
            '🏠 **Certificate of Residency**\n' +
            '• **Fee:** ₱30.00\n' +
            '• **Requirements:** Valid ID showing Barangay Maunlad address o utility bill\n' +
            '• **Form Details:** Age, Civil Status, Years Residing in Barangay, at Purpose'
    },
    {
        keys: ['clearance', 'trabaho', 'employment', 'nbi', 'police', 'bank'],
        reply:
            '🛡️ **Barangay Clearance**\n' +
            '• **Fee:** ₱50.00\n' +
            '• **Requirements:** 1 Valid ID + Cedula upon pickup at Barangay Hall\n' +
            '• **Form Details:** Age, Civil Status, Cedula No. (optional), at Purpose'
    }
];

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
            <path
                d="M12 24C18 12 46 12 52 24C44 21 20 21 12 24Z"
                fill="#F59E0B"
                stroke="#FDE68A"
                strokeWidth="1.5"
            />
            <circle cx="32" cy="14" r="3" fill="#EF4444" />
            <rect x="17" y="23" width="30" height="26" rx="13" fill="#FEF3C7" />
            <rect x="19" y="29" width="26" height="10" rx="5" fill="#1D4ED8" />
            <circle cx="26" cy="34" r="2.7" fill="#34D399" />
            <circle cx="38" cy="34" r="2.7" fill="#34D399" />
            <circle cx="26.8" cy="33.2" r="0.9" fill="#FFFFFF" />
            <circle cx="38.8" cy="33.2" r="0.9" fill="#FFFFFF" />
            <circle cx="21.5" cy="40.5" r="2" fill="#FDA4AF" opacity="0.85" />
            <circle cx="42.5" cy="40.5" r="2" fill="#FDA4AF" opacity="0.85" />
            <path
                d="M27 42.5C29 45 35 45 37 42.5"
                stroke="#0F172A"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M47 34C49 34 50 36 50 38C50 41 47 43 43 43.5"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <circle cx="42.5" cy="43.5" r="1.8" fill="#38BDF8" />
        </svg>
    );
}

// Renders **bold** text cleanly without raw asterisks
function FormattedText({ text }) {
    const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
    return (
        <>
            {parts.map((part, i) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return (
                        <strong key={i} className="font-bold">
                            {part.slice(2, -2)}
                        </strong>
                    );
                }
                return <React.Fragment key={i}>{part}</React.Fragment>;
            })}
        </>
    );
}

const hasAny = (text, keywords) => keywords.some((kw) => text.includes(kw));

const formatPeso = (val) =>
    `₱${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

const formatDateShort = (dateStr) => {
    if (!dateStr) return 'N/A';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return String(dateStr).split('T')[0];
    return parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
};

const tryEvaluateMath = (raw) => {
    const cleaned = raw.trim().toLowerCase();

    const pctMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of|ng)\s*(\d+(?:,\d{3})*(?:\.\d+)?)/);
    if (pctMatch) {
        const pct = parseFloat(pctMatch[1]);
        const base = parseFloat(pctMatch[2].replace(/,/g, ''));
        if (!Number.isNaN(pct) && !Number.isNaN(base)) {
            const ans = (pct / 100) * base;
            return `🧮 **Computation:**\n${pct}% ng ${base.toLocaleString('en-PH')} = **${ans.toLocaleString('en-PH', { maximumFractionDigits: 2 })}**`;
        }
    }

    const expr = cleaned.replace(/,/g, '').replace(/×|x(?=\s*\d)/g, '*');
    if (/^[0-9+\-*/().\s]+$/.test(expr) && /[+\-*/]/.test(expr) && /\d/.test(expr)) {
        try {
            // eslint-disable-next-line no-new-func
            const result = Function(`"use strict"; return (${expr});`)();
            if (typeof result === 'number' && Number.isFinite(result)) {
                return `🧮 **Result:**\n${expr.trim()} = **${result.toLocaleString('en-PH', { maximumFractionDigits: 4 })}**`;
            }
        } catch {
            return null;
        }
    }
    return null;
};

// Smarter general knowledge lookup using Wikipedia Search API + Summary API ("Sariling Google")
const searchGeneralKnowledge = async (rawQuestion) => {
    const cleanQuery = rawQuestion
        .replace(/^(ano ang|ano yung|ano ba ang|ano ang ibig sabihin ng|what is|what are|who is|who invented|sino si|sino ang|sino gumawa ng|ipaliwanag ang|explain|tell me about|history of)\s+/i, '')
        .replace(/\?$/g, '')
        .trim();

    if (!cleanQuery || cleanQuery.length < 2) return null;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        // Step 1: Search Wikipedia for the best matching article title
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&srlimit=1&format=json&origin=*`;
        const searchRes = await fetch(searchUrl, { signal: controller.signal });
        if (searchRes.ok) {
            const searchData = await searchRes.json();
            const topTitle = searchData?.query?.search?.[0]?.title;

            if (topTitle) {
                const summaryRes = await fetch(
                    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`,
                    { signal: controller.signal }
                );
                if (summaryRes.ok) {
                    const summaryData = await summaryRes.json();
                    if (summaryData?.extract) {
                        clearTimeout(timeoutId);
                        const extract =
                            summaryData.extract.length > 480
                                ? `${summaryData.extract.slice(0, 480).trim()}...`
                                : summaryData.extract;
                        return (
                            `🌐 **${summaryData.title}**\n` +
                            `${extract}\n\n` +
                            `*(Source: Quick Web Knowledge Lookup)*`
                        );
                    }
                }
            }
        }
        clearTimeout(timeoutId);
    } catch {
        // Graceful fallback
    }
    return null;
};

const INITIAL_MESSAGES = [
    {
        sender: 'ai',
        text:
            '👋 **Kumusta! Ako si Bantay-AI** ng Barangay Maunlad.\n' +
            'Alam ko ang **history & profile ng barangay, live budget, projects, schedules, documents, hotlines, officials, at 2027 plans**—at may **quick web search** din ako para sa general questions!\n\n' +
            'Mag-*"hi"* ka lang o magtanong ng kahit ano.'
    }
];

export default function BarangayChatbot({
    summary = {},
    projects = [],
    sectorBreakdown = [],
    comments = [],
    docRequests = []
}) {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [thinking, setThinking] = useState(false);
    const [messages, setMessages] = useState(INITIAL_MESSAGES);

    const [offset, setOffset] = useState({ x: 0, y: -56 });
    const [isDragging, setIsDragging] = useState(false);

    const dragStateRef = useRef({
        active: false,
        moved: false,
        startX: 0,
        startY: 0,
        originX: 0,
        originY: 0
    });
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (open) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, thinking, open]);

    const clampOffset = (nextX, nextY) => {
        if (typeof window === 'undefined') return { x: nextX, y: nextY };
        const maxLeft = -(window.innerWidth - 180);
        const maxRight = 0;
        const maxTop = -(window.innerHeight - 120);
        const maxBottom = -12;

        return {
            x: Math.min(maxRight, Math.max(maxLeft, nextX)),
            y: Math.min(maxBottom, Math.max(maxTop, nextY))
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
        if (!dragStateRef.current.active) return;
        const dx = e.clientX - dragStateRef.current.startX;
        const dy = e.clientY - dragStateRef.current.startY;

        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
            dragStateRef.current.moved = true;
        }

        if (dragStateRef.current.moved) {
            setOffset(clampOffset(dragStateRef.current.originX + dx, dragStateRef.current.originY + dy));
        }
    };

    const handlePointerUp = (e) => {
        if (!dragStateRef.current.active) return;
        const wasMoved = dragStateRef.current.moved;
        dragStateRef.current.active = false;
        setIsDragging(false);
        e.currentTarget.releasePointerCapture?.(e.pointerId);

        if (!wasMoved) {
            setOpen((prev) => !prev);
        }
    };

    const findSpecificProject = (q) => {
        if (!projects.length) return null;
        // Exclude generic words like "barangay" and "maunlad" so they don't falsely match every project
        const stopWords = new Set([
            'barangay', 'brgy', 'maunlad', 'council', 'kailan', 'kelan', 'when', 'date',
            'petsa', 'schedule', 'magkano', 'budget', 'project', 'proyekto', 'yung',
            'ang', 'mga', 'ng', 'sa', 'na', 'natapos', 'done', 'ongoing', 'status',
            'sino', 'ano', 'what', 'how', 'much', 'the', 'for', 'detalye', 'history', 'about'
        ]);

        const queryTokens = q
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter((w) => w.length >= 4 && !stopWords.has(w));

        if (queryTokens.length === 0) return null;

        let bestMatch = null;
        let bestScore = 0;

        for (const p of projects) {
            const haystack = `${p.project_title || ''} ${p.sector || ''} ${p.target_beneficiaries || ''}`.toLowerCase();
            let score = 0;
            for (const token of queryTokens) {
                if (haystack.includes(token)) score += 1;
            }
            if (score > bestScore) {
                bestScore = score;
                bestMatch = p;
            }
        }

        return bestScore > 0 ? bestMatch : null;
    };

    const generateReply = async (rawQuestion) => {
        const q = rawQuestion.toLowerCase().trim();
        const wordsOnly = q.replace(/[^a-z\s]/g, '').trim();

        const allocated = Number(summary.total_allocated || 0);
        const spent = Number(summary.total_spent || 0);
        const remaining = allocated - spent;
        const utilization = allocated > 0 ? ((spent / allocated) * 100).toFixed(1) : '0.0';
        const doneProjects = projects.filter((p) => p.status === 'Done');
        const ongoingProjects = projects.filter((p) => p.status === 'Ongoing');

        // 0. Greetings
        const greetingExact = new Set([
            'hi', 'hey', 'hello', 'yo', 'kumusta', 'kamusta', 'musta',
            'good morning', 'good afternoon', 'good evening', 'magandang araw',
            'magandang umaga', 'magandang hapon', 'magandang gabi', 'sup'
        ]);
        if (
            greetingExact.has(wordsOnly) ||
            (q.length <= 15 && hasAny(q, ['hi', 'hello', 'kumusta', 'kamusta', 'good morning', 'good afternoon', 'good evening']))
        ) {
            return (
                `👋 **Hello! Kumusta ka?** Masaya akong tulungan ka!\n` +
                `Kasalukuyang naka-sync ang **${projects.length} projects** (${doneProjects.length} Done, ${ongoingProjects.length} Ongoing) at **${formatPeso(remaining)}** remaining budget.\n\n` +
                `Subukan mong itanong:\n` +
                `• *"History at profile ng Barangay Maunlad"*\n` +
                `• *"Magkano ang natitirang pondo?"*\n` +
                `• *"Ano requirements sa Barangay Clearance?"*\n` +
                `• O kahit anong **general knowledge** question!`
            );
        }

        // Thanks
        if (q.length <= 24 && hasAny(q, ['salamat', 'thanks', 'thank you', 'ty', 'ayos', 'galing'])) {
            return '😊 **Walang anuman!** Kapag may iba ka pang tanong, nandito lang ako!';
        }

        // Capabilities
        if (hasAny(q, ['ano kaya mo', 'what can you do', 'paano ka gumagana', 'help', 'tulong'])) {
            return (
                `🤖 **Mga Kaya Kong Gawin:**\n` +
                `1. **Barangay Info & History:** Kasaysayan, vision/mission, officials, hotlines, at audit policies ng Barangay Maunlad.\n` +
                `2. **Live Fiscal & Projects:** Budget allocated, spent, savings, utilization rate, schedules, at 2027 AIP.\n` +
                `3. **Document Services:** Fees, requirements, at pickup steps para sa Indigency, Cedula, Residency, at Clearance.\n` +
                `4. **Math & Web Search:** Calculator at quick general knowledge lookup para sa ibang topics.`
            );
        }

        // Math check
        const mathAns = tryEvaluateMath(rawQuestion);
        if (mathAns) return mathAns;

        // 1. Barangay Maunlad History, Profile, Vision, Mission, Puroks, Location
        if (
            hasAny(q, ['history', 'kasaysayan', 'tungkol sa barangay', 'about barangay', 'profile', 'vision', 'mission', 'purok', 'pook', 'saan matatagpuan', 'location', 'populasyon', 'population']) &&
            !hasAny(q, ['proyekto', 'project', 'clearance', 'residency', 'indigency', 'cedula'])
        ) {
            return (
                `🏛️ **Profile & Kasaysayan ng Barangay Maunlad:**\n` +
                `• **Pinagmulan:** Itinatag bilang isang progresibong komunidad na nakasentro sa bukas na pamamahala (*"Pondo Natin, Karapatan Natin, Kinabukasan Natin"*), alinsunod sa **RA 7160 (Local Government Code)** full disclosure policy.\n` +
                `• **Nasasakupan:** Binubuo ng **Pook 1 hanggang Pook 5**, na may aktibong mga programa sa Infrastructure, Health & Sanitation, Disaster Resilience, at Youth/Digital Literacy.\n` +
                `• **Vision & Mission:** Isang ligtas, transparent, at maunlad na barangay kung saan bawat piso ng pondo ay may malinaw na resibo at direktang benepisyo sa mamamayan.\n\n` +
                `*(Makikita rin ang kumpletong detalye sa **Barangay Info** tab sa top navigation bar.)*`
            );
        }

        // 2. Specific document checks
        for (const doc of DOC_GUIDES) {
            if (hasAny(q, doc.keys)) {
                return doc.reply;
            }
        }

        // 3. General documents / requirements / fees
        if (hasAny(q, ['dokumento', 'document', 'requirements', 'req', 'fee', 'bayad', 'magkano ang kuha', 'certificate', 'certs'])) {
            return (
                '📋 **Available Barangay Documents & Fees:**\n' +
                '• **Certificate of Indigency** — Free (₱0.00)\n' +
                '• **Community Tax Certificate (Cedula)** — Starts at ₱5.00 + Income Tax\n' +
                '• **Certificate of Residency** — ₱30.00\n' +
                '• **Barangay Clearance** — ₱50.00\n\n' +
                'Itanong mo ang partikular na dokumento (hal. *"requirements sa clearance"*) para sa kumpletong detalye.'
            );
        }

        // 4. Document pickup workflow
        if (hasAny(q, ['pickup', 'pick up', 'time slot', 'reference', 'ref code', 'claimed', 'picked up']) && !hasAny(q, ['proyekto', 'project'])) {
            const activeReqCount = Array.isArray(docRequests)
                ? docRequests.filter((r) => r.status !== 'Picked Up' && r.status !== 'Done').length
                : 0;
            return (
                '🗓️ **Self-Service Document Pickup Workflow:**\n' +
                '1. Buksan ang **Request Barangay Docs** at piliin ang dokumento.\n' +
                '2. Piliin ang **Preferred Pickup Date** at **Time Slot** (*8:00 AM–11:00 AM*, *1:00 PM–4:00 PM*, o *4:00 PM–5:00 PM*).\n' +
                '3. I-save ang **Claim Code ID** (`BM-2026-XXXX`) at dalhin kasama ng valid ID sa Barangay Hall.\n' +
                '4. Kapag na-claim na, mamarkahan ito ng Admin bilang **Picked Up / Done**.\n' +
                (activeReqCount > 0 ? `\n📌 *Current active/unclaimed requests in queue: ${activeReqCount}*` : '')
            );
        }

        // 5. Specific project lookup
        const specificProj = findSpecificProject(q);
        if (specificProj && !hasAny(q, ['lahat', 'all projects', 'mga proyekto', 'mga natapos'])) {
            return (
                `📌 **Detalye ng Proyekto:**\n` +
                `• **Title:** ${specificProj.project_title}\n` +
                `• **Status:** ${specificProj.status}\n` +
                `• **Schedule:** Start ${formatDateShort(specificProj.start_date)} → Target ${formatDateShort(specificProj.target_date)}\n` +
                `• **Budget:** ${formatPeso(specificProj.budget_allocated)} allocated | ${formatPeso(specificProj.budget_spent)} spent\n` +
                `• **Sector & Lead:** ${specificProj.sector || 'General'} (${specificProj.kagawad || 'Barangay Council'})\n` +
                `• **Beneficiaries:** ${specificProj.target_beneficiaries || 'All Residents'}`
            );
        }

        // 6. Dates / Schedules of projects
        if (hasAny(q, ['kailan', 'kelan', 'when', 'date', 'petsa', 'schedule', 'sched', 'deadline', 'target', 'start', 'timeline'])) {
            let targetList = projects;
            let label = 'Schedule ng Lahat ng Proyekto';

            if (hasAny(q, ['natapos', 'done', 'completed', 'tapos', 'turned over'])) {
                targetList = doneProjects;
                label = 'Schedule ng Mga Natapos (Done) na Proyekto';
            } else if (hasAny(q, ['ongoing', 'kasalukuyan', 'ginagawa', 'in progress'])) {
                targetList = ongoingProjects;
                label = 'Schedule ng Mga Ongoing na Proyekto';
            }

            if (!targetList.length) {
                return 'Walang nakitang proyekto sa kategoryang iyon.';
            }

            const dateLines = targetList
                .map(
                    (p) =>
                        `• **${p.project_title}** [${p.status}]\n  Start: ${formatDateShort(p.start_date)} | Target: ${formatDateShort(p.target_date)}`
                )
                .join('\n');

            return `📅 **${label} (${targetList.length}):**\n${dateLines}`;
        }

        // 7. Highest / Lowest budget project
        if (hasAny(q, ['pinakamahal', 'pinakamalaki', 'highest', 'largest', 'pinakamura', 'pinakamaliit', 'lowest', 'smallest'])) {
            if (!projects.length) return 'Wala pang proyekto sa ledger.';
            const sorted = [...projects].sort(
                (a, b) => Number(b.budget_allocated || 0) - Number(a.budget_allocated || 0)
            );
            const picked = hasAny(q, ['pinakamura', 'pinakamaliit', 'lowest', 'smallest'])
                ? sorted[sorted.length - 1]
                : sorted[0];

            return (
                `💰 **Proyektong Hinahanap Mo:**\n` +
                `• **${picked.project_title}** (${picked.status})\n` +
                `• **Allocated:** ${formatPeso(picked.budget_allocated)} | **Spent:** ${formatPeso(picked.budget_spent)}\n` +
                `• **Schedule:** ${formatDateShort(picked.start_date)} → ${formatDateShort(picked.target_date)}`
            );
        }

        // 8. Budget, savings, spent, or utilization rate
        if (hasAny(q, ['savings', 'ipon', 'natitira', 'remaining', 'pondo', 'budget', 'allocated', 'spent', 'nagastos', 'utilization', 'rate', 'percent'])) {
            const sectorNote =
                Array.isArray(sectorBreakdown) && sectorBreakdown.length > 0
                    ? `\n• **Tracked Sectors:** ${sectorBreakdown.length} categories`
                    : '';
            return (
                `📊 **Live Fiscal Summary (Barangay Maunlad):**\n` +
                `• **Total Allocated:** ${formatPeso(allocated)}\n` +
                `• **Total Spent:** ${formatPeso(spent)} (${utilization}% utilization)\n` +
                `• **Remaining / Savings:** ${formatPeso(remaining)}\n` +
                `• **Projects:** ${doneProjects.length} Done • ${ongoingProjects.length} Ongoing (${projects.length} total)` +
                sectorNote
            );
        }

        // 9. General project list
        if (hasAny(q, ['proyekto', 'project', 'ledger', 'ongoing', 'done', 'completed', 'tapos', 'listahan', 'ilan'])) {
            if (!projects.length) {
                return 'Wala pang naka-load na proyekto sa live ledger sa ngayon.';
            }

            let matched = projects;
            if (hasAny(q, ['ongoing', 'in progress', 'kasalukuyan'])) {
                matched = ongoingProjects;
            } else if (hasAny(q, ['done', 'completed', 'tapos', 'turned over', 'natapos'])) {
                matched = doneProjects;
            }

            const lines = matched
                .map(
                    (p) =>
                        `• **${p.project_title}** [${p.status}] — ${formatPeso(p.budget_spent)} / ${formatPeso(p.budget_allocated)} (${formatDateShort(p.start_date)} – ${formatDateShort(p.target_date)})`
                )
                .join('\n');

            return `🏗️ **Mga Proyekto (${matched.length} records):**\n${lines}`;
        }

        // 10. 2027 Annual Investment Program (AIP)
        if (hasAny(q, ['2027', 'aip', 'planned', 'plano', 'susunod na taon', 'pipeline'])) {
            const total2027 = PLANNED_2027_ITEMS.reduce((sum, item) => sum + item.budget, 0);
            const lines = PLANNED_2027_ITEMS.map(
                (item) => `• **${item.quarter}:** ${item.title} (${formatPeso(item.budget)})`
            ).join('\n');
            return `🗓️ **Proposed FY 2027 AIP (${formatPeso(total2027)} Total):**\n${lines}`;
        }

        // 11. Officials, developer, hall hours, hotlines, comments, or audit policy
        if (hasAny(q, ['kapitan', 'official', 'opisyal', 'kagawad', 'council', 'sino ang namumuno'])) {
            return '🏛️ Ang kasalukuyang **Punong Barangay** ay si **Hon. Juan Dela Cruz** kasama ang **Barangay Council**. Makikita ang buong listahan sa **Officials** tab sa top navigation bar.';
        }

        if (hasAny(q, ['developer', 'gumawa', 'creator', 'programmer', 'amiel'])) {
            return '💻 Ang **Bantay-Barangay Transparency Portal** ay binuo ni **Amiel Riche Laurio Guteza** (BSIT-3A, TUP-Manila) para sa transparent na pagsubaybay ng pondo at serbisyo ng barangay.';
        }

        if (hasAny(q, ['oras', 'hours', 'bukas', 'hall', 'hotline', 'emergency', 'sunog', 'pulis', 'ambulansya'])) {
            return '📞 Ang **Barangay Hall** ay bukas **Mon–Fri, 8:00 AM – 5:00 PM**. Para sa emergency at quick response numbers, buksan ang **Hotlines** tab sa navigation bar.';
        }

        if (hasAny(q, ['comment', 'komento', 'feedback', 'report', 'reklamo'])) {
            const commentCount = Array.isArray(comments) ? comments.length : 0;
            return `💬 Naka-sync sa database ang **Resident Feedback & Reports** (${commentCount} recorded entries). Pwede kang mag-post o mag-check ng updates sa **Portal / Dashboard**.`;
        }

        if (hasAny(q, ['delete', 'burahin', 'audit', 'tamper', 'security', 'bawal'])) {
            return '🔒 Para sa transparency at auditability, nakatala sa **Audit Logs** ang lahat ng galaw ng admin at hindi nabubura ang records mula sa public ledger.';
        }

        // 12. General knowledge lookup ("sariling google")
        const wikiResult = await searchGeneralKnowledge(rawQuestion);
        if (wikiResult) {
            return wikiResult;
        }

        // 13. Smart fallback
        return (
            `🤔 Hindi ko nahanap ang eksaktong sagot para diyan, pero narito ang live snapshot ng **Barangay Maunlad**:\n` +
            `• **Remaining Budget:** ${formatPeso(remaining)} (${utilization}% ng ${formatPeso(allocated)} ang nagamit)\n` +
            `• **Projects:** ${doneProjects.length} Done, ${ongoingProjects.length} Ongoing\n\n` +
            `Subukang itanong:\n` +
            `– *"History at profile ng Barangay Maunlad"*\n` +
            `– *"Magkano ang budget sa drainage?"*\n` +
            `– *"Ano requirements sa Clearance?"*`
        );
    };

    const handleSend = async (textToSend) => {
        const trimmed = (textToSend ?? input).trim();
        if (!trimmed || thinking) return;

        const userMsg = { sender: 'user', text: trimmed };
        setMessages((prev) => [...prev, userMsg]);
        if (textToSend === undefined) {
            setInput('');
        }

        setThinking(true);
        const replyText = await generateReply(trimmed);
        setThinking(false);

        setMessages((prev) => [...prev, { sender: 'ai', text: replyText }]);
    };

    const handleResetChat = () => {
        setMessages(INITIAL_MESSAGES);
    };

    return (
        <div
            style={{
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
                touchAction: 'none'
            }}
            className="fixed bottom-5 right-5 z-50 select-none"
        >
            {open && (
                <div className="mb-3 w-80 sm:w-96 rounded-3xl bg-white shadow-2xl border border-slate-200/90 overflow-hidden touch-auto ring-1 ring-slate-900/5">
                    <div className="px-4 py-3.5 bg-gradient-to-r from-[#0B1736] via-blue-900 to-emerald-900 text-white flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="relative">
                                <BantayAiFace size={38} />
                                <span
                                    title="Online & Synced"
                                    className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0B1736]"
                                />
                            </div>
                            <div>
                                <div className="text-xs font-extrabold tracking-wide flex items-center gap-1.5">
                                    <span>Bantay-AI</span>
                                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded-md bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                                        Smart
                                    </span>
                                    <Sparkles size={12} className="text-amber-300" />
                                </div>
                                <div className="text-[10px] text-blue-100/90">
                                    System Knowledge • Live Data • Quick Search
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={handleResetChat}
                                title="Reset chat"
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                            >
                                <RotateCcw size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                title="Close chat"
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>

                    <div className="p-3.5 max-h-80 overflow-y-auto space-y-3 bg-gradient-to-b from-slate-50 to-slate-100/70 text-xs">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex items-end gap-2 ${
                                    msg.sender === 'user' ? 'justify-end' : 'justify-start'
                                }`}
                            >
                                {msg.sender === 'ai' && <BantayAiFace size={26} />}
                                <div
                                    className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line leading-relaxed ${
                                        msg.sender === 'user'
                                            ? 'bg-[#0B1736] text-white font-medium rounded-br-sm shadow-sm'
                                            : 'bg-white text-slate-800 border border-slate-200/90 rounded-bl-sm shadow-2xs'
                                    }`}
                                >
                                    <FormattedText text={msg.text} />
                                </div>
                            </div>
                        ))}

                        {thinking && (
                            <div className="flex items-end gap-2 justify-start">
                                <BantayAiFace size={26} />
                                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white border border-slate-200 text-slate-500 flex items-center gap-1.5 shadow-2xs">
                                    <Bot size={13} className="text-emerald-600 animate-pulse" />
                                    <span>Nag-iisip at nagche-check ng info...</span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="px-3.5 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
                        {QUICK_PROMPTS.map((prompt) => (
                            <button
                                key={prompt}
                                type="button"
                                disabled={thinking}
                                onClick={() => handleSend(prompt)}
                                className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200/70 transition disabled:opacity-50"
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSend();
                        }}
                        className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            disabled={thinking}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Mag-hi o magtanong ng kahit ano..."
                            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-3 py-2 text-xs outline-none focus:border-blue-700 transition"
                        />
                        <button
                            type="submit"
                            disabled={thinking || !input.trim()}
                            className="p-2.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 disabled:opacity-50 text-white transition shadow-xs"
                            aria-label="Send message"
                        >
                            <Send size={14} />
                        </button>
                    </form>
                </div>
            )}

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
