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
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";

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
type Chat = { id: number; messages: Message[] };

const SUGGESTIONS = [
  { icon: Wallet, text: "Apa pengeluaran terbesar saya bulan ini?" },
  { icon: CalendarDays, text: "Apa saja jadwal meeting saya minggu ini?" },
  { icon: FolderKanban, text: "Proyek mana yang paling dekat tenggatnya?" },
];

// shortcut: no AI and no storage yet, replace this reply and the local state once a provider is chosen.
const NOT_CONNECTED =
  "AI belum terhubung, jadi pesan ini belum bisa dijawab. Percakapan ini juga belum disimpan dan akan hilang saat halaman dimuat ulang.";

export function AiChat({ welcome }: { welcome: string }) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<number>();
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const active = chats.find(({ id }) => id === activeId);

  function send(text: string) {
    if (!text.trim()) return;
    const added: Message[] = [
      { role: "user", text: text.trim() },
      { role: "assistant", text: NOT_CONNECTED },
    ];
    const chat = active
      ? { ...active, messages: [...active.messages, ...added] }
      : {
          id: Math.max(0, ...chats.map(({ id }) => id)) + 1,
          messages: added,
        };
    setChats([chat, ...chats.filter(({ id }) => id !== chat.id)]);
    setActiveId(chat.id);
    setDraft("");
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
      onDelete={(id) => setChats(chats.filter((chat) => chat.id !== id))}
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
            className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto p-4 sm:p-6"
          >
            <ol className="mb-auto grid gap-4">
              {active.messages.map((message, index) => (
                <Bubble key={index} {...message} />
              ))}
            </ol>
          </div>
        ) : (
          <Welcome title={welcome} onPick={send} />
        )}
        <Composer draft={draft} onDraft={setDraft} onSend={send} />
      </section>
    </Card>
  );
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
                  {messages[messages.length - 1].text}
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
      <div className="p-4 sm:p-5">
        <Button className="w-full" onClick={() => onOpen()}>
          Percakapan baru
        </Button>
      </div>
    </div>
  );
}

function Welcome({
  title,
  onPick,
}: {
  title: string;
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
                onClick={() => onPick(text)}
                className="flex size-full items-center gap-4 rounded-lg border p-4 text-left font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 @xl:min-h-40 @xl:flex-col @xl:items-start @xl:justify-between @xl:p-6 @xl:text-base"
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
        {text}
      </p>
    </li>
  );
}

function Composer({
  draft,
  onDraft,
  onSend,
}: {
  draft: string;
  onDraft: (text: string) => void;
  onSend: (text: string) => void;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    onSend(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // While composing, Enter only confirms the suggested characters.
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    submit(event);
  }

  return (
    <form onSubmit={submit} className="p-4 sm:p-5">
      <div className="grid gap-3 rounded-md border p-3 focus-within:border-ring sm:p-4">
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
            aria-label="Kirim"
            className="size-10 rounded-full"
            disabled={!draft.trim()}
          >
            <ArrowUp />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" disabled>
            <Paperclip />
            Lampirkan
          </Button>
          <Button type="button" variant="outline" disabled>
            <Settings />
            Pengaturan
          </Button>
          <p className="ml-auto text-xs text-muted-foreground">
            AI belum terhubung
          </p>
        </div>
      </div>
    </form>
  );
}
