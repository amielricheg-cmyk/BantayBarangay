import React, { useState, useEffect } from 'react';
import {
    Landmark, ShieldCheck, Building2, Users,
    CalendarRange, PlusCircle, Image as ImageIcon, CheckCircle2, Trash2
} from 'lucide-react';

export default function SavingsCard({ summary, isAdmin = false }) {
    const [selectedYear, setSelectedYear] = useState('FY 2026');

    const [usageLogs, setUsageLogs] = useState(() => {
        const saved = localStorage.getItem('bb_savings_usage_logs');
        return saved ? JSON.parse(saved) : [];
    });

    const [showForm, setShowForm] = useState(false);
    const [usageYear, setUsageYear] = useState('FY 2026');
    const [usedFor, setUsedFor] = useState('');
    const [amountUsed, setAmountUsed] = useState('');
    const [photoUrl, setPhotoUrl] = useState('');

    useEffect(() => {
        localStorage.setItem('bb_savings_usage_logs', JSON.stringify(usageLogs));
    }, [usageLogs]);

    const allocated2026 = Number(summary?.total_allocated || 0);
    const spent2026 = Number(summary?.total_spent || 0);
    const rawRemaining2026 = Math.max(0, allocated2026 - spent2026);

    const usedIn2026 = usageLogs
        .filter((u) => u.year === 'FY 2026')
        .reduce((acc, u) => acc + Number(u.amount || 0), 0);

    const netSavings2026 = Math.max(0, rawRemaining2026 - usedIn2026);

    const yearConfigs = {
        'FY 2026': {
            label: 'FY 2026 Remaining / Savings',
            totalSavings: netSavings2026,
            note: 'Current fiscal year (2026): Allocated minus Spent, less recorded savings usage.',
            emergencyShare: netSavings2026 * 0.4,
            infraShare: netSavings2026 * 0.4,
            communityShare: netSavings2026 * 0.2
        },
        'FY 2027': {
            label: 'FY 2027 Budget & Savings',
            totalSavings: 0,
            note: 'Zero muna dahil 2026 pa lang—wala pang pondo o naitalang savings para sa FY 2027.',
            emergencyShare: 0,
            infraShare: 0,
            communityShare: 0
        },
        'FY 2028': {
            label: 'FY 2028 Budget & Savings',
            totalSavings: 0,
            note: 'Zero muna dahil 2026 pa lang—wala pang pondo o naitalang savings para sa FY 2028.',
            emergencyShare: 0,
            infraShare: 0,
            communityShare: 0
        }
    };

    const current = yearConfigs[selectedYear] || yearConfigs['FY 2026'];
    const yearReports = usageLogs.filter((u) => u.year === selectedYear);

    const formatPeso = (val) =>
        `₱${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

    const handlePhotoFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            setPhotoUrl(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const handleAddUsage = (e) => {
        e.preventDefault();
        const parsedAmt = Number(amountUsed);
        if (!usedFor.trim() || !parsedAmt || parsedAmt <= 0) return;

        const newEntry = {
            id: Date.now(),
            year: usageYear,
            usedFor: usedFor.trim(),
            amount: parsedAmt,
            photoUrl: photoUrl || '',
            dateRecorded: new Date().toLocaleDateString('en-PH', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            })
        };

        setUsageLogs((prev) => [newEntry, ...prev]);
        setUsedFor('');
        setAmountUsed('');
        setPhotoUrl('');
        setShowForm(false);
        setSelectedYear(usageYear);
    };

    const handleDeleteUsage = (id) => {
        setUsageLogs((prev) => prev.filter((u) => u.id !== id));
    };

    return (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/80 shrink-0">
                        <Landmark size={18} strokeWidth={1.75} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                                {current.label}
                            </h3>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                Reserve Pool
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{current.note}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <label className="text-[11px] font-bold text-slate-500">FY:</label>
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-900 outline-none focus:border-blue-600"
                    >
                        <option value="FY 2026">FY 2026</option>
                        <option value="FY 2027">FY 2027</option>
                        <option value="FY 2028">FY 2028</option>
                    </select>

                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => {
                                setUsageYear(selectedYear);
                                setShowForm((prev) => !prev);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition"
                        >
                            <PlusCircle size={13} strokeWidth={1.8} /> {showForm ? 'Close' : 'Log Savings Used'}
                        </button>
                    )}
                </div>
            </div>

            {isAdmin && showForm && (
                <form
                    onSubmit={handleAddUsage}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
                >
                    <div className="font-bold text-slate-900">
                        Admin: Record Savings Utilization &amp; Photo Proof
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                                Fiscal Year
                            </label>
                            <select
                                value={usageYear}
                                onChange={(e) => setUsageYear(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-bold"
                            >
                                <option value="FY 2026">FY 2026</option>
                                <option value="FY 2027">FY 2027</option>
                                <option value="FY 2028">FY 2028</option>
                            </select>
                        </div>

                        <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                                Saan Ginamit / Purpose *
                            </label>
                            <input
                                required
                                type="text"
                                value={usedFor}
                                onChange={(e) => setUsedFor(e.target.value)}
                                placeholder="e.g. Emergency Flood Relief & Drainage Repair"
                                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                                Amount Used (₱) *
                            </label>
                            <input
                                required
                                type="number"
                                min="1"
                                step="0.01"
                                value={amountUsed}
                                onChange={(e) => setAmountUsed(e.target.value)}
                                placeholder="e.g. 25000"
                                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-bold"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-700">Photo Proof:</span>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoFile}
                                className="text-[11px] text-slate-600"
                            />
                        </div>

                        <button
                            type="submit"
                            className="px-4 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-[11px] self-start sm:self-auto"
                        >
                            Save Report
                        </button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-[#0B1736] text-white p-4 flex flex-col justify-between border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-slate-300 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                            <CalendarRange size={13} strokeWidth={1.75} className="text-emerald-400" /> {selectedYear} Savings
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            Net Pool
                        </span>
                    </div>
                    <div className="text-xl sm:text-2xl font-black mt-1.5 tracking-tight">
                        {formatPeso(current.totalSavings)}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1.5">
                        {selectedYear === 'FY 2026'
                            ? 'Live remaining fund from 2026 budget'
                            : 'Zero muna for upcoming fiscal year'}
                    </p>
                </div>

                <div className="rounded-2xl bg-slate-50/80 border border-slate-200/90 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-slate-600 font-bold text-[11px]">
                        <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck size={14} strokeWidth={1.75} className="text-slate-700" /> Emergency Reserve
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            40%
                        </span>
                    </div>
                    <div className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
                        {formatPeso(current.emergencyShare)}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                        Disaster, relief &amp; quick response
                    </p>
                </div>

                <div className="rounded-2xl bg-slate-50/80 border border-slate-200/90 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-slate-600 font-bold text-[11px]">
                        <span className="inline-flex items-center gap-1.5">
                            <Building2 size={14} strokeWidth={1.75} className="text-slate-700" /> Infrastructure Fund
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            40%
                        </span>
                    </div>
                    <div className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
                        {formatPeso(current.infraShare)}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                        Drainage, streetlights &amp; facilities
                    </p>
                </div>

                <div className="rounded-2xl bg-slate-50/80 border border-slate-200/90 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-slate-600 font-bold text-[11px]">
                        <span className="inline-flex items-center gap-1.5">
                            <Users size={14} strokeWidth={1.75} className="text-slate-700" /> Community Programs
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            20%
                        </span>
                    </div>
                    <div className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
                        {formatPeso(current.communityShare)}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                        Health supplies &amp; youth programs
                    </p>
                </div>
            </div>

            {yearReports.length > 0 && (
                <div className="pt-3 border-t border-slate-200/80 space-y-2">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <CheckCircle2 size={13} strokeWidth={1.8} className="text-emerald-700" />
                        {selectedYear} Savings Utilization Report ({yearReports.length})
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {yearReports.map((item) => (
                            <div
                                key={item.id}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3"
                            >
                                {item.photoUrl ? (
                                    <img
                                        src={item.photoUrl}
                                        alt={item.usedFor}
                                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-lg bg-white border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0">
                                        <ImageIcon size={13} />
                                        <span className="text-[8px] mt-0.5">No Photo</span>
                                    </div>
                                )}

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-1">
                                        <div className="font-bold text-slate-900 text-xs truncate">
                                            {item.usedFor}
                                        </div>
                                        {isAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteUsage(item.id)}
                                                className="text-slate-400 hover:text-rose-600 p-0.5 shrink-0"
                                                title="Remove entry"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        )}
                                    </div>
                                    <div className="text-[11px] font-black text-emerald-700">
                                        Used: {formatPeso(item.amount)} •{' '}
                                        <span className="font-normal text-slate-500">{item.dateRecorded}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
