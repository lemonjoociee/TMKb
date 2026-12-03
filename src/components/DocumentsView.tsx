import React, { useState, useEffect, useMemo } from 'react';

interface DocumentsViewProps {
  customIncidents: any[];
  onBack: () => void;
  onUpdateIncident?: (updatedIncident: any) => void;
  onDeleteIncident?: (incidentId: string | number) => void;
}

const SEVERITY_OPTIONS = [
  'SEV-1 (Critical)',
  'SEV-2 (High)',
  'SEV-3 (Medium)',
  'SEV-4 (Low)'
];

export default function DocumentsView({
  customIncidents,
  onBack,
  onUpdateIncident,
  onDeleteIncident
}: DocumentsViewProps) {
  const [incidents, setIncidents] = useState<any[]>(
    Array.isArray(customIncidents) ? customIncidents : []
  );
  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);
  const [editingIncident, setEditingIncident] = useState<any | null>(null);
  const [pdfIncident, setPdfIncident] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [toast, setToast] = useState('');

  const [editId, setEditId] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editProject, setEditProject] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSeverity, setEditSeverity] = useState('SEV-2 (High)');
  const [editStatus, setEditStatus] = useState('Open');
  const [editRcaStatus, setEditRcaStatus] = useState('In Progress');
  const [editReportedBy, setEditReportedBy] = useState('');
  const [editNocPic, setEditNocPic] = useState('');
  const [editEscalatedTo, setEditEscalatedTo] = useState('');
  const [editAffectedUsers, setEditAffectedUsers] = useState('');
  const [editReportedTime, setEditReportedTime] = useState('');
  const [editEscalatedTime, setEditEscalatedTime] = useState('');
  const [editTimelineText, setEditTimelineText] = useState('');
  const [editImpact, setEditImpact] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editStepsText, setEditStepsText] = useState('');

  useEffect(() => {
    setIncidents(Array.isArray(customIncidents) ? customIncidents : []);
  }, [customIncidents]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return incidents.filter((incident) => {
      const matchesSeverity =
        severityFilter === 'ALL' ||
        (incident.severity && incident.severity.toUpperCase().includes(severityFilter));

      if (!matchesSeverity) return false;
      if (!q) return true;

      const inId = String(incident.id || '').toLowerCase().includes(q);
      const inTitle = incident.title?.toLowerCase().includes(q);
      const inProject = incident.project?.toLowerCase().includes(q);
      const inCategory = incident.category?.toLowerCase().includes(q);
      const inSummary = incident.summary?.toLowerCase().includes(q);
      const inImpact = incident.impact?.toLowerCase().includes(q);
      const inSteps =
        Array.isArray(incident.steps) &&
        incident.steps.some((step: string) => step.toLowerCase().includes(q));

      return inId || inTitle || inProject || inCategory || inSummary || inImpact || inSteps;
    });
  }, [incidents, searchQuery, severityFilter]);

  const handleDownloadPdf = (e: React.MouseEvent | null, incident: any) => {
    if (e) e.stopPropagation();
    if (!incident) return;

    const cleanId = String(incident.id || 'REPORT').replace(/^#/, '');
    const prevTitle = document.title;
    document.title = `NOC_Incident_Report_${cleanId}`;
    setPdfIncident(incident);

    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = prevTitle;
        setPdfIncident(null);
      }, 400);
    }, 120);
  };

  const handleOpenEdit = (e: React.MouseEvent, incident: any) => {
    e.stopPropagation();
    setEditingIncident(incident);
    setEditId(String(incident.id || ''));
    setEditTitle(incident.title || '');
    setEditProject(incident.project || '');
    setEditCategory(incident.category || '');
    setEditSeverity(incident.severity || 'SEV-2 (High)');
    setEditStatus(incident.status || 'Open');
    setEditRcaStatus(incident.rca_status || incident.rcaStatus || 'In Progress');
    setEditReportedBy(incident.reported_by || incident.reportedBy || '');
    setEditNocPic(incident.noc_pic || incident.nocPic || '');
    setEditEscalatedTo(incident.escalated_to || incident.escalatedTo || '');
    setEditAffectedUsers(incident.affected_users || incident.affectedUsers || '');
    setEditReportedTime(incident.reported_time || incident.reportedTime || '');
    setEditEscalatedTime(incident.escalated_time || incident.escalatedTime || '');
    setEditTimelineText(
      Array.isArray(incident.timeline) ? incident.timeline.join('\n') : ''
    );
    setEditImpact(incident.impact || '');
    setEditSummary(incident.summary || '');
    setEditStepsText(Array.isArray(incident.steps) ? incident.steps.join('\n') : '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIncident) return;

    const parsedSteps = editStepsText
      .split('\n')
      .map((s) => s.replace(/^\d+[\).\-\s]+/, '').trim())
      .filter(Boolean);

    const parsedTimeline = editTimelineText
      .split('\n')
      .map((t) => t.replace(/^[•\-]\s*/, '').trim())
      .filter(Boolean);

    const updatedItem = {
      ...editingIncident,
      id: editId.trim() || editingIncident.id,
      title: editTitle.trim(),
      project: editProject.trim(),
      category: editCategory.trim(),
      severity: editSeverity,
      status: editStatus,
      rca_status: editRcaStatus,
      reported_by: editReportedBy.trim(),
      noc_pic: editNocPic.trim(),
      escalated_to: editEscalatedTo.trim(),
      affected_users: editAffectedUsers.trim(),
      reported_time: editReportedTime.trim(),
      escalated_time: editEscalatedTime.trim(),
      timeline: parsedTimeline,
      impact: editImpact.trim(),
      summary: editSummary.trim(),
      steps: parsedSteps
    };

    setIncidents((prev) =>
      prev.map((item) => (item.id === editingIncident.id ? updatedItem : item))
    );

    if (selectedIncident?.id === editingIncident.id) {
      setSelectedIncident(updatedItem);
    }

    onUpdateIncident?.(updatedItem);
    setEditingIncident(null);
    showToast(`Updated runbook "${updatedItem.title}".`);
  };

  const handleDelete = (e: React.MouseEvent, incident: any) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Delete runbook "${incident.id} — ${incident.title}"?`
    );
    if (!confirmed) return;

    setIncidents((prev) => prev.filter((item) => item.id !== incident.id));
    if (selectedIncident?.id === incident.id) {
      setSelectedIncident(null);
    }

    onDeleteIncident?.(incident.id);
    showToast(`Deleted runbook "${incident.title}".`);
  };

  const targetPdf = pdfIncident || selectedIncident;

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
          #doc-word-pdf-sheet,
          #doc-word-pdf-sheet * {
            visibility: visible;
          }
          #doc-word-pdf-sheet {
            display: block !important;
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #2b303a !important;
            font-family: Calibri, 'Segoe UI', Arial, sans-serif !important;
          }
        }
      `}</style>

      {/* Hidden Print Sheet Matching Word Template Format */}
      {targetPdf && (
        <div
          id="doc-word-pdf-sheet"
          className="hidden bg-white text-[#2b303a]"
          style={{ fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif" }}
        >
          <div className="text-right text-[10px] text-[#646e7d] mb-3">
            NOC TM PORTAL &nbsp;|&nbsp; INCIDENT REPORT &amp; SOP TEMPLATE
          </div>

          <h2 className="text-[22px] font-bold text-[#14213d] leading-snug">
            {targetPdf.title || 'NOC Incident Report & SOP Runbook'}
          </h2>
          <p className="text-[11.5px] italic text-[#0e7490] mt-0.5 mb-5">
            {targetPdf.project || 'Telekom Malaysia (TM) Project Operations'} &nbsp;•&nbsp; Knowledge Base Record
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
                <td className="w-[28%] px-2.5 py-2 border-r border-[#e2e8f0]">
                  {targetPdf.id || '—'}
                </td>
                <td className="w-[22%] bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Priority / Severity
                </td>
                <td className="w-[28%] px-2.5 py-2">
                  {targetPdf.severity || '—'}
                </td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Incident Status
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">
                  {targetPdf.status || 'Open'}
                </td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  RCA Status
                </td>
                <td className="px-2.5 py-2">
                  {targetPdf.rca_status || targetPdf.rcaStatus || 'In Progress'}
                </td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Project / Service
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">
                  {targetPdf.project || 'Telekom Malaysia (TM) Project Operations'}
                </td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Category / Label
                </td>
                <td className="px-2.5 py-2">
                  {targetPdf.category || 'System / Application level issue'}
                </td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Reported By
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">
                  {targetPdf.reported_by || targetPdf.reportedBy || '—'}
                </td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  NOC PIC
                </td>
                <td className="px-2.5 py-2">
                  {targetPdf.noc_pic || targetPdf.nocPic || '—'}
                </td>
              </tr>
              <tr className="border-b border-[#e2e8f0]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Escalated To
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">
                  {targetPdf.escalated_to || targetPdf.escalatedTo || '—'}
                </td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Affected Users / Module
                </td>
                <td className="px-2.5 py-2">
                  {targetPdf.affected_users || targetPdf.affectedUsers || '—'}
                </td>
              </tr>
              <tr className="border-b border-[#cbd5e1]">
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Reported Time
                </td>
                <td className="px-2.5 py-2 border-r border-[#e2e8f0]">
                  {targetPdf.reported_time || targetPdf.reportedTime || '—'}
                </td>
                <td className="bg-[#f1f5f9] font-bold text-[#14213d] px-2.5 py-2 border-r border-[#e2e8f0]">
                  Escalated / Resolved Time
                </td>
                <td className="px-2.5 py-2">
                  {targetPdf.escalated_time || targetPdf.escalatedTime || '—'}
                </td>
              </tr>
            </tbody>
          </table>

          <h3 className="text-[12px] font-bold text-[#0e7490] mb-1">
            Executive Summary &amp; Operational Impact
          </h3>
          <p className="text-[11px] leading-relaxed mb-1.5">
            <strong className="text-[#14213d]">Summary:</strong> {targetPdf.summary || '—'}
          </p>
          <p className="text-[11px] leading-relaxed mb-4">
            <strong className="text-[#14213d]">Impact:</strong> {targetPdf.impact || '—'}
          </p>

          {Array.isArray(targetPdf.timeline) && targetPdf.timeline.length > 0 && (
            <>
              <h3 className="text-[12px] font-bold text-[#0e7490] mb-1">
                Case &amp; Escalation Timeline
              </h3>
              <ul className="list-disc pl-5 text-[11px] leading-relaxed mb-4 space-y-1">
                {targetPdf.timeline.map((entry: string, idx: number) => (
                  <li key={idx}>{entry}</li>
                ))}
              </ul>
            </>
          )}

          <h3 className="text-[12px] font-bold text-[#0e7490] mb-1">
            Troubleshooting &amp; Escalation Procedure (SOP)
          </h3>
          {Array.isArray(targetPdf.steps) && targetPdf.steps.length > 0 ? (
            <ol className="list-decimal pl-5 text-[11px] leading-relaxed mb-6 space-y-1">
              {targetPdf.steps.map((step: string, idx: number) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          ) : (
            <p className="text-[11px] text-[#646e7d] italic mb-6">No steps documented.</p>
          )}

          <div className="border-t border-[#e2e8f0] pt-2.5 text-center text-[9.5px] text-[#646e7d]">
            Telekom Malaysia (TM) Project Operations &nbsp;•&nbsp; Knowledge Base &amp; Runbook Template
          </div>
        </div>
      )}

      <div className="max-w-[1000px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.06em] m-0">
              <span className="text-[#00B2FF]">Knowledge Base</span> / Runbooks
            </h1>
            <p className="text-sm text-white/75 mt-1.5 mb-0">
              Official operations runbooks and logged incident resolution workflows.
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-md text-white transition cursor-pointer backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.78)',
              border: '1px solid rgba(255, 94, 0, 0.35)'
            }}
          >
            ← Back to Portal
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative flex-1 min-w-[260px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Incident ID (e.g. INC-101), title, project, or resolution step..."
              className="w-full rounded-md border border-white/15 bg-black/55 pl-4 pr-10 py-3 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-white/60 hover:text-white cursor-pointer text-base"
              >
                ✕
              </button>
            )}
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-md px-4 py-3 text-xs sm:text-sm font-semibold text-[#00B2FF] outline-none cursor-pointer backdrop-blur-md"
            style={{
              background: 'rgba(12, 14, 18, 0.85)',
              border: '1px solid rgba(255, 94, 0, 0.32)'
            }}
          >
            <option value="ALL" className="bg-[#0e1015] text-white">
              All Severities ({incidents.length})
            </option>
            <option value="SEV-1" className="bg-[#0e1015] text-white">
              SEV-1 (Critical)
            </option>
            <option value="SEV-2" className="bg-[#0e1015] text-white">
              SEV-2 (High)
            </option>
            <option value="SEV-3" className="bg-[#0e1015] text-white">
              SEV-3 (Medium)
            </option>
            <option value="SEV-4" className="bg-[#0e1015] text-white">
              SEV-4 (Low)
            </option>
          </select>

          {(searchQuery || severityFilter !== 'ALL') && (
            <span className="text-xs font-semibold text-[#00B2FF]">
              Showing {filteredIncidents.length} of {incidents.length}
            </span>
          )}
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

        <div className="flex flex-col gap-4">
          {filteredIncidents.length === 0 ? (
            <div
              className="rounded-xl p-10 text-center text-white/75 backdrop-blur-md"
              style={{
                background: 'rgba(12, 14, 18, 0.76)',
                border: '1px solid rgba(255, 94, 0, 0.25)'
              }}
            >
              <p className="m-0 mb-3 text-base font-semibold text-white">
                No matching runbooks found.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSeverityFilter('ALL');
                }}
                className="text-xs font-semibold px-4 py-2 rounded-md text-[#00B2FF] cursor-pointer"
                style={{
                  background: 'rgba(0, 178, 255, 0.12)',
                  border: '1px solid rgba(0, 178, 255, 0.4)'
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredIncidents.map((incident) => (
              <div
                key={incident.id}
                onClick={() => setSelectedIncident(incident)}
                className="rounded-xl px-6 py-5 backdrop-blur-md cursor-pointer transition flex flex-wrap items-center justify-between gap-4"
                style={{
                  background: 'rgba(12, 14, 18, 0.76)',
                  border: '1px solid rgba(255, 94, 0, 0.25)',
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.5)'
                }}
              >
                <div className="flex flex-col gap-1.5 max-w-full sm:max-w-[70%]">
                  <div className="flex items-center gap-2.5 flex-wrap text-xs">
                    <span className="font-bold text-[#00B2FF]">
                      {incident.id}
                    </span>
                    <span className="text-white/35">•</span>
                    <span className="text-white/75">{incident.project}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white m-0">{incident.title}</h3>
                  <p className="text-sm text-white/70 m-0 truncate">{incident.summary}</p>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-2.5">
                  <span
                    className="text-xs font-semibold px-3 py-1 rounded text-[#FF5E00]"
                    style={{
                      background: 'rgba(255, 94, 0, 0.14)',
                      border: '1px solid rgba(255, 94, 0, 0.4)'
                    }}
                  >
                    {incident.severity}
                  </span>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={(e) => handleDownloadPdf(e, incident)}
                      className="text-xs font-semibold px-3 py-1 rounded text-emerald-300 transition cursor-pointer"
                      style={{
                        background: 'rgba(16, 185, 129, 0.14)',
                        border: '1px solid rgba(52, 211, 153, 0.45)'
                      }}
                    >
                      PDF
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleOpenEdit(e, incident)}
                      className="text-xs font-semibold px-3 py-1 rounded text-white transition cursor-pointer"
                      style={{
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.2)'
                      }}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, incident)}
                      className="text-xs font-semibold px-3 py-1 rounded text-[#FF5E00] transition cursor-pointer"
                      style={{
                        background: 'rgba(255, 94, 0, 0.14)',
                        border: '1px solid rgba(255, 94, 0, 0.45)'
                      }}
                    >
                      Delete
                    </button>

                    <span className="text-xs font-semibold text-[#00B2FF] ml-1">
                      View Runbook →
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* View Runbook Modal — Structured Matching PDF Layout */}
      {selectedIncident && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1000] p-5"
          onClick={() => setSelectedIncident(null)}
        >
          <div
            className="w-full max-w-[780px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-8 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(0, 178, 255, 0.4)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Running Header + Title + Close Button */}
            <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-white/10">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45 mb-1.5">
                  NOC TM PORTAL &nbsp;|&nbsp; INCIDENT REPORT &amp; SOP TEMPLATE
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold m-0 text-white">
                  {selectedIncident.title}
                </h2>
                <p className="text-xs italic text-[#00B2FF] mt-1 mb-0">
                  {selectedIncident.project || 'Telekom Malaysia (TM) Project Operations'} • Knowledge Base Record
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center cursor-pointer text-base shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Section 1: Incident Details & Ownership (6-Row x 4-Column Grid Matching PDF) */}
            <div className="mb-6">
              <h3 className="text-sm font-bold text-white pb-1.5 mb-3 mt-0 border-b-2 border-[#00B2FF]/70">
                Incident Details &amp; Ownership
              </h3>

              <div
                className="overflow-x-auto rounded-lg"
                style={{ border: '1px solid rgba(255, 255, 255, 0.14)' }}
              >
                <table className="w-full border-collapse text-xs sm:text-[13px] text-left">
                  <tbody>
                    <tr className="border-b border-white/10">
                      <th className="w-[22%] bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Ticket / Case ID
                      </th>
                      <td className="w-[28%] px-3 py-2.5 text-white border-r border-white/10">
                        {selectedIncident.id || '—'}
                      </td>
                      <th className="w-[22%] bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Priority / Severity
                      </th>
                      <td className="w-[28%] px-3 py-2.5 text-[#FF5E00] font-semibold">
                        {selectedIncident.severity || '—'}
                      </td>
                    </tr>

                    <tr className="border-b border-white/10">
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Incident Status
                      </th>
                      <td className="px-3 py-2.5 text-white/90 border-r border-white/10">
                        {selectedIncident.status || 'Open'}
                      </td>
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        RCA Status
                      </th>
                      <td className="px-3 py-2.5 text-white/90">
                        {selectedIncident.rca_status || selectedIncident.rcaStatus || 'In Progress'}
                      </td>
                    </tr>

                    <tr className="border-b border-white/10">
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Project / Service
                      </th>
                      <td className="px-3 py-2.5 text-white/90 border-r border-white/10">
                        {selectedIncident.project || 'Telekom Malaysia (TM) Project Operations'}
                      </td>
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Category / Label
                      </th>
                      <td className="px-3 py-2.5 text-white/90">
                        {selectedIncident.category || 'System / Application level issue'}
                      </td>
                    </tr>

                    <tr className="border-b border-white/10">
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Reported By
                      </th>
                      <td className="px-3 py-2.5 text-white/90 border-r border-white/10">
                        {selectedIncident.reported_by || selectedIncident.reportedBy || '—'}
                      </td>
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        NOC PIC
                      </th>
                      <td className="px-3 py-2.5 text-white/90">
                        {selectedIncident.noc_pic || selectedIncident.nocPic || '—'}
                      </td>
                    </tr>

                    <tr className="border-b border-white/10">
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Escalated To
                      </th>
                      <td className="px-3 py-2.5 text-white/90 border-r border-white/10">
                        {selectedIncident.escalated_to || selectedIncident.escalatedTo || '—'}
                      </td>
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Affected Users / Module
                      </th>
                      <td className="px-3 py-2.5 text-white/90">
                        {selectedIncident.affected_users || selectedIncident.affectedUsers || '—'}
                      </td>
                    </tr>

                    <tr>
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Reported Time
                      </th>
                      <td className="px-3 py-2.5 text-white/90 border-r border-white/10">
                        {selectedIncident.reported_time || selectedIncident.reportedTime || '—'}
                      </td>
                      <th className="bg-white/[0.06] font-bold text-[#00B2FF] px-3 py-2.5 border-r border-white/10">
                        Escalated / Resolved Time
                      </th>
                      <td className="px-3 py-2.5 text-white/90">
                        {selectedIncident.escalated_time || selectedIncident.escalatedTime || '—'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Executive Summary & Operational Impact */}
            <div className="mb-6">
              <h3 className="text-sm font-bold text-[#00B2FF] mb-2 mt-0">
                Executive Summary &amp; Operational Impact
              </h3>
              <div
                className="rounded-lg p-4 flex flex-col gap-2 text-sm text-white/90 leading-relaxed"
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                <p className="m-0">
                  <strong className="text-white">Summary:</strong> {selectedIncident.summary || '—'}
                </p>
                <p className="m-0">
                  <strong className="text-[#FF5E00]">Impact:</strong> {selectedIncident.impact || '—'}
                </p>
              </div>
            </div>

            {/* Section 3: Case & Escalation Timeline (When Present) */}
            {Array.isArray(selectedIncident.timeline) && selectedIncident.timeline.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-[#00B2FF] mb-2 mt-0">
                  Case &amp; Escalation Timeline
                </h3>
                <ul
                  className="list-disc pl-6 rounded-lg py-3 pr-4 text-sm text-white/90 leading-relaxed space-y-1.5 m-0"
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.1)'
                  }}
                >
                  {selectedIncident.timeline.map((entry: string, idx: number) => (
                    <li key={idx}>{entry}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Section 4: Troubleshooting & Escalation Procedure (SOP) */}
            <div className="mb-6">
              <h3 className="text-sm font-bold text-[#00B2FF] mb-2 mt-0">
                Troubleshooting &amp; Escalation Procedure (SOP)
              </h3>
              {Array.isArray(selectedIncident.steps) && selectedIncident.steps.length > 0 ? (
                <ol
                  className="list-decimal pl-6 rounded-lg py-3 pr-4 text-sm text-white/90 leading-relaxed space-y-1.5 m-0"
                  style={{
                    background: 'rgba(0, 178, 255, 0.05)',
                    border: '1px solid rgba(0, 178, 255, 0.22)'
                  }}
                >
                  {selectedIncident.steps.map((step: string, idx: number) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-white/50 italic m-0">No steps documented.</p>
              )}
            </div>

            {/* Footer Note + Action Buttons */}
            <div className="text-center text-[11px] text-white/45 pb-4 mb-5 border-b border-white/10">
              Telekom Malaysia (TM) Project Operations • Knowledge Base &amp; Runbook Template
            </div>

            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => handleDownloadPdf(null, selectedIncident)}
                className="text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-md text-emerald-300 transition cursor-pointer"
                style={{
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1px solid rgba(52, 211, 153, 0.45)'
                }}
              >
                ⬇ Download PDF
              </button>
              <button
                type="button"
                onClick={(e) => {
                  const target = selectedIncident;
                  setSelectedIncident(null);
                  handleOpenEdit(e, target);
                }}
                className="text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-md text-white transition cursor-pointer"
                style={{
                  background: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(255, 94, 0, 0.35)'
                }}
              >
                Edit Runbook
              </button>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-md electric-btn-primary cursor-pointer"
              >
                Close Runbook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Runbook Modal */}
      {editingIncident && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1001] p-5"
          onClick={() => setEditingIncident(null)}
        >
          <div
            className="w-full max-w-[620px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(255, 94, 0, 0.45)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#00B2FF] m-0 mb-5">
              Edit Runbook — {editingIncident.id}
            </h2>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Ticket / Case ID
                  </label>
                  <input
                    type="text"
                    required
                    value={editId}
                    onChange={(e) => setEditId(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Priority / Severity
                  </label>
                  <select
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                  >
                    {SEVERITY_OPTIONS.map((sev) => (
                      <option key={sev} value={sev} className="bg-[#0e1015] text-white">
                        {sev}
                      </option>
                    ))}
                    {!SEVERITY_OPTIONS.includes(editSeverity) && editSeverity && (
                      <option value={editSeverity} className="bg-[#0e1015] text-white">
                        {editSeverity}
                      </option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Incident Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  >
                    <option value="Open" className="bg-[#0e1015] text-white">Open</option>
                    <option value="Investigating" className="bg-[#0e1015] text-white">Investigating</option>
                    <option value="Escalated" className="bg-[#0e1015] text-white">Escalated</option>
                    <option value="Resolved" className="bg-[#0e1015] text-white">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    RCA Status
                  </label>
                  <select
                    value={editRcaStatus}
                    onChange={(e) => setEditRcaStatus(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  >
                    <option value="Not Started" className="bg-[#0e1015] text-white">Not Started</option>
                    <option value="In Progress" className="bg-[#0e1015] text-white">In Progress</option>
                    <option value="Completed" className="bg-[#0e1015] text-white">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Project / Service
                  </label>
                  <input
                    type="text"
                    value={editProject}
                    onChange={(e) => setEditProject(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Category / Label
                  </label>
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Reported By
                  </label>
                  <input
                    type="text"
                    value={editReportedBy}
                    onChange={(e) => setEditReportedBy(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    NOC PIC
                  </label>
                  <input
                    type="text"
                    value={editNocPic}
                    onChange={(e) => setEditNocPic(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Escalated To
                  </label>
                  <input
                    type="text"
                    value={editEscalatedTo}
                    onChange={(e) => setEditEscalatedTo(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Affected Users / Module
                  </label>
                  <input
                    type="text"
                    value={editAffectedUsers}
                    onChange={(e) => setEditAffectedUsers(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Reported Time
                  </label>
                  <input
                    type="text"
                    value={editReportedTime}
                    onChange={(e) => setEditReportedTime(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                    Escalated / Resolved Time
                  </label>
                  <input
                    type="text"
                    value={editEscalatedTime}
                    onChange={(e) => setEditEscalatedTime(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                  Executive Summary
                </label>
                <textarea
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF] resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                  Operational Impact
                </label>
                <textarea
                  rows={2}
                  value={editImpact}
                  onChange={(e) => setEditImpact(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00] resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                  Case &amp; Escalation Timeline (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editTimelineText}
                  onChange={(e) => setEditTimelineText(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF] resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1">
                  Troubleshooting &amp; Escalation Procedure (SOP) (one per line)
                </label>
                <textarea
                  rows={4}
                  value={editStepsText}
                  onChange={(e) => setEditStepsText(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF] resize-y"
                />
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="submit"
                  className="flex-1 text-xs sm:text-sm font-semibold py-3 rounded-md electric-btn-primary cursor-pointer"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingIncident(null)}
                  className="flex-1 text-xs sm:text-sm font-semibold py-3 rounded-md text-white/80 hover:text-white cursor-pointer"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.15)'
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