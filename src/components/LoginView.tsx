import React, { useState } from 'react';
import { supabase } from './supabaseClient';

interface LoginViewProps {
  onLogin: (userData: { email: string; role: string }) => void;
}

export default function LoginView({ onLogin }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const weakPasswordsList = [
    'password123',
    'admin123',
    'scicom123',
    '12345678',
    'qwertyuiop',
    'letmein123',
  ];

  const [particles] = useState(() =>
    Array.from({ length: 26 }).map((_, idx) => ({
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 2.5 + 1.5,
      duration: Math.random() * 10 + 14,
      delay: Math.random() * 5,
      color: idx % 2 === 0 ? '#FF5E00' : '#00B2FF',
    }))
  );

  const handleInitialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail.endsWith('@scicom.com.my')) {
      setErrorMsg('Access restricted. Only @scicom.com.my email addresses are allowed.');
      setLoading(false);
      return;
    }

    const { data: member, error } = await supabase
      .from('members')
      .select('*')
      .eq('email', cleanEmail)
      .single();

    if (error || !member) {
      setErrorMsg('Access Denied: This email address is not registered in the system database.');
      setLoading(false);
      return;
    }

    if (member.status && member.status.toLowerCase() !== 'active') {
      setErrorMsg('Access Denied: This account is inactive. Contact an administrator.');
      setLoading(false);
      return;
    }

    if (!member.password || member.password !== password) {
      setErrorMsg('Access Denied: Invalid email or password.');
      setLoading(false);
      return;
    }

    if (member.must_change_password) {
      setIsFirstLogin(true);
      setLoading(false);
      return;
    }

    setLoading(false);
    onLogin({
      email: member.email,
      role: member.role,
    });
  };

  const handlePasswordResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    if (newPassword.length < 12) {
      setErrorMsg('Strong Password Policy: Password must be at least 12 characters long.');
      setLoading(false);
      return;
    }

    if (weakPasswordsList.includes(newPassword.toLowerCase())) {
      setErrorMsg('This password has appeared in known data breaches or is too common.');
      setLoading(false);
      return;
    }

    if (/12345|qwerty|password|admin/i.test(newPassword)) {
      setErrorMsg('Password contains common sequential patterns or weak dictionary words.');
      setLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      setLoading(false);
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    const { data: updatedMember, error: updateError } = await supabase
      .from('members')
      .update({
        password: newPassword,
        must_change_password: false,
      })
      .eq('email', cleanEmail)
      .select()
      .single();

    setLoading(false);

    if (updateError) {
      setErrorMsg('Failed to save your new password. Please try again.');
      return;
    }

    onLogin({
      email: cleanEmail,
      role: updatedMember?.role ? updatedMember.role : 'noc',
    });
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden px-5 py-12 bg-[#0a0a0a]">
      {/* Exact Electric Xtra Background Layers (No Navbar) */}
      <div className="grid-bg" />
      <div className="gradient-overlay" />
      <div className="scanlines" />
      <div className="shapes-container">
        <div className="shape shape-circle" />
        <div className="shape shape-triangle" />
        <div className="shape shape-square" />
      </div>

      {/* Floating Particles */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {particles.map((p, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              borderRadius: '50%',
              boxShadow: `0 0 10px ${p.color}, 0 0 20px ${p.color}`,
              opacity: 0.65,
              animation: `electricFloat ${p.duration}s linear infinite`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes electricFloat {
          0% { transform: translateY(0px) translateX(0px); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.85; }
          100% { transform: translateY(-100vh) translateX(40px); opacity: 0; }
        }
      `}</style>

      {/* Main Centered Stage: Larger TM Logo + Centered Glitch Hero Title + Centered Login Box */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center">
        {/* Larger Centered TM Logo Above NOC TM PORTAL */}
        <div className="mb-5 w-full flex items-center justify-center">
          <img
            src="/images/whitetm.png"
            alt="Telekom Malaysia (TM) Logo"
            className="mx-auto h-16 sm:h-20 w-auto object-contain drop-shadow-[0_0_18px_rgba(0,178,255,0.3)]"
          />
        </div>

        {/* Centered Sliced Glitch Title */}
        <div className="mb-8 sm:mb-10 w-full flex flex-col items-center justify-center text-center">
          <h1 className="glitch-text mx-auto text-center" data-text="NOC TM PORTAL">
            NOC TM PORTAL
          </h1>
          <p className="mt-2 mx-auto text-center text-xs sm:text-sm uppercase tracking-[0.28em] text-white/55">
            {isFirstLogin ? 'Secure Passphrase Initialization' : 'Network Operations Control Center'}
          </p>
        </div>

        {/* Centered Login Box Directly Below the Glitch Title */}
        <div
          className="mx-auto w-full max-w-[430px] rounded-xl p-7 sm:p-8 text-left backdrop-blur-md"
          style={{
            background: 'rgba(12, 14, 18, 0.78)',
            border: '1px solid rgba(255, 94, 0, 0.35)',
            boxShadow:
              '0 20px 50px rgba(0, 0, 0, 0.8), inset 0 0 24px rgba(0, 178, 255, 0.06)',
          }}
        >
          {errorMsg && (
            <div className="mb-5 rounded border border-[#FF5E00]/70 bg-[#FF5E00]/15 px-3.5 py-2.5 text-xs leading-relaxed text-[#ff9f6e]">
              ⚠️ {errorMsg}
            </div>
          )}

          {!isFirstLogin ? (
            <form onSubmit={handleInitialSubmit} className="w-full flex flex-col gap-4">
              <div className="w-full">
                <label
                  htmlFor="noc-login-email"
                  className="block font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#00B2FF] mb-1.5"
                >
                  Email (@scicom.com.my)
                </label>
                <input
                  id="noc-login-email"
                  type="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  placeholder="username@scicom.com.my"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
                />
              </div>

              <div className="w-full">
                <label
                  htmlFor="noc-login-password"
                  className="block font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF5E00] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="noc-login-password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF5E00] focus:shadow-[0_0_16px_rgba(255,94,0,0.28)]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="font-display mt-2 w-full rounded py-3.5 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] electric-btn-primary cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Verifying Access...' : 'Login'}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasswordResetSubmit} className="w-full flex flex-col gap-4">
              <div className="rounded border border-[#00B2FF]/45 bg-[#00B2FF]/10 p-3 text-xs leading-relaxed text-[#7dd8ff]">
                🔒 <strong>NIST Security Policy:</strong> Create a strong passphrase of{' '}
                <strong>at least 12 characters</strong>.
              </div>

              <div className="w-full">
                <label
                  htmlFor="noc-new-password"
                  className="block font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#00B2FF] mb-1.5"
                >
                  New Passphrase
                </label>
                <input
                  id="noc-new-password"
                  type="password"
                  required
                  placeholder="At least 12 characters long"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#00B2FF] focus:shadow-[0_0_16px_rgba(0,178,255,0.28)]"
                />
              </div>

              <div className="w-full">
                <label
                  htmlFor="noc-confirm-password"
                  className="block font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF5E00] mb-1.5"
                >
                  Confirm Passphrase
                </label>
                <input
                  id="noc-confirm-password"
                  type="password"
                  required
                  placeholder="Re-enter new passphrase"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF5E00] focus:shadow-[0_0_16px_rgba(255,94,0,0.28)]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="font-display mt-2 w-full rounded py-3.5 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] electric-btn-primary cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Updating Password...' : 'Update & Enter Portal'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}