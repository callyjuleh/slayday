import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";

const inputClass =
  "auth-input w-full rounded-md border border-white/25 bg-[#2b0508]/70 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/60 focus:ring-2 focus:ring-white/15";

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(fullName, email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to register");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10"
      style={{
        fontFamily: "'Montserrat', Arial, sans-serif",
        background: "linear-gradient(180deg, #521014 5%, #24040A 100%)",
      }}
    >
      <div className="relative z-10 w-full max-w-[400px]">
        {/* Wordmark overlapping the top of the card */}
        <img
          src={logo}
          alt="SlayDay"
         className="relative z-10 mx-auto -mb-10 -translate-y-3 w-[300px] max-w-[85%] drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
        />

        <section className="rounded-2xl border border-white/10 bg-[#8c1822]/30 px-8 pb-8 pt-12 shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md">
          <h1 className="text-center text-[28px] font-extrabold leading-tight text-white">
            Register
          </h1>
          <p className="mt-1 text-center text-xs text-white/80">
            Make your SlayDay account
          </p>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-md border border-red-300/30 bg-red-950/50 px-3 py-2 text-xs text-red-100"
            >
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6">
            <label htmlFor="fullName" className="mb-1.5 block text-xs font-bold text-white">
              Full Name
            </label>
            <input
              id="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Name"
              className={`${inputClass} mb-4`}
              required
            />

            <label htmlFor="email" className="mb-1.5 block text-xs font-bold text-white">
              Username
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className={`${inputClass} mb-4`}
              required
            />

            <label htmlFor="password" className="mb-1.5 block text-xs font-bold text-white">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password"
                minLength={8}
                className={`${inputClass} pr-10`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-1 flex items-center px-2 text-white/70 transition hover:text-white"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-7 w-full rounded-lg bg-[#3a060a] px-4 py-3 text-sm font-extrabold uppercase tracking-wider text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_16px_rgba(0,0,0,0.35)] transition hover:bg-[#4d0a10] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Sign up"}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-white/60">
            Already have an account?{" "}
            <Link to="/login" className="font-bold text-white/90 hover:underline">
              Login here
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}