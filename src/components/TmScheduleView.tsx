import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import {
  captureCurrentLocation,
  formatClockTime,
  formatClockDateTime,
} from '../utils/clockInLocation';

interface TmScheduleViewProps {
  onBack: () => void;
  userName?: string;
  userEmail?: string;
}

type ShiftType = 'Morning Shift' | 'Afternoon Shift' | 'Office Hours';
type ViewMode = 'week' | 'month';

interface ShiftEntry {
  id: string;
  memberName: string;
  date: string;
  shiftType: ShiftType;
  hours: number;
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
  initials: string;
  avatarBg: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  { name: 'Rajeev Kumar', initials: 'RK', avatarBg: '#475569' },
  { name: 'Nina Kirana Isa', initials: 'NI', avatarBg: '#0d9488' },
  { name: 'Harveet Singh', initials: 'H', avatarBg: '#6d28d9' },
  { name: 'Hargobind Singh', initials: 'H', avatarBg: '#15803d' },
  { name: 'Danial Fikri Shah', initials: 'D', avatarBg: '#0284c7' },
  { name: 'Mohamed Fayiz', initials: 'MM', avatarBg: '#4f46e5' },
  { name: 'Dharveen Durai', initials: 'DD', avatarBg: '#2563eb' },
  { name: 'Ivan Ong Ben', initials: 'I', avatarBg: '#0369a1' },
  { name: 'Adrian David', initials: 'AR', avatarBg: '#4338ca' },
  { name: 'Naveen Kumar', initials: 'NS', avatarBg: '#b45309' },
  { name: 'Kew Kai Wen', initials: 'KW', avatarBg: '#be185d' },
];

const NOC_LOCATIONS = ['Klang Valley', 'Malacca', 'Kuching', 'WFH / Remote'];
const CLOCK_STORAGE_KEY = 'tm_noc_schedule_clock_ins_v1';

