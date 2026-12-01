
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import BrandLogo from "../components/common/BrandLogo";
import { resetLocalPassword, signInLocalAccount } from "../services/auth";
import useToast from "../context/toast/useToast";

// Constants
const MIN_PASSWORD_LENGTH = 6;
const DEFAULT_REDIRECT = "/dashboard";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validation helpers
const isValidEmail = (email) => EMAIL_REGEX.test(email.trim());

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  // Login form state
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Password reset state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [forgotError, setForgotError] = useState("");

  // Update login form fields
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  // Validate login form
  const validateForm = () => {
    const email = formData.email.trim();

    if (!email) {
      setError("Please enter your email address.");
      return false;
    }

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return false;
    }

    if (!formData.password) {
      setError("Please enter your password.");
      return false;
    }

    if (formData.password.length < MIN_PASSWORD_LENGTH) {
      setError("Password must be at least 6 characters.");
      return false;
    }

    return true;
  };

  // Handle login submission
  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    // Preserve the existing demo login delay
    setTimeout(async () => {
      try {
        await signInLocalAccount(
          formData.email,
          formData.password,
          rememberMe,
        );

        const userName = formData.email.split("@")[0];

        showToast({
          type: "success",
          message: `Welcome back, ${userName}! Glad to have you here.`,
        });

        navigate(
          location.state?.from || DEFAULT_REDIRECT,
          { replace: true },
        );
      } catch (loginError) {
        setError(
          loginError.message ||
            "Unable to log you in right now. Please try again.",
        );

        showToast({
          type: "error",
          message: "Unable to log you in right now. Please try again.",
        });
      } finally {
        setLoading(false);
      }
    }, 700);
  };

  // Handle password reset
  const handlePasswordReset = async (event) => {
    event.preventDefault();
    setForgotError("");

    const email = forgotEmail.trim();

    if (!email || !isValidEmail(email)) {
      setForgotError("Enter the email address used for your account.");
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setForgotError("Your new password must be at least 6 characters.");
      return;
    }

    try {
      await resetLocalPassword(forgotEmail, newPassword);

      setShowForgotPassword(false);
      setNewPassword("");

      showToast({
        type: "success",
        message: "Password updated. You can sign in now.",
      });
    } catch (resetError) {
      setForgotError(
        resetError.message || "Unable to reset your password. Please try again.",
      );
    }
  };

  // Toggle password reset panel
  const toggleForgotPassword = () => {
    setForgotEmail(formData.email);
    setForgotError("");
    setShowForgotPassword((current) => !current);
  };

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setShowPassword((current) => !current);
  };

  return (
    <main className="min-h-[calc(100vh-80px)] bg-slate-50">
      <div className="mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl lg:grid-cols-2">

        {/* Left promotional section */}
        <section className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"
          />

          <div
            aria-hidden="true"
            className="absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-indigo-500/10 blur-3xl"
          />

          <div className="relative p-10 xl:p-14">
            <BrandLogo dark />

            <div className="mt-24 max-w-xl xl:mt-32">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
                <ShieldCheck size={15} />
                <span>Trusted Career Platform</span>
              </div>

              <h1 className="mt-6 text-4xl font-bold leading-tight text-white xl:text-5xl">
                Your next opportunity is{" "}
                <span className="text-blue-400">
                  closer than you think.
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-8 text-slate-400">
                Sign in to manage your applications, save jobs, track
                interviews, and discover opportunities made for your career.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  "Track your job applications",
                  "Save jobs for later",
                  "Discover personalized opportunities",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm font-medium text-slate-300"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/10 text-blue-400">
                      <ShieldCheck size={14} />
                    </span>

                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="relative border-t border-white/5 px-10 py-6 xl:px-14">
            <p className="text-xs text-slate-500">
              © {new Date().getFullYear()} HireFlow Job Hub
            </p>
          </div>
        </section>

        {/* Right login section */}
        <section className="flex items-center justify-center px-4 py-10 sm:px-6 sm:py-14 lg:px-10 xl:px-16">
          <div className="w-full max-w-md">

            {/* Mobile logo */}
            <div className="mb-8 text-center lg:hidden">
              <BrandLogo />
            </div>

            {/* Login heading */}
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
                Welcome Back
              </p>

              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Sign in to HireFlow
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Enter your account details to continue to your dashboard.
              </p>
            </div>

            {/* Demo account notice */}
            <p className="mt-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-800">
              This demo account is saved in your browser on this device. It
              isn’t connected to a server.
            </p>

            {/* Login error */}
            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {/* Login form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-7 space-y-5"
            >
              {/* Email field */}
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Password field */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    className="text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700"
                    onClick={toggleForgotPassword}
                  >
                    {showForgotPassword
                      ? "Back to Sign In"
                      : "Forgot Password?"}
                  </button>
                </div>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={togglePasswordVisibility}
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* Forgot password panel */}
              {showForgotPassword && (
                <div
                  role="group"
                  className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4"
                >
                  <h3 className="font-semibold text-slate-900">
                    Reset your password
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Enter the email address for your HireFlow demo account and
                    choose a new password.
                  </p>

                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(event) =>
                      setForgotEmail(event.target.value)
                    }
                    placeholder="you@example.com"
                    className="mt-4 w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />

                  <input
                    type="password"
                    value={newPassword}
                    onChange={(event) =>
                      setNewPassword(event.target.value)
                    }
                    placeholder="New password"
                    autoComplete="new-password"
                    className="mt-3 w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />

                  {forgotError && (
                    <p
                      role="alert"
                      className="mt-3 text-sm font-medium text-red-700"
                    >
                      {forgotError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Update Password
                  </button>
                </div>
              )}

              {/* Remember me */}
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) =>
                    setRememberMe(event.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />

                <span className="text-sm text-slate-600">
                  Remember me
                </span>
              </label>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>

                    <ArrowRight
                      size={17}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Register link */}
            <div className="mt-7 text-center text-sm text-slate-500">
              Don't have an account?{" "}
              <Link
                to="/register"
                state={location.state}
                className="font-bold text-blue-600 transition-colors hover:text-blue-700"
              >
                Create Account
              </Link>
            </div>

            {/* Home link */}
            <Link
              to="/"
              className="mx-auto mt-6 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-400 transition-colors hover:text-slate-700"
            >
              <ArrowLeft size={14} />
              Back to Home
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
