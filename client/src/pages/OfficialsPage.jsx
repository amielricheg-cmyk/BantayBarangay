import React, { useState, useEffect } from 'react';
import {
    ArrowLeft, Camera, Mail, Phone, Cake,
    Edit3, Trash2, Check, X, Users, ShieldCheck
} from 'lucide-react';
import { apiService, compressImage } from '../services/api';
import {
    loadDirectoryOfficials,
    saveDirectoryOfficials,
    mergeRemoteOfficials,
    deleteDirectoryOfficial,
    getHierarchyRank
} from '../utils/officialsStore';

const FALLBACK_CAPTAIN = {
    id: 'off-1',
    name: 'Hon. Juan Dela Cruz',
    position: 'Punong Barangay',
    committee: 'Overall Governance & Finance',
    photo: '',
    birthday: 'May 14, 1978',
    contact: '0917-555-0101',
    email: 'kapitan.juandelacruz@gmail.com'
};

function formatBirthday(bday) {
    if (!bday) return 'Not specified';
    const parsed = new Date(bday);
    if (Number.isNaN(parsed.getTime())) return bday;
    return parsed.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });
}

function upsertInList(list, item) {
    const exists = list.some((o) => o.id === item.id);
    return exists
        ? list.map((o) => (o.id === item.id ? item : o))
        : [item, ...list];
}

