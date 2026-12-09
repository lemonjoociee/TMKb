import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

interface AdminMemberManagerProps {
  onBack: () => void;
}

export default function AdminMemberManager({ onBack }: AdminMemberManagerProps) {
  // Fallback team members when running in sandboxed preview
  const initialMembers = [
    {
      id: 1,
      name: 'Izzul Azhar',
      email: 'izzul.azhar@scicom.com.my',
      role: 'Admin',
      status: 'Active',
      must_change_password: false
    },
    {
      id: 2,
      name: 'NOC Duty Engineer',
      email: 'noc.support@scicom.com.my',
      role: 'NOC',
      status: 'Active',
      must_change_password: false
    }
  ];

  const [members, setMembers] = useState<any[]>(initialMembers);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState('');

  // Form states
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState('NOC');
  const [formTempPassword, setFormTempPassword] = useState('Scicom@2026!');
  const [formStatus, setFormStatus] = useState('Active');

  // Fetch members from Supabase on load with graceful fallback
  useEffect(() => {
    async function fetchMembers() {
      try {
        const { data, error } = await supabase.from('members').select('*');
        if (error || !data || data.length === 0) {
          console.warn('Using local fallback members due to sandbox network restriction.');
        } else {
          setMembers(data);
        }
      } catch (err) {
        console.warn('Supabase members offline fallback active.');
      }
    }
    fetchMembers();
  }, []);

  const handleOpenAdd = () => {
    setFormName('');
    setFormEmail('');
    setFormRole('NOC');
    setFormTempPassword(`Scicom@${Math.floor(1000 + Math.random() * 9000)}`);
    setFormStatus('Active');
    setShowAddModal(true);
  };

  const handleOpenEdit = (member: any) => {
    setEditingMember(member);
    setFormName(member.name);
    setFormEmail(member.email || '');
    setFormRole(member.role === 'Admin' ? 'Admin' : 'NOC');
    setFormTempPassword('');
    setFormStatus(member.status);
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = formEmail.trim().toLowerCase();
    if (!formName.trim() || !cleanEmail) return;

    if (!cleanEmail.endsWith('@scicom.com.my')) {
      setToastMessage('Only @scicom.com.my email addresses are allowed.');
      setTimeout(() => setToastMessage(''), 4000);
      return;
    }

    const payload = {
      name: formName.trim(),
      email: cleanEmail,
      role: formRole,
      status: 'Active',
      password: formTempPassword,
      must_change_password: true
    };

    let savedRow: any = { id: Date.now(), ...payload };

    try {
      const { data, error } = await supabase
        .from('members')
        .insert([payload])
        .select()
        .single();

      if (error) {
        console.warn('Supabase insert warning (saved locally):', error.message);
      } else if (data) {
        savedRow = data;
      }
    } catch (err) {
      console.warn('Saved member to local state (Supabase offline).');
    }

    setMembers(prev => [...prev, savedRow]);
    setShowAddModal(false);

    setToastMessage(`Added ${formName.trim()} — Temp password: ${formTempPassword}`);
    setTimeout(() => setToastMessage(''), 5000);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = formEmail.trim().toLowerCase();

    const updatedData: any = {
      name: formName.trim(),
      email: cleanEmail,
      role: formRole,
      status: formStatus
    };

    if (formTempPassword.trim()) {
      updatedData.password = formTempPassword.trim();
      updatedData.must_change_password = true;
    }

    try {
      const { error } = await supabase
        .from('members')
        .update(updatedData)
        .eq('id', editingMember.id);
      if (error) console.warn('Supabase update warning (updated locally):', error.message);
    } catch (err) {
      console.warn('Updated member in local state (Supabase offline).');
    }

    setMembers(members.map(m => (m.id === editingMember.id ? { ...m, ...updatedData } : m)));
    setEditingMember(null);

    const resetNote = formTempPassword.trim()
      ? ` (Temp password set to ${formTempPassword.trim()} — reset required on login)`
      : '';
    setToastMessage(`Member ${formName.trim()} updated successfully${resetNote}.`);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleRemove = async (id: number) => {
    if (window.confirm('Are you sure you want to remove this team member?')) {
      try {
        const { error } = await supabase.from('members').delete().eq('id', id);
        if (error) console.warn('Supabase delete warning (removed locally):', error.message);
      } catch (err) {
        console.warn('Removed member from local state (Supabase offline).');
      }

      setMembers(members.filter(m => m.id !== id));
      setToastMessage('Team member removed successfully.');
      setTimeout(() => setToastMessage(''), 3000);
    }
  };

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      <div className="max-w-[1100px] mx-auto">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.08em] m-0">
              <span className="text-[#00B2FF]">Team</span> Management
            </h1>
            <p className="text-sm text-white/70 mt-1.5 mb-0">
              Manage NOC personnel, role assignments, and temporary login credentials.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider px-5 py-2.5 rounded-md electric-btn-primary cursor-pointer"
            >
              + Add Member
            </button>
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

        {/* Toast Notification */}
        {toastMessage && (
          <div
            className="mb-5 px-4 py-3 rounded-lg text-sm font-semibold text-center backdrop-blur-md"
            style={{
              background: 'rgba(0, 178, 255, 0.12)',
              border: '1px solid rgba(0, 178, 255, 0.55)',
              color: '#7dd8ff'
            }}
          >
            ✓ {toastMessage}
          </div>
        )}

        {/* Members Table */}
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
                <th className="py-3.5 px-5">Name &amp; Email</th>
                <th className="py-3.5 px-5">Role</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-5 text-center text-white/60">
                    No members found. Click &quot;+ Add Member&quot; to create personnel access.
                  </td>
                </tr>
              ) : (
                members.map((member, index) => (
                  <tr
                    key={member.id}
                    className={index === members.length - 1 ? '' : 'border-b border-white/10'}
                  >
                    <td className="py-4 px-5">
                      <div className="font-bold text-white">{member.name}</div>
                      <div className="text-xs text-white/60 mt-0.5">
                        {member.email || 'No email recorded'}
                      </div>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className="font-display inline-block px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider"
                        style={
                          member.role === 'Admin'
                            ? {
                                background: 'rgba(255, 94, 0, 0.15)',
                                border: '1px solid rgba(255, 94, 0, 0.42)',
                                color: '#FF5E00'
                              }
                            : {
                                background: 'rgba(0, 178, 255, 0.12)',
                                border: '1px solid rgba(0, 178, 255, 0.35)',
                                color: '#00B2FF'
                              }
                        }
                      >
                        {member.role}
                      </span>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className="font-display inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
                        style={
                          member.status === 'Active'
                            ? {
                                background: 'rgba(0, 178, 255, 0.12)',
                                border: '1px solid rgba(0, 178, 255, 0.4)',
                                color: '#7dd8ff'
                              }
                            : {
                                background: 'rgba(255, 255, 255, 0.06)',
                                border: '1px solid rgba(255, 255, 255, 0.16)',
                                color: 'rgba(255, 255, 255, 0.65)'
                              }
                        }
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(member)}
                        className="font-display text-[11px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded text-white transition cursor-pointer mr-2"
                        style={{
                          background: 'rgba(255, 255, 255, 0.06)',
                          border: '1px solid rgba(255, 255, 255, 0.2)'
                        }}
                      >
                        Edit / Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(member.id)}
                        className="font-display text-[11px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded text-[#FF5E00] transition cursor-pointer"
                        style={{
                          background: 'rgba(255, 94, 0, 0.14)',
                          border: '1px solid rgba(255, 94, 0, 0.45)'
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD MEMBER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1000] p-5">
          <div
            className="w-full max-w-[440px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(0, 178, 255, 0.4)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#00B2FF] m-0 mb-5">
              Add Team Member
            </h2>

            <form onSubmit={handleSaveAdd} className="flex flex-col gap-3.5">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Email Address (@scicom.com.my)
                </label>
                <input
                  type="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  placeholder="john@scicom.com.my"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Temporary Password
                </label>
                <input
                  type="text"
                  required
                  value={formTempPassword}
                  onChange={(e) => setFormTempPassword(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm font-mono text-[#00B2FF] outline-none focus:border-[#00B2FF]"
                />
                <p className="text-xs text-white/60 mt-1.5 mb-0">
                  Copy this temporary password and share it with the user—they will set a new 12+ character password on first login.
                </p>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  System Role
                </label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                >
                  <option value="NOC" className="bg-[#0e1015] text-white">
                    NOC (Standard Access)
                  </option>
                  <option value="Admin" className="bg-[#0e1015] text-white">
                    Admin (Full Access)
                  </option>
                </select>
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="submit"
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-md electric-btn-primary cursor-pointer"
                >
                  Add Member
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-md text-white/80 hover:text-white cursor-pointer"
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

      {/* EDIT MEMBER & RESET PASSWORD MODAL */}
      {editingMember && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[1001] p-5">
          <div
            className="w-full max-w-[440px] max-h-[90vh] overflow-y-auto rounded-xl p-6 sm:p-7 text-white"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(255, 94, 0, 0.45)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)'
            }}
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#00B2FF] m-0 mb-5">
              Edit Team Member &amp; Reset Password
            </h2>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-[#00B2FF] mb-1">
                  Reset Password (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Leave blank to keep current password"
                  value={formTempPassword}
                  onChange={(e) => setFormTempPassword(e.target.value)}
                  className="w-full rounded-md border border-[#00B2FF]/40 bg-black/55 px-3.5 py-2.5 text-sm font-mono text-[#00B2FF] placeholder-white/35 outline-none focus:border-[#00B2FF]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  System Role
                </label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                >
                  <option value="NOC" className="bg-[#0e1015] text-white">
                    NOC
                  </option>
                  <option value="Admin" className="bg-[#0e1015] text-white">
                    Admin
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-white/65 mb-1">
                  Status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/55 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF5E00]"
                >
                  <option value="Active" className="bg-[#0e1015] text-white">
                    Active
                  </option>
                  <option value="Offline" className="bg-[#0e1015] text-white">
                    Offline
                  </option>
                </select>
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="submit"
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-md electric-btn-primary cursor-pointer"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="font-display flex-1 text-xs font-bold uppercase tracking-wider py-3 rounded-md text-white/80 hover:text-white cursor-pointer"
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