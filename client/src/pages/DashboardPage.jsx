import React, { useState } from 'react';
import {
    Plus, Search, History, FileSpreadsheet,
    Download, FileCheck2, X, Printer
} from 'lucide-react';
import SummaryCards from '../components/SummaryCards';
import SavingsCard from '../components/SavingsCard';
import BudgetCharts from '../components/BudgetCharts';
import ProjectTable from '../components/ProjectTable';
import ProjectFormModal from '../components/ProjectFormModal';
import AuditLogsPanel from '../components/AuditLogsPanel';
import FeedbackSection from '../components/FeedbackSection';

export default function DashboardPage({
    projects,
    summary,
    sectorBreakdown,
    comments,
    authLogs,
    systemLogs,
    adminUser,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    onCreateProject,
    onUpdateProject,
    onSubmitComment,
    onDeleteComment,
    onOpenDocRequests,
    docRequestCount = 0
}) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState(null);
    const [showAuthLogs, setShowAuthLogs] = useState(Boolean(adminUser));
    const [showSystemLogs, setShowSystemLogs] = useState(false);
    const [disclosureOpen, setDisclosureOpen] = useState(false);

    // Range Export Modal State
    const [exportModalOpen, setExportModalOpen] = useState(false);
    const [rangeStart, setRangeStart] = useState(1);
    const [rangeEnd, setRangeEnd] = useState(projects.length || 1);

    const isAdmin = Boolean(adminUser);

    const formatPeso = (val) =>
        `₱${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

    const openExportSelector = () => {
        setRangeStart(1);
        setRangeEnd(Math.max(1, projects.length));
        setExportModalOpen(true);
    };

    const handleConfirmRangeExport = () => {
        const startIdx = Math.max(0, Number(rangeStart) - 1);
        const endIdx = Math.min(projects.length, Number(rangeEnd));
        const selectedSubset =
            startIdx < endIdx ? projects.slice(startIdx, endIdx) : projects;

        const headers = [
            'Report #',
            'Project ID',
            'Project Title',
            'Sector Committee',
            'Lead Official',
            'Beneficiaries',
            'Start Date',
            'Target Date',
            'Budget Allocated (PHP)',
            'Budget Spent (PHP)',
            'Status'
        ];

        const rows = selectedSubset.map((p, idx) => [
            startIdx + idx + 1,
            p.id,
            `"${(p.project_title || '').replace(/"/g, '""')}"`,
            `"${(p.sector || '').replace(/"/g, '""')}"`,
            `"${(p.kagawad || '').replace(/"/g, '""')}"`,
            `"${(p.target_beneficiaries || 'All Residents').replace(/"/g, '""')}"`,
            p.start_date ? p.start_date.split('T')[0] : 'N/A',
            p.target_date ? p.target_date.split('T')[0] : 'N/A',
            Number(p.budget_allocated || 0).toFixed(2),
            Number(p.budget_spent || 0).toFixed(2),
            p.status
        ]);

        const csvContent =
            '\uFEFF' +
            [
                '"BARANGAY MAUNLAD - FINANCIAL & PROJECT TRANSPARENCY REPORT"',
                `"Exported Range: Report #${startIdx + 1} to Report #${Math.max(startIdx + 1, endIdx)}"`,
                `"Generated On: ${new Date().toLocaleString('en-PH')}"`,
                '',
                headers.join(','),
                ...rows.map((r) => r.join(','))
            ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute(
            'download',
            `Barangay_Maunlad_Reports_${startIdx + 1}_to_${Math.max(startIdx + 1, endIdx)}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setExportModalOpen(false);
    };

    const handleSaveProject = async (formData) => {
        try {
            if (editingProject) {
                await onUpdateProject(editingProject.id, formData);
            } else {
                await onCreateProject(formData);
            }
            setModalOpen(false);
            setEditingProject(null);
        } catch (err) {
            // Panatilihing bukas ang modal kapag may error para ma-check o ma-retry
        }
    };

    const allocatedNum = Number(summary?.total_allocated || 0);
    const spentNum = Number(summary?.total_spent || 0);
    const remainingNum = Math.max(0, allocatedNum - spentNum);

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            {/* Hero Banner */}
            <div className="rounded-3xl bg-[#0B1736] p-6 sm:p-8 text-white shadow-lg border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-semibold mb-2">
                        Pera ng Bayan, Dapat Alam ng Mamamayan!
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                        Barangay Financial &amp; Project Tracking
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                        Live public monitoring of local funds, sector allocations, schedules, and verified outputs.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                        type="button"
                        onClick={onOpenDocRequests}
                        className="px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow transition"
                    >
                        <FileCheck2 size={16} />
                        {isAdmin
                            ? `Document Requests (${docRequestCount})`
                            : 'Request Barangay Docs'}
                    </button>

                    <button
                        type="button"
                        onClick={openExportSelector}
                        className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition"
                    >
                        <Download size={16} /> Export Excel Report
                    </button>

                    <button
                        type="button"
                        onClick={() => setDisclosureOpen(true)}
                        className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition"
                    >
                        <Printer size={16} /> Print Disclosure Board
                    </button>

                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingProject(null);
                                setModalOpen(true);
                            }}
                            className="px-5 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition"
                        >
                            <Plus size={18} /> Add New Project
                        </button>
                    )}
                </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <SummaryCards summary={summary} />

            {/* Barangay Savings & Multi-Year Reserve Card */}
            <SavingsCard summary={summary} isAdmin={isAdmin} />

            {/* Visual Charts */}
            <BudgetCharts summary={summary} sectorBreakdown={sectorBreakdown} />

            {/* Search, Filter, and Audit Trail Controls */}
            <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 min-w-[240px] items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
                    <Search size={16} className="text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search projects by title..."
                        className="bg-transparent w-full text-sm outline-none"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white outline-none"
                    >
                        <option value="">All Statuses</option>
                        <option value="Done">Done (Completed)</option>
                        <option value="Ongoing">Ongoing</option>
                    </select>

                    {isAdmin && (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowSystemLogs(!showSystemLogs)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                                    showSystemLogs
                                        ? 'bg-[#0B1736] text-white border-[#0B1736]'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                <FileSpreadsheet size={14} /> Project Logs
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowAuthLogs(!showAuthLogs)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                                    showAuthLogs
                                        ? 'bg-blue-700 text-white border-blue-700'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                <History size={14} /> Login History
                            </button>
                        </>
                    )}
                </div>
            </div>

            {isAdmin && (
                <AuditLogsPanel
                    showAuthLogs={showAuthLogs}
                    showSystemLogs={showSystemLogs}
                    authLogs={authLogs}
                    systemLogs={systemLogs}
                />
            )}

            <ProjectTable
                projects={projects}
                isAdmin={isAdmin}
                onEdit={(proj) => {
                    setEditingProject(proj);
                    setModalOpen(true);
                }}
            />

            <FeedbackSection
                comments={comments}
                isAdmin={isAdmin}
                onSubmitComment={onSubmitComment}
                onDeleteComment={onDeleteComment}
            />

            {/* Printable Full Disclosure Bulletin Modal (RA 7160 / COA-Style Notice) */}
            {disclosureOpen && (
                <div
                    onClick={() => setDisclosureOpen(false)}
                    className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 text-slate-900"
                    >
                        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
                            <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Republic of the Philippines • Barangay Maunlad Full Disclosure Notice
                                </div>
                                <h3 className="text-xl font-black text-slate-950 mt-0.5">
                                    Summary of Monitored Funds &amp; Barangay Projects
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Generated: {new Date().toLocaleString('en-PH')} • For Bulletin Board &amp; PDF Record
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="px-4 py-2 rounded-xl bg-[#0B1736] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Printer size={14} /> Print / Save PDF
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDisclosureOpen(false)}
                                    className="p-2 text-slate-400 hover:text-slate-700"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                <div className="text-slate-500 font-semibold">Total Allocated</div>
                                <div className="text-base font-black text-slate-950 mt-0.5">
                                    {formatPeso(allocatedNum)}
                                </div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                <div className="text-slate-500 font-semibold">Total Disbursed / Spent</div>
                                <div className="text-base font-black text-slate-950 mt-0.5">
                                    {formatPeso(spentNum)}
                                </div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                <div className="text-slate-500 font-semibold">Remaining Balance</div>
                                <div className="text-base font-black text-slate-950 mt-0.5">
                                    {formatPeso(remainingNum)}
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                                    <tr>
                                        <th className="py-2.5 px-3">Project</th>
                                        <th className="py-2.5 px-3">Sector</th>
                                        <th className="py-2.5 px-3">Status</th>
                                        <th className="py-2.5 px-3 text-right">Allocated</th>
                                        <th className="py-2.5 px-3 text-right">Spent</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {projects.map((p) => (
                                        <tr key={p.id}>
                                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                                                {p.project_title}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-600">{p.sector || 'General'}</td>
                                            <td className="py-2.5 px-3 font-bold text-slate-800">{p.status}</td>
                                            <td className="py-2.5 px-3 text-right font-semibold">
                                                {formatPeso(p.budget_allocated)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-semibold">
                                                {formatPeso(p.budget_spent)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Range Export Selector Modal */}
            {exportModalOpen && (
                <div
                    onClick={() => setExportModalOpen(false)}
                    className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="font-extrabold text-base text-slate-900">
                                Export Report Range (Excel / CSV)
                            </h3>
                            <button
                                type="button"
                                onClick={() => setExportModalOpen(false)}
                                className="p-1 text-slate-400 hover:text-slate-700"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-500">
                            Choose which report numbers to export (Total available: {projects.length}).
                        </p>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    From Report #
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={Math.max(1, projects.length)}
                                    value={rangeStart}
                                    onChange={(e) => setRangeStart(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    To Report #
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={Math.max(1, projects.length)}
                                    value={rangeEnd}
                                    onChange={(e) => setRangeEnd(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setExportModalOpen(false)}
                                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmRangeExport}
                                className="px-5 py-2 rounded-xl bg-[#0B1736] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5"
                            >
                                <Download size={14} /> Download Selected Range
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {modalOpen && (
                <ProjectFormModal
                    initialData={editingProject}
                    onClose={() => {
                        setModalOpen(false);
                        setEditingProject(null);
                    }}
                    onSave={handleSaveProject}
                />
            )}
        </div>
    );
}
