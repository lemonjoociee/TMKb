import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import {
  captureCurrentLocation,
  formatClockTime,
  formatClockDateTime,
} from '../utils/clockInLocation';

interface TmScheduleViewProps {
  onBack: () => void;
  currentUserName?: string;
}

type ShiftType = 'Morning Shift' | 'Afternoon Shift' | 'Office Hours';
type ViewMode = 'week' | 'month';

interface ShiftEntry {
  id: string;
  memberName: string;
  date: string; // YYYY-MM-DD
  shiftType: ShiftType;
  hours: number;
  note?: string;
}

export interface ClockInRecord {
  id: string;
  member_name: string;
  schedule_date: string;
  shift_label: string;
  work_location_mode: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  clock_in_at: string;
  clock_out_at: string | null;
  notes: string | null;
}

interface TeamMember {
  name: string;
  shortName: string;
  initials: string;
  avatarBg: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  { name: 'Rajeev Kumar', shortName: 'Rajeev Kumar ...', initials: 'RK', avatarBg: '#475569' },
  { name: 'Nina Kirana Isa', shortName: 'Nina Kirana Isa', initials: 'NI', avatarBg: '#0d9488' },
  { name: 'Harveet Singh', shortName: 'Harveet Singh ...', initials: 'H', avatarBg: '#6d28d9' },
  { name: 'Hargobind Singh', shortName: 'Hargobind Sin...', initials: 'H', avatarBg: '#15803d' },
  { name: 'Danial Fikri Shah', shortName: 'Danial Fikri Sh...', initials: 'D', avatarBg: '#0284c7' },
  { name: 'Mohamed Fayiz', shortName: 'Mohamed Fayi...', initials: 'MM', avatarBg: '#4f46e5' },
  { name: 'Dharveen Durai', shortName: 'Dharveen Dur...', initials: 'DD', avatarBg: '#2563eb' },
  { name: 'Ivan Ong Ben', shortName: 'Ivan Ong Ben...', initials: 'I', avatarBg: '#0369a1' },
  { name: 'Adrian David', shortName: 'Adrian David ...', initials: 'AR', avatarBg: '#4338ca' },
  { name: 'Naveen Kumar', shortName: 'Naveen Kumar...', initials: 'NS', avatarBg: '#b45309' },
  { name: 'Kew Kai Wen', shortName: 'Kew Kai Wen', initials: 'KW', avatarBg: '#be185d' },
];

const NOC_LOCATIONS = [
  'Klang Valley',
  'Malacca',
  'Kuching',
  'WFH / Remote',
];

const CLOCK_STORAGE_KEY = 'tm_noc_schedule_clock_ins_v1';
const SHIFTS_STORAGE_KEY = 'tm_noc_schedule_shifts_v1';

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function formatWeekRangeLabel(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const sameMonth = monday.getMonth() === sunday.getMonth();
  const startMonth = monday.toLocaleString('en-US', { month: 'long' });
  const endMonth = sunday.toLocaleString('en-US', { month: 'long' });

  if (sameMonth) {
    return `${startMonth} ${monday.getDate()} - ${sunday.getDate()}, ${sunday.getFullYear()}`;
  }
  return `${startMonth} ${monday.getDate()} - ${endMonth} ${sunday.getDate()}, ${sunday.getFullYear()}`;
}