export default function OfficialsPage({ onBack, isAdmin = false }) {
    const [officials, setOfficials] = useState(loadDirectoryOfficials);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({
        name: '',
        position: '',
        committee: '',
        birthday: '',
        contact: '',
        email: '',
        photo: ''
    });

    const canEdit = isAdmin || Boolean(localStorage.getItem('bb_admin_token'));

    useEffect(() => {
        const sync = () => setOfficials(loadDirectoryOfficials());
        window.addEventListener('storage', sync);

        if (typeof apiService.getOfficials === 'function') {
            apiService.getOfficials()
                .then((res) => {
                    if (res?.officials?.length) {
                        setOfficials(mergeRemoteOfficials(res.officials));
                    }
                })
                .catch(() => {});
        }

        return () => window.removeEventListener('storage', sync);
    }, []);

    const persistOfficialRemote = (item) => {
        if (typeof apiService.updateOfficial === 'function') {
            apiService.updateOfficial(item.id, item).catch(() => {});
        }
    };

    const handleDirectPhotoChange = async (officialId, file) => {
        if (!file) return;
        try {
            const compressed = await compressImage(file, 500, 0.8);
            const target =
                officials.find((o) => o.id === officialId) || {
                    ...FALLBACK_CAPTAIN,
                    id: officialId
                };
            const nextItem = { ...target, photo: compressed };
            const updated = upsertInList(officials, nextItem);
            setOfficials(saveDirectoryOfficials(updated));
            persistOfficialRemote(nextItem);
        } catch {
            alert('Hindi ma-process ang photo.');
        }
    };

    const startEditing = (off) => {
        setEditingId(off.id);
        setEditForm({
            name: off.name || '',
            position: off.position || '',
            committee: off.committee || '',
            birthday: off.birthday || '',
            contact: off.contact || '',
            email: off.email || '',
            photo: off.photo || ''
        });
    };

    const handleEditPhoto = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const compressed = await compressImage(file, 500, 0.8);
            setEditForm((prev) => ({ ...prev, photo: compressed }));
        } catch {
            alert('Hindi ma-process ang photo.');
        }
    };

    const handleSaveEdit = (e) => {
        e.preventDefault();
        const baseItem =
            officials.find((o) => o.id === editingId) || {
                ...FALLBACK_CAPTAIN,
                id: editingId
            };
        const nextItem = { ...baseItem, ...editForm };
        const updated = upsertInList(officials, nextItem);
        setOfficials(saveDirectoryOfficials(updated));
        persistOfficialRemote(nextItem);
        setEditingId(null);
    };

    const handleDeleteOfficial = (off) => {
        const ok = window.confirm(`Tanggalin si ${off.name} (${off.position}) sa Council Directory?`);
        if (!ok) return;
        if (editingId === off.id) setEditingId(null);
        setOfficials(deleteDirectoryOfficial(off.id));
    };

    const rawCaptains = officials.filter((o) => getHierarchyRank(o.position) === 1);
    const captainList = rawCaptains.length > 0 ? rawCaptains : [FALLBACK_CAPTAIN];
    const councilList = officials.filter((o) => {
        const r = getHierarchyRank(o.position);
        return r === 2 || r === 3;
    });
    const adminStaffList = officials.filter((o) => getHierarchyRank(o.position) >= 4);

    const renderOfficialCard = (off, featured = false) => {
        const isEditing = editingId === off.id;

        return (
            <div
                key={off.id}
                className={`relative overflow-hidden bg-white/95 backdrop-blur-xs rounded-2xl border transition shadow-2xs hover:shadow-md ${
                    featured
                        ? 'border-[#0B1736]/25 border-t-[3px] border-t-[#0B1736] p-6'
                        : 'border-slate-200 border-t-[3px] border-t-emerald-600 p-5'
                }`}
            >
                <img
                    src="/logo.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute -right-6 -bottom-6 w-36 h-36 object-contain opacity-[0.06]"
                />

                {isEditing ? (
                    <form onSubmit={handleSaveEdit} className="relative z-10 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                            <span className="font-bold text-[#0B1736]">Edit Official Profile</span>
                            <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            <img
                                src={editForm.photo || '/logo.png'}
                                alt={editForm.name}
                                className="w-12 h-12 rounded-full object-cover border border-slate-300 bg-white"
                            />
                            <label className="px-2.5 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 font-semibold cursor-pointer inline-flex items-center gap-1">
                                <Camera size={12} /> Palitan ang Picture
                                <input type="file" accept="image/*" onChange={handleEditPhoto} className="hidden" />
                            </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                                required
                                type="text"
                                value={editForm.name}
                                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                placeholder="Full Name"
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                            />
                            <select
                                value={editForm.position}
                                onChange={(e) => setEditForm({ ...editForm, position: e.target.value })}
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white font-semibold"
                            >
                                <option value="Punong Barangay">Punong Barangay</option>
                                <option value="Barangay Kagawad">Barangay Kagawad</option>
                                <option value="SK Chairperson">SK Chairperson</option>
                                <option value="Barangay Secretary">Barangay Secretary</option>
                                <option value="Barangay Treasurer">Barangay Treasurer</option>
                            </select>
                        </div>

                        <input
                            type="text"
                            value={editForm.committee}
                            onChange={(e) => setEditForm({ ...editForm, committee: e.target.value })}
                            placeholder="Committee / Focus"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                                type="text"
                                value={editForm.birthday}
                                onChange={(e) => setEditForm({ ...editForm, birthday: e.target.value })}
                                placeholder="Birthday"
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                            <input
                                type="text"
                                value={editForm.contact}
                                onChange={(e) => setEditForm({ ...editForm, contact: e.target.value })}
                                placeholder="Contact No."
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                            <input
                                type="email"
                                value={editForm.email}
                                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                placeholder="Gmail Address"
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
                            />
                        </div>

                        <div className="flex justify-end gap-1.5 pt-1">
                            <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="px-3.5 py-1.5 rounded-lg bg-[#0B1736] text-white font-semibold inline-flex items-center gap-1"
                            >
                                <Check size={12} /> Save Changes
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="relative z-10 flex items-start gap-4">
                        <div className="relative shrink-0 group">
                            <div
                                className={`${
                                    featured ? 'w-20 h-20' : 'w-16 h-16'
                                } rounded-2xl overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center shadow-2xs`}
                            >
                                {off.photo ? (
                                    <img
                                        src={off.photo}
                                        alt={off.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <img
                                        src="/logo.png"
                                        alt={off.name}
                                        className="w-11 h-11 object-contain opacity-80"
                                    />
                                )}
                            </div>

                            {canEdit && (
                                <label
                                    title="Palitan ang picture"
                                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#0B1736] hover:bg-blue-800 text-white flex items-center justify-center shadow cursor-pointer transition"
                                >
                                    <Camera size={13} />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleDirectPhotoChange(off.id, e.target.files?.[0])}
                                        className="hidden"
                                    />
                                </label>
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                                        {off.position}
                                    </span>
                                    <h3
                                        className={`${
                                            featured ? 'text-lg sm:text-xl' : 'text-base'
                                        } font-extrabold text-slate-900 leading-tight mt-0.5`}
                                    >
                                        {off.name}
                                    </h3>
                                    {off.committee && (
                                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                                            {off.committee}
                                        </p>
                                    )}
                                </div>

                                {canEdit && (
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => startEditing(off)}
                                            title="Edit details & photo"
                                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#0B1736] transition"
                                        >
                                            <Edit3 size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteOfficial(off)}
                                            title="Delete official"
                                            className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 transition"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                                <div className="flex items-center gap-2">
                                    <Cake size={13} className="text-slate-400 shrink-0" />
                                    <span className="truncate">
                                        <span className="text-slate-400">Birthday:</span>{' '}
                                        <span className="font-medium text-slate-800">
                                            {formatBirthday(off.birthday)}
                                        </span>
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Phone size={13} className="text-slate-400 shrink-0" />
                                    <span className="truncate tabular-nums">
                                        <span className="text-slate-400">Contact:</span>{' '}
                                        <span className="font-medium text-slate-800">
                                            {off.contact || 'Not specified'}
                                        </span>
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Mail size={13} className="text-slate-400 shrink-0" />
                                    {off.email ? (
                                        <a
                                            href={`mailto:${off.email}`}
                                            className="truncate font-medium text-blue-800 hover:underline"
                                        >
                                            {off.email}
                                        </a>
                                    ) : (
                                        <span className="text-slate-400">No Gmail listed</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="relative min-h-[calc(100vh-4rem)] bg-slate-100 overflow-hidden">
            <div className="pointer-events-none select-none fixed inset-0 flex items-center justify-center z-0">
                <img
                    src="/logo.png"
                    alt=""
                    aria-hidden="true"
                    className="w-[26rem] h-[26rem] sm:w-[34rem] sm:h-[34rem] object-contain opacity-[0.055]"
                />
            </div>

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <button
                            type="button"
                            onClick={onBack}
                            className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 mb-2"
                        >
                            <ArrowLeft size={14} /> Back to Dashboard
                        </button>
                        <h1 className="text-2xl font-extrabold text-[#0B1736] flex items-center gap-2.5 tracking-tight">
                            <Users size={24} className="text-blue-700" />
                            Barangay Maunlad Council Directory
                        </h1>
                        <p className="text-xs text-slate-600 mt-1">
                            Official Roster • Punong Barangay, Sangguniang Barangay, Secretary &amp; Treasurer
                        </p>
                    </div>

                    {canEdit && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1736] text-white text-xs font-semibold self-start sm:self-auto">
                            <ShieldCheck size={14} className="text-emerald-400" />
                            Admin Edit Mode Active
                        </div>
                    )}
                </div>

                <div className="space-y-3">
                    <div className="text-center">
                        <span className="px-3 py-1 rounded-full bg-[#0B1736] text-white text-[10px] font-bold uppercase tracking-widest">
                            Office of the Punong Barangay
                        </span>
                    </div>
                    <div className="max-w-xl mx-auto">
                        {captainList.map((cap) => renderOfficialCard(cap, true))}
                    </div>
                </div>

                {councilList.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="h-px flex-1 bg-slate-300/80" />
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Sangguniang Barangay &amp; SK Council
                            </span>
                            <div className="h-px flex-1 bg-slate-300/80" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {councilList.map((kag) => renderOfficialCard(kag, false))}
                        </div>
                    </div>
                )}

                {adminStaffList.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="h-px flex-1 bg-slate-300/80" />
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Barangay Secretariat &amp; Treasury
                            </span>
                            <div className="h-px flex-1 bg-slate-300/80" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {adminStaffList.map((staff) => renderOfficialCard(staff, false))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
