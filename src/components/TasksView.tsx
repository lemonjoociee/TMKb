import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from './supabaseClient';

interface TasksViewProps {
  userRole: string;
  userEmail?: string;
  userName?: string;
  onBack: () => void;
}

type TaskProgressStatus = 'In Progress' | 'Completed';

interface NocTask {
  id: number | string;
  title: string;
  description: string;
  checklist?: string[];
  file_path?: string;
  assigned_to: string;
  status: TaskProgressStatus | string;
  due_date: string;
  update_comment?: string;
  update_notes?: string[];
  updated_by?: string;
}

const PROFILE_CACHE_KEY = 'nocvault_member_profiles';
const TASKS_CACHE_KEY = 'nocvault_noc_tasks';

const DEFAULT_TASKS: NocTask[] = [
  {
    id: 1,
    title: 'Lenovo Headsets',
    description: 'Kindly find Lenovo headsets in Mozart 2.0 (ICT Stock) and update the serial numbers on the Excel.',
    file_path: '\\\\10.1.5.201\\Applications\\Details\\Lenovo Headsets - ICT Stock.xlsx',
    checklist: [],
    assigned_to: 'All NOC',
    status: 'Completed',
    due_date: '2026-11-26',
    update_comment:
      'Located Lenovo headsets in Mozart 2.0 (ICT Stock).\nVerified and updated all headset serial numbers in the Excel file.',
    update_notes: [
      'Located Lenovo headsets in Mozart 2.0 (ICT Stock).',
      'Verified and updated all headset serial numbers in the Excel file.'
    ],
    updated_by: 'izzul.azhar@scicom.com.my'
  },
  {
    id: 2,
    title: 'Laptops',
    description: 'Kindly find (2) Dell Latitude 7290 laptops with good battery in Celcom Cupboard and do the following:',
    file_path: '',
    checklist: [
      'perform full system updates through OS, Support Assist & Store',
      'ensure basic apps + MS Office are installed',
      'install 7-zip',
      'install CMS Supervisor R19, Avaya AIC and Avaya One-X Communicator',
      "join domain as 'ASU-GAVIN-NB' and 'ASU-JACK-NB'",
      'install Anydesk, Ninja and Bitdefender',
      'prep necessary forms || #1391328',
      'update the Laptop Setup Excel',
      'keep each laptop together with its charger in a separate bag'
    ],
    assigned_to: 'Shahmi',
    status: 'Completed',
    due_date: '2026-11-28',
    update_comment: [
      'Located 2 Dell Latitude 7290 laptops with good battery condition from Celcom Cupboard.',
      'Performed full system updates through Windows OS, Dell SupportAssist, and Microsoft Store.',
      'Installed basic applications and MS Office.',
      'Installed 7-Zip, CMS Supervisor R19, Avaya AIC, and Avaya One-X Communicator.',
      'Joined domains as ASU-GAVIN-NB and ASU-JACK-NB.',
      'Installed AnyDesk, Ninja, and Bitdefender.',
      'Prepared the necessary forms (#1391328).',
      'Updated the Laptop Setup Excel accordingly.',
      'Placed each laptop together with its charger in a separate bag.'
    ].join('\n'),
    update_notes: [
      'Located 2 Dell Latitude 7290 laptops with good battery condition from Celcom Cupboard.',
      'Performed full system updates through Windows OS, Dell SupportAssist, and Microsoft Store.',
      'Installed basic applications and MS Office.',
      'Installed 7-Zip, CMS Supervisor R19, Avaya AIC, and Avaya One-X Communicator.',
      'Joined domains as ASU-GAVIN-NB and ASU-JACK-NB.',
      'Installed AnyDesk, Ninja, and Bitdefender.',
      'Prepared the necessary forms (#1391328).',
      'Updated the Laptop Setup Excel accordingly.',
      'Placed each laptop together with its charger in a separate bag.'
    ],
    updated_by: 'izzul.azhar@scicom.com.my'
  }
];

function readCachedTasks(): NocTask[] {
  try {
    const raw = localStorage.getItem(TASKS_CACHE_KEY);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TASKS;
  } catch {
    return DEFAULT_TASKS;
  }
}

