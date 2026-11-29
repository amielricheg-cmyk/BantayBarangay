import React, { useState } from 'react';
import {
    X, FileCheck2, Send, CheckCircle2, Calendar, Clock,
    ArrowLeft, ArrowRight, FileText, Landmark, Home,
    ShieldCheck, Info, Search, CheckCheck, Camera, Accessibility
} from 'lucide-react';

const DOCUMENT_CATALOG = [
    {
        id: 'indigency',
        title: 'Certificate of Indigency',
        subtitle: 'For PhilHealth, Medical, Burial, or Educational Assistance',
        fee: 'Free (₱0.00)',
        requirements: 'Bring 1 Valid ID & Proof of Billing / Medical Abstract upon pickup.',
        icon: <FileText size={20} className="text-slate-700" />
    },
    {
        id: 'cedula',
        title: 'Community Tax Certificate (Cedula)',
        subtitle: 'Annual residence tax certificate for adults (18+ yrs old)',
        fee: 'Starts at ₱5.00 + Income Tax',
        requirements: 'Bring 1 Valid Government-Issued ID upon pickup & payment.',
        icon: <Landmark size={20} className="text-slate-700" />
    },
    {
        id: 'residency',
        title: 'Certificate of Residency',
        subtitle: 'Official proof of permanent residence in Barangay Maunlad',
        fee: '₱30.00',
        requirements: 'Bring Valid ID showing Barangay Maunlad address or utility bill.',
        icon: <Home size={20} className="text-slate-700" />
    },
    {
        id: 'clearance',
        title: 'Barangay Clearance',
        subtitle: 'For Employment, Bank Account, Police/NBI Clearance, or Permit',
        fee: '₱50.00',
        requirements: 'Bring 1 Valid ID & Cedula upon pickup at Barangay Hall.',
        icon: <ShieldCheck size={20} className="text-slate-700" />
    }
];

const PICKUP_TIME_SLOTS = [
    'Morning (8:00 AM – 11:00 AM)',
    'Afternoon (1:00 PM – 4:00 PM)',
    'Late Afternoon (4:00 PM – 5:00 PM)'
];

const PRIORITY_OPTIONS = [
    { value: 'Regular', label: 'Regular Applicant', isPriority: false },
    { value: 'Senior Citizen', label: 'Senior Citizen (60+ yrs old) — Priority Lane', isPriority: true },
    { value: 'PWD', label: 'Person with Disability (PWD) — Priority Lane', isPriority: true },
    { value: 'Pregnant', label: 'Pregnant Woman — Priority Lane', isPriority: true }
];

