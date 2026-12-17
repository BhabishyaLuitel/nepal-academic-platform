"use client";

import { useActionState } from "react";
import { authenticate } from "./actions";

export function LoginForm() {
  const [errorMessage, formAction, isPending] = useActionState(
    authenticate,
    undefined,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="redirectTo" value="/" />
      <div>
        <label htmlFor="email" className="mb-1 block text-[15px] font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="cas-text"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-[15px] font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="cas-text"
        />
      </div>
      {errorMessage && (
        <p className="text-base text-[color:var(--cas-error)]" role="alert">
          {errorMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="btn btn-primary w-full"
      >
        {isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
