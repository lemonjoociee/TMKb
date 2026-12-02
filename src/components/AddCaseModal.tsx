import React, { useState } from 'react';

interface AddCaseModalProps {
  onClose: () => void;
  onCaseCreated?: (newCase: any) => void;
}

export default function AddCaseModal({ onClose, onCaseCreated }: AddCaseModalProps) {
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onCaseCreated?.({
      id: `CASE-${Math.floor(100 + Math.random() * 900)}`,
      title: title.trim(),
      severity,
      notes: notes.trim()
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1050] p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[500px] rounded-xl overflow-hidden text-white"
        style={{
          backgroundColor: '#0e1015',
          border: '1px solid rgba(0, 178, 255, 0.4)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b border-white/10"
          style={{ background: 'rgba(255, 255, 255, 0.03)' }}
        >
          <h5 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider m-0 text-[#00B2FF]">
            Add New Incident Case
          </h5>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>

        <div className="p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-1.5">
                Case Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief issue description"
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-2.5 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
              />
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-1.5">
                Severity Level
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/55 px-4 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
              >
                <option value="low" className="bg-[#0e1015] text-white">
                  P4 - Low
                </option>
                <option value="medium" className="bg-[#0e1015] text-white">
                  P3 - Medium
                </option>
                <option value="high" className="bg-[#0e1015] text-white">
                  P2 -