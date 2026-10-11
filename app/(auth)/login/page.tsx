"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  Plane,
  Mail,
  Lock,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiClient } from "@/lib/api";

type Step = "credentials" | "otp";

// ═══════════ LOGIC & HELPERS ═══════════
const getErrorMessage = (err: unknown, fallback: string): string => {
  if (err instanceof Error) {
    const raw = err.message || "";
    const jsonStart = raw.indexOf("{");
    if (jsonStart !== -1) {
      try {
        const parsed = JSON.parse(raw.slice(jsonStart));
        if (Array.isArray(parsed?.message)) return parsed.message[0];
        if (parsed?.message) return parsed.message;
      } catch {}
    }
    const cleaned = raw
      .replace(/^API Error \d+ on [^:]+:\s*/i, "")
      .replace(/^Auth error on [^:]+:\s*/i, "")
      .replace(/^\d+ on [^:]+:\s*/i, "")
      .trim();
    if (cleaned) return cleaned;
  }
  return fallback;
};

const saveAuthData = (data: any): string => {
  const role = String(data?.Role || "").toUpperCase();
  localStorage.setItem("role", role);
  localStorage.setItem("userId", String(data?.userId || ""));
  localStorage.setItem("userName", String(data?.userName || ""));
  localStorage.setItem("userEmail", String(data?.userEmail || ""));
  localStorage.setItem("userType", String(data?.type || ""));
  localStorage.setItem("token", String(data?.token || ""));
  document.cookie = `token=${data.token}; path=/; max-age=86400; SameSite=Lax; Secure`;
  document.cookie = `role=${role}; path=/; max-age=86400; SameSite=Lax; Secure`;
  if (data?.deviceToken) {
    localStorage.setItem("deviceToken", String(data.deviceToken));
  }
  return role;
};

const getRedirectPath = (role: string, serverRedirect?: string): string => {
  if (serverRedirect) return serverRedirect;
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "MANAGER":
      return "/manager/dashboard";
    case "USER":
    case "OPERATOR":
    case "VIEWER":
      return "/user/dashboard";
    default:
      return "";
  }
};

