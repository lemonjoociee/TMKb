import React, { useState, useMemo } from 'react';

interface EscalationMatrixProps {
  onBack: () => void;
}

interface EscalationRow {
  id: number;
  app: string;
  issue: string;
  esc1: string;
  esc2: string;
  remarks: string;
}

const ESCALATION_DATA: EscalationRow[] = [
  { id: 1, app: 'SES', issue: 'Reset password / Unlocked ID / User Admin', esc1: 'Helpdesk', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'IR Incident Report / CR Submission', esc1: 'Helpdesk (Subash)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'Furniture, Workstation, Maintenance, Lockers', esc1: 'Facilities (Don)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'TV movement & Carpet', esc1: 'Facilities (Don)', esc2: '-', remarks: 'Connection TV - NOC' },
  { id: 1, app: 'SES', issue: 'Access Pass & Cyberjaya Facility', esc1: 'Facilities (Khairul)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'Leaking & Electrical issues', esc1: 'Facilities (Faiz)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'Aircond issues', esc1: 'Facilities (Vinesh)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'Leave balance, Agent leave, SES Access', esc1: 'CRM (Syahril/Thiana)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'Ticket creation & Approval issues', esc1: 'CRM (Syahril/Thiana)', esc2: '-', remarks: '-' },
  { id: 1, app: 'SES', issue: 'Laptop, Headset, Monitor & Lenovo Hardware', esc1: 'ICTO (Nivash/Asaboro)', esc2: '-', remarks: '-' },
  { id: 2, app: 'SLC Course', issue: 'Page stuck / Unable to click next page / General SLC', esc1: 'CRM (Sree)', esc2: '-', remarks: '-' },
  { id: 3, app: 'VPN', issue: 'ID Creation, Deactivation, DUO, License, Connection', esc1: 'ICTS (Deegayu)', esc2: 'ICTS (Khalid)', remarks: '-' },
  { id: 4, app: 'Zimbra / Email', issue: 'ID Creation, Reset, Forwarding, Microsoft License', esc1: 'Helpdesk', esc2: '-', remarks: '-' },
  { id: 4, app: 'Zimbra / Email', issue: 'Email not sending / receiving', esc1: 'Helpdesk', esc2: 'ICTA', remarks: 'Check internet connection first' },
  { id: 4, app: 'Zimbra / Email', issue: 'Storage email full', esc1: 'Helpdesk', esc2: '-', remarks: 'Advise user to clear unused email for archiving' },
  { id: 5, app: 'Entra / Nubitel', issue: 'ID Creation & Deactivation', esc1: 'Helpdesk (Fatin/Ain)', esc2: '-', remarks: '-' },
  { id: 5, app: 'Calabrio', issue: 'Reset password / Assign license / Campaigns', esc1: 'Helpdesk (Fatin/Ain)', esc2: 'NOC TM', remarks: 'If still cannot login, ask NOC TM to check from their end' }
];