function buildInitialShifts(): ShiftEntry[] {
  const baseDates = [
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
    '2026-12-07',
    '2026-12-08',
  ];

  const entries: ShiftEntry[] = [];

  for (const d of baseDates) {
    const dt = new Date(`${d}T00:00:00`);
    const dow = dt.getDay();
    const isWeekend = dow === 0 || dow === 6;

    if (!isWeekend) {
      entries.push({
        id: `sh-hargobind-${d}`,
        memberName: 'Hargobind Singh',
        date: d,
        shiftType: d === '2026-11-30' ? 'Afternoon Shift' : 'Morning Shift',
        hours: 8.5,
        note: d === '2026-12-01' ? 'Worked on PH' : undefined,
      });

      entries.push({
        id: `sh-danial-${d}`,
        memberName: 'Danial Fikri Shah',
        date: d,
        shiftType: d === '2026-11-30' ? 'Morning Shift' : 'Afternoon Shift',
        hours: 8.5,
        note: d === '2026-12-02' ? 'Worked on PH' : undefined,
      });
    }

    const officeMembers = [
      'Mohamed Fayiz',
      'Dharveen Durai',
      'Ivan Ong Ben',
      'Adrian David',
      'Naveen Kumar',
      'Kew Kai Wen',
    ];

    officeMembers.forEach((member, idx) => {
      if (isWeekend && member !== 'Mohamed Fayiz') return;
      if (d === '2026-11-30' && member === 'Dharveen Durai') return;

      entries.push({
        id: `sh-${idx}-${d}`,
        memberName: member,
        date: d,
        shiftType: 'Office Hours',
        hours: 8.5,
      });
    });
  }

  return entries;
}

function getShiftBadgeStyle(shiftType: ShiftType): {
  bg: string;
  border: string;
  text: string;
} {
  switch (shiftType) {
    case 'Morning Shift':
      return {
        bg: 'rgba(168, 85, 247, 0.22)',
        border: 'rgba(192, 132, 252, 0.5)',
        text: '#e9d5ff',
      };
    case 'Afternoon Shift':
      return {
        bg: 'rgba(251, 146, 60, 0.22)',
        border: 'rgba(253, 186, 116, 0.5)',
        text: '#ffedd5',
      };
    case 'Office Hours':
    default:
      return {
        bg: 'rgba(56, 189, 248, 0.18)',
        border: 'rgba(125, 211, 252, 0.4)',
        text: '#e0f2fe',
      };
  }
}