function resolveAccountDisplayName(userName?: string, userEmail?: string): string {
  const cleanedName = userName?.trim();
  if (cleanedName && !cleanedName.includes('@')) return cleanedName;

  if (userEmail?.trim()) {
    const localPart = userEmail.split('@')[0] || 'NOC Engineer';
    return localPart
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  return 'NOC Engineer';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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
  const dates = [
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
  ];
  const entries: ShiftEntry[] = [];

  for (const d of dates) {
    const dow = new Date(`${d}T00:00:00`).getDay();
    const isWeekend = dow === 0 || dow === 6;

    if (!isWeekend) {
      entries.push({
        id: `sh-hargobind-${d}`,
        memberName: 'Hargobind Singh',
        date: d,
        shiftType: d === '2026-11-30' ? 'Afternoon Shift' : 'Morning Shift',
        hours: 8.5,
      });
      entries.push({
        id: `sh-danial-${d}`,
        memberName: 'Danial Fikri Shah',
        date: d,
        shiftType: d === '2026-11-30' ? 'Morning Shift' : 'Afternoon Shift',
        hours: 8.5,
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
  userName,
  userEmail,
}: TmScheduleViewProps) {
  const accountName = useMemo(
    () => resolveAccountDisplayName(userName, userEmail),
    [userName, userEmail]
  );

  const membersList = useMemo(() => {
    const exists = TEAM_MEMBERS.some(
      (m) => m.name.toLowerCase() === accountName.toLowerCase()
    );
    if (exists) return TEAM_MEMBERS;
    return [
      {
        name: accountName,
        initials: getInitials(accountName),
        avatarBg: '#0ea5e9',
      },
      ...TEAM_MEMBERS,
    ];
  }, [accountName]);

  const [shifts] = useState<ShiftEntry[]>(() => buildInitialShifts());
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [anchorDate, setAnchorDate] = useState<Date>(new Date(2026, 11, 4));
  const [nocSite, setNocSite] = useState<string>('Klang Valley');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [showPlacesModal, setShowPlacesModal] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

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

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const todayIso = toIsoDate(new Date());

  const activeRecord = useMemo(
    () =>
      clockRecords.find(
        (r) =>
          r.member_name.toLowerCase() === accountName.toLowerCase() && !r.clock_out_at
      ) || null,
    [clockRecords, accountName]
  );

  const handleClockIn = async () => {
    if (isBusy) return;
    setIsBusy(true);

    try {
      const loc = await captureCurrentLocation(nocSite);
      const shiftToday =
        shifts.find(
          (s) =>
            s.memberName.toLowerCase() === accountName.toLowerCase() &&
            s.date === todayIso
        )?.shiftType || 'Office Hours';

      const record: ClockInRecord = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `clk-${Date.now()}`,
        member_name: accountName,
        schedule_date: todayIso,
        shift_label: shiftToday,
        work_location_mode: nocSite,
        location_label: loc.locationLabel,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy_meters: loc.accuracyMeters,
        clock_in_at: new Date().toISOString(),
        clock_out_at: null,
        notes: null,
      };

      setClockRecords((prev) => [record, ...prev]);

      if (supabase) {
        await supabase.from('schedule_clock_ins').insert([record]);
      }

      flash(`Clocked in as ${accountName} (${nocSite})`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleClockOut = async () => {
    if (!activeRecord || isBusy) return;
    setIsBusy(true);

    try {
      const outIso = new Date().toISOString();
      setClockRecords((prev) =>
        prev.map((r) => (r.id === activeRecord.id ? { ...r, clock_out_at: outIso } : r))
      );

      if (supabase) {
        await supabase
          .from('schedule_clock_ins')
          .update({ clock_out_at: outIso })
          .eq('id', activeRecord.id);
      }

      flash(`Clocked out ${accountName}`);
    } finally {
      setIsBusy(false);
    }
  };

  const visibleDates = useMemo(() => {
    if (viewMode === 'week') {
      const monday = getMondayOfWeek(anchorDate);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return d;
      });
    }
    const y = anchorDate.getFullYear();
    const m = anchorDate.getMonth();
    const days = new Date(y, m + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) => new Date(y, m, i + 1));
  }, [viewMode, anchorDate]);

  const visibleDateSet = useMemo(
    () => new Set(visibleDates.map((d) => toIsoDate(d))),
    [visibleDates]
  );

  const totalHours = useMemo(
    () =>
      shifts
        .filter((s) => visibleDateSet.has(s.date))
        .reduce((sum, s) => sum + s.hours, 0),
    [shifts, visibleDateSet]
  );

  const memberHours = (name: string) =>
    shifts
      .filter((s) => s.memberName === name && visibleDateSet.has(s.date))
      .reduce((sum, s) => sum + s.hours, 0);

  const findShift = (name: string, iso: string) =>
    shifts.find((s) => s.memberName === name && s.date === iso);

  const findClock = (name: string, iso: string) =>
    clockRecords.find(
      (r) => r.member_name.toLowerCase() === name.toLowerCase() && r.schedule_date === iso
    );

  const stepPeriod = (dir: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'week') next.setDate(prev.getDate() + dir * 7);
      else next.setMonth(prev.getMonth() + dir);
      return next;
    });
  };

  const periodTitle =
    viewMode === 'week'
      ? formatWeekRangeLabel(getMondayOfWeek(anchorDate))
      : anchorDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="w-full min-h-screen bg-[#141419] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-3 bg-[#1d1d24] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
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
          <div className="flex rounded-md bg-[#141419] p-0.5 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1 rounded border-none cursor-pointer ${
                viewMode === 'week' ? 'bg-indigo-500 text-white font-semibold' : 'bg-transparent text-white/65'
              }`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 rounded border-none cursor-pointer ${
                viewMode === 'month' ? 'bg-indigo-500 text-white font-semibold' : 'bg-transparent text-white/65'
              }`}
            >
              Month
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowPlacesModal(true)}
            className="text-xs font-semibold px-3 py-1.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/35 cursor-pointer"
          >
            Where Clocked In ({clockRecords.length})
          </button>
        </div>
      </header>

      {/* Simple User Clock-In Bar */}
      <div className="px-4 sm:px-6 py-3 bg-[#18181f] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="text-white/60">Account:</span>
          <span className="font-semibold text-white">{accountName}</span>

          <select
            value={nocSite}
            onChange={(e) => setNocSite(e.target.value)}
            className="rounded-md bg-[#252530] border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
          >
            {NOC_LOCATIONS.map((site) => (
              <option key={site} value={site}>
                {site}
              </option>
            ))}
          </select>

          {activeRecord && (
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-medium">
              Clocked in {formatClockTime(activeRecord.clock_in_at)} • {activeRecord.work_location_mode}
            </span>
          )}
        </div>

        <div>
          {!activeRecord ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleClockIn}
              className="text-xs font-semibold px-4 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white border-none cursor-pointer"
            >
              {isBusy ? 'Checking Location...' : 'Clock In'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleClockOut}
              className="text-xs font-semibold px-4 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-white border-none cursor-pointer"
            >
              Clock Out
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="mx-4 sm:mx-6 mt-3 px-4 py-2 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs">
          {statusMsg}
        </div>
      )}

      {/* Date Bar */}
      <div className="px-4 sm:px-6 py-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAnchorDate(new Date(2026, 11, 4))}
          className="text-xs px-3 py-1.5 rounded-md bg-[#22222b] hover:bg-[#2c2c38] text-white border border-white/10 cursor-pointer"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => stepPeriod(-1)}
          className="text-xs px-2.5 py-1.5 rounded-md bg-[#22222b] hover:bg-[#2c2c38] text-white border border-white/10 cursor-pointer"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => stepPeriod(1)}
          className="text-xs px-2.5 py-1.5 rounded-md bg-[#22222b] hover:bg-[#2c2c38] text-white border border-white/10 cursor-pointer"
        >
          →
        </button>
        <span className="text-xs sm:text-sm font-semibold text-white ml-1">
          {periodTitle}
        </span>
      </div>

      {/* Schedule Grid */}
      <div className="flex-1 overflow-x-auto px-4 sm:px-6 pb-8">
        <table className="w-full border-collapse text-xs min-w-[740px] rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-[#1d1d24] border-b border-white/10 text-left">
              <th className="w-[180px] py-2.5 px-3 font-medium text-white/65">
                Total: {totalHours} Hrs
              </th>
              {visibleDates.map((d) => {
                const iso = toIsoDate(d);
                return (
                  <th
                    key={iso}
                    className={`py-2 px-1.5 font-normal border-l border-white/10 ${
                      viewMode === 'month' ? 'min-w-[42px] text-center' : 'min-w-[110px]'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{d.getDate()}</div>
                    <div className="text-[11px] text-white/55">
                      {d.toLocaleString('en-US', { weekday: 'short' })}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {membersList.map((member) => (
              <tr key={member.name} className="border-b border-white/10">
                <td className="py-2 px-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                      style={{ backgroundColor: member.avatarBg }}
                    >
                      {member.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-white/50">
                        {memberHours(member.name)} Hrs
                      </div>
                    </div>
                  </div>
                </td>

                {visibleDates.map((d) => {
                  const iso = toIsoDate(d);
                  const shift = findShift(member.name, iso);
                  const clk = findClock(member.name, iso);
                  const style = shift ? getShiftStyle(shift.shiftType) : null;

                  return (
                    <td
                      key={iso}
                      onClick={() => clk && setShowPlacesModal(true)}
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
                          <div className="truncate">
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
            ))}
          </tbody>
        </table>
      </div>

      {/* Where Clocked In Modal */}
      {showPlacesModal && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4"
          onClick={() => setShowPlacesModal(false)}
        >
          <div
            className="w-full max-w-xl max-h-[80vh] overflow-y-auto rounded-xl bg-[#1b1b23] border border-white/15 p-5 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <h2 className="text-base font-bold m-0">Clock-In Places</h2>
              <button
                type="button"
                onClick={() => setShowPlacesModal(false)}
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
                  return (
                    <div
                      key={rec.id}
                      className="rounded-lg bg-white/[0.04] border border-white/10 p-3 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-sm text-white">
                          {rec.member_name}{' '}
                          <span className="ml-2 text-xs font-normal px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                            {rec.work_location_mode}
                          </span>
                        </div>
                        <div className="text-white/80">
                          {rec.location_label || rec.work_location_mode}
                        </div>
                        <div className="text-white/60">
                          In: {formatClockDateTime(rec.clock_in_at)}
                          {rec.clock_out_at ? ` • Out: ${formatClockTime(rec.clock_out_at)}` : ''}
                        </div>
                      </div>

                      {hasCoords && (
                        <a
                          href={`https://www.google.com/maps?q=${rec.latitude},${rec.longitude}`}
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