export default function EscalationMatrix({ onBack }: EscalationMatrixProps) {
  const [selectedApp, setSelectedApp] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const apps = useMemo(() => {
    const unique = Array.from(new Set(ESCALATION_DATA.map((item) => item.app)));
    return ['ALL', ...unique];
  }, []);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return ESCALATION_DATA.filter((row) => {
      const matchesApp = selectedApp === 'ALL' || row.app === selectedApp;
      if (!matchesApp) return false;
      if (!query) return true;

      return (
        row.app.toLowerCase().includes(query) ||
        row.issue.toLowerCase().includes(query) ||
        row.esc1.toLowerCase().includes(query) ||
        row.esc2.toLowerCase().includes(query) ||
        row.remarks.toLowerCase().includes(query)
      );
    });
  }, [selectedApp, searchTerm]);

  const handleCopy = (key: string, value: string) => {
    if (value === '-') return;
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1300);
  };

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      <div className="max-w-[1120px] mx-auto">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.08em] m-0">
              <span className="text-[#00B2FF]">Escalation</span> Matrix
            </h1>
            <p className="text-sm text-white/70 mt-1.5 mb-0">
              Quick-reference contact routing for application and facility requests.
            </p>
          </div>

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

        {/* Filter Tabs, View Toggle & Search */}
        <div
          className="rounded-xl p-4 sm:p-5 mb-6 backdrop-blur-md flex flex-col gap-4"
          style={{
            background: 'rgba(12, 14, 18, 0.76)',
            border: '1px solid rgba(255, 94, 0, 0.25)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)'
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* App Filter Pills */}
            <div className="flex gap-2 flex-wrap">
              {apps.map((app) => {
                const isActive = selectedApp === app;
                return (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setSelectedApp(app)}
                    className={`font-display text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-md transition cursor-pointer ${
                      isActive ? 'electric-btn-primary text-white' : 'text-white/80 hover:text-white'
                    }`}
                    style={
                      isActive
                        ? undefined
                        : {
                            background: 'rgba(255, 255, 255, 0.04)',
                            border: '1px solid rgba(255, 94, 0, 0.25)'
                          }
                    }
                  >
                    {app}
                  </button>
                );
              })}
            </div>

            {/* View Switcher */}
            <div
              className="inline-flex rounded-md p-1"
              style={{
                background: 'rgba(0, 0, 0, 0.45)',
                border: '1px solid rgba(0, 178, 255, 0.3)'
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className="font-display text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded transition cursor-pointer"
                style={{
                  background: viewMode === 'table' ? 'linear-gradient(45deg, #FF5E00, #00B2FF)' : 'transparent',
                  color: viewMode === 'table' ? '#ffffff' : 'rgba(255, 255, 255, 0.65)'
                }}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className="font-display text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded transition cursor-pointer"
                style={{
                  background: viewMode === 'cards' ? 'linear-gradient(45deg, #FF5E00, #00B2FF)' : 'transparent',
                  color: viewMode === 'cards' ? '#ffffff' : 'rgba(255, 255, 255, 0.65)'
                }}
              >
                Cards
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative flex items-center">
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Filter by issue, team, or keywords..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/50 pl-4 pr-20 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="font-display absolute right-2.5 px-3 py-1 rounded text-[11px] font-bold uppercase tracking-wider text-white/80 hover:text-white cursor-pointer"
                style={{
                  background: 'rgba(255, 94, 0, 0.16)',
                  border: '1px solid rgba(255, 94, 0, 0.4)'
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {filteredData.length === 0 ? (
          <div
            className="rounded-xl p-10 text-center text-white/70 backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.76)',
              border: '1px solid rgba(255, 94, 0, 0.25)'
            }}
          >
            No matching escalation items found.
          </div>
        ) : viewMode === 'table' ? (
          <div
            className="rounded-xl overflow-x-auto backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.78)',
              border: '1px solid rgba(255, 94, 0, 0.25)',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)'
            }}
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  className="font-display text-[11px] uppercase tracking-[0.14em] text-[#00B2FF] border-b border-white/10"
                  style={{ background: 'rgba(255, 255, 255, 0.03)' }}
                >
                  <th className="py-3.5 px-4">App / System</th>
                  <th className="py-3.5 px-4">Issue / Request</th>
                  <th className="py-3.5 px-4">Escalate To</th>
                  <th className="py-3.5 px-4">2nd Escalation</th>
                  <th className="py-3.5 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((row, index) => {
                  const esc1Key = `${row.id}-${index}-1`;
                  const esc2Key = `${row.id}-${index}-2`;

                  return (
                    <tr
                      key={`${row.id}-${index}`}
                      className={index === filteredData.length - 1 ? '' : 'border-b border-white/10'}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="font-display inline-block px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider text-[#00B2FF]"
                          style={{
                            background: 'rgba(0, 178, 255, 0.1)',
                            border: '1px solid rgba(0, 178, 255, 0.35)'
                          }}
                        >
                          {row.app}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-white font-medium">{row.issue}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopy(esc1Key, row.esc1)}
                          title="Click to copy"
                          className="px-2.5 py-1 rounded text-xs font-semibold text-[#00B2FF] transition cursor-pointer"
                          style={{
                            background: 'rgba(0, 178, 255, 0.08)',
                            border: '1px solid rgba(0, 178, 255, 0.3)'
                          }}
                        >
                          {copiedKey === esc1Key ? '✓ Copied' : row.esc1}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {row.esc2 !== '-' ? (
                          <button
                            type="button"
                            onClick={() => handleCopy(esc2Key, row.esc2)}
                            title="Click to copy"
                            className="px-2.5 py-1 rounded text-xs font-semibold text-[#FF5E00] transition cursor-pointer"
                            style={{
                              background: 'rgba(255, 94, 0, 0.12)',
                              border: '1px solid rgba(255, 94, 0, 0.38)'
                            }}
                          >
                            {copiedKey === esc2Key ? '✓ Copied' : row.esc2}
                          </button>
                        ) : (
                          <span className="text-white/35">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-white/80 text-xs sm:text-sm">
                        {row.remarks !== '-' ? `💡 ${row.remarks}` : <span className="text-white/35">-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredData.map((row, index) => {
              const esc1Key = `${row.id}-${index}-card`;
              return (
                <div
                  key={`${row.id}-${index}`}
                  className="rounded-xl p-5 backdrop-blur-md flex flex-col gap-3"
                  style={{
                    background: 'rgba(12, 14, 18, 0.76)',
                    border: '1px solid rgba(255, 94, 0, 0.25)',
                    boxShadow: '0 12px 28px rgba(0, 0, 0, 0.5)'
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-[#00B2FF]">
                      {row.app}
                    </span>
                    <span
                      className="font-display text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded text-[#FF5E00]"
                      style={{
                        background: 'rgba(255, 94, 0, 0.14)',
                        border: '1px solid rgba(255, 94, 0, 0.35)'
                      }}
                    >
                      Tier 1
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white leading-snug m-0">{row.issue}</h3>

                  <div className="border-t border-white/10 pt-3 flex flex-col gap-2 text-xs sm:text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-white/60">Escalate To:</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(esc1Key, row.esc1)}
                        className="bg-transparent border-none text-[#00B2FF] font-semibold cursor-pointer p-0"
                      >
                        {copiedKey === esc1Key ? '✓ Copied' : row.esc1}
                      </button>
                    </div>

                    {row.esc2 !== '-' && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white/60">2nd Escalation:</span>
                        <span className="text-[#FF5E00] font-semibold">{row.esc2}</span>
                      </div>
                    )}

                    {row.remarks !== '-' && (
                      <div
                        className="mt-1 rounded-md px-3 py-2 text-xs text-white/80"
                        style={{
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: '1px solid rgba(255, 94, 0, 0.18)'
                        }}
                      >
                        💡 {row.remarks}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}