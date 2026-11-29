import React, { useState } from 'react';
import {
    MessageSquare, Send, Image as ImageIcon, Trash2,
    CheckCircle2, RotateCcw
} from 'lucide-react';
import { compressImage } from '../services/api';

const LOCAL_RESOLVED_KEY = 'bb_resolved_comment_ids';

function loadLocalResolvedMap() {
    try {
        return JSON.parse(localStorage.getItem(LOCAL_RESOLVED_KEY) || '{}');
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
    const [localResolvedMap, setLocalResolvedMap] = useState(loadLocalResolvedMap);
    const [updatingId, setUpdatingId] = useState(null);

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
                resolved: false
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
        let parsedData = { text: rawMsg, image: null, resolved: false, resolvedAt: null };

        const tagMatch = rawMsg.match(/\[IMAGE_URL:(data:image\/[^\]]+)\]/);
        if (tagMatch) {
            parsedData = {
                text: rawMsg.replace(tagMatch[0], '').trim(),
                image: tagMatch[1],
                resolved: false,
                resolvedAt: null
            };
        } else {
            try {
                const parsed = JSON.parse(rawMsg);
                if (parsed && typeof parsed === 'object' && parsed.text !== undefined) {
                    parsedData = {
                        text: parsed.text,
                        image: parsed.image || null,
                        resolved: Boolean(parsed.resolved),
                        resolvedAt: parsed.resolvedAt || null
                    };
                }
            } catch {
                // Plain text fallback
            }
        }

        if (Object.prototype.hasOwnProperty.call(localResolvedMap, c.id)) {
            parsedData.resolved = Boolean(localResolvedMap[c.id]?.resolved);
            parsedData.resolvedAt = localResolvedMap[c.id]?.resolvedAt || parsedData.resolvedAt;
        }

        return parsedData;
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

        // Instant UI + localStorage persistence
        const updatedMap = {
            ...localResolvedMap,
            [commentItem.id]: { resolved: targetResolved, resolvedAt: resolvedDate }
        };
        setLocalResolvedMap(updatedMap);
        localStorage.setItem(LOCAL_RESOLVED_KEY, JSON.stringify(updatedMap));

        // Sync with backend database
        try {
            const token = localStorage.getItem('bb_admin_token');
            await fetch(`http://localhost:5001/api/projects/comments/${commentItem.id}/resolve`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ resolved: targetResolved })
            });
        } catch {
            // Local state already updated even if backend route hasn't reloaded yet
        } finally {
            setUpdatingId(null);
        }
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
                            ? 'Mark addressed concerns as Resolved to move them to the Resolved Problems archive.'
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
                        const { text: msgText, image, resolved, resolvedAt } = c.parsed;
                        return (
                            <div
                                key={c.id}
                                className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between gap-4 overflow-hidden ${
                                    resolved
                                        ? 'bg-emerald-50/30 border-emerald-200/80'
                                        : 'bg-slate-50 border-slate-200/80'
                                }`}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm text-slate-900">
                                            {c.resident_name || 'Anonymous Resident'}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                                                resolved
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            {resolved
                                                ? `Resolved${resolvedAt ? ` • ${resolvedAt}` : ''}`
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
                        );
                    })
                )}
            </div>
        </div>
    );
}
