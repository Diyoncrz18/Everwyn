"use client";

import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  type LucideIcon,
} from "lucide-react";
import {
  useActionState,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";

import { GoogleLogo } from "@/components/google-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { authenticate } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(authenticate, {
    message: "",
    email: "",
  });
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className="mt-10 grid w-full gap-4">
      <IconField
        id="email"
        label="Email"
        icon={Mail}
        type="email"
        placeholder="nama@email.com"
        autoComplete="email"
        defaultValue={state.email}
      />
      <IconField
        id="password"
        label="Password"
        icon={KeyRound}
        type={visible ? "text" : "password"}
        placeholder="Minimal 8 karakter"
        autoComplete="current-password"
        minLength={8}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Tampilkan password"
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </IconField>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {pending ? "Memproses..." : state.message}
      </p>
      <Button
        type="submit"
        name="intent"
        value="login"
        disabled={pending}
        className="mt-2 h-12 text-base"
      >
        Masuk
        <ArrowRight data-icon="inline-end" />
      </Button>
      <p className="flex items-center gap-4 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        atau
      </p>
      <Button
        type="submit"
        name="intent"
        value="google"
        variant="outline"
        // The email and password stay empty here.
        formNoValidate
        disabled={pending}
        className="h-12 text-base"
      >
        <GoogleLogo className="size-5" />
        Masuk dengan Google
      </Button>
      <Button
        type="submit"
        name="intent"
        value="signup"
        variant="secondary"
        disabled={pending}
        className="h-12 text-base"
      >
        Buat akun
      </Button>
    </form>
  );
}

function IconField({
  id,
  label,
  icon: Icon,
  children,
  ...props
}: ComponentProps<typeof Input> & {
  id: string;
  label: string;
  icon: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-input px-4 py-3 text-left transition-colors has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 dark:bg-input/30">
      <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <div className="grid flex-1 gap-1">
        <Label htmlFor={id} className="text-muted-foreground">
          {label}
        </Label>
        <Input
          id={id}
          name={id}
          required
          className="h-7 rounded-none border-0 px-0 focus-visible:ring-0 md:text-base dark:bg-transparent"
          {...props}
        />
      </div>
      {children}
    </div>
  );
}
