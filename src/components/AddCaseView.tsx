import React, { useState } from 'react';

interface AddCaseViewProps {
  onBack: () => void;
  onCaseCreated: (newCase: any) => void;
}

export default function AddCaseView({ onBack, onCaseCreated }: AddCaseViewProps) {
  const [title, setTitle] = useState('');
  const [project, setProject] = useState('');
  const [category, setCategory] = useState('Application Error');
  const [severity, setSeverity] = useState('SEV-2 (High)');
  const [impact, setImpact] = useState('');
  const [summary, setSummary] = useState('');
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newIncident = {
      id: `INC-${Math.floor(100 + Math.random() * 900)}`,
      title: title.trim(),
      project: project.trim() || 'General NOC Operations',
      category: category.trim() || 'Application Error',
      severity,
      impact: impact.trim() || 'Standard operational disruption reported.',
      summary: summary.trim() || 'No additional summary provided.',
      steps: steps.map((s) => s.trim()).filter(Boolean)
    };

    onCaseCreated(newIncident);
    setToast(`Incident ${newIncident.id} logged into Knowledge Base.`);
    setTimeout(() => {
      onBack();
    }, 350);
  };

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      {/* Header Bar */}
      <div className="max-w-[820px] mx-auto mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.06em] m-0">
            <span className="text-[#00B2FF]">Create New</span> Incident Ticket
          </h1>
          <p className="text-sm text-white/70 mt-1.5 mb-0">
            Log detailed issue diagnostics, affected projects, and step-by-step resolution workflows.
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

      {/* Form Container */}
      <div
        className="max-w-[820px] mx-auto rounded-xl p-6 sm:p-8 backdrop-blur-md"
        style={{
          background: 'rgba(12, 14, 18, 0.78)',
          border: '1px solid rgba(255, 94, 0, 0.25)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)'
        }}
      >
        {toast && (
          <div
            className="mb-5 px-4 py-3 rounded-lg text-sm font-semibold"
            style={{
              background: 'rgba(0, 178, 255, 0.12)',
              border: '1px solid rgba(0, 178, 255, 0.55)',
              color: '#7dd8ff'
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
              placeholder="e.g. IP Dynamics Gateway Timeout"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
                Affected Project
              </label>
              <input
                type="text"
                placeholder="e.g. Telekom Malaysia (TM) Project Operations"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
              />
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
                <option value="SEV-1 (Critical)" className="bg-[#0e1015] text-white">
                  SEV-1 (Critical)
                </option>
                <option value="SEV-2 (High)" className="bg-[#0e1015] text-white">
                  SEV-2 (High)
                </option>
                <option value="SEV-3 (Medium)" className="bg-[#0e1015] text-white">
                  SEV-3 (Medium)
                </option>
                <option value="SEV-4 (Low)" className="bg-[#0e1015] text-white">
                  SEV-4 (Low)
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-2">
              Category
            </label>
            <input
              type="text"
              placeholder="e.g. Application Error, VoIP / Telephony, Network Outage"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
            />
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
              placeholder="Brief summary of the root cause or symptoms..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition resize-y focus:border-[#00B2FF]"
            />
          </div>

          {/* Dynamic Step-by-Step Troubleshooting Workflow */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <label className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF]">
                Step-by-Step Resolution Workflow
              </label>
              <button
                type="button"
                onClick={addStepField}
                className="font-display text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full text-[#00B2FF] transition cursor-pointer"
                style={{
                  background: 'rgba(0, 178, 255, 0.1)',
                  border: '1px solid rgba(0, 178, 255, 0.4)'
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
                        border: '1px solid rgba(255, 94, 0, 0.4)'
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
              onClick={onBack}
              className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider py-3.5 px-7 rounded-full text-white/85 hover:text-white transition cursor-pointer"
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
  );
}