"use client";

import {
  ArrowUp,
  CalendarDays,
  FolderKanban,
  Menu,
  Mic,
  Paperclip,
  Search,
  Settings,
  Sparkles,
  Square,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { CARD } from "@/components/dashboard-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; text: string };
type Chat = {
  id: number;
  messages: Message[];
  answering?: boolean;
  error?: string;
};

const SUGGESTIONS = [
  { icon: Wallet, text: "Beri ide untuk menghemat pengeluaran bulanan." },
  {
    icon: CalendarDays,
    text: "Bantu saya menyusun agenda meeting dengan klien.",
  },
  { icon: FolderKanban, text: "Apa langkah awal untuk memulai proyek baru?" },
];

const WRITING = "Sedang menulis...";

// shortcut: chats live in this page only and are lost once Next.js drops it, store them when people ask for it.
export function AiChat({
  welcome,
  model,
  problem,
}: {
  welcome: string;
  model?: string;
  problem?: string;
}) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<number>();
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const active = chats.find(({ id }) => id === activeId);
  const last = active?.messages.at(-1);
  const unanswered = last?.role === "user" ? last.text : undefined;

  const lastId = useRef(0);
  const requests = useRef(new Map<number, AbortController>());
  useEffect(() => {
    const running = requests.current;
    return () =>
      running.forEach((request) =>
        request.abort("Jawaban terputus karena Anda membuka halaman lain."),
      );
  }, []);

  async function send(text: string, before = active?.messages ?? []) {
    const question = text.trim();
    if (!question || problem || active?.answering) return;

    const id = active?.id ?? ++lastId.current;
    const asked: Message[] = [...before, { role: "user", text: question }];
    const update = (answer: string, rest: Omit<Chat, "id" | "messages">) =>
      setChats((chats) =>
        chats.map((chat) =>
          chat.id === id
            ? {
                id,
                messages:
                  answer.trim() || rest.answering
                    ? [...asked, { role: "assistant", text: answer }]
                    : asked,
                ...rest,
              }
            : chat,
        ),
      );

    setChats((chats) => [
      { id, messages: asked },
      ...chats.filter((chat) => chat.id !== id),
    ]);
    update("", { answering: true });
    setActiveId(id);

    const request = new AbortController();
    requests.current.set(id, request);
    let answer = "";
    const failure = await ask(asked, request.signal, (part) => {
      answer += part;
      update(answer, { answering: true });
    });
    requests.current.delete(id);
    update(answer, {
      error: request.signal.aborted ? request.signal.reason : failure,
    });
  }

  function stop(id: number) {
    // No message to show, because the user asked for it.
    requests.current.get(id)?.abort("");
  }

  function remove(id: number) {
    stop(id);
    setChats((chats) => chats.filter((chat) => chat.id !== id));
  }

  function open(id?: number) {
    setActiveId(id);
    setHistoryOpen(false);
  }

  const history = (
    <History
      chats={chats}
      activeId={activeId}
      onOpen={open}
      onDelete={remove}
    />
  );

  return (
    <Card
      className={cn(
        CARD,
        "h-[calc(100svh-10rem)] min-h-[34rem] flex-row gap-0 py-0",
      )}
    >
      <aside className="hidden w-72 shrink-0 border-r lg:block xl:w-80">
        {history}
      </aside>
      <section
        aria-label="Percakapan"
        className="@container flex min-w-0 flex-1 flex-col"
      >
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                aria-label="Buka riwayat percakapan"
                className="mt-4 ml-4 lg:hidden"
              />
            }
          >
            <Menu />
          </SheetTrigger>
          <SheetContent side="left" className="gap-0">
            <SheetHeader>
              <SheetTitle>Riwayat percakapan</SheetTitle>
            </SheetHeader>
            <div className="min-h-0 flex-1">{history}</div>
          </SheetContent>
        </Sheet>
        {active ? (
          // The reversed column keeps the newest message in view.
          <div
            key={active.id}
            role="log"
            aria-busy={active.answering}
            className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto p-4 sm:p-6"
          >
            <ol className="mb-auto grid grid-cols-1 gap-4">
              {active.messages.map((message, index) => (
                <Bubble key={index} {...message} />
              ))}
            </ol>
          </div>
        ) : (
          <Welcome title={welcome} disabled={!!problem} onPick={send} />
        )}
        {active && (active.error || unanswered) && (
          <div className="flex flex-wrap items-center gap-2 px-4 sm:px-5">
            <p role="alert" className="min-w-0 break-words text-destructive">
              {active.error}
            </p>
            {unanswered && (
              <Button
                variant="outline"
                size="sm"
                disabled={!!problem}
                onClick={() => send(unanswered, active.messages.slice(0, -1))}
              >
                Coba lagi
              </Button>
            )}
          </div>
        )}
        <Composer
          draft={draft}
          status={problem ?? model}
          disabled={!!problem}
          answering={active?.answering}
          onDraft={setDraft}
          onSend={() => {
            setDraft("");
            send(draft);
          }}
          onStop={() => active && stop(active.id)}
        />
      </section>
    </Card>
  );
}

/** Passes on the answer while it is being written. Returns what went wrong, if anything. */
async function ask(
  messages: Message[],
  signal: AbortSignal,
  onPart: (text: string) => void,
) {
  let started = false;
  try {
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: messages.map(({ role, text }) => ({
          role,
          content: text.slice(0, 50_000),
        })),
      }),
      // Without a session the server redirects to the sign-in page.
      redirect: "manual",
      signal,
    });
    if (response.type === "opaqueredirect")
      return "Sesi Anda berakhir. Muat ulang halaman lalu masuk lagi.";
    if (!response.ok || !response.body)
      return String((await response.json()).error);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      started = true;
      onPart(decoder.decode(value, { stream: true }));
    }
  } catch {
    return started
      ? "Jawaban terputus."
      : "Pesan gagal dikirim. Periksa koneksi Anda lalu coba lagi.";
  }
}

