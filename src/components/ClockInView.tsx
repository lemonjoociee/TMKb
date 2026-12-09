import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import {
  captureCurrentLocation,
  formatClockTime,
  formatClockDateTime,
} from '../utils/clockInLocation';

interface ClockInViewProps {
  onBack: () => void;
  userName?: string;
  userEmail?: string;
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

const NOC_LOCATIONS = ['Klang Valley', 'Malacca', 'Kuching', 'WFH / Remote'];
const SHIFT_OPTIONS = ['Morning Shift', 'Afternoon Shift', 'Office Hours'];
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

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sortByNewestClockIn(records: ClockInRecord[]): ClockInRecord[] {
  return [...records].sort(
    (a, b) => new Date(b.clock_in_at).getTime() - new Date(a.clock_in_at).getTime()
  );
}

function getRecordIsoDate(rec: ClockInRecord): string {
  if (rec.schedule_date && /^\d{4}-\d{2}-\d{2}$/.test(rec.schedule_date.trim())) {
    return rec.schedule_date.trim();
  }
  const dt = new Date(rec.clock_in_at);
  if (!Number.isNaN(dt.getTime())) {
    return toIsoDate(dt);
  }
  return '';
}

function formatCompactPlace(rec: ClockInRecord): string {
  const raw = (rec.location_label || rec.work_location_mode || '').trim();
  if (!raw) return '—';
  if (raw.toLowerCase().includes('location permission denied')) {
    return `${rec.work_location_mode} (No GPS)`;
  }
  // Keep primary place + coordinates compact
  const coordMatch = raw.match(/\((-?\d+\.\d+,\s*-?\d+\.\d+)\)/);
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length > 2) {
    const shortPlace = `${parts[0]}, ${parts[1]}`;
    return coordMatch ? `${shortPlace} (${coordMatch[1]})` : shortPlace;
  }
  return raw;
}

