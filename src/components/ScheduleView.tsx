import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';

interface ScheduleViewProps {
  userRole: string;
  onBack: () => void;
}

interface ScheduleRow {
  id: number | string;
  schedule_month: string;
  day_num: number;
  day_name: string;
  morning_shift: string;
  evening_shift: string;
  office_hours: string[];
  malacca: string;
  kuching: string;
  leaves: string;
  replacement: string;
  remarks: string;
}

type BulkFieldType =
  | 'morning_shift'
  | 'evening_shift'
  | 'office_hours'
  | 'malacca'
  | 'kuching'
  | 'leaves'
  | 'replacement'
  | 'remarks';

const YEARS = [2026, 2027, 2028];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const DAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const KNOWN_STAFF = [
  'Izzul',
  'Dani',
  'Naz Han',
  'Shahmi',
  'Rajeev',
  'Nina',
  'Sabbir',
  'Kaven',
  'Vikneswaran'
];

const BULK_FIELD_OPTIONS: { value: BulkFieldType; label: string }[] = [
  { value: 'morning_shift', label: 'Morning Shift' },
  { value: 'evening_shift', label: 'Evening Shift' },
  { value: 'office_hours', label: 'Office Hours' },
  { value: 'malacca', label: 'Malacca' },
  { value: 'kuching', label: 'Kuching' },
  { value: 'leaves', label: 'Leaves' },
  { value: 'replacement', label: 'Replacement' },
  { value: 'remarks', label: 'Remarks' }
];

