// =====================================================================
// LoginForm: log in or create an admin account
// =====================================================================

import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../context/auth";
import { ApiError } from "../api";

type Mode = "login" | "signup";
type Errors = Partial<Record<"login" | "username" | "email" | "password" | "form", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inputClass = "w-full rounded-xl bg-slate-800 px-4 py-3";

export default function LoginForm() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>("login");
  const [fields, setFields] = useState({ login: "", username: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  const set = (name: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields((f) => ({ ...f, [name]: e.target.value }));

  function validate(): Errors {
    const found: Errors = {};
    if (mode === "login") {
      if (!fields.login.trim()) found.login = "Enter your username or email";
      if (!fields.password) found.password = "Enter your password";
    } else {
      if (!fields.username.trim()) found.username = "Username is required";
      if (!EMAIL_RE.test(fields.email.trim())) found.email = "Enter a valid email";
      if (fields.password.length < 8) found.password = "Password must be at least 8 characters";
    }
    return found;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      if (mode === "login") await login(fields.login.trim(), fields.password);
      else await signup(fields.username.trim(), fields.email.trim(), fields.password);
      const next = params.get("next");
      navigate(next && next.startsWith("/") ? next : "/", { replace: true });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setErrors({ ...(apiErr?.errors ?? {}), form: apiErr?.message ?? "Something went wrong" });
      setPending(false);
    }
  }

  function switchMode() {
    setMode((m) => (m === "login" ? "signup" : "login"));
    setErrors({});
  }

  const field = (name: keyof typeof fields, label: string, type = "text") => (
    <div className="space-y-1">
      <label htmlFor={name} className="block text-sm text-slate-300">{label}</label>
      <input id={name} type={type} value={fields[name]} onChange={set(name)} className={inputClass} />
      {errors[name] && <p className="text-sm text-red-400">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-bold">{mode === "login" ? "Admin login" : "Create an account"}</h1>
      {mode === "login" ? (
        field("login", "Username or email")
      ) : (
        <>
          {field("username", "Username")}
          {field("email", "Email", "email")}
        </>
      )}
      {field("password", "Password", "password")}

      {errors.form && <p className="text-red-400">{errors.form}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50"
      >
        {pending ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
      </button>
      <button type="button" onClick={switchMode} className="w-full text-sm text-slate-400 underline">
        {mode === "login" ? "Create an account" : "I already have an account"}
      </button>
    </form>
  );
}