export default function ClockInView({
  onBack,
  userName,
  userEmail,
}: ClockInViewProps) {
  const accountName = useMemo(
    () => resolveAccountDisplayName(userName, userEmail),
    [userName, userEmail]
  );

  const [nocSite, setNocSite] = useState<string>('Klang Valley');
  const [shiftLabel, setShiftLabel] = useState<string>('Office Hours');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Search / Filter states
  const [searchPerson, setSearchPerson] = useState<string>('');
  const [searchDate, setSearchDate] = useState<string>('');
  const [searchShift, setSearchShift] = useState<string>('ALL');
  const [searchLocation, setSearchLocation] = useState<string>('ALL');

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
      localStorage.setItem(CLOCK_STORAGE_KEY, JSON.stringify(clockRecords));
    } catch {
      // ignore storage error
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
        return sortByNewestClockIn(Array.from(map.values()));
      });
    })();

    return () => {
      active = false;
    };
  }, []);

  // Subscribe to live changes across web & mobile via Supabase Realtime
  useEffect(() => {
    if (!supabase) return;

    const channel = supabase
      .channel('realtime-schedule-clock-ins')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'schedule_clock_ins' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newRec = payload.new as ClockInRecord;
            if (!newRec?.id) return;
            setClockRecords((prev) => {
              if (prev.some((r) => r.id === newRec.id)) {
                return sortByNewestClockIn(
                  prev.map((r) => (r.id === newRec.id ? newRec : r))
                );
              }
              return sortByNewestClockIn([newRec, ...prev]);
            });
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as ClockInRecord;
            if (!updated?.id) return;
            setClockRecords((prev) =>
              sortByNewestClockIn(
                prev.map((r) => (r.id === updated.id ? updated : r))
              )
            );
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (!deletedId) return;
            setClockRecords((prev) => prev.filter((r) => r.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const activeRecord = useMemo(
    () =>
      clockRecords.find(
        (r) =>
          r.member_name.toLowerCase() === accountName.toLowerCase() && !r.clock_out_at
      ) || null,
    [clockRecords, accountName]
  );

  const shiftOptions = useMemo(() => {
    const set = new Set<string>(SHIFT_OPTIONS);
    for (const r of clockRecords) {
      if (r.shift_label?.trim()) set.add(r.shift_label.trim());
    }
    return Array.from(set);
  }, [clockRecords]);

  const locationOptions = useMemo(() => {
    const set = new Set<string>(NOC_LOCATIONS);
    for (const r of clockRecords) {
      if (r.work_location_mode?.trim()) set.add(r.work_location_mode.trim());
    }
    return Array.from(set);
  }, [clockRecords]);

  const filteredRecords = useMemo(() => {
    const personQ = searchPerson.trim().toLowerCase();
    const dateQ = searchDate.trim();
    const shiftQ = searchShift.trim().toLowerCase();
    const locQ = searchLocation.trim().toLowerCase();

    return clockRecords.filter((rec) => {
      if (personQ) {
        const nameMatch = (rec.member_name || '').toLowerCase().includes(personQ);
        const placeMatch = (rec.location_label || '').toLowerCase().includes(personQ);
        if (!nameMatch && !placeMatch) return false;
      }

      if (dateQ) {
        const recDate = getRecordIsoDate(rec);
        const formattedDate = formatClockDateTime(rec.clock_in_at).toLowerCase();
        if (recDate !== dateQ && !formattedDate.includes(dateQ.toLowerCase())) {
          return false;
        }
      }

      if (shiftQ && shiftQ !== 'all') {
        if ((rec.shift_label || '').trim().toLowerCase() !== shiftQ) {
          return false;
        }
      }

      if (locQ && locQ !== 'all') {
        const modeMatch = (rec.work_location_mode || '').trim().toLowerCase() === locQ;
        const labelMatch = (rec.location_label || '').toLowerCase().includes(locQ);
        if (!modeMatch && !labelMatch) return false;
      }

      return true;
    });
  }, [clockRecords, searchPerson, searchDate, searchShift, searchLocation]);

  const hasActiveFilters =
    Boolean(searchPerson.trim()) ||
    Boolean(searchDate.trim()) ||
    searchShift !== 'ALL' ||
    searchLocation !== 'ALL';

  const clearFilters = () => {
    setSearchPerson('');
    setSearchDate('');
    setSearchShift('ALL');
    setSearchLocation('ALL');
  };

  const handleClockIn = async () => {
    if (isBusy) return;
    setIsBusy(true);

    try {
      const loc = await captureCurrentLocation(nocSite);
      const record: ClockInRecord = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `clk-${Date.now()}`,
        member_name: accountName,
        schedule_date: toIsoDate(new Date()),
        shift_label: shiftLabel,
        work_location_mode: nocSite,
        location_label: loc.locationLabel,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy_meters: loc.accuracyMeters,
        clock_in_at: new Date().toISOString(),
        clock_out_at: null,
        notes: null,
      };

      setClockRecords((prev) => sortByNewestClockIn([record, ...prev]));

      if (supabase) {
        await supabase.from('schedule_clock_ins').insert([record]);
      }

      flash(`Clocked in ${accountName} (${nocSite})`);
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

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-6 sm:py-8 text-white relative z-10">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.06em] m-0">
              <span className="text-[#00B2FF]">NOC</span> Clock In
            </h1>
            <p className="text-xs sm:text-sm text-white/65 mt-1 mb-0">
              Clock in for your account and view where engineers clocked in.
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="text-xs sm:text-sm font-semibold px-4 py-2 rounded-md text-white cursor-pointer backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.78)',
              border: '1px solid rgba(255, 94, 0, 0.35)',
            }}
          >
            ← Back to Portal
          </button>
        </div>

        {/* User Clock-In Card */}
        <div
          className="rounded-xl p-4 sm:p-5 mb-5 backdrop-blur-md"
          style={{
            background: 'rgba(12, 14, 18, 0.78)',
            border: '1px solid rgba(0, 178, 255, 0.3)',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3.5 border-b border-white/10">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-white/50">
                Logged-In Account
              </div>
              <div className="text-base sm:text-lg font-bold text-white">{accountName}</div>
            </div>

            {activeRecord ? (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                Clocked In • {formatClockTime(activeRecord.clock_in_at)} ({activeRecord.work_location_mode})
              </span>
            ) : (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/60">
                Not Clocked In
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#00B2FF] mb-1">
                NOC Location
              </label>
              <select
                value={nocSite}
                onChange={(e) => setNocSite(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-[#00B2FF]"
              >
                {NOC_LOCATIONS.map((site) => (
                  <option key={site} value={site} className="bg-[#0e1015] text-white">
                    {site}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#00B2FF] mb-1">
                Shift
              </label>
              <select
                value={shiftLabel}
                onChange={(e) => setShiftLabel(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-[#00B2FF]"
              >
                {SHIFT_OPTIONS.map((sh) => (
                  <option key={sh} value={sh} className="bg-[#0e1015] text-white">
                    {sh}
                  </option>
                ))}
              </select>
            </div>

            <div>
              {!activeRecord ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleClockIn}
                  className="w-full font-display text-xs font-bold uppercase tracking-wider py-2.5 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white border-none cursor-pointer transition"
                >
                  {isBusy ? 'Detecting Place...' : 'Clock In'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleClockOut}
                  className="w-full font-display text-xs font-bold uppercase tracking-wider py-2.5 px-4 rounded-md bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-white border-none cursor-pointer transition"
                >
                  {isBusy ? 'Updating...' : 'Clock Out'}
                </button>
              )}
            </div>
          </div>

          {statusMsg && (
            <div className="mt-3 px-3.5 py-2 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-medium">
              ✓ {statusMsg}
            </div>
          )}
        </div>

        {/* Compact Where Clocked In Section */}
        <div
          className="rounded-xl p-4 sm:p-5 backdrop-blur-md"
          style={{
            background: 'rgba(12, 14, 18, 0.78)',
            border: '1px solid rgba(255, 94, 0, 0.25)',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white m-0">
              Where Clocked In (
              {hasActiveFilters
                ? `${filteredRecords.length}/${clockRecords.length}`
                : clockRecords.length}
              )
            </h2>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[11px] font-semibold px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-white/85 border border-white/15 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Compact Search Row: Person, Date, Shift, Location */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-3.5">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/55 mb-1">
                Person
              </label>
              <input
                type="text"
                value={searchPerson}
                onChange={(e) => setSearchPerson(e.target.value)}
                placeholder="Name or place..."
                className="w-full rounded-md border border-white/15 bg-black/55 px-2.5 py-1.5 text-xs text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/55 mb-1">
                Date
              </label>
              <input
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/55 mb-1">
                Shift
              </label>
              <select
                value={searchShift}
                onChange={(e) => setSearchShift(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#00B2FF]"
              >
                <option value="ALL" className="bg-[#0e1015] text-white">
                  All Shifts
                </option>
                {shiftOptions.map((sh) => (
                  <option key={sh} value={sh} className="bg-[#0e1015] text-white">
                    {sh}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/55 mb-1">
                Location
              </label>
              <select
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#00B2FF]"
              >
                <option value="ALL" className="bg-[#0e1015] text-white">
                  All Locations
                </option>
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc} className="bg-[#0e1015] text-white">
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <p className="text-xs text-white/60 py-5 text-center m-0">
              {clockRecords.length === 0
                ? 'No clock-in records yet.'
                : 'No matching clock-in records.'}
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredRecords.map((rec) => {
                const hasCoords =
                  typeof rec.latitude === 'number' && typeof rec.longitude === 'number';
                const compactPlace = formatCompactPlace(rec);

                return (
                  <div
                    key={rec.id}
                    className="rounded-md bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs transition"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-xs sm:text-sm truncate">
                          {rec.member_name}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 shrink-0">
                          {rec.work_location_mode}
                        </span>
                        <span className="text-[11px] text-white/55 shrink-0">
                          {rec.shift_label}
                        </span>
                      </div>

                      <div
                        className="text-[11px] text-white/75 truncate"
                        title={rec.location_label || rec.work_location_mode}
                      >
                        <span className="text-white/50">Place:</span> {compactPlace}
                      </div>

                      <div className="text-[11px] text-white/55">
                        <span>In: {formatClockDateTime(rec.clock_in_at)}</span>
                        {rec.clock_out_at && (
                          <span className="ml-2.5">
                            Out: {formatClockTime(rec.clock_out_at)}
                          </span>
                        )}
                      </div>
                    </div>

                    {hasCoords && (
                      <a
                        href={`https://www.google.com/maps?q=${rec.latitude},${rec.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 no-underline hover:bg-emerald-500/25 shrink-0"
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
    </div>
  );
}