import React, { useState, useEffect } from 'react';
import {
    CheckCircle2, Clock, Edit3, Image as ImageIcon,
    X, Lock, ArrowUpRight, Users
} from 'lucide-react';

export default function ProjectTable({ projects = [], isAdmin, onEdit }) {
    const [selectedProject, setSelectedProject] = useState(null);

    useEffect(() => {
        if (!selectedProject) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setSelectedProject(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedProject]);

    const formatDate = (dateStr) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const formatPeso = (val) =>
        `₱${Number(val || 0).toLocaleString('en-PH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    const getUtilizationPct = (allocated, spent) => {
        const alloc = Number(allocated || 0);
        const sp = Number(spent || 0);
        if (alloc <= 0) return 0;
        return Math.min(100, Math.round((sp / alloc) * 100));
    };

    return (
        <>
            <div className="bg-white rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1736] shadow-2xs overflow-hidden">
                {/* Civic Tinted Top Strip */}
                <div className="px-5 py-3 bg-[#F4F7FB] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#0B1736]">
                        <span className="w-5 h-5 rounded-md bg-emerald-600/10 text-emerald-700 flex items-center justify-center shrink-0">
                            <Lock size={12} />
                        </span>
                        Public Disbursement &amp; Project Ledger
                        <span className="hidden sm:inline font-normal text-slate-500">
                            • Select any row to inspect full record
                        </span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#0B1736] text-white font-mono text-[11px] font-semibold tabular-nums">
                        {projects.length} {projects.length === 1 ? 'RECORD' : 'RECORDS'}
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-200 bg-[#0B1736]/[0.03] text-[11px] font-bold uppercase tracking-wider text-[#0B1736]/80">
                                <th className="py-3 px-5">Project &amp; Output</th>
                                <th className="py-3 px-4">Sector &amp; Committee Lead</th>
                                <th className="py-3 px-4">Timeline</th>
                                <th className="py-3 px-4 text-right">Allocation &amp; Spent</th>
                                <th className="py-3 px-4">Status</th>
                                {isAdmin && <th className="py-3 px-5 text-right">Action</th>}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-200/80 text-sm">
                            {projects.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={isAdmin ? 6 : 5}
                                        className="py-12 text-center text-sm text-slate-500"
                                    >
                                        No project records found.
                                    </td>
                                </tr>
                            ) : (
                                projects.map((proj) => {
                                    const pct = getUtilizationPct(proj.budget_allocated, proj.budget_spent);
                                    const isDone = proj.status === 'Done';

                                    return (
                                        <tr
                                            key={proj.id}
                                            onClick={() => setSelectedProject(proj)}
                                            className="hover:bg-blue-50/40 cursor-pointer transition-colors group"
                                        >
                                            {/* Project Details & Thumbnail */}
                                            <td className="py-4 px-5 align-top">
                                                <div className="flex items-start gap-3.5">
                                                    {isDone && proj.image_url ? (
                                                        <img
                                                            src={proj.image_url}
                                                            alt={proj.project_title}
                                                            className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="w-14 h-14 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center text-slate-400 shrink-0">
                                                            <ImageIcon size={15} />
                                                            <span className="text-[10px] font-medium mt-0.5">
                                                                {isDone ? 'No Photo' : 'Pending'}
                                                            </span>
                                                        </div>
                                                    )}

                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-slate-900 group-hover:text-blue-800 leading-snug inline-flex items-center gap-1">
                                                            <span>{proj.project_title}</span>
                                                            <ArrowUpRight
                                                                size={14}
                                                                className="text-slate-400 group-hover:text-blue-800 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                                            />
                                                        </div>
                                                        <div className="text-xs text-slate-500 mt-1">
                                                            Beneficiaries:{' '}
                                                            <span className="font-medium text-slate-700">
                                                                {proj.target_beneficiaries || 'All Residents'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Sector & Lead */}
                                            <td className="py-4 px-4 align-top">
                                                <div className="font-semibold text-slate-800 text-xs">
                                                    {proj.sector || 'General'}
                                                </div>
                                                <div className="text-xs text-slate-500 mt-0.5">
                                                    {proj.kagawad || 'Barangay Council'}
                                                </div>
                                            </td>

                                            {/* Schedule */}
                                            <td className="py-4 px-4 align-top text-xs text-slate-600 tabular-nums space-y-1">
                                                <div>
                                                    <span className="text-slate-400">Start:</span>{' '}
                                                    <span className="font-medium text-slate-700">
                                                        {formatDate(proj.start_date)}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="text-slate-400">Target:</span>{' '}
                                                    <span className="font-medium text-slate-700">
                                                        {formatDate(proj.target_date)}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Budget & Spent + Utilization Bar */}
                                            <td className="py-4 px-4 align-top text-right tabular-nums">
                                                <div className="font-bold text-slate-900">
                                                    {formatPeso(proj.budget_allocated)}
                                                </div>
                                                <div className="text-xs text-slate-600 mt-0.5">
                                                    Spent: <span className="font-semibold text-slate-800">{formatPeso(proj.budget_spent)}</span>{' '}
                                                    <span className="text-slate-400">({pct}% used)</span>
                                                </div>
                                                <div className="w-28 ml-auto h-1.5 rounded-full bg-slate-100 overflow-hidden mt-1.5">
                                                    <div
                                                        style={{ width: `${pct}%` }}
                                                        className={`h-full rounded-full ${
                                                            isDone ? 'bg-emerald-600' : 'bg-[#0B1736]'
                                                        }`}
                                                    />
                                                </div>
                                            </td>

                                            {/* Status */}
                                            <td className="py-4 px-4 align-top">
                                                {isDone ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        <CheckCircle2 size={12} /> Done
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                                        <Clock size={12} /> Ongoing
                                                    </span>
                                                )}
                                            </td>

                                            {/* Admin Action */}
                                            {isAdmin && (
                                                <td
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="py-4 px-5 align-top text-right"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => onEdit(proj)}
                                                        className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-300 text-[#0B1736] font-semibold text-xs inline-flex items-center gap-1.5 transition"
                                                        title="Edit project details or completion photo"
                                                    >
                                                        <Edit3 size={12} /> Edit
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Clean Record Detail Modal */}
            {selectedProject && (
                <div
                    onClick={() => setSelectedProject(null)}
                    className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-2xl w-full overflow-hidden shadow-xl border border-slate-200 border-t-[3px] border-t-[#0B1736]"
                    >
                        <div className="px-6 py-4 bg-[#F4F7FB] border-b border-slate-200 flex items-start justify-between gap-4">
                            <div>
                                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-800">
                                    Project Record #{selectedProject.id}
                                </div>
                                <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-snug mt-0.5">
                                    {selectedProject.project_title}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedProject(null)}
                                aria-label="Close modal"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white transition"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-sm">
                            {selectedProject.status === 'Done' && selectedProject.image_url && (
                                <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                                    <img
                                        src={selectedProject.image_url}
                                        alt={selectedProject.project_title}
                                        className="w-full max-h-64 object-cover"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                                <div className="p-4 rounded-lg bg-[#F4F7FB] border border-slate-200">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                                        Allocated Budget
                                    </span>
                                    <span className="text-xl font-bold text-[#0B1736] mt-1 block">
                                        {formatPeso(selectedProject.budget_allocated)}
                                    </span>
                                </div>
                                <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200/80">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 block">
                                        Disbursed / Spent
                                    </span>
                                    <span className="text-xl font-bold text-emerald-700 mt-1 block">
                                        {formatPeso(selectedProject.budget_spent)}
                                    </span>
                                </div>
                            </div>

                            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg text-xs">
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-slate-500">Sector &amp; Lead</span>
                                    <span className="font-semibold text-slate-900 text-right">
                                        {selectedProject.sector || 'General'} — {selectedProject.kagawad || 'Barangay Council'}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-slate-500 inline-flex items-center gap-1">
                                        <Users size={13} /> Beneficiaries
                                    </span>
                                    <span className="font-semibold text-slate-900 text-right">
                                        {selectedProject.target_beneficiaries || 'All Residents'}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4 tabular-nums">
                                    <span className="text-slate-500">Schedule</span>
                                    <span className="font-semibold text-slate-900 text-right">
                                        {formatDate(selectedProject.start_date)} – {formatDate(selectedProject.target_date)}
                                    </span>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-4">
                                    <span className="text-slate-500">Status</span>
                                    <span className="font-semibold text-slate-900 text-right">
                                        {selectedProject.status}
                                    </span>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const target = selectedProject;
                                            setSelectedProject(null);
                                            onEdit(target);
                                        }}
                                        className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-xs inline-flex items-center gap-1.5 transition"
                                    >
                                        <Edit3 size={13} /> Edit Record
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setSelectedProject(null)}
                                    className="px-4 py-2 rounded-lg bg-[#0B1736] hover:bg-slate-800 text-white font-semibold text-xs transition"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
