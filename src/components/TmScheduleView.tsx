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
  date: string;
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
  { name: 'Rajeev Kumar', shortName: 'Rajeev Kumar', initials: 'RK', avatarBg: '#475569' },
  { name: 'Nina Kirana Isa', shortName: 'Nina Kirana Isa', initials: 'NI', avatarBg: '#0d9488' },
  { name: 'Harveet Singh', shortName: 'Harveet Singh', initials: 'H', avatarBg: '#6d28d9' },
  { name: 'Hargobind Singh', shortName: 'Hargobind Singh', initials: 'H', avatarBg: '#15803d' },
  { name: 'Danial Fikri Shah', shortName: 'Danial Fikri Shah', initials: 'D', avatarBg: '#0284c7' },
  { name: 'Mohamed Fayiz', shortName: 'Mohamed Fayiz', initials: 'MM', avatarBg: '#4f46e5' },
  { name: 'Dharveen Durai', shortName: 'Dharveen Durai', initials: 'DD', avatarBg: '#2563eb' },
  { name: 'Ivan Ong Ben', shortName: 'Ivan Ong Ben', initials: 'I', avatarBg: '#0369a1' },
  { name: 'Adrian David', shortName: 'Adrian David', initials: 'AR', avatarBg: '#4338ca' },
  { name: 'Naveen Kumar', shortName: 'Naveen Kumar', initials: 'NS', avatarBg: '#b45309' },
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