export default function LoginPage() {
  const [step, setStep] = useState<Step>("credentials");
  const [form, setForm] = useState({ email: "", password: "" });
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpEmail, setOtpEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [rememberDevice, setRememberDevice] = useState(true);

  const otp = otpDigits.join("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value;
    setOtpDigits(newDigits);
    setError("");
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
    if (e.key === "Enter" && otp.length === 6) handleVerifyOtp();
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newDigits = pasted.split("").concat(Array(6).fill("")).slice(0, 6);
    setOtpDigits(newDigits);
    const lastIndex = Math.min(pasted.length, 5);
    document.getElementById(`otp-${lastIndex}`)?.focus();
  };

  const startCooldown = (seconds = 120) => {
    setResendCooldown(seconds);
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.email.trim() || !form.password.trim()) {
      setError("Email and password are required");
      return;
    }
    try {
      setLoading(true);
      setError("");
      setSuccessMsg("");

      const deviceToken = typeof window !== "undefined" ? localStorage.getItem("deviceToken") || undefined : undefined;

      const payload = {
        email: form.email.trim(),
        password: form.password,
        deviceToken,
      };

      const data = await apiClient("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuthRedirect: true,
        skipAuthToken: true,
      });

      if (data?.token && !data?.requireOtp) {
        const role = saveAuthData(data);
        const redirectPath = getRedirectPath(role, data?.redirectTo);
        if (!redirectPath) {
          setError("Unknown role. Please contact support.");
          return;
        }
        window.location.href = redirectPath;
        return;
      }
      if (data?.requireOtp) {
        setOtpEmail(data.email || form.email.trim());
        setSuccessMsg(data.message || "OTP sent to your email");
        setStep("otp");
        startCooldown(120);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (otp.length !== 6) {
      setError("Please enter the 6-digit OTP");
      return;
    }
    try {
      setLoading(true);
      setError("");
      setSuccessMsg("");
      const data = await apiClient("/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email: otpEmail, otp, rememberDevice }),
        skipAuthRedirect: true,
        skipAuthToken: true,
      });
      if (!data?.token) {
        setError("Verification failed — no token received.");
        return;
      }
      const role = saveAuthData(data);
      const redirectPath = getRedirectPath(role, data?.redirectTo);
      if (!redirectPath) {
        setError("Unknown role. Please contact support.");
        return;
      }
      window.location.href = redirectPath;
    } catch (err) {
      setError(getErrorMessage(err, "OTP verification failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    try {
      setLoading(true);
      setError("");
      setSuccessMsg("");
      const data = await apiClient("/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email: otpEmail }),
        skipAuthRedirect: true,
        skipAuthToken: true,
      });
      setOtpDigits(["", "", "", "", "", ""]);
      setSuccessMsg((data as any)?.message || "New OTP sent");
      startCooldown(120);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to resend OTP."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-[#07090E] text-slate-100 font-sans">
      
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-900/20 via-[#07090E] to-[#07090E]" />
      <div className="absolute bottom-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-indigo-900/10 via-transparent to-transparent" />
      
      <div className="w-full max-w-[1000px] grid lg:grid-cols-2 gap-8 items-center relative z-10">
        
        {/* ── LEFT: FORM CARD ── */}
        <div className="bg-slate-900/60 p-8 sm:p-12 rounded-3xl shadow-2xl border border-slate-800/60 backdrop-blur-xl relative overflow-hidden">
          
          <AnimatePresence mode="wait">
            {/* ── STEP 1: CREDENTIALS ── */}
            {step === "credentials" && (
              <motion.div
                key="credentials"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                {/* 🎯 MIJI B2B Portal (আপনার ছবির মতো ৪৫ ডিগ্রি ডায়াগনাল আইকন ↗) */}
                <div className="mb-6 text-center lg:text-left">
                  <div className="flex items-center justify-center lg:justify-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center shadow-md shadow-purple-500/20 shrink-0">
                      <Plane className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                      MIJI <span className="text-purple-400">B2B Portal</span>
                    </h2>
                  </div>
                </div>

                {error && (
                  <div className="mb-5 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-medium px-4 py-3 rounded-xl">
                    ⚠️ {error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-300 block mb-1">
                      Portal Email / ID
                    </label>
                    <div className="relative group">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 group-focus-within:text-purple-400 transition-colors" />
                      <input
                        type="text"
                        name="email"
                        autoComplete="username"
                        placeholder="e.g. admin@miji.com"
                        value={form.email}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 h-12 bg-slate-950/50 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all placeholder:text-slate-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-sm font-semibold text-slate-300">
                        Secure Password
                      </label>
                    </div>
                    <div className="relative group">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 group-focus-within:text-purple-400 transition-colors" />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        autoComplete="current-password"
                        placeholder="••••••••••••"
                        value={form.password}
                        onChange={handleChange}
                        className="w-full pl-10 pr-10 h-12 bg-slate-950/50 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all placeholder:text-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 mt-2 text-sm text-slate-400 cursor-pointer w-fit">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-slate-700 bg-slate-950/50 text-purple-600 focus:ring-purple-500 focus:ring-offset-0" 
                    />
                    Keep me signed in
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 mt-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-lg shadow-purple-600/20 active:scale-[0.98] transition-all border border-purple-500/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Authenticating...
                      </>
                    ) : (
                      <>
                        Login to Dashboard <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-end text-xs">
                  <span className="text-slate-500">
                    New Agency?{" "}
                    <a href="/register" className="font-bold text-white hover:text-purple-400 hover:underline transition-colors">
                      Register
                    </a>
                  </span>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: OTP VERIFICATION ── */}
            {step === "otp" && (
              <motion.div
                key="otp"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="space-y-2 mb-8 text-center lg:text-left">
                  <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center mb-6 mx-auto lg:mx-0 shadow-md shadow-purple-500/20">
                    <ShieldCheck className="h-6 w-6 text-white" />
                  </div>
                  <h2 className="text-3xl font-extrabold tracking-tight text-white">
                    Verify Identity
                  </h2>
                  <p className="text-sm text-slate-400">
                    Enter the 6-digit code sent to <strong className="text-white">{otpEmail}</strong>.
                  </p>
                </div>

                {successMsg && (
                  <div className="mb-5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium px-4 py-3 rounded-xl">
                    ✅ {successMsg}
                  </div>
                )}
                {error && (
                  <div className="mb-5 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-medium px-4 py-3 rounded-xl">
                    ⚠️ {error}
                  </div>
                )}

                <form onSubmit={handleVerifyOtp} className="space-y-6">
                  <div className="flex justify-between gap-2" onPaste={handleOtpPaste}>
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        id={`otp-${i}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        className="w-12 h-14 text-center text-xl font-bold rounded-xl bg-slate-950/50 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all"
                        autoFocus={i === 0}
                      />
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer justify-center lg:justify-start">
                    <input
                      type="checkbox"
                      checked={rememberDevice}
                      onChange={(e) => setRememberDevice(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-950/50 text-purple-600 focus:ring-purple-500"
                    />
                    Trust this device for 12 hours
                  </label>

                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="w-full h-12 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-lg shadow-purple-600/20 active:scale-[0.98] transition-all border border-purple-500/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Verifying...
                      </>
                    ) : (
                      <>
                        Verify & Continue <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-between text-xs">
                  <button
                    onClick={() => {
                      setStep("credentials");
                      setOtpDigits(["", "", "", "", "", ""]);
                      setError("");
                    }}
                    className="font-semibold text-slate-500 hover:text-white transition-colors flex items-center gap-1"
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button
                    onClick={handleResendOtp}
                    disabled={resendCooldown > 0 || loading}
                    className="font-bold text-purple-400 hover:text-purple-300 disabled:text-slate-600 transition-colors"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT: INFO TEXT ── */}
        <div className="hidden lg:flex flex-col justify-center space-y-6 pl-8">
          <h3 className="text-4xl font-extrabold tracking-tight text-white leading-[1.15]">
            Manage your travel <br/> 
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">
              operations simply.
            </span>
          </h3>
          <p className="text-slate-400 text-lg max-w-md">
            Everything you need in one unified portal. Fast, secure, and available 24/7 globally.
          </p>
        </div>

      </div>
    </div>
  );
}