const NOV_2026_OVERRIDES: Record<number, Partial<ScheduleRow>> = {
  1: { morning_shift: 'Izzul', evening_shift: 'Naz Han' },
  2: { morning_shift: 'Izzul', office_hours: ['Rajeev', 'Nina', 'Sabbir'], evening_shift: 'Naz Han', malacca: 'Vikneswaran' },
  3: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran' },
  4: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran', leaves: 'Nina MIA' },
  5: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran', leaves: 'AL - Nina' },
  6: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran', leaves: 'AL - Sabbir' },
  7: { morning_shift: 'Naz Han', evening_shift: 'Izzul' },
  8: { morning_shift: 'Naz Han', evening_shift: 'Izzul' },
  9: { morning_shift: 'Naz Han', office_hours: ['DIWALI PH'], evening_shift: 'Izzul', remarks: 'PH' },
  10: { morning_shift: 'Naz Han', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Izzul', malacca: 'Vikneswaran', leaves: 'AL - Vik, Rajeev & Kaven', replacement: 'SHAHMI @ MLK' },
  11: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran', leaves: 'AL - Vik, Rajeev', replacement: 'SHAHMI @ MLK | KAVEN EVENING SHIFT' },
  12: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran', leaves: 'AL - Vik, Rajeev', replacement: 'SHAHMI @ MLK | KAVEN EVENING SHIFT' },
  13: { morning_shift: 'Dani', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Shahmi', malacca: 'Vikneswaran', leaves: 'AL - Rajeev', replacement: 'KAVEN EVENING SHIFT' },
  14: { morning_shift: 'Dani', evening_shift: 'Shahmi' },
  15: { morning_shift: 'Naz Han', evening_shift: 'Izzul' },
  16: { morning_shift: 'Naz Han', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Izzul', malacca: 'Vikneswaran', replacement: 'SHAHMI OFFICE HOURS' },
  17: { morning_shift: 'Naz Han', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Izzul', malacca: 'Vikneswaran', replacement: 'SHAHMI OFFICE HOURS' },
  18: { morning_shift: 'Naz Han', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Izzul', malacca: 'Vikneswaran' },
  19: { morning_shift: 'Shahmi', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Dani', malacca: 'Vikneswaran' },
  20: { morning_shift: 'Shahmi', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Dani', malacca: 'Vikneswaran' },
  21: { morning_shift: 'Shahmi', evening_shift: 'Dani' },
  22: { morning_shift: 'Shahmi', evening_shift: 'Dani' },
  23: { morning_shift: 'Izzul', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Naz Han', malacca: 'Vikneswaran', leaves: 'AL - Izzul & Naz', replacement: 'KAVEN MORNING SHIFT' },
  24: { morning_shift: 'Izzul', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Naz Han', malacca: 'Vikneswaran', leaves: 'AL - Izzul', replacement: 'KAVEN MORNING SHIFT' },
  25: { morning_shift: 'Izzul', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Naz Han', malacca: 'Vikneswaran' },
  26: { morning_shift: 'Izzul', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Naz Han', malacca: 'Vikneswaran' },
  27: { morning_shift: 'Shahmi', office_hours: ['Rajeev', 'Nina', 'Sabbir', 'Kaven'], evening_shift: 'Dani', malacca: 'Vikneswaran' },
  28: { morning_shift: 'Shahmi', evening_shift: 'Dani' },
  29: { morning_shift: 'Shahmi', evening_shift: 'Dani' },
  30: { morning_shift: 'Shahmi', office_hours: ['Rajeev', 'Nina', 'Sabbir'], evening_shift: 'Dani', malacca: 'Vikneswaran' }
};

function parseMonthLabel(monthLabel: string): { year: number; monthIndex: number } {
  const parts = monthLabel.trim().split(/\s+/);
  const year = Number(parts[1]) || 2026;
  const monthIndex = Math.max(MONTH_NAMES.indexOf(parts[0]), 0);
  return { year, monthIndex };
}

function generateMonthTemplate(monthLabel: string): ScheduleRow[] {
  const { year, monthIndex } = parseMonthLabel(monthLabel);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  return Array.from({ length: daysInMonth }, (_, idx) => {
    const dayNum = idx + 1;
    const dateObj = new Date(year, monthIndex, dayNum);
    const dayName = DAY_LABELS[dateObj.getDay()];
    const isWeekday = dateObj.getDay() >= 1 && dateObj.getDay() <= 5;

    const baseRow: ScheduleRow = {
      id: `${monthLabel}-${dayNum}`,
      schedule_month: monthLabel,
      day_num: dayNum,
      day_name: dayName,
      morning_shift: '',
      evening_shift: '',
      office_hours: isWeekday ? ['Rajeev', 'Nina', 'Sabbir', 'Kaven'] : [],
      malacca: isWeekday ? 'Vikneswaran' : '',
      kuching: '',
      leaves: '',
      replacement: '',
      remarks: ''
    };

    if (monthLabel === 'November 2026' && NOV_2026_OVERRIDES[dayNum]) {
      return { ...baseRow, ...NOV_2026_OVERRIDES[dayNum] };
    }

    return baseRow;
  });
}

const PERSON_COLORS: Record<string, { bg: string; fg: string }> = {
  Izzul: { bg: '#00B2FF', fg: '#07090d' },
  Dani: { bg: '#FF5E00', fg: '#ffffff' },
  'Naz Han': { bg: '#ff9800', fg: '#07090d' },
  Shahmi: { bg: '#2ecc71', fg: '#07090d' },
  Rajeev: { bg: '#7b3f5b', fg: '#ffffff' },
  Nina: { bg: '#f5d7a1', fg: '#07090d' },
  Sabbir: { bg: '#2b7de9', fg: '#ffffff' },
  Kaven: { bg: '#f4b6c2', fg: '#07090d' },
  Vikneswaran: { bg: '#e53935', fg: '#ffffff' },
  'DIWALI PH': { bg: '#1a1e26', fg: '#ffffff' },
  PH: { bg: '#1a1e26', fg: '#ffffff' }
};

function getBadgeStyle(name: string) {
  const clean = name.trim();
  if (PERSON_COLORS[clean]) {
    return {
      backgroundColor: PERSON_COLORS[clean].bg,
      color: PERSON_COLORS[clean].fg
    };
  }
  return {
    backgroundColor: 'rgba(0, 178, 255, 0.14)',
    color: '#00B2FF',
    border: '1px solid rgba(0, 178, 255, 0.35)'
  };
}

export default function ScheduleView({ userRole, onBack }: ScheduleViewProps) {
  const isAdmin = userRole?.toLowerCase() === 'admin';

  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonthName, setSelectedMonthName] = useState<string>('December');
  const selectedMonth = `${selectedMonthName} ${selectedYear}`;

  const [rows, setRows] = useState<ScheduleRow[]>(() => generateMonthTemplate('December 2026'));
  const [searchQuery, setSearchQuery] = useState('');
  const [editingRow, setEditingRow] = useState<ScheduleRow | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [toast, setToast] = useState('');

  // Bulk Assign Modal State (One Person / One Month)
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkPerson, setBulkPerson] = useState('Izzul');
  const [bulkField, setBulkField] = useState<BulkFieldType>('morning_shift');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [savingBulk, setSavingBulk] = useState(false);

  // Single-Day Form State
  const [dayNum, setDayNum] = useState<number>(1);
  const [dayName, setDayName] = useState('MON');
  const [morningShift, setMorningShift] = useState('');
  const [eveningShift, setEveningShift] = useState('');
  const [officeHoursText, setOfficeHoursText] = useState('Rajeev, Nina, Sabbir, Kaven');
  const [malacca, setMalacca] = useState('');
  const [kuching, setKuching] = useState('');
  const [leaves, setLeaves] = useState('');
  const [replacement, setReplacement] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    const template = generateMonthTemplate(selectedMonth);
    setRows(template);

    async function loadSchedule() {
      try {
        const { data, error } = await supabase
          .from('noc_schedule')
          .select('*')
          .eq('schedule_month', selectedMonth)
          .order('day_num', { ascending: true });

        if (!error && data && data.length > 0) {
          const mergedMap = new Map<number, ScheduleRow>();
          template.forEach((item) => mergedMap.set(item.day_num, item));
          data.forEach((dbRow: any) => {
            const normalized: ScheduleRow = {
              ...dbRow,
              morning_shift: dbRow.morning_shift ?? dbRow.day_shift ?? '',
              evening_shift: dbRow.evening_shift ?? dbRow.night_shift ?? '',
              office_hours: Array.isArray(dbRow.office_hours) ? dbRow.office_hours : [],
              malacca: dbRow.malacca ?? '',
              kuching: dbRow.kuching ?? '',
              leaves: dbRow.leaves ?? '',
              replacement: dbRow.replacement ?? '',
              remarks: dbRow.remarks ?? ''
            };
            mergedMap.set(normalized.day_num, normalized);
          });
          setRows(Array.from(mergedMap.values()).sort((a, b) => a.day_num - b.day_num));
        }
      } catch {
        // Keep generated template when offline or in sandbox
      }
    }

    loadSchedule();
  }, [selectedMonth]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      String(r.day_num).includes(q) ||
      r.day_name?.toLowerCase().includes(q) ||
      r.morning_shift?.toLowerCase().includes(q) ||
      r.evening_shift?.toLowerCase().includes(q) ||
      r.office_hours?.some((p) => p.toLowerCase().includes(q)) ||
      r.malacca?.toLowerCase().includes(q) ||
      r.kuching?.toLowerCase().includes(q) ||
      r.leaves?.toLowerCase().includes(q) ||
      r.replacement?.toLowerCase().includes(q) ||
      r.remarks?.toLowerCase().includes(q)
    );
  }, [rows, searchQuery]);

  const openBulkModal = () => {
    if (!isAdmin) return;
    const weekdayNums = rows
      .filter((r) => r.day_name !== 'SAT' && r.day_name !== 'SUN')
      .map((r) => r.day_num);
    setBulkPerson('Izzul');
    setBulkField('morning_shift');
    setSelectedDays(weekdayNums);
    setShowBulkModal(true);
  };

  const toggleDaySelection = (d: number) => {
    setSelectedDays((prev) =>
      prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d].sort((a, b) => a - b)
    );
  };

  const selectPresetDays = (preset: 'ALL' | 'WEEKDAYS' | 'WEEKENDS' | 'CLEAR') => {
    if (preset === 'CLEAR') {
      setSelectedDays([]);
      return;
    }
    if (preset === 'ALL') {
      setSelectedDays(rows.map((r) => r.day_num));
      return;
    }
    if (preset === 'WEEKDAYS') {
      setSelectedDays(
        rows.filter((r) => r.day_name !== 'SAT' && r.day_name !== 'SUN').map((r) => r.day_num)
      );
      return;
    }
    if (preset === 'WEEKENDS') {
      setSelectedDays(
        rows.filter((r) => r.day_name === 'SAT' || r.day_name === 'SUN').map((r) => r.day_num)
      );
    }
  };

  const applyValueToRow = (row: ScheduleRow, person: string, field: BulkFieldType): ScheduleRow => {
    const cleanPerson = person.trim();
    if (field === 'office_hours') {
      const currentList = Array.isArray(row.office_hours) ? row.office_hours : [];
      if (!cleanPerson) return { ...row, office_hours: [] };
      const nextList = currentList.includes(cleanPerson)
        ? currentList
        : [...currentList, cleanPerson];
      return { ...row, office_hours: nextList };
    }
    return { ...row, [field]: cleanPerson };
  };

  const handleBulkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || selectedDays.length === 0 || savingBulk) return;

    setSavingBulk(true);
    const updatedRows = rows.map((row) =>
      selectedDays.includes(row.day_num) ? applyValueToRow(row, bulkPerson, bulkField) : row
    );

    try {
      const changedRows = updatedRows.filter((r) => selectedDays.includes(r.day_num));
      for (const item of changedRows) {
        const recordPayload = {
          schedule_month: selectedMonth,
          day_num: item.day_num,
          day_name: item.day_name,
          morning_shift: item.morning_shift,
          evening_shift: item.evening_shift,
          office_hours: item.office_hours,
          malacca: item.malacca,
          kuching: item.kuching,
          leaves: item.leaves,
          replacement: item.replacement,
          remarks: item.remarks
        };

        if (typeof item.id === 'number') {
          await supabase.from('noc_schedule').update(recordPayload).eq('id', item.id);
        } else {
          await supabase.from('noc_schedule').insert([recordPayload]);
        }
      }
    } catch {
      // Keep local update if offline/sandbox
    }

    setRows(updatedRows);
    const fieldLabel = BULK_FIELD_OPTIONS.find((f) => f.value === bulkField)?.label || bulkField;
    setToast(
      `Assigned "${bulkPerson || 'Cleared'}" to ${fieldLabel} for ${selectedDays.length} day(s) in ${selectedMonth}.`
    );
    setSavingBulk(false);
    setShowBulkModal(false);
    setTimeout(() => setToast(''), 4000);
  };

  const openAddModal = () => {
    if (!isAdmin) return;
    const { year, monthIndex } = parseMonthLabel(selectedMonth);
    const nextDay = rows.length ? Math.min(Math.max(...rows.map((r) => r.day_num)) + 1, 31) : 1;
    const computedDayName = DAY_LABELS[new Date(year, monthIndex, nextDay).getDay()];

    setEditingRow(null);
    setIsAdding(true);
    setDayNum(nextDay);
    setDayName(computedDayName);
    setMorningShift('');
    setEveningShift('');
    setOfficeHoursText('Rajeev, Nina, Sabbir, Kaven');
    setMalacca('Vikneswaran');
    setKuching('');
    setLeaves('');
    setReplacement('');
    setRemarks('');
  };

  const openEditModal = (row: ScheduleRow) => {
    if (!isAdmin) return;
    setIsAdding(false);
    setEditingRow(row);
    setDayNum(row.day_num);
    setDayName(row.day_name);
    setMorningShift(row.morning_shift || '');
    setEveningShift(row.evening_shift || '');
    setOfficeHoursText((row.office_hours || []).join(', '));
    setMalacca(row.malacca || '');
    setKuching(row.kuching || '');
    setLeaves(row.leaves || '');
    setReplacement(row.replacement || '');
    setRemarks(row.remarks || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    const parsedOfficeHours = officeHoursText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      schedule_month: selectedMonth,
      day_num: Number(dayNum),
      day_name: dayName.trim().toUpperCase(),
      morning_shift: morningShift.trim(),
      evening_shift: eveningShift.trim(),
      office_hours: parsedOfficeHours,
      malacca: malacca.trim(),
      kuching: kuching.trim(),
      leaves: leaves.trim(),
      replacement: replacement.trim(),
      remarks: remarks.trim()
    };

    if (editingRow) {
      try {
        if (typeof editingRow.id === 'number') {
          await supabase.from('noc_schedule').update(payload).eq('id', editingRow.id);
        } else {
          await supabase.from('noc_schedule').insert([payload]);
        }
      } catch {
        // Fallback to local state
      }

      setRows((prev) =>
        prev
          .map((r) => (r.day_num === editingRow.day_num ? { ...r, ...payload } : r))
          .sort((a, b) => a.day_num - b.day_num)
      );
      setToast(`Updated ${selectedMonth} — Day ${payload.day_num} (${payload.day_name})`);
    } else {
      let created: ScheduleRow = { id: `${selectedMonth}-${payload.day_num}-${Date.now()}`, ...payload };
      try {
        const { data } = await supabase.from('noc_schedule').insert([payload]).select().single();
        if (data) created = data;
      } catch {
        // Fallback to local state
      }

      setRows((prev) => {
        const withoutSameDay = prev.filter((r) => r.day_num !== payload.day_num);
        return [...withoutSameDay, created].sort((a, b) => a.day_num - b.day_num);
      });
      setToast(`Saved ${selectedMonth} — Day ${payload.day_num} (${payload.day_name})`);
    }

    setEditingRow(null);
    setIsAdding(false);
    setTimeout(() => setToast(''), 3500);
  };

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      <div className="max-w-[1280px] mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.06em] m-0">
              <span className="text-[#FF5E00]">ICTO Schedule</span> — {selectedMonth}
            </h1>
            <p className="text-sm text-white/70 mt-1.5 mb-0">
              {isAdmin
                ? 'Admin mode: Bulk-assign one person across a month, or edit individual days.'
                : 'View-only mode: Shift roster, Malacca & Kuching coverage, leaves, replacements, and remarks.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Clean Split Year + Month Selectors */}
            <select
              aria-label="Select Year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-full px-4 py-2.5 text-xs sm:text-sm font-bold text-[#00B2FF] outline-none cursor-pointer backdrop-blur-md"
              style={{
                background: 'rgba(12, 14, 18, 0.85)',
                border: '1px solid rgba(0, 178, 255, 0.35)'
              }}
            >
              {YEARS.map((yr) => (
                <option key={yr} value={yr} className="bg-[#0e1015] text-white">
                  {yr}
                </option>
              ))}
            </select>

            <select
              aria-label="Select Month"
              value={selectedMonthName}
              onChange={(e) => setSelectedMonthName(e.target.value)}
              className="rounded-full px-4 py-2.5 text-xs sm:text-sm font-bold text-[#00B2FF] outline-none cursor-pointer backdrop-blur-md"
              style={{
                background: 'rgba(12, 14, 18, 0.85)',
                border: '1px solid rgba(0, 178, 255, 0.35)'
              }}
            >
              {MONTH_NAMES.map((mName) => (
                <option key={mName} value={mName} className="bg-[#0e1015] text-white">
                  {mName}
                </option>
              ))}
            </select>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={openBulkModal}
                  className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-4 py-2.5 rounded-full text-[#FF5E00] transition cursor-pointer"
                  style={{
                    background: 'rgba(255, 94, 0, 0.14)',
                    border: '1px solid rgba(255, 94, 0, 0.45)'
                  }}
                >
                  Bulk Assign Month
                </button>

                <button
                  type="button"
                  onClick={openAddModal}
                  className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-5 py-2.5 rounded-full electric-btn-primary cursor-pointer"
                >
                  + Add Schedule Day
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onBack}
              className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-5 py-2.5 rounded-md text-white transition cursor-pointer backdrop-blur-md"
              style={{
                background: 'rgba(12, 14, 18, 0.78)',
                border: '1px solid rgba(255, 94, 0, 0.35)'
              }}
            >
              ← Back to Portal
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by engineer name (e.g. Izzul, Dani, Shahmi), day, leave, or replacement..."
            className="w-full max-w-[480px] rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
          />
        </div>

        {toast && (
          <div
            className="mb-5 px-4 py-3 rounded-lg text-sm font-semibold backdrop-blur-md"
            style={{
              background: 'rgba(0, 178, 255, 0.12)',
              border: '1px solid rgba(0, 178, 255, 0.55)',
              color: '#7dd8ff'
            }}
          >
            ✓ {toast}
          </div>
        )}

        {/* Schedule Table */}
        <div
          className="rounded-xl overflow-x-auto backdrop-blur-md"
          style={{
            background: 'rgba(12, 14, 18, 0.78)',
            border: '1px solid rgba(255, 94, 0, 0.25)',
            boxShadow: '0 18px 45px rgba(0, 0, 0, 0.65)'
          }}
        >
          <table className="w-full border-collapse text-xs sm:text-sm min-w-[1060px]">
            <thead>
              <tr
                className="font-display text-[11px] uppercase tracking-[0.14em] text-[#00B2FF] border-b border-white/10"
                style={{ background: 'rgba(255, 255, 255, 0.03)' }}
              >
                <th className="py-3.5 px-2.5 text-center w-[95px]">Date / Day</th>
                <th className="py-3.5 px-2.5 text-center w-[125px]">Morning Shift</th>
                <th className="py-3.5 px-2.5 text-center w-[125px]">Evening Shift</th>
                <th className="py-3.5 px-2.5 text-center w-[230px]">Office Hours</th>
                <th className="py-3.5 px-2.5 text-center w-[115px]">Malacca</th>
                <th className="py-3.5 px-2.5 text-center w-[115px]">Kuching</th>
                <th className="py-3.5 px-2.5 text-center">Leaves</th>
                <th className="py-3.5 px-2.5 text-center">Replacement</th>
                <th className="py-3.5 px-2.5 text-center">Remarks</th>
                {isAdmin && <th className="py-3.5 px-2.5 text-right w-[90px]">Edit</th>}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, index) => {
                const isWeekend = row.day_name === 'SAT' || row.day_name === 'SUN';
                return (
                  <tr
                    key={row.id}
                    className={`${index === filteredRows.length - 1 ? '' : 'border-b border-white/10'} ${
                      isWeekend ? 'bg-white/[0.02]' : ''
                    }`}
                  >
                    <td className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                      <span className="inline-block w-6 text-[#00B2FF]">{row.day_num}</span>
                      <span className={isWeekend ? 'text-[#FF5E00] text-xs' : 'text-white/70 text-xs'}>
                        {row.day_name}
                      </span>
                    </td>

                    <td className="py-2.5 px-2 text-center">
                      {row.morning_shift && (
                        <span
                          style={getBadgeStyle(row.morning_shift)}
                          className="inline-block w-full py-1 px-2 rounded font-bold text-xs"
                        >
                          {row.morning_shift}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-2 text-center">
                      {row.evening_shift && (
                        <span
                          style={getBadgeStyle(row.evening_shift)}
                          className="inline-block w-full py-1 px-2 rounded font-bold text-xs"
                        >
                          {row.evening_shift}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-2 text-center">
                      <div
                        className="grid gap-1"
                        style={{
                          gridTemplateColumns: `repeat(${Math.max((row.office_hours || []).length, 1)}, minmax(0, 1fr))`
                        }}
                      >
                        {(row.office_hours || []).map((person, idx) => (
                          <span
                            key={idx}
                            style={getBadgeStyle(person)}
                            className="py-1 px-1.5 rounded font-bold text-xs truncate"
                          >
                            {person}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 text-center">
                      {row.malacca && (
                        <span
                          style={getBadgeStyle(row.malacca)}
                          className="inline-block w-full py-1 px-2 rounded font-bold text-xs"
                        >
                          {row.malacca}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-2 text-center">
                      {row.kuching && (
                        <span
                          style={getBadgeStyle(row.kuching)}
                          className="inline-block w-full py-1 px-2 rounded font-bold text-xs"
                        >
                          {row.kuching}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-2.5 text-center text-[#00B2FF] font-semibold">
                      {row.leaves}
                    </td>

                    <td className="py-2.5 px-2.5 text-center text-[#FF5E00] font-bold">
                      {row.replacement}
                    </td>

                    <td className="py-2.5 px-2.5 text-center text-white/70">
                      {row.remarks}
                    </td>

                    {isAdmin && (
                      <td className="py-2.5 px-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          className="font-display text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded text-white transition cursor-pointer"
                          style={{
                            background: 'rgba(255, 255, 255, 0.06)',
                            border: '1px solid rgba(255, 255, 255, 0.2)'
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* BULK ASSIGN ONE PERSON FOR ONE MONTH MODAL */}
      {isAdmin && showBulkModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1000] p-5">
          <div
            className="w-full max-w-[500px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(255, 94, 0, 0.45)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#FF5E00] m-0 mb-1">
              Bulk Assign — {selectedMonth}
            </h2>
            <p className="text-xs sm:text-sm text-white/65 m-0 mb-5">
              Assign one person or note across multiple days in {selectedMonth} at once.
            </p>

            <form onSubmit={handleBulkSave} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1.5">
                    Person / Value
                  </label>
                  <input
                    list="bulk-staff-list"
                    type="text"
                    value={bulkPerson}
                    onChange={(e) => setBulkPerson(e.target.value)}
                    placeholder="Select or type name..."
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                  <datalist id="bulk-staff-list">
                    {KNOWN_STAFF.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1.5">
                    Shift / Column
                  </label>
                  <select
                    value={bulkField}
                    onChange={(e) => setBulkField(e.target.value as BulkFieldType)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                  >
                    {BULK_FIELD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#0e1015] text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                  <label className="font-display text-[11px] font-bold uppercase tracking-wider text-white/65">
                    Days Selected ({selectedDays.length})
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => selectPresetDays('WEEKDAYS')}
                      className="font-display text-[11px] font-bold uppercase px-2.5 py-1 rounded text-[#00B2FF] cursor-pointer"
                      style={{
                        background: 'rgba(0, 178, 255, 0.1)',
                        border: '1px solid rgba(0, 178, 255, 0.35)'
                      }}
                    >
                      Weekdays
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPresetDays('WEEKENDS')}
                      className="font-display text-[11px] font-bold uppercase px-2.5 py-1 rounded text-[#FF5E00] cursor-pointer"
                      style={{
                        background: 'rgba(255, 94, 0, 0.12)',
                        border: '1px solid rgba(255, 94, 0, 0.35)'
                      }}
                    >
                      Weekends
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPresetDays('ALL')}
                      className="font-display text-[11px] font-bold uppercase px-2.5 py-1 rounded text-white cursor-pointer"
                      style={{
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.18)'
                      }}
                    >
                      All Days
                    </button>
                    <button
                      type="button"
                      onClick={() => selectPresetDays('CLEAR')}
                      className="font-display text-[11px] font-bold uppercase px-2.5 py-1 rounded text-[#FF5E00] cursor-pointer"
                      style={{
                        background: 'rgba(255, 94, 0, 0.15)',
                        border: '1px solid rgba(255, 94, 0, 0.45)'
                      }}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {rows.map((r) => {
                    const active = selectedDays.includes(r.day_num);
                    return (
                      <button
                        key={r.day_num}
                        type="button"
                        onClick={() => toggleDaySelection(r.day_num)}
                        className="py-2 px-1 rounded-md text-xs transition cursor-pointer flex flex-col items-center gap-0.5"
                        style={
                          active
                            ? {
                                background: 'rgba(0, 178, 255, 0.18)',
                                border: '1px solid #00B2FF',
                                color: '#00B2FF',
                                fontWeight: 700
                              }
                            : {
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: '1px solid rgba(255, 255, 255, 0.12)',
                                color: 'rgba(255, 255, 255, 0.75)'
                              }
                        }
                      >
                        <span>{r.day_num}</span>
                        <span className="text-[10px] opacity-75">{r.day_name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="submit"
                  disabled={savingBulk || selectedDays.length === 0}
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-full electric-btn-primary cursor-pointer disabled:opacity-50"
                >
                  {savingBulk ? 'Applying...' : `Apply to ${selectedDays.length} Day(s)`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-full text-white/80 hover:text-white cursor-pointer"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.16)'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN ADD / EDIT SINGLE DAY MODAL */}
      {isAdmin && (isAdding || editingRow) && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1000] p-5">
          <div
            className="w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(0, 178, 255, 0.4)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#00B2FF] m-0 mb-5">
              {editingRow ? `Edit ${selectedMonth} — Day ${dayNum}` : `Add Day to ${selectedMonth}`}
            </h2>

            <form onSubmit={handleSave} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Date (1–31)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={dayNum}
                    onChange={(e) => setDayNum(Number(e.target.value))}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Day (MON–SUN)
                  </label>
                  <input
                    type="text"
                    required
                    value={dayName}
                    onChange={(e) => setDayName(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Morning Shift
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Izzul, Dani"
                    value={morningShift}
                    onChange={(e) => setMorningShift(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Evening Shift
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Shahmi, Naz Han"
                    value={eveningShift}
                    onChange={(e) => setEveningShift(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#FF5E00]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Office Hours (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="Rajeev, Nina, Sabbir, Kaven"
                  value={officeHoursText}
                  onChange={(e) => setOfficeHoursText(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Malacca
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Vikneswaran"
                    value={malacca}
                    onChange={(e) => setMalacca(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#FF5E00]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Kuching
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Engineer name"
                    value={kuching}
                    onChange={(e) => setKuching(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Leaves
                </label>
                <input
                  type="text"
                  placeholder="e.g. AL - Nina"
                  value={leaves}
                  onChange={(e) => setLeaves(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Replacement
                </label>
                <input
                  type="text"
                  placeholder="e.g. SHAHMI @ MLK"
                  value={replacement}
                  onChange={(e) => setReplacement(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#FF5E00]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Remarks
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2 text-sm text-white outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="submit"
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-full electric-btn-primary cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditingRow(null);
                  }}
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-full text-white/80 hover:text-white cursor-pointer"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.16)'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}