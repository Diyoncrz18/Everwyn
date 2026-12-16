import { BookIllustration } from "@/components/book-illustration";
import { Logo } from "@/components/logo";

import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <section className="flex flex-col px-6 py-8 sm:px-12">
        <div className="m-auto flex w-full max-w-md flex-col items-center py-8 text-center">
          <p className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
            <Logo className="size-10" />
            Everwyn
          </p>
          <h1 className="mt-8 text-4xl font-semibold tracking-tight sm:text-5xl">
            Selamat datang
          </h1>
          <p className="mt-3 text-balance text-muted-foreground sm:text-lg">
            Masuk untuk membuka keuangan, jadwal, dan proyek Anda.
          </p>
          <LoginForm />
        </div>
        <footer className="text-center text-sm text-muted-foreground">
          <a
            href="https://github.com/Diyoncrz18/Everwyn"
            target="_blank"
            rel="noreferrer"
            className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Proyek open source
          </a>{" "}
          dengan lisensi MIT.
        </footer>
      </section>

      <div className="hidden place-items-center bg-[#2743e3] lg:grid">
        <BookIllustration className="w-[min(72%,72svh)]" />
      </div>
    </main>
  );
}
