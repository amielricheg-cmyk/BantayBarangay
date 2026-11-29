import React from 'react';
import { ArrowLeft, Landmark, MapPin, Users, Compass, BookOpen, CheckCircle2 } from 'lucide-react';

const KEY_FACTS = [
    { label: 'Jurisdiction & Zones', value: 'Pook 1 to Pook 5 (5 Puroks)' },
    { label: 'Estimated Population', value: '14,850 Residents (~3,420 Households)' },
    { label: 'Total Land Area', value: '42.6 Hectares (Urban Residential & Commercial)' },
    { label: 'Barangay Hall Location', value: 'Blk. 4 Mabini St., Barangay Maunlad' }
];

const MILESTONES = [
    {
        year: '1974',
        title: 'Founding of Barangay Maunlad',
        desc: 'Officially established as an independent barangay unit to serve growing residential communities and local trade.'
    },
    {
        year: '1998',
        title: 'Construction of Multi-Purpose Hall & Health Center',
        desc: 'Opened primary maternal care, immunization services, and community assembly facilities for Pook 1–5.'
    },
    {
        year: '2016',
        title: 'Disaster Risk & Flood Mitigation Program',
        desc: 'Established the 24/7 Barangay Emergency Response Desk and designated the covered court as an evacuation hub.'
    },
    {
        year: '2026',
        title: 'Launch of Bantay-Barangay Digital Transparency Portal',
        desc: 'Adopted real-time public ledger tracking, immutable audit logs, and self-service document pickup scheduling under RA 7160.'
    }
];

const FACILITIES = [
    'Barangay Maunlad Main Hall & Session Room',
    'Barangay Health Center & Lying-In Clinic',
    'Typhoon & Flood Evacuation Center (Covered Court)',
    'Daycare & Youth Digital Literacy Center',
    'Materials Recovery Facility (MRF) & Barangay Outpost'
];

export default function BarangayInfoPage({ onBack, onOpenLedger, onOpenOfficials }) {
    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
            <button
                type="button"
                onClick={onBack}
                className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
            >
                <ArrowLeft size={14} /> Back to Home
            </button>

            {/* Header Banner */}
            <div className="rounded-3xl bg-[#0B1736] text-white p-7 sm:p-10 shadow-lg border border-slate-800">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-blue-200 text-[11px] font-bold uppercase tracking-wider mb-3">
                    <Landmark size={13} /> Official Barangay Profile
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
                    History &amp; Profile of Barangay Maunlad
                </h1>
                <p className="text-sm text-slate-300 max-w-3xl mt-2 leading-relaxed">
                    Kilalanin ang pinagmulan, pamayanan, vision at mission, at mga pangunahing
                    pasilidad ng Barangay Maunlad—isang komunidad na nakatuon sa tapat na pamamahala
                    at bayanihan.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-7">
                    {KEY_FACTS.map((fact) => (
                        <div
                            key={fact.label}
                            className="rounded-2xl bg-white/5 border border-white/10 p-4"
                        >
                            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                                {fact.label}
                            </div>
                            <div className="text-sm font-extrabold text-white mt-1">
                                {fact.value}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* History & Origin */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-4">
                    <div className="inline-flex items-center gap-2 text-blue-800 text-xs font-extrabold uppercase tracking-wider">
                        <BookOpen size={15} /> Kasaysayan at Pinagmulan
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                        Mula sa Simpleng Pamayanan Tungo sa Progresibong Barangay
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        Ang <strong>Barangay Maunlad</strong> ay nagsimula noong unang bahagi ng
                        dekada 1970 bilang isang maliit na pamayanan ng mga manggagawa, guro, at
                        maliliit na negosyante. Dahil sa mabilis na pagdami ng mga pamilya at
                        aktibong kultura ng bayanihan sa pagtatayo ng mga kalsada, patubig, at
                        paaralan, pormal itong kinilala bilang isang hiwalay na barangay noong 1974.
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        Pinili ng mga unang nanirahan ang pangalang <em>&ldquo;Maunlad&rdquo;</em> bilang
                        sagisag ng kanilang pangarap na ang bawat pamilya ay makasabay sa pag-unlad sa
                        pamamagitan ng edukasyon, malinis na kapaligiran, at hayag na pamamahala ng
                        pondo ng bayan.
                    </p>

                    <div className="pt-2 flex flex-wrap gap-2.5">
                        {typeof onOpenLedger === 'function' && (
                            <button
                                type="button"
                                onClick={onOpenLedger}
                                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition"
                            >
                                View 2026 Budget &amp; Projects
                            </button>
                        )}
                        {typeof onOpenOfficials === 'function' && (
                            <button
                                type="button"
                                onClick={onOpenOfficials}
                                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                            >
                                Meet the Barangay Council
                            </button>
                        )}
                    </div>
                </div>

                {/* Vision & Mission */}
                <div className="lg:col-span-5 space-y-4">
                    <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-2">
                        <div className="inline-flex items-center gap-1.5 text-emerald-700 text-xs font-extrabold uppercase tracking-wider">
                            <Compass size={15} /> Barangay Vision
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                            Isang ligtas, luntian, at maunlad na pamayanan kung saan ang bawat
                            mamamayan ay may tiwala sa pamahalaan dahil sa tapat, bukas, at
                            makataong serbisyo publiko.
                        </p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-2">
                        <div className="inline-flex items-center gap-1.5 text-blue-700 text-xs font-extrabold uppercase tracking-wider">
                            <Users size={15} /> Barangay Mission
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                            Ipamalagi ang 100% Full Disclosure Policy sa bawat piso ng badyet,
                            pabilisin ang paghahatid ng serbisyong pangkalusugan at pangkabuhayan,
                            at hikayatin ang aktibong pakikilahok ng mga residente sa pagpaplano ng
                            barangay.
                        </p>
                    </div>
                </div>
            </div>

            {/* Historical Timeline & Facilities */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-4">
                    <h3 className="text-lg font-black text-slate-900">
                        Historical Milestones
                    </h3>
                    <div className="space-y-4 border-l-2 border-blue-200 pl-4 ml-1">
                        {MILESTONES.map((m) => (
                            <div key={m.year} className="relative">
                                <span className="inline-block text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                                    {m.year}
                                </span>
                                <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                                    {m.title}
                                </h4>
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                    {m.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs space-y-4">
                    <div className="inline-flex items-center gap-1.5 text-slate-700 text-xs font-extrabold uppercase tracking-wider">
                        <MapPin size={15} className="text-blue-700" /> Community Facilities
                    </div>
                    <h3 className="text-lg font-black text-slate-900">
                        Public Infrastructure &amp; Centers
                    </h3>
                    <ul className="space-y-2.5">
                        {FACILITIES.map((facility) => (
                            <li
                                key={facility}
                                className="flex items-start gap-2 text-xs font-semibold text-slate-700 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                            >
                                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                                <span>{facility}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