function writeCachedTasks(nextTasks: NocTask[]) {
  try {
    localStorage.setItem(TASKS_CACHE_KEY, JSON.stringify(nextTasks));
  } catch {
    // Ignore storage quota issues
  }
}

function normalizeStatus(status?: string): TaskProgressStatus {
  return status === 'Completed' ? 'Completed' : 'In Progress';
}

function parseBulletLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.replace(/^[\s•\-*·]+/, '').trim())
    .filter(Boolean);
}

function getUpdateBullets(task: NocTask): string[] {
  if (Array.isArray(task.update_notes) && task.update_notes.length > 0) {
    return task.update_notes.map((n) => n.replace(/^[\s•\-*·]+/, '').trim()).filter(Boolean);
  }
  if (task.update_comment) {
    return parseBulletLines(task.update_comment);
  }
  return [];
}

function formatTaskHandoverText(
  task: NocTask,
  index: number,
  resolveName: (raw?: string) => string
): string {
  const statusLabel = normalizeStatus(task.status);
  const bullets = getUpdateBullets(task);
  const header = `${index + 1}) ${task.title} - ${statusLabel}`;
  const footer = task.updated_by ? `\nUpdated by ${resolveName(task.updated_by)}` : '';
  if (bullets.length === 0) return `${header}${footer}`;
  return `${header}\n\n${bullets.map((b) => `· ${b}`).join('\n')}${footer}`;
}

