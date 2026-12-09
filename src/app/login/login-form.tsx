"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { authenticate } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(authenticate, {
    message: "",
    email: "",
  });

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={8}
          required
        />
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {state.message}
      </p>
      <Button type="submit" name="intent" value="login" disabled={pending}>
        Masuk
      </Button>
      <Button
        type="submit"
        name="intent"
        value="signup"
        variant="outline"
        disabled={pending}
      >
        Buat akun
      </Button>
    </form>
  );
}
