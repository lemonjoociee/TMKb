import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';

interface ProfileViewProps {
  onBack: () => void;
  userEmail?: string;
  userName?: string;
  userRoleTitle?: string;
  userAvatarUrl?: string;
  onProfileUpdated?: (updated: {
    fullName: string;
    email: string;
    roleTitle?: string;
    avatarUrl?: string;
  }) => void;
}

export default function ProfileView({
  onBack,
  userEmail = 'izzul.azhar@scicom.com.my',
  userName = 'Muhammad Izzul Dinie Bin Azhar',
  userRoleTitle = 'NOC - Executive',
  userAvatarUrl = '',
  onProfileUpdated
}: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [memberId, setMemberId] = useState<number | null>(null);
  const [fullName, setFullName] = useState(userName);
  const [email, setEmail] = useState(userEmail);
  const [roleTitle, setRoleTitle] = useState(userRoleTitle);
  const [avatarUrl, setAvatarUrl] = useState(userAvatarUrl);
  const [dbPassword, setDbPassword] = useState<string>('');
  const [isAvatarPreviewOpen, setIsAvatarPreviewOpen] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!isAvatarPreviewOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAvatarPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAvatarPreviewOpen]);

  useEffect(() => {
    let active = true;
    async function loadMemberRow() {
      if (!userEmail) return;
      try {
        const { data, error } = await supabase
          .from('members')
          .select('id, name, email, role, password, avatar_url')
          .eq('email', userEmail)
          .single();

        if (!error && data && active) {
          setMemberId(data.id);
          if (data.name) setFullName(data.name);
          if (data.email) setEmail(data.email);
          if (typeof data.password === 'string') setDbPassword(data.password);
          if (typeof data.avatar_url === 'string' && data.avatar_url) {
            setAvatarUrl(data.avatar_url);
          }
        }
      } catch {
        // Keep initial props if offline or in sandbox
      }
    }
    loadMemberRow();
    return () => {
      active = false;
    };
  }, [userEmail]);

  const initials =
    (fullName || 'MN')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'MN';

  const persistAvatarToMember = async (nextUrl: string) => {
    const targetEmail = email.trim() || userEmail;
    try {
      const query = supabase.from('members').update({ avatar_url: nextUrl });
      const { error } = memberId
        ? await query.eq('id', memberId)
        : await query.eq('email', targetEmail);

      if (error) throw error;
      onProfileUpdated?.({
        fullName: fullName.trim(),
        email: targetEmail,
        roleTitle: roleTitle.trim(),
        avatarUrl: nextUrl
      });
      setStatusMessage({
        type: 'success',
        text: nextUrl ? 'Profile picture updated.' : 'Profile picture removed.'
      });
    } catch (err: any) {
      onProfileUpdated?.({
        fullName: fullName.trim(),
        email: targetEmail,
        roleTitle: roleTitle.trim(),
        avatarUrl: nextUrl
      });
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Could not save picture to database.'
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingAvatar) return;

    if (!file.type.startsWith('image/')) {
      setStatusMessage({ type: 'error', text: 'Please select a valid image file (PNG, JPG, WEBP).' });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setStatusMessage({ type: 'error', text: 'Image must be 2 MB or smaller.' });
      return;
    }

    setUploadingAvatar(true);
    setStatusMessage(null);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const safeSlug = (email.trim() || userEmail || 'member').replace(/[^a-zA-Z0-9]/g, '_');
      const filePath = `${safeSlug}_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
        const finalUrl = publicUrlData?.publicUrl || '';
        setAvatarUrl(finalUrl);
        await persistAvatarToMember(finalUrl);
        setUploadingAvatar(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      // Fallback to Base64 data URL if 'avatars' bucket isn't created yet
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        setAvatarUrl(dataUrl);
        await persistAvatarToMember(dataUrl);
        setUploadingAvatar(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      reader.onerror = () => {
        setStatusMessage({ type: 'error', text: 'Failed to read selected image.' });
        setUploadingAvatar(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      reader.readAsDataURL(file);
    } catch {
      setStatusMessage({ type: 'error', text: 'Failed to process selected image.' });
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (uploadingAvatar) return;
    setUploadingAvatar(true);
    setStatusMessage(null);
    setAvatarUrl('');
    await persistAvatarToMember('');
    setUploadingAvatar(false);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingDetails) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanRole = roleTitle.trim();

    if (!cleanName || !cleanEmail) {
      setStatusMessage({ type: 'error', text: 'Full name and email address are required.' });
      return;
    }

    setSavingDetails(true);
    setStatusMessage(null);

    try {
      const updatePayload: Record<string, any> = {
        name: cleanName,
        email: cleanEmail
      };
      if (avatarUrl) {
        updatePayload.avatar_url = avatarUrl;
      }

      const query = supabase.from('members').update(updatePayload);
      const { data, error } = memberId
        ? await query.eq('id', memberId).select().single()
        : await query.eq('email', userEmail).select().single();

      if (error) {
        throw error;
      }

      if (data?.id) setMemberId(data.id);
      onProfileUpdated?.({
        fullName: cleanName,
        email: cleanEmail,
        roleTitle: cleanRole,
        avatarUrl
      });
      setStatusMessage({ type: 'success', text: 'Personal details saved to members table.' });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Failed to update member details.'
      });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPassword) return;

    if (!newPassword || newPassword.length < 6) {
      setStatusMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMessage({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }

    if (currentPassword && dbPassword && currentPassword !== dbPassword) {
      setStatusMessage({ type: 'error', text: 'Current password does not match.' });
      return;
    }

    setSavingPassword(true);
    setStatusMessage(null);

    try {
      const query = supabase.from('members').update({
        password: newPassword,
        must_change_password: false
      });

      const { error } = memberId
        ? await query.eq('id', memberId)
        : await query.eq('email', email.trim() || userEmail);

      if (error) {
        throw error;
      }

      setDbPassword(newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMessage({ type: 'success', text: 'Password updated in members table.' });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Failed to update password.'
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="w-full min-h-screen px-4 sm:px-8 py-8 sm:py-10 text-white relative z-10">
      <div className="max-w-[880px] mx-auto">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.08em] m-0">
              <span className="text-[#00B2FF]">USER</span> PROFILE MANAGEMENT
            </h1>
            <p className="text-sm text-white/70 mt-1.5 mb-0">
              Manage your personal credentials and security settings.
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

        {/* Status Alert */}
        {statusMessage && (
          <div
            className="mb-5 px-4 py-3 rounded-lg text-sm font-semibold backdrop-blur-md"
            style={{
              backgroundColor:
                statusMessage.type === 'success'
                  ? 'rgba(0, 178, 255, 0.12)'
                  : 'rgba(255, 94, 0, 0.14)',
              border:
                statusMessage.type === 'success'
                  ? '1px solid rgba(0, 178, 255, 0.55)'
                  : '1px solid rgba(255, 94, 0, 0.6)',
              color: statusMessage.type === 'success' ? '#7dd8ff' : '#ff9f6e'
            }}
          >
            {statusMessage.type === 'success' ? '✓ ' : '! '}
            {statusMessage.text}
          </div>
        )}

        {/* Personal Details Card */}
        <div
          className="rounded-xl p-6 sm:p-8 mb-6 backdrop-blur-md"
          style={{
            background: 'rgba(12, 14, 18, 0.76)',
            border: '1px solid rgba(255, 94, 0, 0.25)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.65)'
          }}
        >
          {/* Profile Header with Clickable Avatar Popup */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-white/10">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setIsAvatarPreviewOpen(true)}
                title="Click to view profile picture"
                className="w-[60px] h-[60px] rounded-full flex items-center justify-center font-display font-extrabold text-lg text-white shrink-0 overflow-hidden cursor-pointer p-0"
                style={{
                  background: avatarUrl
                    ? '#12141a'
                    : 'linear-gradient(135deg, #FF5E00, #00B2FF)',
                  border: '2px solid rgba(0, 178, 255, 0.55)',
                  boxShadow: '0 0 18px rgba(0, 178, 255, 0.25)'
                }}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </button>

              <div>
                <div className="text-lg sm:text-xl font-bold text-white">{fullName}</div>
                <div className="text-sm text-white/65">Scicom MSC Berhad</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="font-display text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-md transition cursor-pointer disabled:opacity-60"
                style={{
                  background: 'rgba(0, 178, 255, 0.14)',
                  border: '1px solid rgba(0, 178, 255, 0.45)',
                  color: '#00B2FF'
                }}
              >
                {uploadingAvatar ? 'Uploading...' : avatarUrl ? 'Change Photo' : 'Upload Photo'}
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="font-display text-xs font-bold uppercase tracking-wider px-3 py-2 rounded-md transition cursor-pointer disabled:opacity-60"
                  style={{
                    background: 'rgba(255, 94, 0, 0.14)',
                    border: '1px solid rgba(255, 94, 0, 0.5)',
                    color: '#FF5E00'
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#00B2FF] mb-5 mt-0">
            EDIT PERSONAL DETAILS
          </h2>

          <form onSubmit={handleSaveDetails} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 mb-1.5">
                  FULL NAME
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_14px_rgba(0,178,255,0.25)]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 mb-1.5">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_14px_rgba(0,178,255,0.25)]"
                />
              </div>
            </div>

            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 mb-1.5">
                OPERATIONAL ROLE / TITLE
              </label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_14px_rgba(0,178,255,0.25)]"
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={savingDetails}
                className="font-display text-xs font-bold uppercase tracking-[0.16em] px-6 py-3 rounded-md electric-btn-primary cursor-pointer disabled:opacity-60"
              >
                {savingDetails ? 'SAVING...' : 'SAVE DETAILS'}
              </button>
            </div>
          </form>
        </div>

        {/* Change Password Card */}
        <div
          className="rounded-xl p-6 sm:p-8 backdrop-blur-md"
          style={{
            background: 'rgba(12, 14, 18, 0.76)',
            border: '1px solid rgba(255, 94, 0, 0.25)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.65)'
          }}
        >
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#FF5E00] mb-5 mt-0">
            CHANGE PASSWORD
          </h2>

          <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 mb-1.5">
                CURRENT PASSWORD
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF5E00] focus:shadow-[0_0_14px_rgba(255,94,0,0.25)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 mb-1.5">
                  NEW PASSWORD
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF5E00] focus:shadow-[0_0_14px_rgba(255,94,0,0.25)]"
                />
              </div>

              <div>
                <label className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 mb-1.5">
                  CONFIRM NEW PASSWORD
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF5E00] focus:shadow-[0_0_14px_rgba(255,94,0,0.25)]"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={savingPassword}
                className="font-display text-xs font-bold uppercase tracking-[0.16em] px-6 py-3 rounded-md text-white transition cursor-pointer disabled:opacity-60"
                style={{
                  background: 'linear-gradient(45deg, #FF5E00, #ff8533)',
                  boxShadow: '0 0 22px rgba(255, 94, 0, 0.42)'
                }}
              >
                {savingPassword ? 'UPDATING...' : 'UPDATE PASSWORD'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Avatar Popup Modal */}
      {isAvatarPreviewOpen && (
        <div
          onClick={() => setIsAvatarPreviewOpen(false)}
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[2000] p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[460px] w-full rounded-xl p-6 text-center"
            style={{
              backgroundColor: '#0e1015',
              border: '1px solid rgba(0, 178, 255, 0.45)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8)'
            }}
          >
            <button
              type="button"
              onClick={() => setIsAvatarPreviewOpen(false)}
              aria-label="Close profile picture preview"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full border border-white/20 bg-white/10 text-white text-lg flex items-center justify-center cursor-pointer"
            >
              ×
            </button>

            <div className="font-display text-xs font-bold uppercase tracking-wider text-[#00B2FF] mb-3.5">
              Profile Picture
            </div>

            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-full max-h-[360px] object-contain rounded-lg bg-black/60 border border-white/10"
              />
            ) : (
              <div
                className="w-[140px] h-[140px] my-4 mx-auto rounded-full font-display font-extrabold text-4xl text-white flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #FF5E00, #00B2FF)'
                }}
              >
                {initials}
              </div>
            )}

            <div className="mt-3.5 text-white font-bold text-base">{fullName}</div>
            <div className="text-white/60 text-xs mt-1">{roleTitle || 'NOC - Executive'}</div>
          </div>
        </div>
      )}
    </div>
  );
}