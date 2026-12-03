import React, { useState } from 'react';
import {
    MessageSquare, Send, Image as ImageIcon, Trash2,
    CheckCircle2, RotateCcw, ShieldCheck, CornerDownRight,
    Edit3, X, Clock, Sparkles, Paperclip
} from 'lucide-react';
import { compressImage } from '../services/api';

const LOCAL_STATE_KEY = 'bb_feedback_meta_v2';
const LEGACY_RESOLVED_KEY = 'bb_resolved_comment_ids';

const QUICK_REPLY_TEMPLATES = [
    {
        label: 'Visit Barangay Hall',
        text: 'Magandang araw! Mangyaring pumunta po sa Barangay Hall (Blk. 4 Mabini St., Mon–Fri, 8:00 AM – 5:00 PM) at hanapin ang Duty Officer para ma-assist nang maayos.'
    },
    {
        label: 'Endorse: Peace & Order',
        text: 'Naipagbigay-alam na po ang concern na ito kay Kagawad Elena Reyes (Peace & Order Committee) para sa kaukulang mediation at aksyon.'
    },
    {
        label: 'Endorse: Infrastructure',
        text: 'Na-endorse na po ito kay Kagawad Pedro Penduko (Infrastructure & Public Works) para sa ocular inspection at agarang repair.'
    },
    {
        label: 'Scheduled for Action',
        text: 'Salamat po sa pag-report. Naisama na po ito sa action list ng barangay at kasalukuyan nang inaayos.'
    }
];

function loadLocalMetaMap() {
    try {
        const v2 = JSON.parse(localStorage.getItem(LOCAL_STATE_KEY) || '{}');
        const legacy = JSON.parse(localStorage.getItem(LEGACY_RESOLVED_KEY) || '{}');
        return { ...legacy, ...v2 };
    } catch {
        return {};
    }
}

