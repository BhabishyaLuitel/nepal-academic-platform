import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="cas-card w-full max-w-sm p-6 sm:p-8">
        <h1 className="cas-title">Springdale School</h1>
        <p className="mt-2 text-base text-[color:var(--cas-ink-dim)]">
          Sign in to plan lessons, enter marks and see report cards
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