function History({
  chats,
  activeId,
  onOpen,
  onDelete,
}: {
  chats: Chat[];
  activeId?: number;
  onOpen: (id?: number) => void;
  onDelete: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const found = chats.filter(({ messages }) =>
    messages.some(
      ({ role, text }) =>
        role === "user" &&
        text.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="relative p-4 sm:p-6">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-7 size-4 -translate-y-1/2 text-muted-foreground sm:left-9"
        />
        <Input
          type="search"
          aria-label="Cari riwayat percakapan"
          placeholder="Cari riwayat..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-9"
        />
      </div>
      {found.length > 0 ? (
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4">
          {found.map(({ id, messages }) => (
            <li
              key={id}
              className={cn(
                "flex items-center rounded-md pr-2 hover:bg-muted",
                id === activeId && "bg-muted",
              )}
            >
              <button
                type="button"
                aria-current={id === activeId ? "true" : undefined}
                onClick={() => onOpen(id)}
                className="min-w-0 flex-1 rounded-md px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="block truncate font-medium">
                  {messages[0].text}
                </span>
                <span className="block truncate text-muted-foreground">
                  {messages[messages.length - 1].text || WRITING}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Hapus percakapan ${messages[0].text}`}
                onClick={() => onDelete(id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex-1 px-6 text-center text-muted-foreground">
          {query ? "Tidak ada yang cocok." : "Belum ada percakapan."}
        </p>
      )}
      <div className="grid gap-3 p-4 sm:p-5">
        <p className="text-center text-xs text-muted-foreground">
          Percakapan tidak disimpan.
        </p>
        <Button className="w-full" onClick={() => onOpen()}>
          Percakapan baru
        </Button>
      </div>
    </div>
  );
}

function Welcome({
  title,
  disabled,
  onPick,
}: {
  title: string;
  disabled: boolean;
  onPick: (text: string) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="flex min-h-full flex-col items-center justify-center gap-6 text-center">
        <span
          aria-hidden
          className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground"
        >
          <Sparkles className="size-6" />
        </span>
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
          <p className="text-base text-muted-foreground sm:text-lg">
            Ada yang bisa saya bantu hari ini?
          </p>
        </div>
        <ul className="grid w-full gap-4 @xl:grid-cols-3">
          {SUGGESTIONS.map(({ icon: Icon, text }) => (
            <li key={text}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(text)}
                className="flex size-full items-center gap-4 rounded-lg border p-4 text-left font-medium transition-colors outline-none not-disabled:hover:bg-muted disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-ring/50 @xl:min-h-40 @xl:flex-col @xl:items-start @xl:justify-between @xl:p-6 @xl:text-base"
              >
                <span className="shrink-0 rounded-md border bg-background p-3">
                  <Icon aria-hidden className="size-4" />
                </span>
                {text}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Bubble({ role, text }: Message) {
  const mine = role === "user";
  const Icon = mine ? User : Sparkles;

  return (
    <li className={cn("flex items-start gap-3", mine && "flex-row-reverse")}>
      <span className="shrink-0 rounded-full border p-2">
        <Icon aria-hidden className="size-4" />
        <span className="sr-only">{mine ? "Anda" : "AI"}</span>
      </span>
      <p
        className={cn(
          "max-w-prose min-w-0 rounded-md p-3 break-words whitespace-pre-wrap",
          mine ? "bg-primary/5" : "bg-muted",
        )}
      >
        {text || WRITING}
      </p>
    </li>
  );
}

function Composer({
  draft,
  status,
  disabled,
  answering,
  onDraft,
  onSend,
  onStop,
}: {
  draft: string;
  status?: string;
  disabled: boolean;
  answering?: boolean;
  onDraft: (text: string) => void;
  onSend: () => void;
  onStop: () => void;
}) {
  const ready = !disabled && !answering && !!draft.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (answering) onStop();
    else if (ready) onSend();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // While composing, Enter only confirms the suggested characters.
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    if (ready) onSend();
  }

  return (
    <form onSubmit={submit} className="p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 rounded-md border p-3 focus-within:border-ring sm:p-4">
        <div className="flex items-start gap-2">
          <textarea
            aria-label="Pesan untuk AI"
            placeholder="Tanya apa saja..."
            rows={1}
            maxLength={4000}
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={onKeyDown}
            className="field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-base outline-none placeholder:text-muted-foreground"
          />
          <Button
            type="button"
            variant="outline"
            aria-label="Rekam suara (belum tersedia)"
            className="size-10 rounded-full"
            disabled
          >
            <Mic />
          </Button>
          <Button
            type="submit"
            aria-label={answering ? "Hentikan jawaban" : "Kirim"}
            className="size-10 rounded-full"
            disabled={!answering && !ready}
          >
            {answering ? <Square className="fill-current" /> : <ArrowUp />}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" disabled>
            <Paperclip />
            Lampirkan
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/pengaturan" />}
          >
            <Settings />
            Pengaturan
          </Button>
          <p className="ml-auto min-w-0 text-xs break-words text-muted-foreground">
            {status}
          </p>
        </div>
      </div>
    </form>
  );
}