export default function FeedbackSection({
    comments = [],
    isAdmin,
    onSubmitComment,
    onDeleteComment
}) {
    const [residentName, setResidentName] = useState('');
    const [text, setText] = useState('');
    const [photoBase64, setPhotoBase64] = useState('');
    const [photoName, setPhotoName] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Filter tab: 'unresolved' | 'resolved'
    const [filterTab, setFilterTab] = useState('unresolved');
    const [localMetaMap, setLocalMetaMap] = useState(loadLocalMetaMap);
    const [updatingId, setUpdatingId] = useState(null);

    // Admin Reply State
    const [replyingId, setReplyingId] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [replyAuthor, setReplyAuthor] = useState('Barangay Admin');
    const [resolveWithReply, setResolveWithReply] = useState(false);

    const saveMetaMap = (updatedMap) => {
        setLocalMetaMap(updatedMap);
        localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(updatedMap));
    };

    const handlePhotoChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const compressed = await compressImage(file, 800, 0.7);
            setPhotoBase64(compressed);
            setPhotoName(file.name);
        } catch {
            alert('Hindi ma-process ang photo.');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setSubmitting(true);
        try {
            const payload = JSON.stringify({
                text: text.trim(),
                image: photoBase64 || null,
                resolved: false,
                adminReply: null
            });
            await onSubmitComment(residentName.trim() || 'Anonymous Resident', payload);
            setResidentName('');
            setText('');
            setPhotoBase64('');
            setPhotoName('');
            setFilterTab('unresolved');
        } finally {
            setSubmitting(false);
        }
    };

    const parseComment = (c) => {
        const rawMsg = c?.message || '';
        let parsedData = {
            text: rawMsg,
            image: null,
            resolved: false,
            resolvedAt: null,
            adminReply: null
        };

        const tagMatch = rawMsg.match(/\[IMAGE_URL:(data:image\/[^\]]+)\]/);
        if (tagMatch) {
            parsedData.text = rawMsg.replace(tagMatch[0], '').trim();
            parsedData.image = tagMatch[1];
        } else {
            try {
                const parsed = JSON.parse(rawMsg);
                if (parsed && typeof parsed === 'object' && parsed.text !== undefined) {
                    parsedData = {
                        text: parsed.text,
                        image: parsed.image || null,
                        resolved: Boolean(parsed.resolved),
                        resolvedAt: parsed.resolvedAt || null,
                        adminReply: parsed.adminReply || null
                    };
                }
            } catch {
                // Plain text fallback
            }
        }

        if (c?.admin_reply) {
            parsedData.adminReply = {
                text: c.admin_reply,
                author: c.replied_by || 'Barangay Admin',
                repliedAt: c.replied_at || null
            };
        }

        if (Object.prototype.hasOwnProperty.call(localMetaMap, c.id)) {
            const local = localMetaMap[c.id];
            if (typeof local.resolved === 'boolean') parsedData.resolved = local.resolved;
            if (local.resolvedAt !== undefined) parsedData.resolvedAt = local.resolvedAt;
            if (local.adminReply !== undefined) parsedData.adminReply = local.adminReply;
        }

        return parsedData;
    };

    const syncCommentMetaWithBackend = async (commentItem, nextState) => {
        try {
            const token = localStorage.getItem('bb_admin_token');
            const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            await fetch(`${apiBase}/api/projects/comments/${commentItem.id}/resolve`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    resolved: nextState.resolved,
                    admin_reply: nextState.adminReply?.text || null,
                    replied_by: nextState.adminReply?.author || null,
                    message_payload: JSON.stringify({
                        text: commentItem.parsed.text,
                        image: commentItem.parsed.image || null,
                        resolved: nextState.resolved,
                        resolvedAt: nextState.resolvedAt,
                        adminReply: nextState.adminReply
                    })
                })
            });
        } catch {
            // Local state already persisted
        }
    };

    const handleToggleResolved = async (commentItem, targetResolved) => {
        setUpdatingId(commentItem.id);
        const resolvedDate = targetResolved
            ? new Date().toLocaleDateString('en-PH', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
              })
            : null;

        const existing = localMetaMap[commentItem.id] || {};
        const nextEntry = {
            ...existing,
            adminReply: existing.adminReply ?? commentItem.parsed.adminReply ?? null,
            resolved: targetResolved,
            resolvedAt: resolvedDate
        };

        saveMetaMap({ ...localMetaMap, [commentItem.id]: nextEntry });
        await syncCommentMetaWithBackend(commentItem, nextEntry);
        setUpdatingId(null);
    };

    const openReplyEditor = (commentItem) => {
        const existingReply = commentItem.parsed.adminReply;
        setReplyingId(commentItem.id);
        setReplyText(existingReply?.text || '');
        setReplyAuthor(existingReply?.author || 'Barangay Admin');
        setResolveWithReply(commentItem.parsed.resolved);
    };

    const handleSaveReply = async (e, commentItem) => {
        e.preventDefault();
        if (!replyText.trim()) return;

        setUpdatingId(commentItem.id);
        const nowStr = new Date().toLocaleString('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        });

        const resolvedDate = resolveWithReply
            ? commentItem.parsed.resolvedAt ||
              new Date().toLocaleDateString('en-PH', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
              })
            : null;

        const nextEntry = {
            resolved: resolveWithReply,
            resolvedAt: resolvedDate,
            adminReply: {
                text: replyText.trim(),
                author: replyAuthor.trim() || 'Barangay Admin',
                repliedAt: nowStr
            }
        };

        saveMetaMap({ ...localMetaMap, [commentItem.id]: nextEntry });
        await syncCommentMetaWithBackend(commentItem, nextEntry);

        setUpdatingId(null);
        setReplyingId(null);
        setReplyText('');
    };

    const handleDeleteReply = async (commentItem) => {
        setUpdatingId(commentItem.id);
        const nextEntry = {
            resolved: commentItem.parsed.resolved,
            resolvedAt: commentItem.parsed.resolvedAt,
            adminReply: null
        };
        saveMetaMap({ ...localMetaMap, [commentItem.id]: nextEntry });
        await syncCommentMetaWithBackend(commentItem, nextEntry);
        setUpdatingId(null);
    };

    const enrichedComments = comments.map((c) => ({
        ...c,
        parsed: parseComment(c)
    }));

    const unresolvedList = enrichedComments.filter((c) => !c.parsed.resolved);
    const resolvedList = enrichedComments.filter((c) => c.parsed.resolved);
    const activeList = filterTab === 'resolved' ? resolvedList : unresolvedList;
    const totalCount = enrichedComments.length;
    const resolutionRate = totalCount > 0 ? Math.round((resolvedList.length / totalCount) * 100) : 100;

    return (
        <section className="bg-white rounded-3xl shadow-sm border border-slate-200/90 overflow-hidden">
            {/* Executive Navy Header — matches Public Ledger */}
            <div className="px-6 py-5 bg-gradient-to-r from-[#0B1736] via-[#0F214D] to-[#0B1736] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                        <MessageSquare size={19} className="text-emerald-400" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-extrabold text-base sm:text-lg tracking-tight">
                                {isAdmin
                                    ? 'Resident Feedback & Incident Action Desk'
                                    : 'Resident Feedback, Suggestions & Incident Reporting'}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                                {resolutionRate}% Resolution Rate
                            </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                            {isAdmin
                                ? 'Mag-post ng opisyal na tugon at i-track ang bawat report hanggang ma-resolve.'
                                : 'May nais bang i-report o isuhestiyon sa barangay? Direktang nakikita at sinasagot ito ng Barangay Council.'}
                        </p>
                    </div>
                </div>

                {/* Segmented Pill Switcher */}
                <div className="inline-flex items-center rounded-xl bg-white/10 p-1 border border-white/10 text-xs font-bold self-start lg:self-auto shrink-0">
                    <button
                        type="button"
                        onClick={() => setFilterTab('unresolved')}
                        className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                            filterTab === 'unresolved'
                                ? 'bg-white text-[#0B1736] shadow-xs'
                                : 'text-slate-200 hover:text-white'
                        }`}
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        Unresolved ({unresolvedList.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterTab('resolved')}
                        className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                            filterTab === 'resolved'
                                ? 'bg-emerald-400 text-[#0B1736] shadow-xs'
                                : 'text-slate-200 hover:text-white'
                        }`}
                    >
                        <CheckCircle2 size={13} />
                        Resolved ({resolvedList.length})
                    </button>
                </div>
            </div>

            <div className="p-6">
                {/* Resident Submission Composer */}
                {!isAdmin && (
                    <form
                        onSubmit={handleSubmit}
                        className="mb-6 p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-3"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                                type="text"
                                value={residentName}
                                onChange={(e) => setResidentName(e.target.value)}
                                placeholder="Your Name (Optional — defaults to Anonymous Resident)"
                                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/10 transition"
                            />
                            <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white hover:border-blue-500 px-3.5 py-2 text-xs text-slate-600 cursor-pointer transition">
                                <span className="flex items-center gap-2 truncate">
                                    <Paperclip size={15} className="text-blue-700 shrink-0" />
                                    <span className="truncate font-medium">
                                        {photoName || 'Attach photo evidence (Optional)'}
                                    </span>
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold shrink-0">
                                    Browse
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handlePhotoChange}
                                    className="hidden"
                                />
                            </label>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <input
                                required
                                type="text"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                placeholder="Isulat ang iyong concern, lokasyon (Pook 1–5), o suhestiyon..."
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/10 transition"
                            />
                            <button
                                disabled={submitting}
                                type="submit"
                                className="px-6 py-2.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition shrink-0"
                            >
                                <Send size={15} />
                                {submitting ? 'Submitting...' : 'Submit Report'}
                            </button>
                        </div>
                    </form>
                )}

                {/* Feed Subheader */}
                <div className="flex items-center justify-between mb-3.5">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        {filterTab === 'resolved'
                            ? `Resolved Community Concerns (${resolvedList.length})`
                            : `Active / Unresolved Concerns (${unresolvedList.length})`}
                    </h4>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                        Public Transparency Feed • RA 7160
                    </span>
                </div>

                {/* Concern Cards */}
                {activeList.length === 0 ? (
                    <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
                        <p className="text-sm font-semibold text-slate-500">
                            {filterTab === 'resolved'
                                ? 'Wala pang naka-mark bilang Resolved na concern.'
                                : 'Walang pending o unresolved na concern sa ngayon.'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3.5">
                        {activeList.map((c) => {
                            const { text: msgText, image, resolved, resolvedAt, adminReply } = c.parsed;
                            const isReplyingThis = replyingId === c.id;
                            const refCode = `FB-${String(c.id).padStart(3, '0')}`;
                            const displayName = c.resident_name || 'Anonymous Resident';
                            const initial = displayName.charAt(0).toUpperCase();

                            const accentBorder = resolved
                                ? 'border-l-emerald-500'
                                : adminReply
                                ? 'border-l-blue-600'
                                : 'border-l-amber-400';

                            return (
                                <article
                                    key={c.id}
                                    className={`rounded-2xl border border-slate-200/90 border-l-4 ${accentBorder} bg-white shadow-2xs hover:shadow-sm transition-shadow overflow-hidden`}
                                >
                                    <div className="p-4 sm:p-5">
                                        {/* Top Metadata Row */}
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-[#0B1736] font-extrabold text-xs flex items-center justify-center shrink-0">
                                                    {initial}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-bold text-sm text-slate-900 truncate">
                                                            {displayName}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[10px] font-bold border border-slate-200/80">
                                                            #{refCode}
                                                        </span>
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                                                resolved
                                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                                    : adminReply
                                                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                            }`}
                                                        >
                                                            {resolved ? (
                                                                <>
                                                                    <CheckCircle2 size={11} />
                                                                    Resolved{resolvedAt ? ` • ${resolvedAt}` : ''}
                                                                </>
                                                            ) : adminReply ? (
                                                                <>
                                                                    <Clock size={11} />
                                                                    In Progress • Replied
                                                                </>
                                                            ) : (
                                                                'Unresolved'
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                                        Submitted {new Date(c.created_at).toLocaleString('en-PH')}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Body + Optional Attached Evidence */}
                                        <div className="mt-3 sm:pl-12 flex flex-col sm:flex-row justify-between gap-4">
                                            <p className="text-sm text-slate-700 leading-relaxed break-words whitespace-pre-wrap flex-1">
                                                {msgText}
                                            </p>

                                            {image && (
                                                <div className="shrink-0">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                                                        <ImageIcon size={11} /> Evidence
                                                    </span>
                                                    <img
                                                        src={image}
                                                        alt="Incident Evidence"
                                                        className="w-32 h-22 object-cover rounded-xl border border-slate-200 shadow-2xs"
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        {/* Official Barangay Response Thread */}
                                        {adminReply?.text && !isReplyingThis && (
                                            <div className="mt-4 sm:ml-12 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/70 border border-blue-200/80 flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-2.5 min-w-0">
                                                    <CornerDownRight
                                                        size={16}
                                                        className="text-blue-700 shrink-0 mt-0.5"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B1736] text-white text-[10px] font-extrabold uppercase tracking-wider">
                                                                <ShieldCheck size={11} className="text-emerald-400" />
                                                                Official Response
                                                            </span>
                                                            <span className="text-xs font-bold text-slate-900">
                                                                {adminReply.author || 'Barangay Admin'}
                                                            </span>
                                                            {adminReply.repliedAt && (
                                                                <span className="text-[11px] text-slate-500">
                                                                    • {adminReply.repliedAt}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs sm:text-sm text-slate-800 mt-1.5 leading-relaxed break-words whitespace-pre-wrap">
                                                            {adminReply.text}
                                                        </p>
                                                    </div>
                                                </div>

                                                {isAdmin && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteReply(c)}
                                                        title="Remove official reply"
                                                        className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-white transition shrink-0"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {/* Admin Inline Reply Composer */}
                                        {isAdmin && isReplyingThis && (
                                            <form
                                                onSubmit={(e) => handleSaveReply(e, c)}
                                                className="mt-4 sm:ml-12 p-4 rounded-2xl bg-slate-50 border border-blue-300/90 shadow-xs space-y-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-extrabold text-[#0B1736] flex items-center gap-1.5">
                                                        <Sparkles size={13} className="text-blue-700" />
                                                        Draft Official Response for #{refCode}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setReplyingId(null)}
                                                        className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
                                                    >
                                                        <X size={15} />
                                                    </button>
                                                </div>

                                                {/* Quick-Reply Chips */}
                                                <div className="flex flex-wrap gap-1.5">
                                                    {QUICK_REPLY_TEMPLATES.map((tpl) => (
                                                        <button
                                                            key={tpl.label}
                                                            type="button"
                                                            onClick={() => setReplyText(tpl.text)}
                                                            className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 shadow-2xs transition"
                                                        >
                                                            + {tpl.label}
                                                        </button>
                                                    ))}
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                                    <input
                                                        type="text"
                                                        value={replyAuthor}
                                                        onChange={(e) => setReplyAuthor(e.target.value)}
                                                        placeholder="Responder (e.g. Kagawad Elena)"
                                                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-blue-700"
                                                    />
                                                    <textarea
                                                        required
                                                        rows={2}
                                                        value={replyText}
                                                        onChange={(e) => setReplyText(e.target.value)}
                                                        placeholder="Isulat ang opisyal na sagot o instruction para sa residente..."
                                                        className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-700"
                                                    />
                                                </div>

                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                                                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            checked={resolveWithReply}
                                                            onChange={(e) => setResolveWithReply(e.target.checked)}
                                                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                                        />
                                                        I-mark na rin bilang Resolved
                                                    </label>

                                                    <div className="flex items-center gap-2 self-end">
                                                        <button
                                                            type="button"
                                                            onClick={() => setReplyingId(null)}
                                                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 transition"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="submit"
                                                            disabled={updatingId === c.id || !replyText.trim()}
                                                            className="px-4 py-1.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                                                        >
                                                            <Send size={12} /> Post Official Reply
                                                        </button>
                                                    </div>
                                                </div>
                                            </form>
                                        )}
                                    </div>

                                    {/* Sleek Horizontal Admin Action Footer */}
                                    {isAdmin && (
                                        <div className="px-4 sm:px-5 py-2.5 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                                            <span className="text-[11px] font-medium text-slate-400">
                                                Admin Action Controls
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        isReplyingThis ? setReplyingId(null) : openReplyEditor(c)
                                                    }
                                                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition inline-flex items-center gap-1.5 text-xs font-bold shadow-2xs"
                                                >
                                                    <Edit3 size={13} />
                                                    {adminReply ? 'Edit Reply' : 'Reply'}
                                                </button>

                                                {!resolved ? (
                                                    <button
                                                        type="button"
                                                        disabled={updatingId === c.id}
                                                        onClick={() => handleToggleResolved(c, true)}
                                                        className="px-3 py-1.5 rounded-lg bg-[#0B1736] hover:bg-slate-800 text-white transition inline-flex items-center gap-1.5 text-xs font-bold shadow-2xs"
                                                    >
                                                        <CheckCircle2 size={13} className="text-emerald-400" />
                                                        Mark Resolved
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={updatingId === c.id}
                                                        onClick={() => handleToggleResolved(c, false)}
                                                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition inline-flex items-center gap-1.5 text-xs font-bold"
                                                    >
                                                        <RotateCcw size={13} /> Reopen
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteComment(c.id)}
                                                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 transition inline-flex items-center gap-1 text-xs font-bold"
                                                    title="Delete spam or inappropriate comment"
                                                >
                                                    <Trash2 size={13} /> Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}
