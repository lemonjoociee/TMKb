import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

interface KnowledgeBaseProps {
  userRole: 'Admin' | 'NOC';
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string;
  brandLogoUrl?: string;
  customIncidents?: any[];
  setActiveTab: (tab: string) => void;
  onOpenAddCase: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

interface PortalModuleTab {
  id: string;
  label: string;
  icon: string;
  heading: string;
  description: string;
  bullets: string[];
  tags: string[];
  btnText: string;
  action: () => void;
  adminOnly?: boolean;
}

export default function KnowledgeBase({
  userRole,
  userName = '',
  userEmail = '',
  userAvatarUrl = '',
  brandLogoUrl = '/images/whitetm.png',
  customIncidents = [],
  setActiveTab,
  onOpenAddCase,
  onOpenProfile,
  onLogout
}: KnowledgeBaseProps) {
  const [resolvedName, setResolvedName] = useState(userName);
  const [resolvedAvatar, setResolvedAvatar] = useState(userAvatarUrl);

  useEffect(() => {
    if (userName) setResolvedName(userName);
  }, [userName]);

  useEffect(() => {
    if (userAvatarUrl) setResolvedAvatar(userAvatarUrl);
  }, [userAvatarUrl]);

  useEffect(() => {
    let active = true;
    async function hydrateUserProfile() {
      if (!userEmail) return;
      try {
        const { data, error } = await supabase
          .from('members')
          .select('name, avatar_url')
          .eq('email', userEmail.trim())
          .maybeSingle();

        if (!error && data && active) {
          if (typeof data.name === 'string' && data.name.trim()) {
            setResolvedName(data.name.trim());
          }
          if (typeof data.avatar_url === 'string' && data.avatar_url) {
            setResolvedAvatar(data.avatar_url);
          }
        }
      } catch {
        // Silent fallback if offline or sandboxed
      }
    }
    hydrateUserProfile();
    return () => {
      active = false;
    };
  }, [userEmail]);

  const candidateName = (resolvedName || userName || '').trim();
  const displayName =
    candidateName && !candidateName.includes('@') ? candidateName : 'NOC Engineer';

  const safeIncidents = Array.isArray(customIncidents) ? customIncidents : [];

  const initials =
    (displayName || 'MN')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'MN';

  const allModules: PortalModuleTab[] = [
    {
      id: 'knowledge',
      label: 'Knowledge Base',
      icon: '⚡',
      heading: 'Knowledge Base & SOP Runbooks',
      description: `Access official runbooks, guides, and SOP documentation for Telekom Malaysia (TM) operations (${safeIncidents.length} active tickets logged).`,
      bullets: [
        'Step-by-step SOP runbooks and troubleshooting guides',
        'Quick reference for recurring faults and gateway diagnostics',
        'Centralized documentation for shift engineers',
        'Direct access to logged incident records'
      ],
      tags: ['SOP', 'DOCS', 'GUIDES'],
      btnText: 'Explore Docs',
      action: () => setActiveTab('documents')
    },
    {
      id: 'escalation',
      label: 'Escalation Matrix',
      icon: '🔒',
      heading: 'Escalation Matrix & SLA Directory',
      description:
        'Direct contact directories, SLA targets, and structured escalation paths for critical incidents.',
      bullets: [
        'Clear Tier 1, Tier 2, and Tier 3 escalation hierarchy',
        'On-call and specialist contact details in one place',
        'SLA response and resolution reference points',
        'Faster coordination during high-severity outages'
      ],
      tags: ['SLA', 'TIER 1/2/3'],
      btnText: 'View Matrix',
      action: () => setActiveTab('escalation')
    },
    {
      id: 'admin',
      label: 'Admin Console',
      icon: '🌐',
      heading: 'Admin Console & Access Control',
      description:
        'Manage NOC personnel, role assignments, and system access permissions across the portal.',
      bullets: [
        'Add, update, or deactivate member accounts',
        'Assign Admin or NOC operational roles',
        'Enforce passphrase reset and access policies',
        'Maintain up-to-date roster access'
      ],
      tags: ['USERS', 'ROLES'],
      btnText: 'Manage Team',
      action: () => setActiveTab('admin'),
      adminOnly: true
    },
    {
      id: 'addcase',
      label: 'Log Incident',
      icon: '📊',
      heading: 'Log New Incident Ticket',
      description:
        'Log a new incident ticket, assign severity, document service impact, and record initial troubleshooting steps.',
      bullets: [
        'Capture incident title, project, and category details',
        'Assign severity level and operational impact summary',
        'Document initial troubleshooting actions taken',
        'Sync new cases to the incident repository'
      ],
      tags: ['TICKET', 'TRIAGE'],
      btnText: '+ New Incident',
      action: onOpenAddCase
    },
    {
      id: 'schedule',
      label: 'NOC Schedule',
      icon: '🔧',
      heading: 'NOC Shift Schedule & Roster',
      description:
        'Full-year shift rosters, office hours, Cyberjaya coverage, leaves, and replacement tracking.',
      bullets: [
        'View shift rotations and coverage assignments',
        'Check office hours and site coverage details',
        'Track planned leave and shift replacements',
        'Keep shift handoffs aligned across the team'
      ],
      tags: ['ROSTER', 'SHIFTS', '2026'],
      btnText: 'View Schedule',
      action: () => setActiveTab('schedule')
    },
    {
      id: 'clockin',
      label: 'Clock In',
      icon: '🕒',
      heading: 'NOC Attendance & Clock-In',
      description:
        'Clock in or out under your account and view where engineers clocked in across NOC sites.',
      bullets: [
        'Clock in directly for your logged-in account',
        'Select Klang Valley, Malacca, Kuching, or WFH / Remote',
        'Automatically capture location and clock-in timestamp',
        'View clock-in places and map links in one list'
      ],
      tags: ['ATTENDANCE', 'LOCATION'],
      btnText: 'Open Clock In',
      action: () => setActiveTab('clockin')
    },
    {
      id: 'tasks',
      label: 'NOC Tasks',
      icon: '⚡',
      heading: 'NOC Operational Tasks & Checklists',
      description:
        'Shift checklists, assigned operational duties, and real-time task progress tracking.',
      bullets: [
        'Track recurring shift checklists and duties',
        'Monitor completion status across assigned tasks',
        'Standardize routine health and monitoring checks',
        'Smooth handoff tracking between shifts'
      ],
      tags: ['TASKS', 'SHIFT', 'PROGRESS'],
      btnText: 'View Tasks',
      action: () => setActiveTab('tasks')
    }
  ];

  const modules = allModules.filter((item) => userRole === 'Admin' || !item.adminOnly);
  const [activeModuleId, setActiveModuleId] = useState<string>(modules[0]?.id || 'knowledge');

  useEffect(() => {
    if (!modules.some((m) => m.id === activeModuleId)) {
      setActiveModuleId(modules[0]?.id || 'knowledge');
    }
  }, [modules, activeModuleId]);

  const activeModule = modules.find((m) => m.id === activeModuleId) || modules[0];

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-6 sm:py-8 relative z-10">
      <style>{`
        @font-face {
          font-family: 'CocogooseProBoldItalic';
          src: url('/fonts/Cocogoose-Pro-Bold-Italic-trial.ttf') format('truetype');
          font-weight: 700;
          font-style: italic;
          font-display: swap;
        }

        .portal-greeting-name {
          position: relative;
          display: inline-block;
          font-family: 'CocogooseProBoldItalic', 'Orbitron', monospace;
          font-style: italic;
          background: linear-gradient(90deg, #ffffff 0%, #00B2FF 55%, #FF5E00 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        @keyframes templateContentFade {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .tab-word-animate {
          animation: templateContentFade 0.45s ease both;
        }
      `}</style>

      <div className="max-w-[1200px] mx-auto">
        {/* Top Header & Greeting Styled to Match Core Features Panels */}
        <header
          className="rounded-xl px-5 py-4 sm:px-7 sm:py-5 mb-12 backdrop-blur-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5"
          style={{
            background: 'rgba(12, 14, 18, 0.72)',
            border: '1px solid rgba(255, 94, 0, 0.25)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)'
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
            <img
              src={brandLogoUrl || '/images/whitetm.png'}
              alt="TM Logo"
              className="h-9 sm:h-10 w-fit object-contain"
            />
            <div className="hidden sm:block h-7 w-px bg-white/15" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#00B2FF]">
                NOC TM PORTAL
              </p>
              <h1 className="text-lg sm:text-2xl font-bold text-white/95 leading-snug">
                Hi, <span className="portal-greeting-name">{displayName}</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <span
              className="text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-md"
              style={{
                background: 'linear-gradient(90deg, rgba(255, 94, 0, 0.16), rgba(0, 178, 255, 0.16))',
                border: '1px solid rgba(0, 178, 255, 0.45)',
                color: '#00B2FF'
              }}
            >
              Role: {userRole}
            </span>

            <button
              type="button"
              onClick={onOpenProfile}
              title="Open Profile Settings"
              className="flex items-center gap-2.5 rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white transition cursor-pointer"
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 94, 0, 0.28)'
              }}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white overflow-hidden shrink-0"
                style={{
                  background: resolvedAvatar
                    ? '#12141a'
                    : 'linear-gradient(135deg, #FF5E00, #00B2FF)'
                }}
              >
                {resolvedAvatar ? (
                  <img
                    src={resolvedAvatar}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </span>
              <span>Profile</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-md transition cursor-pointer"
              style={{
                background: 'rgba(255, 94, 0, 0.14)',
                border: '1px solid rgba(255, 94, 0, 0.55)',
                color: '#FF5E00'
              }}
            >
              Logout
            </button>
          </div>
        </header>

        {/* Main Section Title */}
        <h2 className="font-display text-3xl sm:text-5xl font-black text-center uppercase tracking-[0.08em] mb-12 electric-title-gradient">
          NOC TM PORTAL
        </h2>

        {/* Left Tabs + Right Detail Box (Box Stays Fixed, Inner Content Animates) */}
        <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] gap-8 items-start">
          {/* Left Tab List */}
          <div
            className="rounded-xl p-4 backdrop-blur-md flex flex-col gap-2.5"
            style={{
              background: 'rgba(12, 14, 18, 0.72)',
              border: '1px solid rgba(255, 94, 0, 0.25)'
            }}
          >
            {modules.map((item) => {
              const isSelected = item.id === activeModule?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModuleId(item.id)}
                  className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-md text-left text-sm sm:text-base font-semibold transition-all cursor-pointer"
                  style={{
                    background: isSelected
                      ? 'linear-gradient(90deg, rgba(255, 94, 0, 0.2), rgba(0, 178, 255, 0.16))'
                      : 'transparent',
                    border: isSelected ? '1px solid #FF5E00' : '1px solid transparent',
                    color: '#ffffff',
                    boxShadow: isSelected ? '0 0 18px rgba(255, 94, 0, 0.28)' : 'none'
                  }}
                >
                  <span className="text-lg shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Static Right Box with Animated Inner Text */}
          <div
            className="rounded-xl p-7 sm:p-10 backdrop-blur-md min-h-[380px] flex flex-col justify-between"
            style={{
              background: 'rgba(12, 14, 18, 0.68)',
              border: '1px solid rgba(255, 94, 0, 0.22)'
            }}
          >
            {activeModule && (
              <div key={activeModule.id} className="tab-word-animate flex flex-col justify-between flex-1">
                <div>
                  <h3
                    className="text-2xl sm:text-3xl font-bold mb-4"
                    style={{
                      background: 'linear-gradient(90deg, #ffffff 0%, #FF5E00 75%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    {activeModule.heading}
                  </h3>

                  <p className="text-base sm:text-lg leading-relaxed text-white/85 mb-6">
                    {activeModule.description}
                  </p>

                  <ul className="flex flex-col gap-3 text-sm sm:text-base text-white/85 mb-8">
                    {activeModule.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <span className="text-[#FF5E00] font-bold leading-snug">▸</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                  <div className="flex items-center gap-2 flex-wrap">
                    {activeModule.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded"
                        style={{
                          border: '1px solid rgba(0, 178, 255, 0.35)',
                          color: '#00B2FF',
                          background: 'rgba(0, 178, 255, 0.06)'
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={activeModule.action}
                    className="text-xs sm:text-sm font-semibold uppercase tracking-wider px-6 py-3 rounded-md electric-btn-primary cursor-pointer"
                  >
                    {activeModule.btnText}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}