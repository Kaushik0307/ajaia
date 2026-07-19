import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/features/auth/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { loginSchema, type LoginFormValues } from "@/utils/validators";

/** Email/password login screen with seeded-credential quick-fill. */
export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: { email: "omkar@example.com", password: "password123" },
  });

  if (!isLoading && isAuthenticated) {
    const from = (location.state as { from?: string })?.from ?? "/";
    return <Navigate to={from} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) return;
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      toast.success("Welcome back!");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Login failed"));
    } finally {
      setSubmitting(false);
    }
  });

  const fillDemo = (email: string) => {
    setValue("email", email);
    setValue("password", "password123");
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 to-brand-50 dark:from-slate-950 dark:to-slate-900">
      <div className="flex justify-end p-4">
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <img src="/favicon.svg" alt="DocFlow" className="mx-auto h-14 w-14" />
            <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
              DocFlow
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              A lightweight collaborative document workspace.
            </p>
          </div>

          <form
            onSubmit={onSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <Input
              label="Email"
              type="email"
              autoComplete="username"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
            />
            <Button type="submit" className="w-full" isLoading={submitting}>
              Sign in
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white/60 p-4 text-sm dark:border-slate-800 dark:bg-slate-900/60">
            <p className="mb-2 font-medium text-slate-600 dark:text-slate-300">
              Demo accounts (click to fill):
            </p>
            <div className="flex flex-col gap-2">
              {["omkar@example.com", "demo@example.com"].map((email) => (
                <button
                  key={email}
                  type="button"
                  onClick={() => fillDemo(email)}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left transition-colors hover:border-brand-300 hover:bg-brand-50 dark:border-slate-700 dark:hover:border-brand-700 dark:hover:bg-brand-900/30"
                >
                  <span className="text-slate-700 dark:text-slate-200">{email}</span>
                  <span className="text-xs text-slate-400">password123</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
