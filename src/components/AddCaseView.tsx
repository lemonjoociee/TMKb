import React, { useState } from 'react';

interface AddCaseViewProps {
  onBack: () => void;
  onCaseCreated: (newCase: any) => void;
}

interface TimelineItem {
  time: string;
  note: string;
}

export default function AddCaseView({ onBack, onCaseCreated }: AddCaseViewProps) {
  const [title, setTitle] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [priority, setPriority] = useState('P3');
  const [severity, setSeverity] = useState('SEV-2 (High)');
  const [status, setStatus] = useState('Open');
  const [rcaStatus, setRcaStatus] = useState('In Progress');
  const [project, setProject] = useState('Telekom Malaysia (TM) Project Operations');
  const [category, setCategory] = useState('System / Application level issue');
  const [reportedBy, setReportedBy] = useState('');
  const [nocPic, setNocPic] = useState('');
  const [escalatedTo, setEscalatedTo] = useState('');
  const [affectedUsers, setAffectedUsers] = useState('');
  const [reportedTime, setReportedTime] = useState('');
  const [escalatedTime, setEscalatedTime] = useState('');
  const [impact, setImpact] = useState('');
  const [summary, setSummary] = useState('');
  const [timeline, setTimeline] = useState<TimelineItem[]>([{ time: '', note: '' }]);
  const [steps, setSteps] = useState<string[]>(['']);
  const [toast, setToast] = useState('');

  const handleStepChange = (index: number, value: string) => {
    const updated = [...steps];
    updated[index] = value;
    setSteps(updated);
  };

  const addStepField = () => {
    setSteps([...steps, '']);
  };

  const removeStepField = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const handleTimelineChange = (index: number, field: keyof TimelineItem, value: string) => {
    const updated = [...timeline];
    updated[index] = { ...updated[index], [field]: value };
    setTimeline(updated);
  };

  const addTimelineField = () => {
    setTimeline([...timeline, { time: '', note: '' }]);
  };

  const removeTimelineField = (index: number) => {
    setTimeline(timeline.filter((_, i) => i !== index));
  };

  const handleDownloadPdf = () => {
    const rawId = ticketId.trim().replace(/^#/, '') || 'DRAFT';
    const prevTitle = document.title;
    document.title = `NOC_Incident_Report_${rawId}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 400);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cleanId = ticketId.trim()
      ? ticketId.trim().startsWith('#')
        ? ticketId.trim()
        : `#${ticketId.trim()}`
      : `INC-${Math.floor(100 + Math.random() * 900)}`;

    const cleanedTimeline = timeline
      .filter((t) => t.time.trim() || t.note.trim())
      .map((t) => `${t.time.trim()}: ${t.note.trim()}`);

    const newIncident = {
      id: cleanId,
      title: title.trim(),
      project: project.trim() || 'Telekom Malaysia (TM) Project Operations',
      category: category.trim() || 'System / Application level issue',
      severity: `${priority} | ${severity}`,
      status,
      rca_status: rcaStatus,
      reported_by: reportedBy.trim(),
      noc_pic: nocPic.trim(),
      escalated_to: escalatedTo.trim(),
      affected_users: affectedUsers.trim(),
      reported_time: reportedTime.trim(),
      escalated_time: escalatedTime.trim(),
      timeline: cleanedTimeline,
      impact: impact.trim() || 'Standard operational disruption reported.',
      summary: summary.trim() || 'No additional summary provided.',
      steps: steps.map((s) => s.trim()).filter(Boolean),
    };

    onCaseCreated(newIncident);
    setToast(`Incident ${newIncident.id} logged into Knowledge Base.`);
    setTimeout(() => {
      onBack();
    }, 350);
  };

  const displayTicket = ticketId.trim()
    ? ticketId.trim().startsWith('#')
      ? ticketId.trim()
      : `#${ticketId.trim()}`
    : '#[TICKET_ID]';

  const visibleTimeline = timeline.filter((t) => t.time.trim() || t.note.trim());
  const visibleSteps = steps.filter((s) => s.trim());

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 18mm 20mm;
          }
          body {
            background: #ffffff !important;
            color: #2b303a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden;
          }
          #word-format-pdf-sheet,
          #word-format-pdf-sheet * {
            visibility: visible;
          }
          #word-format-pdf-sheet {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            color: #2b303a !important;
            font-family: Calibri, 'Segoe UI', Arial, sans-serif !important;
          }
        }
      `}</style>

      {/* Header Bar */}
      <div className="max-w-[920px] mx-auto mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.06em] m-0">
            <span className="text-[#00B2FF]">Create New</span> Incident Ticket
          </h1>
          <p className="text-sm text-white/70 mt-1.5 mb-0">
            Key in incident details, timeline, and SOP steps—save to Knowledge Base or download as PDF.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-4 py-2.5 rounded-md text-emerald-300 transition cursor-pointer backdrop-blur-md"
            style={{
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.45)',
            }}
          >
            ⬇ Download PDF
          </button>

          <button
            type="button"
            onClick={onBack}
            className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-5 py-2.5 rounded-md text-white transition cursor-pointer backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.78)',
              border: '1px solid rgba(255, 94, 0, 0.35)',
            }}
          >
            ← Back to Portal
          </button>
        </div>
      </div>

      {/* Form Container */}
      <div
        className="max-w-[920px] mx-auto rounded-xl p-6 sm:p-8 backdrop-blur-md mb-8"
        style={{
          background: 'rgba(12, 14, 18, 0.78)',
          border: '1px solid rgba(255, 94, 0, 0.25)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
        }}
      >
        {toast && (
          <div
            className="mb-5 px-4 py-3 rounded-lg text-sm font-semibold"
            style={{
              background: 'rgba(0, 178, 255, 0.12)',
              border: '1px solid rgba(0, 178, 255, 0.55)',
              color: '#7dd8ff',
            }}
          >
            ✓ {toast}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
              Incident Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. No Data in IVR Journey Summary Report (Customized)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Ticket / Case ID
              </label>
              <input
                type="text"
                placeholder="e.g. 20261202000006"
                value={ticketId}
                onChange={(e) => setTicketId(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white outline-none transition cursor-pointer focus:border-[#FF5E00]"
              >
                <option value="P1" className="bg-[#0e1015] text-white">P1</option>
                <option value="P2" className="bg-[#0e1015] text-white">P2</option>
                <option value="P3" className="bg-[#0e1015] text-white">P3</option>
                <option value="P4" className="bg-[#0e1015] text-white">P4</option>
              </select>
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Severity Level
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white outline-none transition cursor-pointer focus:border-[#FF5E00]"
              >
                <option value="SEV-1 (Critical)" className="bg-[#0e1015] text-white">SEV-1 (Critical)</option>
                <option value="SEV-2 (High)" className="bg-[#0e1015] text-white">SEV-2 (High)</option>
                <option value="SEV-3 (Medium)" className="bg-[#0e1015] text-white">SEV-3 (Medium)</option>
                <option value="SEV-4 (Low)" className="bg-[#0e1015] text-white">SEV-4 (Low)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Incident Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white outline-none transition cursor-pointer focus:border-[#00B2FF]"
              >
                <option value="Open" className="bg-[#0e1015] text-white">Open</option>
                <option value="Investigating" className="bg-[#0e1015] text-white">Investigating</option>
                <option value="Escalated" className="bg-[#0e1015] text-white">Escalated</option>
                <option value="Resolved" className="bg-[#0e1015] text-white">Resolved</option>
              </select>
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                RCA Status
              </label>
              <select
                value={rcaStatus}
                onChange={(e) => setRcaStatus(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white outline-none transition cursor-pointer focus:border-[#00B2FF]"
              >
                <option value="Not Started" className="bg-[#0e1015] text-white">Not Started</option>
                <option value="In Progress" className="bg-[#0e1015] text-white">In Progress</option>
                <option value="Completed" className="bg-[#0e1015] text-white">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Project / Service
              </label>
              <input
                type="text"
                placeholder="e.g. Telekom Malaysia (TM) Project Operations"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Category / Tracker Label
              </label>
              <input
                type="text"
                placeholder="e.g. System / Application level issue"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Reported By
              </label>
              <input
                type="text"
                placeholder="e.g. RTA Command Centre (Name)"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                NOC PIC
              </label>
              <input
                type="text"
                placeholder="e.g. Danial Fikri"
                value={nocPic}
                onChange={(e) => setNocPic(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Escalated To
              </label>
              <input
                type="text"
                placeholder="e.g. Nubitel / Microtel (Kareem Ashraf, Usman)"
                value={escalatedTo}
                onChange={(e) => setEscalatedTo(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Affected Users / Module
              </label>
              <input
                type="text"
                placeholder="e.g. Voice team (multiple users)"
                value={affectedUsers}
                onChange={(e) => setAffectedUsers(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Reported Time
              </label>
              <input
                type="text"
                placeholder="e.g. 02-Dec-2026 7:19 PM"
                value={reportedTime}
                onChange={(e) => setReportedTime(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Escalated / Resolved Time
              </label>
              <input
                type="text"
                placeholder="e.g. 02-Dec-2026 7:24 PM"
                value={escalatedTime}
                onChange={(e) => setEscalatedTime(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
              />
            </div>
          </div>

          <div>
            <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
              System Impact Description
            </label>
            <textarea
              rows={2}
              placeholder="Describe what services or agents are impacted..."
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition resize-y focus:border-[#FF5E00]"
            />
          </div>

          <div>
            <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
              Executive Summary
            </label>
            <textarea
              rows={3}
              placeholder="Brief summary of what occurred, escalation, and current status..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition resize-y focus:border-[#00B2FF]"
            />
          </div>

          {/* Dynamic Case & Escalation Timeline */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <label className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF]">
                Case &amp; Escalation Timeline
              </label>
              <button
                type="button"
                onClick={addTimelineField}
                className="font-display text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full text-[#00B2FF] transition cursor-pointer"
                style={{
                  background: 'rgba(0, 178, 255, 0.1)',
                  border: '1px solid rgba(0, 178, 255, 0.4)',
                }}
              >
                + Add Timeline Event
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {timeline.map((item, index) => (
                <div key={index} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    placeholder="Timestamp (e.g. 02-Dec-2026 7:19 PM)"
                    value={item.time}
                    onChange={(e) => handleTimelineChange(index, 'time', e.target.value)}
                    className="sm:w-[220px] rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
                  />
                  <input
                    type="text"
                    placeholder="Event / escalation update..."
                    value={item.note}
                    onChange={(e) => handleTimelineChange(index, 'note', e.target.value)}
                    className="flex-1 rounded-md border border-white/15 bg-black/55 px-4 py-2.5 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF]"
                  />
                  {timeline.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTimelineField(index)}
                      title="Remove event"
                      className="w-9 h-9 rounded-md text-[#FF5E00] transition cursor-pointer shrink-0 flex items-center justify-center"
                      style={{
                        background: 'rgba(255, 94, 0, 0.14)',
                        border: '1px solid rgba(255, 94, 0, 0.4)',
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Step-by-Step Troubleshooting Workflow */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <label className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF]">
                Step-by-Step Resolution Workflow (SOP)
              </label>
              <button
                type="button"
                onClick={addStepField}
                className="font-display text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full text-[#00B2FF] transition cursor-pointer"
                style={{
                  background: 'rgba(0, 178, 255, 0.1)',
                  border: '1px solid rgba(0, 178, 255, 0.4)',
                }}
              >
                + Add Step
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {steps.map((step, index) => (
                <div key={index} className="flex items-center gap-2.5">
                  <span className="font-display text-xs font-bold text-white/60 w-6 text-right shrink-0">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    placeholder={`Enter troubleshooting step ${index + 1}...`}
                    value={step}
                    onChange={(e) => handleStepChange(index, e.target.value)}
                    className="flex-1 rounded-md border border-white/15 bg-black/55 px-4 py-2.5 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStepField(index)}
                      title="Remove step"
                      className="w-9 h-9 rounded-md text-[#FF5E00] transition cursor-pointer shrink-0 flex items-center justify-center"
                      style={{
                        background: 'rgba(255, 94, 0, 0.14)',
                        border: '1px solid rgba(255, 94, 0, 0.4)',
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="font-display flex-1 min-w-[220px] text-xs sm:text-sm font-bold uppercase tracking-wider py-3.5 px-6 rounded-full electric-btn-primary cursor-pointer"
            >
              Save Incident &amp; Publish Runbook
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider py-3.5 px-6 rounded-full text-emerald-300 hover:text-emerald-200 transition cursor-pointer"
              style={{
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(52, 211, 153, 0.45)',
              }}
            >
              ⬇ Download PDF
            </button>
            <button
              type="button"
              onClick={onBack}
              className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider py-3.5 px-7 rounded-full text-white/85 hover:text-white transition cursor-pointer"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {/* Word-Document Formatted Sheet (Used for Live Preview & PDF Export) */}
      <div className="max-w-[920px] mx-auto">
        <div className="text-xs text-white/60 mb-2">
          PDF / Word Format Preview (Click <strong>Download PDF</strong> to save as PDF)
        </div>

        <div
          id="word-format-pdf-sheet"
          className="rounded-lg bg-white text-[#2b303a] p-7 sm:p-10 shadow-2xl"
          style={{ fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif" }}
        >
          <div className="text-right text-[10px] text-[#646e7d] mb-3">
            NOC TM PORTAL &nbsp;|&nbsp; INCIDENT REPORT &amp; SOP TEMPLATE
          </div>

          <h2 className="text-[22px] font-bold text-[#14213d] leading-snug">
            {title.trim() || 'NOC Incident Report & SOP Runbook'}
          </h2>
          <p className="text-[11.5px] italic text-[#0e7490] mt-0.5 mb-5">
            {project.trim() || 'Telekom Malaysia (TM) Project Operations'} &nbsp;•&nbsp; Knowledge Base Record
          </p>

          <div className="text-[14px] font-bold text-[#14213d] border-b-2 border-[#0e7490] pb-1 mb-3">
            Incident Details &amp; Ownership
          </div>

          <table className="w-full border-collapse text-[10.5px] mb-5">
            <tbody>
              <tr className="border-t border-b border-[#cbd5e1]">
                <td className="w-[22%] bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Ticket / Case ID
                </td>
                <td className="w-[28%] px-2.5 py-2 border-r border-[#e2e8f0]">{displayTicket}</td>
                <td className="w-[22%] bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Priority / Severity
                </td>
                <td className="w-[28%] px-2.5 py-2">{priority} | {severity}</td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Incident Status
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">{status}</td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  RCA Status
                </td>
                <td className="px-2.5 py-2">{rcaStatus}</td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Project / Service
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">
                  {project.trim() || 'Telekom Malaysia (TM) Project Operations'}
                </td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Category / Label
                </td>
                <td className="px-2.5 py-2">{category.trim() || 'System / Application level issue'}</td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Reported By
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">{reportedBy.trim() || '—'}</td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  NOC PIC
                </td>
                <td className="px-2.5 py-2">{nocPic.trim() || '—'}</td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Escalated To
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">{escalatedTo.trim() || '—'}</td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Affected Users / Module
                </td>
                <td className="px-2.5 py-2">{affectedUsers.trim() || '—'}</td>
              </tr>
              <tr className="border-b border-[#cbd5e1]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Reported Time
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">{reportedTime.trim() || '—'}</td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Escalated / Resolved Time
                </td>
                <td className="px-2.5 py-2">{escalatedTime.trim() || '—'}</td>
              </tr>
            </tbody>
          </table>

          <h3 className="text-[12px] font-bold text-[#0e7490] mb-1">
            Executive Summary &amp; Operational Impact
          </h3>
          <p className="text-[11px] leading-relaxed mb-1.5">
            <strong className="text-[#14213d]">Summary:</strong>{' '}
            {summary.trim() || 'Enter summary of what occurred, escalation, and current status.'}
          </p>
          <p className="text-[11px] leading-relaxed mb-4">
            <strong className="text-[#14213d]">Impact:</strong>{' '}
            {impact.trim() || 'Describe affected users, modules, and operational impact.'}
          </p>

          <h3 className="text-[12px] font-bold text-[#0e7490] mb-1">
            Case &amp; Escalation Timeline
          </h3>
          {visibleTimeline.length > 0 ? (
            <ul className="list-disc pl-5 text-[11px] leading-relaxed mb-4 space-y-1">
              {visibleTimeline.map((item, i) => (
                <li key={i}>
                  {item.time.trim() && <strong>{item.time.trim()}: </strong>}
                  {item.note.trim()}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-[#646e7d] italic mb-4">No timeline entries added.</p>
          )}

          <h3 className="text-[12px] font-bold text-[#0e7490] mb-1">
            Troubleshooting &amp; Escalation Procedure (SOP)
          </h3>
          {visibleSteps.length > 0 ? (
            <ol className="list-decimal pl-5 text-[11px] leading-relaxed mb-6 space-y-1">
              {visibleSteps.map((step, i) => (
                <li key={i}>{step.trim()}</li>
              ))}
            </ol>
          ) : (
            <p className="text-[11px] text-[#646e7d] italic mb-6">No troubleshooting steps added.</p>
          )}

          <div className="border-t border-[#e2e8f0] pt-2.5 text-center text-[9.5px] text-[#646e7d]">
            Telekom Malaysia (TM) Project Operations &nbsp;•&nbsp; Knowledge Base &amp; Runbook Template
          </div>
        </div>
      </div>
    </div>
  );
}