export default function TasksView({
  userRole,
  userEmail = '',
  userName = '',
  onBack
}: TasksViewProps) {
  const isAdmin = userRole?.toLowerCase() === 'admin';

  const [tasks, setTasks] = useState<NocTask[]>(() => readCachedTasks());
  const [memberNamesByEmail, setMemberNamesByEmail] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskProgressStatus>('ALL');
  const [expandedGivenIds, setExpandedGivenIds] = useState<Record<string, boolean>>({});
  const [expandedUpdateIds, setExpandedUpdateIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Admin Add / Edit Modal State
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingTask, setEditingTask] = useState<NocTask | null>(null);

  // NOC (and Admin) Progress + Comment Modal State
  const [progressTask, setProgressTask] = useState<NocTask | null>(null);
  const [progressStatus, setProgressStatus] = useState<TaskProgressStatus>('In Progress');
  const [progressComment, setProgressComment] = useState<string>('');
  const [savingProgress, setSavingProgress] = useState(false);

  // Admin Form States
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formFilePath, setFormFilePath] = useState('');
  const [formChecklistText, setFormChecklistText] = useState('');
  const [formAssignedTo, setFormAssignedTo] = useState('All NOC');
  const [formStatus, setFormStatus] = useState<TaskProgressStatus>('In Progress');
  const [formDueDate, setFormDueDate] = useState('');
  const [formComment, setFormComment] = useState('');

  const showToast = useCallback((msg: string) => {
    setErrorMsg('');
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  const showError = useCallback((msg: string) => {
    setToast('');
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 5000);
  }, []);

  const updateTasksState = useCallback((updater: (prev: NocTask[]) => NocTask[]) => {
    setTasks((prev) => {
      const next = updater(prev);
      writeCachedTasks(next);
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    const initialMap: Record<string, string> = {};

    try {
      const cachedRaw = localStorage.getItem(PROFILE_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        Object.entries(parsed).forEach(([emailKey, val]: [string, any]) => {
          if (val?.name && !String(val.name).includes('@')) {
            initialMap[emailKey.toLowerCase()] = String(val.name).trim();
          }
        });
      }
    } catch {
      // Ignore storage fallback errors
    }

    if (userEmail && userName && !userName.includes('@')) {
      initialMap[userEmail.trim().toLowerCase()] = userName.trim();
    }

    setMemberNamesByEmail(initialMap);

    async function loadMembers() {
      try {
        const { data, error } = await supabase.from('members').select('name, email');
        if (!error && Array.isArray(data) && active) {
          setMemberNamesByEmail((prev) => {
            const next = { ...prev };
            data.forEach((m: any) => {
              if (m?.email && m?.name && !String(m.name).includes('@')) {
                next[String(m.email).trim().toLowerCase()] = String(m.name).trim();
              }
            });
            return next;
          });
        }
      } catch {
        // Keep cached map if offline
      }
    }

    loadMembers();
    return () => {
      active = false;
    };
  }, [userEmail, userName]);

  const resolveUpdaterName = (raw?: string): string => {
    const value = (raw || '').trim();
    if (!value) return 'NOC Engineer';

    if (
      userEmail &&
      value.toLowerCase() === userEmail.trim().toLowerCase() &&
      userName &&
      !userName.includes('@')
    ) {
      return userName.trim();
    }

    const mapped = memberNamesByEmail[value.toLowerCase()];
    if (mapped) return mapped;

    if (value.includes('@')) {
      const localPart = value.split('@')[0] || '';
      return (
        localPart
          .split(/[._-]+/)
          .filter(Boolean)
          .map((part) => (part[0] ? part[0].toUpperCase() + part.slice(1) : ''))
          .join(' ') || value
      );
    }

    return value;
  };

  const syncTasksFromSupabase = useCallback(async (showFeedback = false) => {
    try {
      const { data, error } = await supabase
        .from('noc_tasks')
        .select('*')
        .order('id', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        updateTasksState((prev) => {
          const dbIds = new Set(data.map((d) => String(d.id)));
          const localOnly = prev.filter((p) => !dbIds.has(String(p.id)) && typeof p.id === 'string');
          return [...data, ...localOnly];
        });
        if (showFeedback) showToast('Synced latest tasks from database.');
      } else if (error && showFeedback) {
        showError(`Database read note: ${error.message} (showing cached tasks)`);
      }
    } catch {
      if (showFeedback) showError('Offline mode: showing cached tasks.');
    }
  }, [showError, showToast, updateTasksState]);

  useEffect(() => {
    syncTasksFromSupabase(false);
  }, [syncTasksFromSupabase, userRole]);

  // Subscribe to live task changes across web & mobile via Supabase Realtime
  useEffect(() => {
    if (!supabase) return;

    const channel = supabase
      .channel('realtime-noc-tasks')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'noc_tasks' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const incoming = payload.new as NocTask;
            if (!incoming?.id) return;
            updateTasksState((prev) => {
              const filtered = prev.filter(
                (t) =>
                  String(t.id) !== String(incoming.id) &&
                  !(
                    typeof t.id === 'string' &&
                    t.id.startsWith('local_') &&
                    t.title === incoming.title
                  )
              );
              return [...filtered, incoming];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as NocTask;
            if (!updated?.id) return;
            updateTasksState((prev) =>
              prev.map((t) => (String(t.id) === String(updated.id) ? updated : t))
            );
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId === undefined) return;
            updateTasksState((prev) =>
              prev.filter((t) => String(t.id) !== String(deletedId))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [updateTasksState]);

  const toggleGivenExpand = (id: number | string) => {
    const key = String(id);
    setExpandedGivenIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleUpdateExpand = (id: number | string) => {
    const key = String(id);
    setExpandedUpdateIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const currentStatus = normalizeStatus(t.status);
      const matchesStatus = statusFilter === 'ALL' || currentStatus === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const bullets = getUpdateBullets(t);
      const updaterLabel = resolveUpdaterName(t.updated_by).toLowerCase();
      return (
        t.title?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.file_path?.toLowerCase().includes(q) ||
        t.assigned_to?.toLowerCase().includes(q) ||
        updaterLabel.includes(q) ||
        bullets.some((b) => b.toLowerCase().includes(q)) ||
        (Array.isArray(t.checklist) && t.checklist.some((item) => item.toLowerCase().includes(q)))
      );
    });
  }, [tasks, searchQuery, statusFilter, memberNamesByEmail, userEmail, userName]);

  const handleCopyAllUpdates = async () => {
    const block = filteredTasks
      .map((t, idx) => formatTaskHandoverText(t, idx, resolveUpdaterName))
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(block);
      showToast('Copied formatted task updates to clipboard.');
    } catch {
      showError('Could not copy automatically in this browser.');
    }
  };

  const handleOpenAdd = () => {
    if (!isAdmin) return;
    setEditingTask(null);
    setFormTitle('');
    setFormDescription('');
    setFormFilePath('');
    setFormChecklistText('');
    setFormAssignedTo('All NOC');
    setFormStatus('In Progress');
    setFormDueDate('');
    setFormComment('');
    setShowAdminModal(true);
  };

  const handleOpenEdit = (task: NocTask) => {
    if (!isAdmin) return;
    const bullets = getUpdateBullets(task);
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDescription(task.description || '');
    setFormFilePath(task.file_path || '');
    setFormChecklistText(Array.isArray(task.checklist) ? task.checklist.join('\n') : '');
    setFormAssignedTo(task.assigned_to || 'All NOC');
    setFormStatus(normalizeStatus(task.status));
    setFormDueDate(task.due_date || '');
    setFormComment(bullets.join('\n'));
    setShowAdminModal(true);
  };

  const handleSaveAdminTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !formTitle.trim()) return;

    const parsedChecklist = parseBulletLines(formChecklistText);
    const parsedNotes = parseBulletLines(formComment);
    const currentActor =
      (userName && !userName.includes('@') ? userName.trim() : '') ||
      userEmail ||
      'Admin';

    const payload = {
      title: formTitle.trim(),
      description: formDescription.trim(),
      file_path: formFilePath.trim(),
      checklist: parsedChecklist,
      assigned_to: formAssignedTo.trim() || 'All NOC',
      status: formStatus,
      due_date: formDueDate,
      update_comment: parsedNotes.join('\n'),
      update_notes: parsedNotes,
      updated_by: currentActor
    };

    if (editingTask) {
      try {
        if (typeof editingTask.id === 'number') {
          const { error } = await supabase
            .from('noc_tasks')
            .update(payload)
            .eq('id', editingTask.id);
          if (error) showError(`Database note: ${error.message} (saved locally)`);
        }
      } catch {
        // Local fallback
      }
      updateTasksState((prev) =>
        prev.map((t) => (t.id === editingTask.id ? { ...t, ...payload } : t))
      );
      showToast(`Task "${payload.title}" updated.`);
    } else {
      let created: NocTask = { id: `local_${Date.now()}`, ...payload };
      try {
        const { data, error } = await supabase
          .from('noc_tasks')
          .insert([payload])
          .select()
          .single();
        if (error) {
          showError(`Database note: ${error.message} (saved locally)`);
        } else if (data) {
          created = data;
        }
      } catch {
        // Local fallback
      }
      updateTasksState((prev) => [...prev, created]);
      setExpandedGivenIds((prev) => ({ ...prev, [String(created.id)]: true }));
      showToast(`New task "${payload.title}" added.`);
    }

    setShowAdminModal(false);
    setEditingTask(null);
  };

  const handleDeleteTask = async (task: NocTask) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete task "${task.title}"?`)) return;

    try {
      if (typeof task.id === 'number') {
        await supabase.from('noc_tasks').delete().eq('id', task.id);
      }
    } catch {
      // Local fallback
    }
    updateTasksState((prev) => prev.filter((t) => t.id !== task.id));
    showToast('Task removed.');
  };

  const handleOpenProgressModal = (task: NocTask) => {
    const bullets = getUpdateBullets(task);
    setProgressTask(task);
    setProgressStatus(normalizeStatus(task.status));
    setProgressComment(bullets.join('\n'));
  };

  const handleSaveProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progressTask || savingProgress) return;

    setSavingProgress(true);
    const updater =
      (userName && !userName.includes('@') ? userName.trim() : '') ||
      userEmail ||
      userRole ||
      'NOC';
    const parsedNotes = parseBulletLines(progressComment);

    const updateFields = {
      status: progressStatus,
      update_comment: parsedNotes.join('\n'),
      update_notes: parsedNotes,
      updated_by: updater
    };

    try {
      if (typeof progressTask.id === 'number') {
        const { error } = await supabase
          .from('noc_tasks')
          .update(updateFields)
          .eq('id', progressTask.id);
        if (error) {
          showError(`Could not sync to Supabase: ${error.message} (saved locally)`);
        } else {
          showToast(`Saved ${progressTask.title} - ${progressStatus}.`);
        }
      } else {
        showToast(`Updated ${progressTask.title} - ${progressStatus}.`);
      }
    } catch {
      showToast(`Updated ${progressTask.title} - ${progressStatus}.`);
    }

    updateTasksState((prev) =>
      prev.map((t) => (t.id === progressTask.id ? { ...t, ...updateFields } : t))
    );
    setExpandedUpdateIds((prev) => ({ ...prev, [String(progressTask.id)]: true }));
    setSavingProgress(false);
    setProgressTask(null);
  };

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      <div className="max-w-[1320px] mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.06em] m-0">
              <span className="text-[#00B2FF]">NOC</span> Tasks
            </h1>
            <p className="text-sm text-white/70 mt-1.5 mb-0">
              {isAdmin
                ? 'Admin mode: Click a task title to expand details, or add/edit/delete tasks.'
                : 'NOC mode: Click a task title to view steps & instructions, and update progress.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => syncTasksFromSupabase(true)}
              className="font-display text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-full text-white/85 hover:text-white transition cursor-pointer backdrop-blur-md"
              style={{
                background: 'rgba(12, 14, 18, 0.78)',
                border: '1px solid rgba(255, 255, 255, 0.18)'
              }}
            >
              ↻ Sync
            </button>

            <button
              type="button"
              onClick={handleCopyAllUpdates}
              className="font-display text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-full text-[#00B2FF] transition cursor-pointer"
              style={{
                background: 'rgba(0, 178, 255, 0.12)',
                border: '1px solid rgba(0, 178, 255, 0.4)'
              }}
            >
              Copy Updates
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-5 py-2.5 rounded-full electric-btn-primary cursor-pointer"
              >
                + Add Task
              </button>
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

        {/* Search & Status Filter */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search task title, instructions, steps, path, assignee, or update notes..."
            className="flex-1 min-w-[260px] rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TaskProgressStatus)}
            className="rounded-md px-4 py-3 text-xs sm:text-sm font-bold text-[#00B2FF] outline-none cursor-pointer backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.85)',
              border: '1px solid rgba(255, 94, 0, 0.32)'
            }}
          >
            <option value="ALL" className="bg-[#0e1015] text-white">
              All Tasks ({tasks.length})
            </option>
            <option value="In Progress" className="bg-[#0e1015] text-white">
              In Progress
            </option>
            <option value="Completed" className="bg-[#0e1015] text-white">
              Completed
            </option>
          </select>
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

        {errorMsg && (
          <div
            className="mb-5 px-4 py-3 rounded-lg text-sm font-semibold text-[#FF5E00] backdrop-blur-md"
            style={{
              background: 'rgba(255, 94, 0, 0.14)',
              border: '1px solid rgba(255, 94, 0, 0.45)'
            }}
          >
            ! {errorMsg}
          </div>
        )}

        {/* Two-Column Split: Giving Task (Left) & Task Updates (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT COLUMN: GIVEN TASKS */}
          <div
            className="rounded-xl p-5 sm:p-6 backdrop-blur-md flex flex-col gap-3.5"
            style={{
              background: 'rgba(12, 14, 18, 0.78)',
              border: '1px solid rgba(0, 178, 255, 0.28)',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.6)'
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider text-[#00B2FF] m-0">
                Tasks
              </h2>
              <span className="text-xs text-white/60">Click title to view steps</span>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="py-8 text-center text-sm text-white/60">No tasks found.</div>
            ) : (
              filteredTasks.map((task, index) => {
                const isOpen = !!expandedGivenIds[String(task.id)];
                const checklistItems = Array.isArray(task.checklist) ? task.checklist : [];

                return (
                  <div
                    key={task.id}
                    className="rounded-xl p-4 transition flex flex-col gap-2.5"
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: isOpen
                        ? '1px solid rgba(0, 178, 255, 0.48)'
                        : '1px solid rgba(255, 255, 255, 0.09)'
                    }}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleGivenExpand(task.id)}
                        className="bg-transparent border-none p-0 text-left cursor-pointer text-white text-base font-bold flex items-center gap-2 flex-1"
                      >
                        <span className="text-xs text-[#00B2FF] w-4 shrink-0">
                          {isOpen ? '▼' : '▶'}
                        </span>
                        <span>
                          {index + 1}) {task.title}
                        </span>
                      </button>

                      {isAdmin && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(task)}
                            className="font-display text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-white transition cursor-pointer"
                            style={{
                              background: 'rgba(255, 255, 255, 0.06)',
                              border: '1px solid rgba(255, 255, 255, 0.2)'
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task)}
                            className="font-display text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-[#FF5E00] transition cursor-pointer"
                            style={{
                              background: 'rgba(255, 94, 0, 0.14)',
                              border: '1px solid rgba(255, 94, 0, 0.45)'
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>

                    {isOpen && (
                      <div className="pl-6 pt-2.5 border-t border-white/10 flex flex-col gap-2">
                        <div className="flex items-center gap-2.5 flex-wrap text-xs text-[#00B2FF]">
                          <span>Assigned: {task.assigned_to}</span>
                          {task.due_date && (
                            <span className="text-white/60">• Due: {task.due_date}</span>
                          )}
                        </div>

                        {task.description && (
                          <p className="m-0 text-sm text-white/85 leading-relaxed">
                            {task.description}
                          </p>
                        )}

                        {task.file_path && (
                          <div className="text-xs sm:text-sm font-mono text-[#00B2FF] break-all">
                            Excel: {task.file_path}
                          </div>
                        )}

                        {checklistItems.length > 0 && (
                          <ul className="m-0.5 pl-5 flex flex-col gap-1 text-sm text-white/80 leading-relaxed">
                            {checklistItems.map((bullet, bIdx) => (
                              <li key={bIdx}>{bullet}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* RIGHT COLUMN: TASK UPDATES */}
          <div
            className="rounded-xl p-5 sm:p-6 backdrop-blur-md flex flex-col gap-3.5"
            style={{
              background: 'rgba(12, 14, 18, 0.78)',
              border: '1px solid rgba(255, 94, 0, 0.32)',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.6)'
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider text-[#FF5E00] m-0">
                Task Updates
              </h2>
              <span className="text-xs text-white/60">Click title to view notes</span>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="py-8 text-center text-sm text-white/60">No task updates found.</div>
            ) : (
              filteredTasks.map((task, index) => {
                const currentStatus = normalizeStatus(task.status);
                const isDone = currentStatus === 'Completed';
                const isOpen = !!expandedUpdateIds[String(task.id)];
                const updateBullets = getUpdateBullets(task);

                return (
                  <div
                    key={task.id}
                    className="rounded-xl p-4 transition flex flex-col gap-2.5"
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: isOpen
                        ? '1px solid rgba(255, 94, 0, 0.48)'
                        : '1px solid rgba(255, 255, 255, 0.09)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => toggleUpdateExpand(task.id)}
                        className="bg-transparent border-none p-0 text-left cursor-pointer text-sm sm:text-base font-bold flex items-center gap-2 flex-1"
                        style={{ color: isDone ? '#7dd8ff' : '#FF5E00' }}
                      >
                        <span className="text-xs w-4 shrink-0">
                          {isOpen ? '▼' : '▶'}
                        </span>
                        <span>
                          {index + 1}) {task.title} - {currentStatus}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenProgressModal(task)}
                        className="font-display text-[11px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full text-[#00B2FF] transition cursor-pointer shrink-0"
                        style={{
                          background: 'rgba(0, 178, 255, 0.12)',
                          border: '1px solid rgba(0, 178, 255, 0.4)'
                        }}
                      >
                        Update Progress
                      </button>
                    </div>

                    {isOpen && (
                      <div className="pl-6 pt-2.5 border-t border-white/10 flex flex-col gap-1.5">
                        {updateBullets.length > 0 ? (
                          updateBullets.map((line, lIdx) => (
                            <div key={lIdx} className="text-sm text-white/85 leading-relaxed">
                              · {line}
                            </div>
                          ))
                        ) : (
                          <div className="text-xs sm:text-sm text-white/55">
                            · No progress update logged yet.
                          </div>
                        )}

                        {task.updated_by && (
                          <div className="text-xs text-white/60 mt-1">
                            Updated by {resolveUpdaterName(task.updated_by)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* UPDATE TASK PROGRESS MODAL */}
      {progressTask && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1000] p-5">
          <div
            className="w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(0, 178, 255, 0.4)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#00B2FF] m-0 mb-1">
              Update Task Progress
            </h2>
            <p className="text-xs sm:text-sm text-white/65 m-0 mb-5">{progressTask.title}</p>

            <form onSubmit={handleSaveProgress} className="flex flex-col gap-4">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-2">
                  Progress State
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['In Progress', 'Completed'] as TaskProgressStatus[]).map((stateOption) => {
                    const active = progressStatus === stateOption;
                    return (
                      <button
                        key={stateOption}
                        type="button"
                        onClick={() => setProgressStatus(stateOption)}
                        className="font-display text-xs font-bold uppercase tracking-wider py-2.5 px-3 rounded-lg transition cursor-pointer"
                        style={
                          active
                            ? {
                                background: 'rgba(0, 178, 255, 0.18)',
                                border: '1px solid #00B2FF',
                                color: '#00B2FF'
                              }
                            : {
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                color: 'rgba(255, 255, 255, 0.75)'
                              }
                        }
                      >
                        {stateOption}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1.5">
                  What have you done? (One item per line)
                </label>
                <textarea
                  rows={6}
                  required
                  placeholder={
                    'Located Lenovo headsets in Mozart 2.0 (ICT Stock).\nVerified and updated all headset serial numbers in the Excel file.'
                  }
                  value={progressComment}
                  onChange={(e) => setProgressComment(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none resize-y focus:border-[#00B2FF]"
                />
              </div>

              <div className="flex justify-end gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => setProgressTask(null)}
                  className="font-display text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full text-white/80 hover:text-white cursor-pointer"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.16)'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProgress}
                  className="font-display text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-full electric-btn-primary cursor-pointer disabled:opacity-50"
                >
                  {savingProgress ? 'Saving...' : 'Save Progress'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN ADD / EDIT MODAL */}
      {isAdmin && showAdminModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1000] p-5">
          <div
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(255, 94, 0, 0.45)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#00B2FF] m-0 mb-5">
              {editingTask ? 'Edit NOC Task' : 'Add NOC Task'}
            </h2>

            <form onSubmit={handleSaveAdminTask} className="flex flex-col gap-3.5">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Laptops"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Instruction / Summary
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Kindly find (2) Dell Latitude 7290 laptops with good battery in Celcom Cupboard and do the following:"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none resize-y focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Steps / Checklist (One bullet per line, optional)
                </label>
                <textarea
                  rows={5}
                  placeholder={
                    'perform full system updates through OS, Support Assist & Store\nensure basic apps + MS Office are installed\ninstall 7-zip'
                  }
                  value={formChecklistText}
                  onChange={(e) => setFormChecklistText(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none resize-y focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Excel / File Path (Optional)
                </label>
                <input
                  type="text"
                  placeholder="\\10.1.5.201\Applications\Details\..."
                  value={formFilePath}
                  onChange={(e) => setFormFilePath(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm font-mono text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Assigned To
                  </label>
                  <input
                    type="text"
                    value={formAssignedTo}
                    onChange={(e) => setFormAssignedTo(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Progress State
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as TaskProgressStatus)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                >
                  <option value="In Progress" className="bg-[#0e1015] text-white">
                    In Progress
                  </option>
                  <option value="Completed" className="bg-[#0e1015] text-white">
                    Completed
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Progress Notes (One item per line, optional)
                </label>
                <textarea
                  rows={3}
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none resize-y focus:border-[#00B2FF]"
                />
              </div>

              <div className="flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminModal(false);
                    setEditingTask(null);
                  }}
                  className="font-display text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full text-white/80 hover:text-white cursor-pointer"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.16)'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="font-display text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-full electric-btn-primary cursor-pointer"
                >
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}