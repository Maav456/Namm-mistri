/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Calculator, 
  Users, 
  Camera, 
  Settings, 
  Plus, 
  MapPin, 
  HardHat, 
  ChevronRight,
  TrendingUp,
  History,
  Trash2,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Save,
  Image as ProgressGalleryIcon,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { calculateMaterials, formatCurrency } from './lib/calculations';
import { ConstructionSite, Laborer, AttendanceRecord, MaterialEstimate, Photo } from './types';
import { AuthProvider, LogoutButton } from './components/Auth';
import { auth, db } from './lib/firebase';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  setDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp,
  deleteDoc,
  getDocs
} from 'firebase/firestore';

// Simple Translation Map
const i18n: Record<string, Record<string, string>> = {
  en: {
    app_name: "Namma-Mistri",
    slogan: "Construction Assistant",
    calc: "Calculator",
    team: "Labor Diary",
    photos: "Site Photos",
    settings: "Rates",
    add_site: "Add New Site",
    select_site: "Select Site",
    length: "Length (ft)",
    height: "Height (ft)",
    thickness: "Thickness (in)",
    bricks: "Bricks",
    cement: "Cement Bags",
    sand: "Sand (CFT)",
    attendance: "Attendance",
    advance: "Advance",
    total_due: "Total Due",
    today: "Today's Log",
    save: "Save",
    back: "Back",
    site_name: "Site Name",
    site_loc: "Location",
    no_sites: "No active sites. Start by adding one!",
    work_progress: "Work Progress",
    standard_rates: "Standard Rates",
    brick_rate: "Brick Rate (per 1000)",
    cement_rate: "Cement Rate (per bag)",
    sand_rate: "Sand Rate (per CFT)",
  },
  kn: {
    app_name: "ನಮ್ಮ-ಮಿಸ್ತ್ರಿ",
    slogan: "ನಿರ್ಮಾಣ ಸಹಾಯಕ",
    calc: "ಕ್ಯಾಲ್ಕುಲೇಟರ್",
    team: "ಕಾರ್ಮಿಕ ಡೈರಿ",
    photos: "ಸೈಟ್ ಫೋಟೋಗಳು",
    settings: "ದರಗಳು",
    add_site: "ಹೊಸ ಸೈಟ್ ಸೇರಿಸಿ",
    select_site: "ಸೈಟ್ ಆಯ್ಕೆಮಾಡಿ",
    length: "ಉದ್ದ (ಅಡಿ)",
    height: "ಎತ್ತರ (ಅಡಿ)",
    thickness: "ದಪ್ಪ (ಇಂಚು)",
    bricks: "ಇಟ್ಟಿಗೆಗಳು",
    cement: "ಸಿಮೆಂಟ್ ಚೀಲಗಳು",
    sand: "ಮರಳು (CFT)",
    attendance: "ಹಾಜರಾತಿ",
    advance: "ಮುಂಗಡ",
    total_due: "ಬಾಕಿ ಹಣ",
    today: "ಇಂದಿನ ದಾಖಲೆ",
    save: "ಉಳಿಸಿ",
    back: "ಹಿಂದಕ್ಕೆ",
    site_name: "ಸೈಟ್ ಹೆಸರು",
    site_loc: "ಸ್ಥಳ",
    no_sites: "ಯಾವುದೇ ಸೈಟ್ ಇಲ್ಲ. ಹೊಸದನ್ನು ಸೇರಿಸಿ!",
    work_progress: "ಕೆಲಸದ ಪ್ರಗತಿ",
    standard_rates: "ಪ್ರಾಮಾಣಿಕ ದರಗಳು",
    brick_rate: "ಇಟ್ಟಿಗೆ ದರ (1000 ಗೆ)",
    cement_rate: "ಸಿಮೆಂಟ್ ದರ (ಚೀಲಕ್ಕೆ)",
    sand_rate: "ಮರಳು ದರ (CFT ಗೆ)",
  }
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

function MainApp() {
  const [lang, setLang] = useState<'en' | 'kn'>('en');
  const [activeTab, setActiveTab] = useState<'calc' | 'team' | 'photos' | 'settings'>('calc');
  const [sites, setSites] = useState<ConstructionSite[]>([]);
  const [currentSiteId, setCurrentSiteId] = useState<string | null>(null);
  const [showAddSite, setShowAddSite] = useState(false);
  const [loading, setLoading] = useState(true);

  const t = (key: string) => i18n[lang][key] || key;

  useEffect(() => {
    if (!auth.currentUser) return;
    
    setLoading(true);
    const sitesRef = collection(db, 'users', auth.currentUser.uid, 'sites');
    const q = query(sitesRef, orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const siteList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ConstructionSite));
      setSites(siteList);
      if (siteList.length > 0 && !currentSiteId) {
        setCurrentSiteId(siteList[0].id);
      }
      setLoading(false);
    }, (error) => {
      console.error("Firestore Error (sites):", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddSite = async (siteData: { name: string, location: string }) => {
    if (!auth.currentUser) return;
    try {
      const sitesRef = collection(db, 'users', auth.currentUser.uid, 'sites');
      await addDoc(sitesRef, {
        ...siteData,
        createdAt: Date.now()
      });
      setShowAddSite(false);
    } catch (error) {
      console.error("Error adding site:", error);
    }
  };

  const currentSite = sites.find(s => s.id === currentSiteId);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f0f2f5]">
        <Loader2 className="w-8 h-8 text-[#1e3a8a] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f0f2f5] font-sans text-slate-800 pb-24 touch-none">
      {/* Header */}
      <header className="bg-[#1e3a8a] text-white sticky top-0 z-50 px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-400 rounded-lg flex items-center justify-center shadow-md">
            <HardHat size={28} className="text-slate-900" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight leading-none uppercase">
              {lang === 'kn' ? 'ನಮ್ಮ ಮಿಸ್ತ್ರಿ' : 'NAMMA MISTRI'}
              <span className="text-amber-400 text-sm ml-2 hidden sm:inline">{lang === 'kn' ? 'NAMMA MISTRI' : 'CONSTRUCTION'}</span>
            </h1>
            <p className="text-[10px] text-blue-200 uppercase font-bold tracking-widest mt-1">
              {currentSite ? currentSite.name : t('slogan')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
            className="bg-blue-800 hover:bg-blue-700 text-white px-3 py-2 rounded-full border border-blue-600 text-[10px] font-bold tracking-tighter flex items-center gap-1 transition-colors"
          >
            {lang === 'en' ? 'ಕನ್ನಡ' : 'ENG'}
          </button>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-md mx-auto p-6 flex flex-col gap-6">
        {/* Site Selector */}
        {!showAddSite && (
          <section className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
            <div className="bg-slate-50 border-b border-slate-100 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-amber-400/20 p-2 rounded-lg">
                  <MapPin size={18} className="text-amber-600" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">{t('select_site')}</span>
                  <span className="text-sm font-extrabold uppercase truncate max-w-[150px]">
                    {currentSite ? currentSite.name : t('add_site')}
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setShowAddSite(true)}
                className="bg-[#1e3a8a] text-white p-2 rounded-xl shadow-lg hover:bg-blue-700 active:scale-95 transition-all"
              >
                <Plus size={20} />
              </button>
            </div>
          </section>
        )}

        <AnimatePresence mode="wait">
          {showAddSite ? (
            <AddSiteForm 
              onAdd={handleAddSite}
              onCancel={() => setShowAddSite(false)}
              t={t}
            />
          ) : !currentSiteId ? (
            <div className="py-32 text-center flex flex-col items-center gap-6 opacity-30">
              <div className="w-24 h-24 bg-slate-200 rounded-full flex items-center justify-center">
                <HardHat size={48} strokeWidth={1} />
              </div>
              <p className="font-bold text-sm tracking-tight uppercase max-w-[200px]">{t('no_sites')}</p>
            </div>
          ) : (
            <TabContent 
              activeTab={activeTab} 
              siteId={currentSiteId} 
              t={t} 
              lang={lang}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      {currentSiteId && !showAddSite && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 h-24 grid grid-cols-4 shadow-2xl z-50">
          <NavBtn icon={<Calculator size={28} />} id="calc" active={activeTab === 'calc'} onClick={setActiveTab} label={t('calc')} />
          <NavBtn icon={<Users size={28} />} id="team" active={activeTab === 'team'} onClick={setActiveTab} label={t('team')} />
          <NavBtn icon={<Camera size={28} />} id="photos" active={activeTab === 'photos'} onClick={setActiveTab} label={t('photos')} />
          <NavBtn icon={<Settings size={28} />} id="settings" active={activeTab === 'settings'} onClick={setActiveTab} label={t('settings')} />
        </nav>
      )}
    </div>
  );
}

function NavBtn({ icon, id, active, onClick, label }: { icon: any, id: any, active: boolean, onClick: any, label: string }) {
  return (
    <button 
      onClick={() => onClick(id)}
      className={`flex flex-col items-center justify-center gap-1 transition-all border-b-4 ${active ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-transparent text-slate-400 hover:text-blue-600'}`}
    >
      {icon}
      <span className="text-[10px] font-black uppercase tracking-tight">{label}</span>
    </button>
  );
}

function AddSiteForm({ onAdd, onCancel, t }: { onAdd: (s: { name: string, location: string }) => void, onCancel: () => void, t: any }) {
  const [name, setName] = useState('');
  const [loc, setLoc] = useState('');

  return (
    <motion.section 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-slate-200"
    >
      <div className="bg-[#1e3a8a] p-6 text-white">
        <h2 className="text-xl font-black uppercase tracking-tight">{t('add_site')}</h2>
      </div>
      <div className="p-6 flex flex-col gap-6">
        <div className="space-y-4">
          <InputGroup label={t('site_name')} value={name} onChange={setName} type="text" />
          <InputGroup label={t('site_loc')} value={loc} onChange={setLoc} type="text" />
        </div>
        <div className="flex gap-3 pt-4">
          <button 
            onClick={onCancel}
            className="flex-1 py-4 rounded-xl border-2 border-slate-200 font-black uppercase text-sm hover:bg-slate-50 transition-colors"
          >
            {t('back')}
          </button>
          <button 
            onClick={() => name && loc && onAdd({ name, location: loc })}
            className="flex-1 py-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 font-black uppercase text-sm shadow-lg transition-all disabled:opacity-50"
            disabled={!name || !loc}
          >
            {t('save')}
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function TabContent({ activeTab, siteId, t, lang }: { activeTab: string, siteId: string, t: any, lang: 'en' | 'kn' }) {
  if (activeTab === 'calc') return <MaterialCalc siteId={siteId} t={t} lang={lang} />;
  if (activeTab === 'team') return <LaborDiary siteId={siteId} t={t} lang={lang} />;
  if (activeTab === 'photos') return <SitePhotos siteId={siteId} t={t} lang={lang} />;
  if (activeTab === 'settings') return <RatesSettings t={t} lang={lang} />;
  return null;
}

function MaterialCalc({ siteId, t, lang }: { siteId: string, t: any, lang: string }) {
  const [len, setLen] = useState('10');
  const [height, setHeight] = useState('10');
  const [thickness, setThickness] = useState('9');
  
  const results = calculateMaterials(Number(len) || 0, Number(height) || 0, Number(thickness) || 9);

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="flex flex-col gap-6"
    >
      <section className="bg-white rounded-2xl shadow-xl border-t-8 border-amber-400 flex flex-col overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight">
            <Calculator className="text-amber-500" size={20} />
            {t('calc')}
          </h2>
        </div>
        
        <div className="p-6 flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-4">
            <InputGroup label={t('length')} value={len} onChange={setLen} />
            <InputGroup label={t('height')} value={height} onChange={setHeight} />
          </div>
          <div>
            <label className="block text-xs font-black text-slate-500 mb-3 uppercase tracking-widest">{t('thickness')}</label>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setThickness('4.5')}
                className={`py-4 rounded-xl border-2 font-black text-sm transition-all ${thickness === '4.5' ? 'bg-amber-400 border-amber-500 shadow-md scale-[1.02]' : 'bg-slate-50 border-slate-200 text-slate-400'}`}
              >
                4.5 INCH
              </button>
              <button 
                onClick={() => setThickness('9')}
                className={`py-4 rounded-xl border-2 font-black text-sm transition-all ${thickness === '9' ? 'bg-amber-400 border-amber-500 shadow-md scale-[1.02]' : 'bg-slate-50 border-slate-200 text-slate-400'}`}
              >
                9 INCH
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-amber-50 rounded-2xl p-6 border border-amber-200 shadow-inner mt-4">
        <h3 className="text-[10px] font-black text-amber-800 mb-4 tracking-widest uppercase">{lang === 'kn' ? 'ಅಂದಾಜು ವಸ್ತುಗಳು' : 'ESTIMATED MATERIALS'}</h3>
        <div className="space-y-4">
          <ResultRow label={t('bricks')} value={results.bricks.toLocaleString()} unit="" />
          <ResultRow label={t('cement')} value={results.cementBags} unit="Bags" />
          <ResultRow label={t('sand')} value={results.sandCft} unit="CFT" />
        </div>
      </section>
    </motion.div>
  );
}

function ResultRow({ label, value, unit }: { label: string, value: string | number, unit: string }) {
  return (
    <div className="flex justify-between items-end border-b border-amber-200 pb-2">
      <span className="text-sm font-extrabold uppercase text-slate-600">{label}</span>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-black text-amber-900">{value}</span>
        {unit && <span className="text-[10px] font-bold text-amber-700 uppercase tracking-tighter">{unit}</span>}
      </div>
    </div>
  );
}

function InputGroup({ label, value, onChange, type = "number" }: { label: string, value: string, onChange: (v: string) => void, type?: string }) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-black text-slate-500 uppercase tracking-widest leading-none mb-1">{label}</label>
      <input 
        type={type}
        className="w-full bg-slate-50 border-2 border-slate-200 p-4 text-2xl font-black rounded-xl focus:border-blue-500 outline-none transition-colors"
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

function ResultCard({ label, value, icon, color }: { label: string, value: number, icon?: any, color: string }) {
  return (
    <div className={`${color} rounded-2xl border-2 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between`}>
      <div>
        <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1">
          {icon} {label}
        </p>
        <p className="text-2xl font-black">{value}</p>
      </div>
    </div>
  );
}

function LaborDiary({ siteId, t, lang }: { siteId: string, t: any, lang: string }) {
  const [laborers, setLaborers] = useState<Laborer[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newLabName, setNewLabName] = useState('');
  const [newLabRate, setNewLabRate] = useState('600');
  const [newLabRole, setNewLabRole] = useState('Mason');

  useEffect(() => {
    if (!auth.currentUser || !siteId) return;

    const laborersRef = collection(db, 'users', auth.currentUser.uid, 'sites', siteId, 'laborers');
    const unsubscribe = onSnapshot(laborersRef, (snapshot) => {
      setLaborers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Laborer)));
    });

    return () => unsubscribe();
  }, [siteId]);

  useEffect(() => {
    if (!auth.currentUser || !siteId) return;

    const attendanceRef = collection(db, 'users', auth.currentUser.uid, 'sites', siteId, 'attendance');
    const unsubscribe = onSnapshot(attendanceRef, (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord)));
    });

    return () => unsubscribe();
  }, [siteId]);

  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const todayISO = new Date().toISOString().split('T')[0];

  const toggleAttendance = async (labId: string) => {
    if (!auth.currentUser) return;
    const existing = attendance.find(a => a.laborerId === labId && a.date === todayISO);
    const attendanceRef = collection(db, 'users', auth.currentUser.uid, 'sites', siteId, 'attendance');
    
    if (existing) {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'sites', siteId, 'attendance', existing.id));
    } else {
      await addDoc(attendanceRef, {
        siteId,
        laborerId: labId,
        date: todayISO,
        status: 'present',
        advancePaid: 0
      });
    }
  };

  const updateAdvance = async (labId: string, amount: number) => {
    if (!auth.currentUser) return;
    const existing = attendance.find(a => a.laborerId === labId && a.date === todayISO);
    if (existing) {
      const docRef = doc(db, 'users', auth.currentUser.uid, 'sites', siteId, 'attendance', existing.id);
      await setDoc(docRef, { ...existing, advancePaid: amount });
    }
  };

  const calculateBalance = (lab: Laborer) => {
    const labAttendance = attendance.filter(a => a.laborerId === lab.id);
    const earned = labAttendance.reduce((acc, curr) => {
      let multiplier = curr.status === 'present' ? 1 : curr.status === 'half-day' ? 0.5 : 0;
      return acc + (lab.dailyRate * multiplier);
    }, 0);
    const advanced = labAttendance.reduce((acc, curr) => acc + curr.advancePaid, 0);
    return earned - advanced;
  };

  const addLaborer = async () => {
    if (!newLabName || !auth.currentUser) return;
    try {
      const laborersRef = collection(db, 'users', auth.currentUser.uid, 'sites', siteId, 'laborers');
      await addDoc(laborersRef, {
        siteId,
        name: newLabName,
        role: newLabRole,
        dailyRate: Number(newLabRate),
        totalPaid: 0,
        totalEarned: 0
      });
      setNewLabName('');
      setShowAdd(false);
    } catch (error) {
      console.error("Error adding laborer:", error);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6">
      <section className="bg-white rounded-2xl shadow-xl border-t-8 border-blue-500 flex flex-col overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
            <Users className="text-blue-500" size={20} />
            {t('team')}
          </h2>
          <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-tighter shadow-sm">{today}</span>
        </div>

        <div className="p-4 flex flex-col gap-4">
          {laborers.length === 0 && (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center flex flex-col items-center gap-3 opacity-40">
              <Users size={40} className="text-slate-400" />
              <p className="text-xs font-black uppercase text-slate-500">No workers added yet</p>
            </div>
          )}
          
          <div className="grid grid-cols-1 gap-3">
            {laborers.map(lab => {
              const isPresent = attendance.some(a => a.laborerId === lab.id && a.date === todayISO);
              const currentLog = attendance.find(a => a.laborerId === lab.id && a.date === todayISO);
              const balance = calculateBalance(lab);

              return (
                <div key={lab.id} className={`p-4 rounded-xl border transition-all ${isPresent ? 'bg-white border-blue-100 shadow-md ring-1 ring-blue-50' : 'bg-slate-50/50 border-slate-100 opacity-70 grayscale'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg transition-colors border shadow-sm ${isPresent ? 'bg-blue-600 text-white border-blue-700' : 'bg-slate-200 text-slate-500 border-slate-300'}`}>
                        {lab.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-800 leading-none mb-1">{lab.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{lab.role || 'Laborer'} • {formatCurrency(lab.dailyRate)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase text-slate-400 leading-none mb-1">{t('total_due')}</p>
                      <p className={`text-lg font-black ${balance > 0 ? 'text-red-600' : balance < 0 ? 'text-green-600' : 'text-slate-400'}`}>
                        {formatCurrency(Math.abs(balance))}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => toggleAttendance(lab.id)}
                      className={`flex-[1.5] py-3 rounded-xl border-2 font-black text-xs uppercase flex items-center justify-center gap-2 transition-all shadow-sm ${isPresent ? 'bg-green-500 border-green-600 text-white' : 'bg-white border-slate-200 text-slate-400'}`}
                    >
                      {isPresent ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                      {isPresent ? 'PRESENT' : 'MARK PRESENT'}
                    </button>
                    <div className="flex-1 relative">
                      <input 
                        type="number"
                        placeholder="ADVANCE"
                        className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl py-3 px-3 font-black text-xs outline-none focus:border-blue-500 transition-colors"
                        value={currentLog?.advancePaid || ''}
                        onChange={e => updateAdvance(lab.id, Number(e.target.value))}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button 
            onClick={() => setShowAdd(true)}
            className="w-full mt-2 border-2 border-dashed border-blue-200 text-blue-500 font-black py-4 rounded-xl hover:bg-blue-50 transition-colors uppercase text-xs tracking-widest flex items-center justify-center gap-2"
          >
            <Plus size={16} /> ADD WORKER
          </button>
        </div>
      </section>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] p-4 flex items-end sm:items-center justify-center">
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-100"
          >
            <div className="bg-[#1e3a8a] p-6 text-white">
              <h3 className="font-black uppercase tracking-tight text-xl">New Worker</h3>
            </div>
            <div className="p-6 space-y-6">
              <InputGroup label="Worker Name" value={newLabName} onChange={setNewLabName} type="text" />
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Daily Rate" value={newLabRate} onChange={setNewLabRate} />
                <InputGroup label="Job Role" value={newLabRole} onChange={setNewLabRole} type="text" />
              </div>
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button onClick={() => setShowAdd(false)} className="flex-1 py-4 rounded-xl border border-slate-200 font-extrabold uppercase text-xs text-slate-500">Cancel</button>
                <button 
                  onClick={addLaborer}
                  className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black uppercase text-xs shadow-lg transition-all active:scale-95"
                >Save Worker</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}

function SitePhotos({ siteId, t, lang }: { siteId: string, t: any, lang: string }) {
  const [isDragging, setIsDragging] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!auth.currentUser || !siteId) return;

    const photosRef = collection(db, 'users', auth.currentUser.uid, 'sites', siteId, 'photos');
    const q = query(photosRef, orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPhotos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Photo)));
    }, (error) => {
      console.error("Firestore Error (photos):", error);
    });

    return () => unsubscribe();
  }, [siteId]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || !auth.currentUser || !siteId) return;
    setIsUploading(true);

    try {
      const photosRef = collection(db, 'users', auth.currentUser.uid, 'sites', siteId, 'photos');
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // In a real app we'd use Firebase Storage. 
        // Here we simulate by creating a local blob URL for display 
        // and storing a placeholder in Firestore.
        const previewUrl = URL.createObjectURL(file);
        
        await addDoc(photosRef, {
          siteId,
          url: previewUrl, // This will only work in the current session if it's a blob
          name: file.name,
          createdAt: Date.now()
        });
      }
    } catch (error) {
      console.error("Error saving photos:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const completionPercent = Math.min(photos.length * 10, 100);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6">
      <section 
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`bg-white rounded-3xl shadow-xl p-8 flex flex-col items-center justify-center gap-6 text-center border-t-8 transition-all duration-300 ${isDragging ? 'border-amber-400 bg-amber-50 scale-[1.02]' : 'border-slate-800'}`}
      >
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-2 transition-colors ${isDragging ? 'bg-amber-100' : 'bg-slate-100'}`}>
           {isUploading ? (
             <Loader2 size={40} className="text-amber-500 animate-spin" />
           ) : (
             <Camera size={40} className={isDragging ? 'text-amber-600' : 'text-slate-400'} />
           )}
        </div>
        
        <div>
          <p className="text-xl font-black uppercase tracking-tight leading-none mb-2">
            {isDragging ? 'Drop Photos Here' : t('work_progress')}
          </p>
          {!isDragging && (
            <div className="flex items-center justify-center gap-2 mb-4">
               <div className="px-3 py-1 bg-amber-400 text-slate-900 rounded-full text-xs font-black uppercase">
                 {photos.length > 0 ? `Stage ${Math.floor(photos.length / 3) + 1}` : 'Initial'}
               </div>
               <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                 {photos.length} PHOTOS LOGGED
               </div>
            </div>
          )}
        </div>
        
        {!isDragging && (
          <div className="w-full space-y-2">
            <div className="flex justify-between text-[10px] font-black uppercase text-slate-500">
               <span>Construction Progress</span>
               <span>{completionPercent}%</span>
            </div>
            <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden border border-slate-200">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${completionPercent}%` }}
                className="bg-amber-400 h-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)] transition-all duration-500"
              />
            </div>
          </div>
        )}

        <div className="w-full space-y-3">
          <input 
            type="file" 
            multiple 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={(e) => handleFiles(e.target.files)}
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full bg-slate-900 hover:bg-black text-white px-6 py-4 rounded-xl font-black text-xs uppercase shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <ProgressGalleryIcon size={18} />
            {isDragging ? 'RELEASE TO UPLOAD' : (isUploading ? 'UPLOADING...' : (lang === 'kn' ? 'ಫೋಟೋ ತೆಗೆದುಕೊಳ್ಳಿ' : 'TAKE OR DROP PHOTO'))}
          </button>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Drag and drop images anywhere in this box
          </p>
        </div>
      </section>

      {photos.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {photos.map(p => (
            <motion.div 
              key={p.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="aspect-square bg-slate-200 rounded-xl overflow-hidden border border-slate-300 relative group"
            >
              <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                <p className="text-[8px] text-white font-bold truncate">{p.name}</p>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 opacity-40 grayscale">
           <div className="aspect-square bg-slate-200 rounded-xl border border-slate-300 border-dashed animate-pulse"></div>
           <div className="aspect-square bg-slate-200 rounded-xl border border-slate-300 border-dashed animate-pulse"></div>
        </div>
      )}
    </motion.div>
  );
}

function RatesSettings({ t, lang }: { t: any, lang: string }) {
  const [rates, setRates] = useState({
    bricks: 12000,
    cement: 450,
    sand: 60
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 border-t-8 border-slate-800">
      <div className="p-6 border-b border-slate-100 bg-slate-50">
        <h2 className="text-lg font-black uppercase tracking-tight flex items-center gap-3">
          <div className="p-2 bg-slate-900 rounded-lg">
            <Settings size={20} className="text-white" />
          </div>
          {t('standard_rates')}
        </h2>
      </div>
      <div className="p-6 space-y-6">
        <InputGroup label={t('brick_rate')} value={rates.bricks.toString()} onChange={v => setRates({ ...rates, bricks: Number(v) })} />
        <InputGroup label={t('cement_rate')} value={rates.cement.toString()} onChange={v => setRates({ ...rates, cement: Number(v) })} />
        <InputGroup label={t('sand_rate')} value={rates.sand.toString()} onChange={v => setRates({ ...rates, sand: Number(v) })} />
        
        <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
           <div className="flex flex-col">
             <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Authenticated As</span>
             <span className="text-[10px] font-extrabold text-slate-800">{auth.currentUser?.email}</span>
           </div>
           <LogoutButton />
        </div>
      </div>
    </motion.div>
  );
}