function getShiftStyle(shiftType: ShiftType) {
  switch (shiftType) {
    case 'Morning Shift':
      return {
        bg: 'rgba(168, 85, 247, 0.18)',
        border: 'rgba(192, 132, 252, 0.45)',
        text: '#f3e8ff',
      };
    case 'Afternoon Shift':
      return {
        bg: 'rgba(251, 146, 60, 0.18)',
        border: 'rgba(253, 186, 116, 0.45)',
        text: '#ffedd5',
      };
    case 'Office Hours':
    default:
      return {
        bg: 'rgba(56, 189, 248, 0.15)',
        border: 'rgba(125, 211, 252, 0.35)',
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
  const [isCapturingLoc, setIsCapturingLoc] = useState<boolean>(false);
  const [showLocationsModal, setShowLocationsModal] = useState<boolean>(false);
  const [filterQuery, setFilterQuery] = useState<string>('');
  const [toast, setToast] = useState<string>('');

  const [shifts] = useState<ShiftEntry[]>(() => {
    try {
      const saved = localStorage.getItem(SHIFTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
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
      // ignore
    }
    return [];
  });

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
    setTimeout(() => setToast(''), 3500);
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
    }
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1));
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

  const findShiftForCell = (memberName: string, dateIso: string) =>
    shifts.find((s) => s.memberName === memberName && s.date === dateIso);

  const findClockForCell = (memberName: string, dateIso: string) =>
    clockRecords.find(
      (r) => r.member_name === memberName && r.schedule_date === dateIso
    );

  const handleClockIn = async () => {
    if (isCapturingLoc) return;
    setIsCapturingLoc(true);

    try {
      const loc = await captureCurrentLocation(nocSite);
      const matchedShift =
        findShiftForCell(selectedMember, todayIso)?.shiftType || 'Office Hours';

      const newRecord: ClockInRecord = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `clk-${Date.now()}`,
        member_name: selectedMember,
        schedule_date: todayIso,
        shift_label: matchedShift,
        work_location_mode: nocSite,
        location_label: loc.locationLabel,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy_meters: loc.accuracyMeters,
        clock_in_at: new Date().toISOString(),
        clock_out_at: null,
        notes: null,
      };

      setClockRecords((prev) => [newRecord, ...prev]);

      if (supabase) {
        const { error } = await supabase.from('schedule_clock_ins').insert([newRecord]);
        if (error) {
          console.warn('Supabase clock-in sync notice:', error.message);
        }
      }

      notify(`${selectedMember} clocked in (${nocSite})`);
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

    notify(`${activeClockRecord.member_name} clocked out`);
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

  const totalHoursInPeriod = useMemo(
    () =>
      shifts
        .filter((s) => visibleDateIsoSet.has(s.date))
        .reduce((sum, s) => sum + s.hours, 0),
    [shifts, visibleDateIsoSet]
  );

  const memberHoursInPeriod = (memberName: string) =>
    shifts
      .filter((s) => s.memberName === memberName && visibleDateIsoSet.has(s.date))
      .reduce((sum, s) => sum + s.hours, 0);

  const dayHoursTotal = (dateIso: string) =>
    shifts.filter((s) => s.date === dateIso).reduce((sum, s) => sum + s.hours, 0);

  const dayPeopleCount = (dateIso: string) =>
    shifts.filter((s) => s.date === dateIso).length;

  const periodLabel =
    viewMode === 'week'
      ? formatWeekRangeLabel(getMondayOfWeek(anchorDate))
      : anchorDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="w-full min-h-screen bg-[#15151a] text-slate-100 flex flex-col">
      {/* Clean Top Bar */}
      <header className="px-4 sm:px-6 py-3 bg-[#1e1e26] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-white border border-white/10 cursor-pointer"
          >
            ← Portal
          </button>
          <h1 className="text-sm sm:text-base font-bold m-0 text-white">
            TM NOC Schedule
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-md bg-[#15151a] p-0.5 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1 rounded border-none cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-indigo-500 text-white font-semibold'
                  : 'bg-transparent text-white/65 hover:text-white'
              }`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 rounded border-none cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-indigo-500 text-white font-semibold'
                  : 'bg-transparent text-white/65 hover:text-white'
              }`}
            >
              Month
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLocationsModal(true)}
            className="text-xs font-semibold px-3.5 py-1.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/35 cursor-pointer"
          >
            Clock-In Places ({clockRecords.length})
          </button>
        </div>
      </header>

      {/* Simple Clock-In Box */}
      <div className="px-4 sm:px-6 py-3 bg-[#191920] border-b border-white/10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="rounded-md bg-[#252530] border border-white/15 px-3 py-2 text-xs text-white outline-none"
            >
              {TEAM_MEMBERS.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={nocSite}
              onChange={(e) => setNocSite(e.target.value)}
              className="rounded-md bg-[#252530] border border-white/15 px-3 py-2 text-xs text-white outline-none"
            >
              {NOC_LOCATIONS.map((site) => (
                <option key={site} value={site}>
                  {site}
                </option>
              ))}
            </select>

            {activeClockRecord ? (
              <span className="text-xs text-emerald-300 font-medium px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/30">
                Active since {formatClockTime(activeClockRecord.clock_in_at)} ({activeClockRecord.work_location_mode})
              </span>
            ) : (
              <span className="text-xs text-white/50">Ready to clock in</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!activeClockRecord ? (
              <button
                type="button"
                disabled={isCapturingLoc}
                onClick={handleClockIn}
                className="text-xs font-semibold px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white border-none cursor-pointer transition"
              >
                {isCapturingLoc ? 'Getting Place...' : 'Clock In'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClockOut}
                className="text-xs font-semibold px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-500 text-white border-none cursor-pointer transition"
              >
                Clock Out
              </button>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="mx-4 sm:mx-6 mt-3 px-4 py-2 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-medium">
          {toast}
        </div>
      )}

      {/* Date Navigation & Search */}
      <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchorDate(new Date(2026, 11, 4))}
            className="text-xs font-medium px-3 py-1.5 rounded-md bg-[#23232c] hover:bg-[#2d2d39] text-white border border-white/10 cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => handleNavigatePeriod(-1)}
            className="text-xs px-2.5 py-1.5 rounded-md bg-[#23232c] hover:bg-[#2d2d39] text-white border border-white/10 cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => handleNavigatePeriod(1)}
            className="text-xs px-2.5 py-1.5 rounded-md bg-[#23232c] hover:bg-[#2d2d39] text-white border border-white/10 cursor-pointer"
          >
            →
          </button>
          <span className="text-xs sm:text-sm font-semibold text-white ml-1.5">
            {periodLabel}
          </span>
        </div>

        <input
          type="text"
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          placeholder="Search engineer..."
          className="rounded-md bg-[#202028] border border-white/10 px-3 py-1.5 text-xs text-white placeholder-white/40 outline-none w-44"
        />
      </div>

      {/* Schedule Table */}
      <div className="flex-1 overflow-x-auto px-4 sm:px-6 pb-8">
        <table className="w-full border-collapse text-xs min-w-[760px] rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-[#1e1e26] border-b border-white/10 text-left">
              <th className="w-[185px] py-2.5 px-3 font-medium text-white/65">
                {viewMode === 'week' ? `Week • ${totalHoursInPeriod} Hrs` : `Month • ${totalHoursInPeriod} Hrs`}
              </th>
              {visibleDates.map((d) => {
                const iso = toIsoDate(d);
                const isToday = iso === todayIso;
                return (
                  <th
                    key={iso}
                    className={`py-2 px-1.5 font-normal border-l border-white/10 ${
                      viewMode === 'month' ? 'min-w-[44px] text-center' : 'min-w-[115px]'
                    }`}
                  >
                    <div className={`text-sm font-bold ${isToday ? 'text-indigo-400' : 'text-white'}`}>
                      {d.getDate()}
                    </div>
                    <div className="text-[11px] text-white/55">
                      {d.toLocaleString('en-US', { weekday: 'short' })}
                    </div>
                    {viewMode === 'week' && (
                      <div className="text-[10px] text-white/45 mt-0.5">
                        {dayPeopleCount(iso)} staff • {dayHoursTotal(iso)}h
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {filteredMembers.map((member) => {
              const memberHrs = memberHoursInPeriod(member.name);
              return (
                <tr key={member.name} className="border-b border-white/10 hover:bg-white/[0.02]">
                  <td className="py-2.5 px-3">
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
                        <div className="text-[11px] text-white/50">{memberHrs} Hrs</div>
                      </div>
                    </div>
                  </td>

                  {visibleDates.map((d) => {
                    const iso = toIsoDate(d);
                    const shift = findShiftForCell(member.name, iso);
                    const clk = findClockForCell(member.name, iso);
                    const style = shift ? getShiftStyle(shift.shiftType) : null;

                    return (
                      <td
                        key={iso}
                        onClick={() => {
                          if (clk) setShowLocationsModal(true);
                        }}
                        className={`p-1.5 border-l border-white/10 align-top ${
                          clk ? 'cursor-pointer' : ''
                        }`}
                      >
                        {shift && style && (
                          <div
                            className="rounded px-2 py-1 text-[11px]"
                            style={{
                              backgroundColor: style.bg,
                              border: `1px solid ${style.border}`,
                              color: style.text,
                            }}
                          >
                            <div className="font-medium truncate">
                              {viewMode === 'month' ? shift.shiftType[0] : shift.shiftType}
                            </div>
                            {clk && viewMode === 'week' && (
                              <div className="mt-1 text-[10px] text-emerald-300 truncate">
                                {formatClockTime(clk.clock_in_at)} • {clk.work_location_mode}
                              </div>
                            )}
                          </div>
                        )}
                        {!shift && clk && (
                          <div className="rounded px-2 py-1 text-[10px] bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 truncate">
                            {formatClockTime(clk.clock_in_at)} • {clk.work_location_mode}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Simple Clock-In Places Modal */}
      {showLocationsModal && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
          onClick={() => setShowLocationsModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-xl bg-[#1b1b23] border border-white/15 p-5 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
              <h2 className="text-base font-bold m-0">Where Engineers Clocked In</h2>
              <button
                type="button"
                onClick={() => setShowLocationsModal(false)}
                className="text-xs px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-white border-none cursor-pointer"
              >
                Close
              </button>
            </div>

            {clockRecords.length === 0 ? (
              <p className="text-xs text-white/60 py-6 text-center m-0">
                No clock-ins recorded yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {clockRecords.map((rec) => {
                  const hasCoords =
                    typeof rec.latitude === 'number' && typeof rec.longitude === 'number';
                  const mapsUrl = hasCoords
                    ? `https://www.google.com/maps?q=${rec.latitude},${rec.longitude}`
                    : null;

                  return (
                    <div
                      key={rec.id}
                      className="rounded-lg bg-white/[0.04] border border-white/10 p-3.5 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-sm text-white">
                          {rec.member_name}{' '}
                          <span className="ml-2 text-xs font-normal px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                            {rec.work_location_mode}
                          </span>
                        </div>
                        <div className="text-white/80">
                          Place: {rec.location_label || rec.work_location_mode}
                        </div>
                        <div className="text-white/60">
                          In: {formatClockDateTime(rec.clock_in_at)}
                          {rec.clock_out_at ? ` • Out: ${formatClockTime(rec.clock_out_at)}` : ''}
                        </div>
                      </div>

                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 no-underline"
                        >
                          Map ↗
                        </a>
                      )}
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