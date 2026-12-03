import React, { useState } from 'react';
import {
    MessageSquare, Send, Image as ImageIcon, Trash2,
    CheckCircle2, RotateCcw, ShieldCheck, CornerDownRight, Edit3, X
} from 'lucide-react';
import { compressImage } from '../services/api';

const LOCAL_STATE_KEY = 'bb_feedback_meta_v2';
const LEGACY_RESOLVED_KEY = 'bb_resolved_comment_ids';

const QUICK_REPLY_TEMPLATES = [
    {
        label: 'Pumunta sa Barangay Hall',
        text: 'Magandang araw! Mangyaring pumunta po sa Barangay Hall (Blk. 4 Mabini St., Mon–Fri, 8:00 AM – 5:00 PM) at hanapin ang Duty Officer para ma-assist nang maayos.'
    },
    {
        label: 'Kagawad Elena (Peace & Order)',
        text: 'Naipagbigay-alam na po ang concern na ito kay Kagawad Elena Reyes (Peace & Order Committee) para sa kaukulang mediation at aksyon.'
    },
    {
        label: 'Kagawad Pedro (Infrastructure)',
        text: 'Na-endorse na po ito kay Kagawad Pedro Penduko (Infrastructure & Public Works) para sa ocular inspection at agarang repair.'
    },
    {
        label: 'Naka-schedule na',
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

        // Support direct DB columns if backend returns them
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

    return (
        <div className="bg-white rounded-3xl p-6 shadow-xs border border-slate-200/90">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                    <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                        <MessageSquare size={18} className="text-blue-700" />
                        {isAdmin
                            ? 'Resident Feedbacks & Incident Reports (Admin Monitoring)'
                            : 'Resident Feedback, Suggestions & Incident Reporting'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        {isAdmin
                            ? 'Mag-reply sa concerns ng residente o i-mark bilang Resolved kapag naaksyunan na.'
                            : 'May nais bang i-report o isuhestiyon sa barangay? Mag-iwan ng mensahe at mag-attach ng larawan.'}
                    </p>
                </div>

                {/* Unresolved vs Resolved Filter Tabs */}
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold self-start sm:self-auto shrink-0">
                    <button
                        type="button"
                        onClick={() => setFilterTab('unresolved')}
                        className={`px-3.5 py-1.5 rounded-lg transition ${
                            filterTab === 'unresolved'
                                ? 'bg-[#0B1736] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Unresolved ({unresolvedList.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterTab('resolved')}
                        className={`px-3.5 py-1.5 rounded-lg transition ${
                            filterTab === 'resolved'
                                ? 'bg-[#0B1736] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Resolved Problems ({resolvedList.length})
                    </button>
                </div>
            </div>

            {!isAdmin && (
                <form onSubmit={handleSubmit} className="space-y-3 mb-6 pb-6 border-b border-slate-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                            type="text"
                            value={residentName}
                            onChange={(e) => setResidentName(e.target.value)}
                            placeholder="Your Name (Optional)"
                            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600"
                        />
                        <div className="flex items-center gap-3 rounded-xl border border-slate-300 px-3.5 py-2 text-sm">
                            <ImageIcon size={16} className="text-blue-700 shrink-0" />
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                                className="text-xs text-slate-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <input
                            required
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Isulat ang iyong concern o suhestiyon dito..."
                            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600"
                        />
                        <button
                            disabled={submitting}
                            type="submit"
                            className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow transition"
                        >
                            <Send size={15} /> {submitting ? 'Sending...' : 'Submit Report'}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {filterTab === 'resolved'
                        ? `Resolved Community Concerns (${resolvedList.length})`
                        : `Active / Unresolved Concerns (${unresolvedList.length})`}
                </h4>

                {activeList.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4">
                        {filterTab === 'resolved'
                            ? 'Wala pang naka-mark bilang Resolved na concern.'
                            : 'Walang pending o unresolved na concern sa ngayon.'}
                    </p>
                ) : (
                    activeList.map((c) => {
                        const { text: msgText, image, resolved, resolvedAt, adminReply } = c.parsed;
                        const isReplyingThis = replyingId === c.id;
                        const refCode = `FB-${String(c.id).padStart(3, '0')}`;

                        return (
                            <div
                                key={c.id}
                                className={`p-4 rounded-2xl border overflow-hidden ${
                                    resolved
                                        ? 'bg-emerald-50/30 border-emerald-200/80'
                                        : 'bg-slate-50 border-slate-200/80'
                                }`}
                            >
                                <div className="flex flex-col sm:flex-row justify-between gap-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-sm text-slate-900">
                                                {c.resident_name || 'Anonymous Resident'}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600 font-mono text-[10px] font-bold">
                                                #{refCode}
                                            </span>
                                            <span
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                                                    resolved
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : adminReply
                                                        ? 'bg-blue-100 text-blue-800'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {resolved
                                                    ? `Resolved${resolvedAt ? ` • ${resolvedAt}` : ''}`
                                                    : adminReply
                                                    ? 'In Progress • Replied'
                                                    : 'Unresolved'}
                                            </span>
                                            <span className="text-[11px] text-slate-400">
                                                • {new Date(c.created_at).toLocaleString('en-PH')}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-700 mt-1.5 break-words whitespace-pre-wrap">
                                            {msgText}
                                        </p>
                                    </div>

                                    <div className="flex items-start gap-2.5 shrink-0">
                                        {image && (
                                            <div>
                                                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                                                    Attached Evidence
                                                </span>
                                                <img
                                                    src={image}
                                                    alt="Incident Evidence"
                                                    className="w-28 h-20 object-cover rounded-xl border border-slate-300 shadow-xs"
                                                />
                                            </div>
                                        )}

                                        {isAdmin && (
                                            <div className="flex flex-col gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        isReplyingThis ? setReplyingId(null) : openReplyEditor(c)
                                                    }
                                                    className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white transition flex items-center gap-1.5 text-xs font-bold"
                                                >
                                                    <Edit3 size={13} />
                                                    {adminReply ? 'Edit Reply' : 'Reply'}
                                                </button>

                                                {!resolved ? (
                                                    <button
                                                        type="button"
                                                        disabled={updatingId === c.id}
                                                        onClick={() => handleToggleResolved(c, true)}
                                                        className="px-3 py-1.5 rounded-lg bg-[#0B1736] hover:bg-blue-900 text-white transition flex items-center gap-1.5 text-xs font-bold"
                                                    >
                                                        <CheckCircle2 size={14} /> Mark Resolved
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={updatingId === c.id}
                                                        onClick={() => handleToggleResolved(c, false)}
                                                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition flex items-center gap-1.5 text-xs font-bold"
                                                    >
                                                        <RotateCcw size={13} /> Reopen
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteComment(c.id)}
                                                    className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition flex items-center gap-1 text-xs font-bold"
                                                    title="Delete spam or inappropriate comment"
                                                >
                                                    <Trash2 size={13} /> Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Public Official Barangay Response */}
                                {adminReply?.text && !isReplyingThis && (
                                    <div className="mt-3 ml-2 sm:ml-6 p-3.5 rounded-xl bg-blue-50/90 border border-blue-200/90 flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-2.5 min-w-0">
                                            <CornerDownRight size={16} className="text-blue-700 shrink-0 mt-0.5" />
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B1736] text-white text-[10px] font-extrabold uppercase tracking-wide">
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
                                                title="Remove reply"
                                                className="text-slate-400 hover:text-rose-600 p-1 rounded transition shrink-0"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Admin Reply Editor */}
                                {isAdmin && isReplyingThis && (
                                    <form
                                        onSubmit={(e) => handleSaveReply(e, c)}
                                        className="mt-3 ml-2 sm:ml-6 p-3.5 rounded-xl bg-white border border-blue-300 shadow-xs space-y-2.5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-extrabold text-[#0B1736] flex items-center gap-1.5">
                                                <ShieldCheck size={14} className="text-blue-700" />
                                                Official Barangay Reply (#{refCode})
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setReplyingId(null)}
                                                className="text-slate-400 hover:text-slate-700"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>

                                        {/* Quick-Reply Templates */}
                                        <div className="flex flex-wrap gap-1.5">
                                            {QUICK_REPLY_TEMPLATES.map((tpl) => (
                                                <button
                                                    key={tpl.label}
                                                    type="button"
                                                    onClick={() => setReplyText(tpl.text)}
                                                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 transition"
                                                >
                                                    + {tpl.label}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                            <input
                                                type="text"
                                                value={replyAuthor}
                                                onChange={(e) => setReplyAuthor(e.target.value)}
                                                placeholder="Responder (e.g. Kagawad Elena)"
                                                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-blue-600"
                                            />
                                            <textarea
                                                required
                                                rows={2}
                                                value={replyText}
                                                onChange={(e) => setReplyText(e.target.value)}
                                                placeholder="Isulat ang opisyal na sagot o instruction para sa residente..."
                                                className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-600"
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
                                                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={updatingId === c.id || !replyText.trim()}
                                                    className="px-4 py-1.5 rounded-lg bg-[#0B1736] hover:bg-blue-900 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
                                                >
                                                    <Send size={12} /> Post Official Reply
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