export default function TmScheduleView({
  onBack,
  currentUserName = 'Danial Fikri Shah',
}: TmScheduleViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [anchorDate, setAnchorDate] = useState<Date>(new Date(2026, 11, 4));
  const [selectedMember, setSelectedMember] = useState<string>(currentUserName);
  const [nocSite, setNocSite] = useState<string>('Klang Valley');
  const [clockNote, setClockNote] = useState<string>('');
  const [isCapturingLoc, setIsCapturingLoc] = useState<boolean>(false);
  const [showLocationsModal, setShowLocationsModal] = useState<boolean>(false);
  const [filterQuery, setFilterQuery] = useState<string>('');
  const [toast, setToast] = useState<string>('');

  const [shifts, setShifts] = useState<ShiftEntry[]>(() => {
    try {
      const saved = localStorage.getItem(SHIFTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return buildInitialShifts();
  });

  const [clockRecords, setClockRecords] = useState<ClockInRecord[]>(() => {
    try {
      const saved = localStorage.getItem(CLOCK_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(SHIFTS_STORAGE_KEY, JSON.stringify(shifts));
    } catch {
      // ignore
    }
  }, [shifts]);

  useEffect(() => {
    try {
      localStorage.setItem(CLOCK_STORAGE_KEY, JSON.stringify(clockRecords));
    } catch {
      // ignore
    }
  }, [clockRecords]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase) return;
      const { data, error } = await supabase
        .from('schedule_clock_ins')
        .select('*')
        .order('clock_in_at', { ascending: false })
        .limit(200);

      if (!active || error || !Array.isArray(data)) return;
      setClockRecords((prev) => {
        const map = new Map<string, ClockInRecord>();
        for (const item of data) map.set(item.id, item);
        for (const localItem of prev) {
          if (!map.has(localItem.id)) map.set(localItem.id, localItem);
        }
        return Array.from(map.values()).sort(
          (a, b) => new Date(b.clock_in_at).getTime() - new Date(a.clock_in_at).getTime()
        );
      });
    })();

    return () => {
      active = false;
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const todayIso = toIsoDate(new Date(2026, 11, 4));

  const visibleDates = useMemo(() => {
    if (viewMode === 'week') {
      const monday = getMondayOfWeek(anchorDate);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return d;
      });
    } else {
      const year = anchorDate.getFullYear();
      const month = anchorDate.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      return Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1));
    }
  }, [viewMode, anchorDate]);

  const visibleDateIsoSet = useMemo(
    () => new Set(visibleDates.map((d) => toIsoDate(d))),
    [visibleDates]
  );

  const filteredMembers = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return TEAM_MEMBERS;
    return TEAM_MEMBERS.filter((m) => m.name.toLowerCase().includes(q));
  }, [filterQuery]);

  const activeClockRecord = useMemo(() => {
    return (
      clockRecords.find(
        (r) => r.member_name === selectedMember && !r.clock_out_at
      ) || null
    );
  }, [clockRecords, selectedMember]);

  const findShiftForCell = (memberName: string, dateIso: string): ShiftEntry | undefined => {
    return shifts.find((s) => s.memberName === memberName && s.date === dateIso);
  };

  const findClockForCell = (memberName: string, dateIso: string): ClockInRecord | undefined => {
    return clockRecords.find(
      (r) => r.member_name === memberName && r.schedule_date === dateIso
    );
  };

  const handleClockIn = async (targetDateIso = todayIso, shiftOverride?: ShiftType) => {
    if (isCapturingLoc) return;
    setIsCapturingLoc(true);

    try {
      const loc = await captureCurrentLocation(nocSite);
      const matchedShift =
        shiftOverride ||
        findShiftForCell(selectedMember, targetDateIso)?.shiftType ||
        'Office Hours';

      const newRecord: ClockInRecord = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `clk-${Date.now()}`,
        member_name: selectedMember,
        schedule_date: targetDateIso,
        shift_label: matchedShift,
        work_location_mode: nocSite,
        location_label: loc.locationLabel,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy_meters: loc.accuracyMeters,
        clock_in_at: new Date().toISOString(),
        clock_out_at: null,
        notes: clockNote.trim() || null,
      };

      setClockRecords((prev) => [newRecord, ...prev]);
      setClockNote('');

      if (supabase) {
        const { error } = await supabase.from('schedule_clock_ins').insert([newRecord]);
        if (error) {
          console.warn('Supabase clock-in sync notice:', error.message);
        }
      }

      notify(
        `Clocked in ${selectedMember} (${matchedShift}) • ${loc.locationLabel}`
      );
    } finally {
      setIsCapturingLoc(false);
    }
  };

  const handleClockOut = async () => {
    if (!activeClockRecord) return;
    const clockOutIso = new Date().toISOString();

    setClockRecords((prev) =>
      prev.map((r) =>
        r.id === activeClockRecord.id ? { ...r, clock_out_at: clockOutIso } : r
      )
    );

    if (supabase) {
      const { error } = await supabase
        .from('schedule_clock_ins')
        .update({ clock_out_at: clockOutIso })
        .eq('id', activeClockRecord.id);
      if (error) {
        console.warn('Supabase clock-out sync notice:', error.message);
      }
    }

    notify(`Clocked out ${activeClockRecord.member_name} at ${formatClockTime(clockOutIso)}.`);
  };

  const handleNavigatePeriod = (direction: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'week') {
        next.setDate(prev.getDate() + direction * 7);
      } else {
        next.setMonth(prev.getMonth() + direction);
      }
      return next;
    });
  };

  const totalHoursInPeriod = useMemo(() => {
    return shifts
      .filter((s) => visibleDateIsoSet.has(s.date))
      .reduce((sum, s) => sum + s.hours, 0);
  }, [shifts, visibleDateIsoSet]);

  const memberHoursInPeriod = (memberName: string): number => {
    return shifts
      .filter((s) => s.memberName === memberName && visibleDateIsoSet.has(s.date))
      .reduce((sum, s) => sum + s.hours, 0);
  };

  const dayHoursTotal = (dateIso: string): number => {
    return shifts
      .filter((s) => s.date === dateIso)
      .reduce((sum, s) => sum + s.hours, 0);
  };

  const dayPeopleCount = (dateIso: string): number => {
    return shifts.filter((s) => s.date === dateIso).length;
  };

  const periodLabel =
    viewMode === 'week'
      ? formatWeekRangeLabel(getMondayOfWeek(anchorDate))
      : anchorDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div
      className="w-full min-h-screen text-[#f1f5f9] flex flex-col"
      style={{ backgroundColor: '#17171c' }}
    >
      {/* Top App Header Bar */}
      <header
        className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10"
        style={{ backgroundColor: '#222229' }}
      >
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-semibold px-3 py-1.5 rounded bg-white/10 hover:bg-white/15 text-white border border-white/15 cursor-pointer"
          >
            ← Portal
          </button>
          <span className="font-bold text-sm tracking-wide text-white">TM NOC</span>
          <nav className="flex items-center gap-4 text-xs sm:text-sm">
            <span className="text-[#818cf8] font-semibold border-b-2 border-[#818cf8] pb-1">
              Schedule
            </span>
            <button
              type="button"
              onClick={() => setShowLocationsModal(true)}
              className="text-white/70 hover:text-white bg-transparent border-none cursor-pointer pb-1"
            >
              Clock-In Logs ({clockRecords.length})
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {activeClockRecord ? (
            <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-semibold">
              Clocked In: {formatClockTime(activeClockRecord.clock_in_at)} •{' '}
              {activeClockRecord.work_location_mode}
            </span>
          ) : (
            <span className="text-white/60">Not clocked in</span>
          )}
        </div>
      </header>

      {/* Clock-In & NOC Site Bar */}
      <div
        className="px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: '#1d1d24' }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold text-white/70">Engineer:</span>
          <select
            value={selectedMember}
            onChange={(e) => setSelectedMember(e.target.value)}
            className="rounded bg-[#2b2b36] border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
          >
            {TEAM_MEMBERS.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>

          <span className="text-xs font-semibold text-white/70 ml-1">NOC Site:</span>
          <select
            value={nocSite}
            onChange={(e) => setNocSite(e.target.value)}
            className="rounded bg-[#2b2b36] border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
          >
            {NOC_LOCATIONS.map((site) => (
              <option key={site} value={site}>
                {site}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={clockNote}
            onChange={(e) => setClockNote(e.target.value)}
            placeholder="Optional note (e.g. Shift handover / WFH)"
            className="rounded bg-[#141419] border border-white/15 px-3 py-1.5 text-xs text-white placeholder-white/35 outline-none w-48 sm:w-56"
          />
        </div>

        <div className="flex items-center gap-2">
          {!activeClockRecord ? (
            <button
              type="button"
              disabled={isCapturingLoc}
              onClick={() => handleClockIn()}
              className="text-xs font-semibold px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white cursor-pointer transition"
            >
              {isCapturingLoc ? 'Detecting Location...' : 'Clock In + Capture Place'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClockOut}
              className="text-xs font-semibold px-4 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white cursor-pointer transition"
            >
              Clock Out
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowLocationsModal(true)}
            className="text-xs font-semibold px-3.5 py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-300 cursor-pointer transition"
          >
            View Clock-In Places
          </button>
        </div>
      </div>

      {toast && (
        <div className="mx-4 sm:mx-6 mt-3 px-4 py-2.5 rounded bg-sky-500/15 border border-sky-400/40 text-sky-200 text-xs font-medium">
          {toast}
        </div>
      )}

      {/* Schedule Sub-Toolbar */}
      <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAnchorDate(new Date(2026, 11, 4))}
            className="text-xs font-medium px-3 py-1.5 rounded bg-[#272730] hover:bg-[#32323e] border border-white/15 text-white cursor-pointer"
          >
            Today
          </button>

          <div className="flex items-center rounded bg-[#272730] border border-white/15 overflow-hidden">
            <button
              type="button"
              onClick={() => handleNavigatePeriod(-1)}
              className="px-2.5 py-1.5 text-xs text-white hover:bg-white/10 cursor-pointer bg-transparent border-none"
              title="Previous"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => handleNavigatePeriod(1)}
              className="px-2.5 py-1.5 text-xs text-white hover:bg-white/10 cursor-pointer bg-transparent border-none"
              title="Next"
            >
              →
            </button>
          </div>

          <span className="text-xs sm:text-sm font-semibold text-white ml-1">
            {periodLabel}
          </span>

          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter member..."
            className="ml-2 rounded bg-[#222229] border border-white/15 px-3 py-1 text-xs text-white placeholder-white/40 outline-none w-36 sm:w-44"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded bg-[#272730] border border-white/15 overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 cursor-pointer border-none ${
                viewMode === 'week'
                  ? 'bg-[#6366f1] text-white font-semibold'
                  : 'bg-transparent text-white/75 hover:text-white'
              }`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 cursor-pointer border-none ${
                viewMode === 'month'
                  ? 'bg-[#6366f1] text-white font-semibold'
                  : 'bg-transparent text-white/75 hover:text-white'
              }`}
            >
              Month
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid Table */}
      <div className="flex-1 overflow-x-auto px-4 sm:px-6 pb-8">
        <table className="w-full border-collapse text-xs min-w-[780px]">
          <thead>
            <tr className="border-b border-white/10 text-left">
              <th className="w-[190px] py-2.5 pr-3 font-medium text-white/70 align-bottom">
                {viewMode === 'week'
                  ? `Week: ${totalHoursInPeriod} Hrs`
                  : `Month: ${totalHoursInPeriod} Hrs`}
              </th>
              {visibleDates.map((d) => {
                const iso = toIsoDate(d);
                const dayNum = d.getDate();
                const dayShort = d.toLocaleString('en-US', { weekday: 'short' });
                const isToday = iso === todayIso;
                const hrs = dayHoursTotal(iso);
                const count = dayPeopleCount(iso);

                return (
                  <th
                    key={iso}
                    className={`py-2 px-1.5 font-normal border-l border-white/10 ${
                      viewMode === 'month' ? 'min-w-[46px] text-center' : 'min-w-[115px]'
                    }`}
                  >
                    <div
                      className={`text-sm font-bold ${
                        isToday ? 'text-[#818cf8]' : 'text-white'
                      }`}
                    >
                      {dayNum}
                    </div>
                    <div className="text-[11px] text-white/60">{dayShort}</div>
                    {viewMode === 'week' ? (
                      <div className="text-[11px] text-white/55 mt-0.5">
                        {count} • {hrs} Hrs
                      </div>
                    ) : (
                      <div className="text-[10px] text-white/55 mt-0.5">{hrs}</div>
                    )}
                  </th>
                );
              })}
            </tr>

            {viewMode === 'month' && (
              <tr className="border-b border-white/10 text-[10px] text-white/55">
                <td className="py-1.5 pr-3">People scheduled</td>
                {visibleDates.map((d) => {
                  const iso = toIsoDate(d);
                  return (
                    <td key={iso} className="py-1.5 text-center border-l border-white/10">
                      {dayPeopleCount(iso)}
                    </td>
                  );
                })}
              </tr>
            )}
          </thead>

          <tbody>
            <tr className="border-b border-white/10">
              <td className="py-2 pr-3 font-semibold text-white/80">
                ▾ Members{' '}
                <span className="font-normal text-white/55 ml-1">
                  {totalHoursInPeriod} Hrs • {TEAM_MEMBERS.length}
                </span>
              </td>
              <td colSpan={visibleDates.length} className="border-l border-white/10" />
            </tr>

            {filteredMembers.map((member) => {
              const memberHrs = memberHoursInPeriod(member.name);

              return (
                <tr key={member.name} className="border-b border-white/10 hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-3 align-middle">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: member.avatarBg }}
                      >
                        {member.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {member.shortName}
                        </div>
                        <div className="text-[11px] text-white/55">{memberHrs} Hrs</div>
                      </div>
                    </div>
                  </td>

                  {visibleDates.map((d) => {
                    const iso = toIsoDate(d);
                    const shift = findShiftForCell(member.name, iso);
                    const clk = findClockForCell(member.name, iso);
                    const badgeStyle = shift ? getShiftBadgeStyle(shift.shiftType) : null;

                    return (
                      <td
                        key={iso}
                        onClick={() => {
                          setSelectedMember(member.name);
                          if (!clk) {
                            handleClockIn(iso, shift?.shiftType);
                          } else {
                            setShowLocationsModal(true);
                          }
                        }}
                        title={
                          clk
                            ? `${member.name} clocked in at ${formatClockTime(clk.clock_in_at)} — ${
                                clk.location_label || clk.work_location_mode
                              } (Click to view all clock-in places)`
                            : `Click to clock in ${member.name} for ${iso}`
                        }
                        className="p-1.5 border-l border-white/10 align-top cursor-pointer transition hover:bg-white/[0.04]"
                      >
                        {shift && badgeStyle ? (
                          <div
                            className="rounded px-2 py-1.5 text-[11px] leading-tight"
                            style={{
                              backgroundColor: badgeStyle.bg,
                              border: `1px solid ${badgeStyle.border}`,
                              color: badgeStyle.text,
                            }}
                          >
                            <div className="font-semibold truncate">
                              {viewMode === 'month'
                                ? `${shift.shiftType.charAt(0)}...`
                                : shift.shiftType}
                            </div>
                            {viewMode === 'week' && shift.note && (
                              <div className="text-[10px] opacity-80 mt-0.5 truncate">
                                {shift.note}
                              </div>
                            )}
                            {clk && (
                              <div className="mt-1 pt-1 border-t border-white/15 text-[10px] text-emerald-300 font-medium truncate">
                                In {formatClockTime(clk.clock_in_at)} • {clk.work_location_mode}
                              </div>
                            )}
                          </div>
                        ) : clk ? (
                          <div className="rounded px-2 py-1 text-[10px] bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 truncate">
                            In {formatClockTime(clk.clock_in_at)} • {clk.work_location_mode}
                          </div>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Clock-In Places & Attendance Log Modal */}
      {showLocationsModal && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowLocationsModal(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-xl bg-[#181820] border border-white/15 p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-white/10">
              <div>
                <h2 className="text-lg font-bold m-0">Clock-In Locations &amp; Attendance Log</h2>
                <p className="text-xs text-white/60 mt-1 mb-0">
                  NOC sites: Klang Valley, Malacca, Kuching, or WFH / Remote — with captured GPS/place details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLocationsModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 text-white border-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {clockRecords.length === 0 ? (
              <p className="text-sm text-white/60 py-8 text-center">
                No clock-in records yet. Select an engineer and NOC site, then click{' '}
                <strong>Clock In + Capture Place</strong>.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {clockRecords.map((rec) => {
                  const hasCoords =
                    typeof rec.latitude === 'number' && typeof rec.longitude === 'number';
                  const mapsUrl = hasCoords
                    ? `https://www.google.com/maps?q=${rec.latitude},${rec.longitude}`
                    : null;

                  return (
                    <div
                      key={rec.id}
                      className="rounded-lg bg-white/[0.04] border border-white/10 p-4 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-white">{rec.member_name}</span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
                            {rec.work_location_mode}
                          </span>
                          <span className="text-white/55">
                            {rec.schedule_date} • {rec.shift_label}
                          </span>
                        </div>

                        <div className="text-white/85">
                          <strong>Place / Location:</strong>{' '}
                          {rec.location_label || rec.work_location_mode}
                          {typeof rec.accuracy_meters === 'number' && (
                            <span className="text-white/50 ml-1.5">
                              (±{rec.accuracy_meters}m)
                            </span>
                          )}
                        </div>

                        <div className="text-white/70">
                          <strong>Clock In:</strong> {formatClockDateTime(rec.clock_in_at)}
                          {rec.clock_out_at && (
                            <span className="ml-3">
                              <strong>Clock Out:</strong> {formatClockDateTime(rec.clock_out_at)}
                            </span>
                          )}
                        </div>

                        {rec.notes && (
                          <div className="text-white/65 italic">Note: {rec.notes}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {mapsUrl && (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold px-3 py-1.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 no-underline hover:bg-emerald-500/25"
                          >
                            Open Map ↗
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}