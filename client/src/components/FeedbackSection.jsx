import React, { useState } from 'react';
import {
    Send, Image as ImageIcon, Trash2, CheckCircle2,
    RotateCcw, CornerDownRight, Edit3, X, Paperclip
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

    const [filterTab, setFilterTab] = useState('unresolved');
    const [localMetaMap, setLocalMetaMap] = useState(loadLocalMetaMap);
    const [updatingId, setUpdatingId] = useState(null);

    const [replyingId, setReplyingId] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [replyAuthor, setReplyAuthor] = useState('Barangay Secretary');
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
                author: c.replied_by || 'Barangay Secretary',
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
        setReplyAuthor(existingReply?.author || 'Barangay Secretary');
        setResolveWithReply(commentItem.parsed.resolved);
    };

    const handleSaveReply = async (e, commentItem) => {
        e.preventDefault();
        if (!replyText.trim()) return;

        setUpdatingId(commentItem.id);
        const nowStr = new Date().toLocaleDateString('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        const resolvedDate = resolveWithReply
            ? commentItem.parsed.resolvedAt || nowStr
            : null;

        const nextEntry = {
            resolved: resolveWithReply,
            resolvedAt: resolvedDate,
            adminReply: {
                text: replyText.trim(),
                author: replyAuthor.trim() || 'Barangay Secretary',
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
        <section className="bg-white rounded-xl border border-slate-200 border-t-[3px] border-t-emerald-600 shadow-2xs overflow-hidden">
            {/* Civic Tinted Header */}
            <div className="px-6 pt-5 pb-0 bg-[#F4F7FB] border-b border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4">
                    <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                            Citizen Feedback &amp; Public Docket • RA 7160
                        </div>
                        <h3 className="text-lg font-bold text-[#0B1736] mt-0.5 tracking-tight">
                            {isAdmin
                                ? 'Resident Concerns & Incident Reports'
                                : 'Resident Feedback, Suggestions & Incident Reporting'}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                            {isAdmin
                                ? 'Issue official council responses and update ticket resolution status.'
                                : 'Submit a community concern or suggestion. All reports and official actions are publicly logged.'}
                        </p>
                    </div>

                    <div className="px-3 py-1 rounded-md bg-white border border-slate-200 text-xs text-slate-600 tabular-nums shrink-0">
                        <span className="font-bold text-emerald-700">{resolvedList.length}</span> of{' '}
                        <span className="font-bold text-slate-900">{enrichedComments.length}</span> resolved
                    </div>
                </div>

                {/* Underline Navigation Tabs */}
                <div className="flex items-center gap-6 -mb-px text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setFilterTab('unresolved')}
                        className={`py-2.5 border-b-2 transition flex items-center gap-2 ${
                            filterTab === 'unresolved'
                                ? 'border-[#0B1736] text-[#0B1736]'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        Open / Unresolved
                        <span
                            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
                                filterTab === 'unresolved'
                                    ? 'bg-[#0B1736] text-white'
                                    : 'bg-slate-200/80 text-slate-700'
                            }`}
                        >
                            {unresolvedList.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setFilterTab('resolved')}
                        className={`py-2.5 border-b-2 transition flex items-center gap-2 ${
                            filterTab === 'resolved'
                                ? 'border-emerald-600 text-emerald-800'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        Resolved
                        <span
                            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
                                filterTab === 'resolved'
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200/80 text-slate-700'
                            }`}
                        >
                            {resolvedList.length}
                        </span>
                    </button>
                </div>
            </div>

            {/* Resident Submission Form */}
            {!isAdmin && (
                <form
                    onSubmit={handleSubmit}
                    className="p-6 bg-slate-50/70 border-b border-slate-200 space-y-3"
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                            type="text"
                            value={residentName}
                            onChange={(e) => setResidentName(e.target.value)}
                            placeholder="Full Name (Optional — defaults to Anonymous Resident)"
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
                        />
                        <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs text-slate-600 cursor-pointer transition">
                            <span className="flex items-center gap-2 truncate">
                                <Paperclip size={14} className="text-slate-500 shrink-0" />
                                <span className="truncate">
                                    {photoName || 'Attach photo evidence (Optional)'}
                                </span>
                            </span>
                            <span className="text-slate-800 font-semibold underline shrink-0">
                                Choose file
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
                            placeholder="Describe your concern, purok/location, or suggestion..."
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
                        />
                        <button
                            disabled={submitting}
                            type="submit"
                            className="px-5 py-2 rounded-lg bg-[#0B1736] hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition shrink-0"
                        >
                            <Send size={14} />
                            {submitting ? 'Submitting...' : 'Submit Report'}
                        </button>
                    </div>
                </form>
            )}

            {/* Flat Public Docket List */}
            {activeList.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-slate-500">
                    {filterTab === 'resolved'
                        ? 'No resolved concerns recorded yet.'
                        : 'No open or unresolved concerns at this time.'}
                </div>
            ) : (
                <div className="divide-y divide-slate-200">
                    {activeList.map((c) => {
                        const { text: msgText, image, resolved, resolvedAt, adminReply } = c.parsed;
                        const isReplyingThis = replyingId === c.id;
                        const refCode = `FB-${String(c.id).padStart(3, '0')}`;
                        const displayName = c.resident_name || 'Anonymous Resident';

                        return (
                            <article key={c.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                                {/* Top Metadata + Actions Row */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap text-xs">
                                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                                            #{refCode}
                                        </span>
                                        <span className="text-slate-300">•</span>
                                        <span className="font-semibold text-slate-900 text-sm">
                                            {displayName}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                                resolved
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : adminReply
                                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                            }`}
                                        >
                                            {resolved
                                                ? `Resolved${resolvedAt ? ` (${resolvedAt})` : ''}`
                                                : adminReply
                                                ? 'In Progress'
                                                : 'Unresolved'}
                                        </span>
                                        <span className="text-slate-400">
                                            {new Date(c.created_at).toLocaleDateString('en-PH', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                                hour: 'numeric',
                                                minute: '2-digit'
                                            })}
                                        </span>
                                    </div>

                                    {isAdmin && (
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    isReplyingThis ? setReplyingId(null) : openReplyEditor(c)
                                                }
                                                className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                                            >
                                                <Edit3 size={12} />
                                                {adminReply ? 'Edit Reply' : 'Reply'}
                                            </button>

                                            {!resolved ? (
                                                <button
                                                    type="button"
                                                    disabled={updatingId === c.id}
                                                    onClick={() => handleToggleResolved(c, true)}
                                                    className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                                                >
                                                    <CheckCircle2 size={12} />
                                                    Mark Resolved
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={updatingId === c.id}
                                                    onClick={() => handleToggleResolved(c, false)}
                                                    className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                                                >
                                                    <RotateCcw size={12} />
                                                    Reopen
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => onDeleteComment(c.id)}
                                                className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                                                title="Delete report"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Resident Message + Evidence */}
                                <div className="mt-2.5 flex flex-col sm:flex-row justify-between gap-4">
                                    <p className="text-sm text-slate-800 leading-relaxed break-words whitespace-pre-wrap flex-1">
                                        {msgText}
                                    </p>

                                    {image && (
                                        <div className="shrink-0">
                                            <img
                                                src={image}
                                                alt="Attached evidence"
                                                className="w-28 h-20 object-cover rounded-lg border border-slate-200"
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Official Barangay Response */}
                                {adminReply?.text && !isReplyingThis && (
                                    <div className="mt-3.5 pl-4 border-l-2 border-slate-900 bg-slate-50 rounded-r-lg py-2.5 px-3.5 flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap text-xs">
                                                <CornerDownRight size={13} className="text-slate-500" />
                                                <span className="font-bold text-slate-900">
                                                    Official Response — {adminReply.author || 'Barangay Secretary'}
                                                </span>
                                                {adminReply.repliedAt && (
                                                    <span className="text-slate-400">• {adminReply.repliedAt}</span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-700 mt-1 leading-relaxed break-words whitespace-pre-wrap">
                                                {adminReply.text}
                                            </p>
                                        </div>

                                        {isAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteReply(c)}
                                                title="Remove response"
                                                className="text-slate-400 hover:text-rose-600 p-1 rounded transition shrink-0"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Admin Reply Composer */}
                                {isAdmin && isReplyingThis && (
                                    <form
                                        onSubmit={(e) => handleSaveReply(e, c)}
                                        className="mt-3.5 p-4 rounded-lg bg-slate-50 border border-slate-300 space-y-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-slate-900">
                                                Official Response for #{refCode}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setReplyingId(null)}
                                                className="text-slate-400 hover:text-slate-700"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                            {QUICK_REPLY_TEMPLATES.map((tpl) => (
                                                <button
                                                    key={tpl.label}
                                                    type="button"
                                                    onClick={() => setReplyText(tpl.text)}
                                                    className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition"
                                                >
                                                    {tpl.label}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                            <input
                                                type="text"
                                                value={replyAuthor}
                                                onChange={(e) => setReplyAuthor(e.target.value)}
                                                placeholder="Official / Office"
                                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-slate-900"
                                            />
                                            <textarea
                                                required
                                                rows={2}
                                                value={replyText}
                                                onChange={(e) => setReplyText(e.target.value)}
                                                placeholder="Write the official barangay response..."
                                                className="sm:col-span-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
                                            />
                                        </div>

                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={resolveWithReply}
                                                    onChange={(e) => setResolveWithReply(e.target.checked)}
                                                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                                />
                                                Mark concern as resolved upon posting
                                            </label>

                                            <div className="flex items-center gap-2 self-end">
                                                <button
                                                    type="button"
                                                    onClick={() => setReplyingId(null)}
                                                    className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={updatingId === c.id || !replyText.trim()}
                                                    className="px-4 py-1.5 rounded-md bg-[#0B1736] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                                                >
                                                    <Send size={12} /> Post Response
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