export default function DocumentRequestModal({
    isOpen,
    onClose,
    isAdmin,
    requests = [],
    onSubmitRequest,
    onMarkReady,
    onMarkPickedUp
}) {
    // Resident Mode Tabs: 'request' | 'track'
    const [residentTab, setResidentTab] = useState('request');
    const [step, setStep] = useState(1);
    const [selectedDoc, setSelectedDoc] = useState(null);
    const [docQuery, setDocQuery] = useState('');

    // Resident Form Fields
    const [fullName, setFullName] = useState('');
    const [purokAddress, setPurokAddress] = useState('');
    const [priorityCategory, setPriorityCategory] = useState('Regular');
    const [pickupDate, setPickupDate] = useState('');
    const [pickupTimeSlot, setPickupTimeSlot] = useState(PICKUP_TIME_SLOTS[0]);
    const [extraDetails, setExtraDetails] = useState({});

    // Pop-up Screenshot Claim Stub Modal
    const [claimStubModal, setClaimStubModal] = useState(null);

    // Resident Code Tracker State
    const [trackCodeInput, setTrackCodeInput] = useState('');
    const [trackedCode, setTrackedCode] = useState('');

    // Admin Filter States
    const [adminSearch, setAdminSearch] = useState('');
    const [queueTab, setQueueTab] = useState('all'); // 'all' | 'pending' | 'ready' | 'picked_up'
    const [pickupDateFilter, setPickupDateFilter] = useState(''); // '' = All Dates

    if (!isOpen) return null;

    const todayStr = new Date().toISOString().split('T')[0];

    const filteredCatalog = DOCUMENT_CATALOG.filter((doc) => {
        const q = docQuery.trim().toLowerCase();
        if (!q) return true;
        return (
            doc.title.toLowerCase().includes(q) ||
            doc.subtitle.toLowerCase().includes(q)
        );
    });

    const updateExtra = (key, val) => {
        setExtraDetails((prev) => ({ ...prev, [key]: val }));
    };

    const handleSelectDoc = (doc) => {
        setSelectedDoc(doc);
        setExtraDetails({});
        setStep(2);
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        const refCode = `BM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const isPriority = priorityCategory !== 'Regular';

        const formattedSpecifics = Object.entries(extraDetails)
            .filter(([, v]) => v && String(v).trim() !== '')
            .map(([k, v]) => `${k}: ${v}`)
            .join(' • ');

        const newReq = {
            id: Date.now(),
            refCode,
            fullName: fullName.trim(),
            purokAddress: purokAddress.trim(),
            priorityCategory,
            isPriority,
            docType: selectedDoc.title,
            purpose: extraDetails['Purpose'] || extraDetails['Occupation'] || 'Official Transaction',
            specificDetails: formattedSpecifics,
            pickupDate,
            pickupTimeSlot,
            status: 'On Process',
            createdAt: new Date().toLocaleString('en-PH')
        };

        onSubmitRequest(newReq);
        setClaimStubModal(newReq);
        setTrackedCode(refCode);
        setTrackCodeInput(refCode);

        // Reset form
        setFullName('');
        setPurokAddress('');
        setPriorityCategory('Regular');
        setPickupDate('');
        setPickupTimeSlot(PICKUP_TIME_SLOTS[0]);
        setExtraDetails({});
        setStep(1);
        setSelectedDoc(null);
    };

    const handleSetReady = (item) => {
        if (typeof onMarkReady === 'function') {
            onMarkReady(item.id);
        }
    };

    const handleSetPickedUp = (item) => {
        if (typeof onMarkPickedUp === 'function') {
            onMarkPickedUp(item.id);
        } else if (typeof onMarkReady === 'function') {
            onMarkReady(item.id);
        }
    };

    const isClaimedItem = (item) => item.status === 'Picked Up' || item.status === 'Done';
    const isReadyItem = (item) => item.status === 'Ready for Pickup';

    const pendingTotal = requests.filter((r) => !isClaimedItem(r) && !isReadyItem(r)).length;
    const readyTotal = requests.filter((r) => isReadyItem(r)).length;
    const pickedUpTotal = requests.filter((r) => isClaimedItem(r)).length;

    // Admin Queue: Filter + Auto-sort by Pickup Date (Earliest First), then Priority Lane First
    const visibleAdminRequests = requests
        .filter((item) => {
            if (queueTab === 'pending' && (isClaimedItem(item) || isReadyItem(item))) return false;
            if (queueTab === 'ready' && !isReadyItem(item)) return false;
            if (queueTab === 'picked_up' && !isClaimedItem(item)) return false;

            if (pickupDateFilter && item.pickupDate !== pickupDateFilter) return false;

            const q = adminSearch.trim().toLowerCase();
            if (!q) return true;
            return (
                (item.refCode || '').toLowerCase().includes(q) ||
                (item.fullName || '').toLowerCase().includes(q) ||
                (item.docType || '').toLowerCase().includes(q) ||
                (item.priorityCategory || '').toLowerCase().includes(q)
            );
        })
        .sort((a, b) => {
            // 1. Unclaimed items first over already picked up
            const aDone = isClaimedItem(a) ? 1 : 0;
            const bDone = isClaimedItem(b) ? 1 : 0;
            if (aDone !== bDone) return aDone - bDone;

            // 2. Earliest pickup date first
            const dateA = a.pickupDate || '9999-12-31';
            const dateB = b.pickupDate || '9999-12-31';
            if (dateA !== dateB) return dateA.localeCompare(dateB);

            // 3. Priority Lane (PWD / Senior / Pregnant) automatically on top
            const prioA = a.isPriority || (a.priorityCategory && a.priorityCategory !== 'Regular') ? 0 : 1;
            const prioB = b.isPriority || (b.priorityCategory && b.priorityCategory !== 'Regular') ? 0 : 1;
            if (prioA !== prioB) return prioA - prioB;

            return (a.id || 0) - (b.id || 0);
        });

    const matchedTrackedRequest = trackedCode.trim()
        ? requests.find(
              (r) => (r.refCode || '').toUpperCase() === trackedCode.trim().toUpperCase()
          )
        : null;

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 relative"
            >
                {/* Header */}
                <div className="px-6 py-4 bg-[#0B1736] text-white flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                        <FileCheck2 size={20} className="text-blue-300" />
                        <div>
                            <h3 className="font-extrabold text-sm sm:text-base">
                                {isAdmin
                                    ? 'Resident Document Requests Queue (Priority & Pickup Organizer)'
                                    : residentTab === 'track'
                                    ? 'Track Your Document Request Status'
                                    : step === 1
                                    ? 'Step 1: Select Barangay Document to Request'
                                    : `Step 2: ${selectedDoc?.title} Application`}
                            </h3>
                            <p className="text-[11px] text-slate-300">
                                {isAdmin
                                    ? 'Automatically sorted by earliest pickup date and PWD/Senior/Pregnant priority lane.'
                                    : 'No account required • Receive a Claim Code ID to track progress & claim at Barangay Hall.'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 max-h-[82vh] overflow-y-auto space-y-5 text-sm">
                    {!isAdmin ? (
                        <>
                            {/* Resident Mode Switcher: Request vs. Code-Only Status Tracker */}
                            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => setResidentTab('request')}
                                    className={`py-2 rounded-lg transition ${
                                        residentTab === 'request'
                                            ? 'bg-[#0B1736] text-white'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Request a Document
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setResidentTab('track')}
                                    className={`py-2 rounded-lg transition ${
                                        residentTab === 'track'
                                            ? 'bg-[#0B1736] text-white'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Track Request Status (By Code ID)
                                </button>
                            </div>

                            {residentTab === 'track' ? (
                                /* PRIVACY-SAFE CODE-ONLY STATUS TRACKER */
                                <div className="space-y-4 py-2">
                                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                                        <label className="block text-xs font-extrabold text-slate-800">
                                            Enter Your Claim Code ID (e.g., BM-2026-4821)
                                        </label>
                                        <div className="flex flex-col sm:flex-row gap-2">
                                            <input
                                                type="text"
                                                value={trackCodeInput}
                                                onChange={(e) => setTrackCodeInput(e.target.value)}
                                                placeholder="BM-2026-XXXX"
                                                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono uppercase outline-none focus:border-blue-600"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setTrackedCode(trackCodeInput)}
                                                className="px-5 py-2.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 text-white font-bold text-xs"
                                            >
                                                Check Status
                                            </button>
                                        </div>
                                        <p className="text-[11px] text-slate-500">
                                            For resident privacy, only the holder of the Reference Code ID can view this request&apos;s processing status.
                                        </p>
                                    </div>

                                    {trackedCode.trim() !== '' && (
                                        matchedTrackedRequest ? (
                                            <div className="p-5 rounded-2xl bg-white border-2 border-slate-200 space-y-3">
                                                <div className="flex items-center justify-between flex-wrap gap-2">
                                                    <span className="font-mono font-extrabold text-sm text-blue-800 bg-blue-50 px-3 py-1 rounded-lg">
                                                        {matchedTrackedRequest.refCode}
                                                    </span>
                                                    <span
                                                        className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                                                            isClaimedItem(matchedTrackedRequest)
                                                                ? 'bg-slate-200 text-slate-800'
                                                                : isReadyItem(matchedTrackedRequest)
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-amber-100 text-amber-800'
                                                        }`}
                                                    >
                                                        {matchedTrackedRequest.status}
                                                    </span>
                                                </div>

                                                <div className="space-y-1 text-xs">
                                                    <div className="font-extrabold text-base text-slate-900">
                                                        {matchedTrackedRequest.docType}
                                                    </div>
                                                    <div className="text-slate-600">
                                                        Applicant: <strong className="text-slate-900">{matchedTrackedRequest.fullName}</strong>
                                                    </div>
                                                    <div className="text-slate-600">
                                                        Lane:{' '}
                                                        <strong className="text-slate-900">
                                                            {matchedTrackedRequest.priorityCategory || 'Regular'}
                                                        </strong>
                                                    </div>
                                                    <div className="text-slate-600">
                                                        Scheduled Pickup:{' '}
                                                        <strong className="text-slate-900">
                                                            {matchedTrackedRequest.pickupDate} ({matchedTrackedRequest.pickupTimeSlot})
                                                        </strong>
                                                    </div>
                                                </div>

                                                {/* Step Progress Indicator */}
                                                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px] font-bold text-center">
                                                    <div className="p-2 rounded-lg bg-[#0B1736] text-white">
                                                        1. On Process
                                                    </div>
                                                    <div
                                                        className={`p-2 rounded-lg ${
                                                            isReadyItem(matchedTrackedRequest) || isClaimedItem(matchedTrackedRequest)
                                                                ? 'bg-[#0B1736] text-white'
                                                                : 'bg-slate-100 text-slate-400'
                                                        }`}
                                                    >
                                                        2. Ready for Pickup
                                                    </div>
                                                    <div
                                                        className={`p-2 rounded-lg ${
                                                            isClaimedItem(matchedTrackedRequest)
                                                                ? 'bg-[#0B1736] text-white'
                                                                : 'bg-slate-100 text-slate-400'
                                                        }`}
                                                    >
                                                        3. Picked Up / Done
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                                                No request found for code &ldquo;{trackedCode}&rdquo;. Please check your screenshot and try again.
                                            </div>
                                        )
                                    )}
                                </div>
                            ) : (
                                <>
                                    {/* STEP 1: CHOOSE DOCUMENT */}
                                    {step === 1 && (
                                        <div className="space-y-4">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <p className="text-xs font-semibold text-slate-500">
                                                    Piliin ang dokumentong kailangan mo upang lumabas ang form:
                                                </p>
                                                <div className="relative w-full sm:w-60">
                                                    <Search
                                                        size={14}
                                                        className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={docQuery}
                                                        onChange={(e) => setDocQuery(e.target.value)}
                                                        placeholder="Search certificate or service..."
                                                        className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs outline-none focus:border-blue-600"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                                {filteredCatalog.map((doc) => (
                                                    <button
                                                        key={doc.id}
                                                        type="button"
                                                        onClick={() => handleSelectDoc(doc)}
                                                        className="text-left p-4 rounded-2xl border border-slate-200 hover:border-blue-700 hover:bg-slate-50/70 transition flex flex-col justify-between group"
                                                    >
                                                        <div>
                                                            <div className="flex items-center justify-between mb-2">
                                                                <div className="p-2.5 rounded-xl bg-slate-100 group-hover:bg-white transition border border-slate-200/70">
                                                                    {doc.icon}
                                                                </div>
                                                                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                                                    {doc.fee}
                                                                </span>
                                                            </div>
                                                            <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-blue-700">
                                                                {doc.title}
                                                            </h4>
                                                            <p className="text-xs text-slate-500 mt-1">
                                                                {doc.subtitle}
                                                            </p>
                                                        </div>

                                                        <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-700">
                                                            <span>Fill out form</span>
                                                            <ArrowRight size={14} className="group-hover:translate-x-1 transition" />
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* STEP 2: DYNAMIC FORM + PRIORITY LANE + PICKUP SCHEDULE */}
                                    {step === 2 && selectedDoc && (
                                        <form onSubmit={handleFormSubmit} className="space-y-4">
                                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                                <button
                                                    type="button"
                                                    onClick={() => setStep(1)}
                                                    className="text-xs font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
                                                >
                                                    <ArrowLeft size={14} /> Change Document Type
                                                </button>
                                                <span className="text-xs font-bold text-slate-500">
                                                    Fee: <strong className="text-slate-900">{selectedDoc.fee}</strong>
                                                </span>
                                            </div>

                                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                                                <Info size={15} className="text-blue-700 shrink-0 mt-0.5" />
                                                <span>
                                                    <strong>Pickup Reminder:</strong> {selectedDoc.requirements}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                                        Full Name (Buong Pangalan) *
                                                    </label>
                                                    <input
                                                        required
                                                        type="text"
                                                        value={fullName}
                                                        onChange={(e) => setFullName(e.target.value)}
                                                        placeholder="e.g. Estela Llanera Cabarles"
                                                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-600"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                                        Complete Address / Purok *
                                                    </label>
                                                    <input
                                                        required
                                                        type="text"
                                                        value={purokAddress}
                                                        onChange={(e) => setPurokAddress(e.target.value)}
                                                        placeholder="e.g. Purok 1, Mabuhay St."
                                                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-600"
                                                    />
                                                </div>
                                            </div>

                                            {/* Priority Lane Selection (PWD / Senior / Pregnant) */}
                                            <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-1.5">
                                                <label className="block text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                                                    <Accessibility size={14} className="text-blue-700" />
                                                    Applicant Lane Classification (Automatic Priority for PWD, Senior Citizen &amp; Pregnant)
                                                </label>
                                                <select
                                                    value={priorityCategory}
                                                    onChange={(e) => setPriorityCategory(e.target.value)}
                                                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-600"
                                                >
                                                    {PRIORITY_OPTIONS.map((opt) => (
                                                        <option key={opt.value} value={opt.value}>
                                                            {opt.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {selectedDoc.id === 'indigency' && (
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Age *
                                                        </label>
                                                        <input
                                                            required
                                                            type="number"
                                                            min="1"
                                                            max="120"
                                                            value={extraDetails['Age'] || ''}
                                                            onChange={(e) => updateExtra('Age', e.target.value)}
                                                            placeholder="e.g. 54"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Civil Status *
                                                        </label>
                                                        <select
                                                            required
                                                            value={extraDetails['Civil Status'] || ''}
                                                            onChange={(e) => updateExtra('Civil Status', e.target.value)}
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        >
                                                            <option value="">Select...</option>
                                                            <option value="Single">Single</option>
                                                            <option value="Married">Married</option>
                                                            <option value="Widowed">Widowed</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Est. Monthly Family Income *
                                                        </label>
                                                        <select
                                                            required
                                                            value={extraDetails['Monthly Income'] || ''}
                                                            onChange={(e) => updateExtra('Monthly Income', e.target.value)}
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        >
                                                            <option value="">Select...</option>
                                                            <option value="Below ₱5,000">Below ₱5,000</option>
                                                            <option value="₱5,000 - ₱10,000">₱5,000 - ₱10,000</option>
                                                            <option value="No Fixed Income">No Fixed Income</option>
                                                        </select>
                                                    </div>
                                                    <div className="sm:col-span-3">
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Specific Assistance / Purpose *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Purpose'] || ''}
                                                            onChange={(e) => updateExtra('Purpose', e.target.value)}
                                                            placeholder="e.g. PhilHealth Requirement / Medical Assistance"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {selectedDoc.id === 'cedula' && (
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Date of Birth *
                                                        </label>
                                                        <input
                                                            required
                                                            type="date"
                                                            value={extraDetails['Birthdate'] || ''}
                                                            onChange={(e) => updateExtra('Birthdate', e.target.value)}
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Place of Birth *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Birthplace'] || ''}
                                                            onChange={(e) => updateExtra('Birthplace', e.target.value)}
                                                            placeholder="City / Province"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Civil Status &amp; Sex *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Status & Sex'] || ''}
                                                            onChange={(e) => updateExtra('Status & Sex', e.target.value)}
                                                            placeholder="e.g. Single / Female"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Profession / Occupation *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Occupation'] || ''}
                                                            onChange={(e) => updateExtra('Occupation', e.target.value)}
                                                            placeholder="e.g. Student / Vendor / Employee"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Height &amp; Weight (Optional)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={extraDetails['Height/Weight'] || ''}
                                                            onChange={(e) => updateExtra('Height/Weight', e.target.value)}
                                                            placeholder="e.g. 165cm / 58kg"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Gross Annual Income (₱) *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Annual Income'] || ''}
                                                            onChange={(e) => updateExtra('Annual Income', e.target.value)}
                                                            placeholder="e.g. ₱0 (Student) or ₱180,000"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {selectedDoc.id === 'residency' && (
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Age *
                                                        </label>
                                                        <input
                                                            required
                                                            type="number"
                                                            value={extraDetails['Age'] || ''}
                                                            onChange={(e) => updateExtra('Age', e.target.value)}
                                                            placeholder="e.g. 28"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Civil Status *
                                                        </label>
                                                        <select
                                                            required
                                                            value={extraDetails['Civil Status'] || ''}
                                                            onChange={(e) => updateExtra('Civil Status', e.target.value)}
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        >
                                                            <option value="">Select...</option>
                                                            <option value="Single">Single</option>
                                                            <option value="Married">Married</option>
                                                            <option value="Widowed">Widowed</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Years Residing in Barangay *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Length of Stay'] || ''}
                                                            onChange={(e) => updateExtra('Length of Stay', e.target.value)}
                                                            placeholder="e.g. 8 years / Since 2018"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-3">
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Purpose of Residency Certificate *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Purpose'] || ''}
                                                            onChange={(e) => updateExtra('Purpose', e.target.value)}
                                                            placeholder="e.g. School Enrollment, Voter Registration, Driver's License"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {selectedDoc.id === 'clearance' && (
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Age *
                                                        </label>
                                                        <input
                                                            required
                                                            type="number"
                                                            value={extraDetails['Age'] || ''}
                                                            onChange={(e) => updateExtra('Age', e.target.value)}
                                                            placeholder="e.g. 24"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Civil Status *
                                                        </label>
                                                        <select
                                                            required
                                                            value={extraDetails['Civil Status'] || ''}
                                                            onChange={(e) => updateExtra('Civil Status', e.target.value)}
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        >
                                                            <option value="">Select...</option>
                                                            <option value="Single">Single</option>
                                                            <option value="Married">Married</option>
                                                            <option value="Widowed">Widowed</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Cedula No. (If Available)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={extraDetails['Cedula No.'] || ''}
                                                            onChange={(e) => updateExtra('Cedula No.', e.target.value)}
                                                            placeholder="Optional"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-3">
                                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                                            Purpose of Barangay Clearance *
                                                        </label>
                                                        <input
                                                            required
                                                            type="text"
                                                            value={extraDetails['Purpose'] || ''}
                                                            onChange={(e) => updateExtra('Purpose', e.target.value)}
                                                            placeholder="e.g. Local Employment, NBI/Police Clearance, Bank Requirement"
                                                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* Self-Selected Pickup Date & Time Slot */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                                                        <Calendar size={12} className="text-blue-700" /> Preferred Pickup Date *
                                                    </label>
                                                    <input
                                                        required
                                                        type="date"
                                                        min={todayStr}
                                                        value={pickupDate}
                                                        onChange={(e) => setPickupDate(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-600"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                                                        <Clock size={12} className="text-blue-700" /> Preferred Pickup Time *
                                                    </label>
                                                    <select
                                                        required
                                                        value={pickupTimeSlot}
                                                        onChange={(e) => setPickupTimeSlot(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-600"
                                                    >
                                                        {PICKUP_TIME_SLOTS.map((slot) => (
                                                            <option key={slot} value={slot}>
                                                                {slot}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="flex justify-end gap-2 pt-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setStep(1)}
                                                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs"
                                                >
                                                    Back
                                                </button>
                                                <button
                                                    type="submit"
                                                    className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs flex items-center gap-2 shadow"
                                                >
                                                    <Send size={14} /> Schedule &amp; Generate Claim Code
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </>
                            )}
                        </>
                    ) : (
                        /* ADMIN VIEW: PRIORITY QUEUE + PICKUP DATE FILTER + STATUS ACTIONS */
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-bold text-slate-800">
                                        On Process: {pendingTotal}
                                    </span>
                                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 font-bold text-blue-900">
                                        Ready: {readyTotal}
                                    </span>
                                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-bold text-slate-600">
                                        Picked Up: {pickedUpTotal}
                                    </span>
                                </div>

                                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                                    <button
                                        type="button"
                                        onClick={() => setQueueTab('all')}
                                        className={`px-2.5 py-1 rounded-lg transition ${
                                            queueTab === 'all' ? 'bg-[#0B1736] text-white' : 'text-slate-600'
                                        }`}
                                    >
                                        All ({requests.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setQueueTab('pending')}
                                        className={`px-2.5 py-1 rounded-lg transition ${
                                            queueTab === 'pending' ? 'bg-[#0B1736] text-white' : 'text-slate-600'
                                        }`}
                                    >
                                        On Process ({pendingTotal})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setQueueTab('ready')}
                                        className={`px-2.5 py-1 rounded-lg transition ${
                                            queueTab === 'ready' ? 'bg-[#0B1736] text-white' : 'text-slate-600'
                                        }`}
                                    >
                                        Ready ({readyTotal})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setQueueTab('picked_up')}
                                        className={`px-2.5 py-1 rounded-lg transition ${
                                            queueTab === 'picked_up' ? 'bg-[#0B1736] text-white' : 'text-slate-600'
                                        }`}
                                    >
                                        Picked Up ({pickedUpTotal})
                                    </button>
                                </div>
                            </div>

                            {/* Search + Filter by Pickup Date */}
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                <div className="relative sm:col-span-7">
                                    <Search
                                        size={14}
                                        className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                                    />
                                    <input
                                        type="text"
                                        value={adminSearch}
                                        onChange={(e) => setAdminSearch(e.target.value)}
                                        placeholder="Search Claim Code, Resident, or Document..."
                                        className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-blue-600"
                                    />
                                </div>

                                <div className="sm:col-span-5 flex items-center gap-1.5">
                                    <input
                                        type="date"
                                        value={pickupDateFilter}
                                        onChange={(e) => setPickupDateFilter(e.target.value)}
                                        title="Filter by Pickup Date"
                                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-blue-600"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setPickupDateFilter(todayStr)}
                                        className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold shrink-0"
                                    >
                                        Today
                                    </button>
                                    {pickupDateFilter && (
                                        <button
                                            type="button"
                                            onClick={() => setPickupDateFilter('')}
                                            className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold shrink-0"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                            </div>

                            {visibleAdminRequests.length === 0 ? (
                                <p className="text-center text-slate-400 py-8 text-xs">
                                    No matching resident document requests found for this filter.
                                </p>
                            ) : (
                                visibleAdminRequests.map((item) => {
                                    const isClaimed = isClaimedItem(item);
                                    const isReady = isReadyItem(item);
                                    const isPriority =
                                        item.isPriority ||
                                        (item.priorityCategory && item.priorityCategory !== 'Regular');

                                    return (
                                        <div
                                            key={item.id}
                                            className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                                isPriority && !isClaimed
                                                    ? 'bg-blue-50/40 border-blue-300'
                                                    : 'bg-slate-50 border-slate-200'
                                            }`}
                                        >
                                            <div className="space-y-1 text-xs">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/70">
                                                        {item.refCode}
                                                    </span>
                                                    {isPriority && (
                                                        <span className="px-2 py-0.5 rounded bg-[#0B1736] text-white text-[10px] font-extrabold uppercase tracking-wider">
                                                            Priority • {item.priorityCategory}
                                                        </span>
                                                    )}
                                                    <span className="font-bold text-slate-900 text-sm">
                                                        {item.fullName}
                                                    </span>
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full font-bold ${
                                                            isClaimed
                                                                ? 'bg-slate-200 text-slate-800'
                                                                : isReady
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-amber-100 text-amber-800'
                                                        }`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </div>
                                                <p className="text-slate-800 font-bold">
                                                    {item.docType}
                                                </p>
                                                {item.specificDetails && (
                                                    <p className="text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80">
                                                        {item.specificDetails}
                                                    </p>
                                                )}
                                                <p className="text-slate-500">
                                                    Pickup Date:{' '}
                                                    <strong className="text-slate-900">
                                                        {item.pickupDate || 'N/A'}
                                                    </strong>{' '}
                                                    ({item.pickupTimeSlot || 'Anytime'}) • Address: {item.purokAddress}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                {!isClaimed && !isReady && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSetReady(item)}
                                                        className="px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs"
                                                    >
                                                        Mark Ready
                                                    </button>
                                                )}
                                                {!isClaimed ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSetPickedUp(item)}
                                                        className="px-3.5 py-2 rounded-xl bg-[#0B1736] hover:bg-blue-900 text-white font-bold text-xs flex items-center gap-1.5"
                                                    >
                                                        <CheckCheck size={14} /> Mark Picked Up
                                                    </button>
                                                ) : (
                                                    <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1">
                                                        <CheckCircle2 size={13} /> Claimed
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>

                {/* POP-UP CLAIM CODE RECEIPT MODAL (FOR SCREENSHOT) */}
                {claimStubModal && (
                    <div
                        onClick={() => setClaimStubModal(null)}
                        className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border-2 border-[#0B1736] text-center space-y-4"
                        >
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-900 text-xs font-extrabold">
                                <Camera size={14} /> Take a Screenshot of This Claim Stub
                            </div>

                            <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    Official Barangay Claim Code ID
                                </div>
                                <div className="mt-1 py-3 px-4 rounded-2xl bg-[#0B1736] text-white font-mono text-2xl sm:text-3xl font-black tracking-widest select-all">
                                    {claimStubModal.refCode}
                                </div>
                            </div>

                            {claimStubModal.isPriority && (
                                <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-extrabold">
                                    PRIORITY LANE: {claimStubModal.priorityCategory}
                                </div>
                            )}

                            <div className="text-left p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                                <div>
                                    <span className="text-slate-500">Resident:</span>{' '}
                                    <strong className="text-slate-900">{claimStubModal.fullName}</strong>
                                </div>
                                <div>
                                    <span className="text-slate-500">Document:</span>{' '}
                                    <strong className="text-slate-900">{claimStubModal.docType}</strong>
                                </div>
                                <div>
                                    <span className="text-slate-500">Pickup Schedule:</span>{' '}
                                    <strong className="text-slate-900">
                                        {claimStubModal.pickupDate} • {claimStubModal.pickupTimeSlot}
                                    </strong>
                                </div>
                            </div>

                            <p className="text-[11px] text-slate-600 leading-relaxed">
                                Please <strong>take a screenshot</strong> of this code. Use it in the{' '}
                                <strong>Track Request Status</strong> tab to check when your document is{' '}
                                <em>Ready for Pickup</em>, and present this code with 1 valid ID at Barangay Hall.
                            </p>

                            <div className="flex gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setClaimStubModal(null);
                                        setResidentTab('track');
                                    }}
                                    className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-800 font-bold text-xs hover:bg-slate-50"
                                >
                                    Track Status Now
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setClaimStubModal(null)}
                                    className="flex-1 py-2.5 rounded-xl bg-[#0B1736] hover:bg-blue-900 text-white font-bold text-xs"
                                >
                                    Done (Saved Screenshot)
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
