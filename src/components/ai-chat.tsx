"use client";

import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  ArrowUp,
  CalendarDays,
  Menu,
  Mic,
  Paperclip,
  ReceiptText,
  Search,
  Settings,
  Sparkles,
  Square,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type KeyboardEvent } from "react";

import {
  AiResult,
  currentTask,
  hasResult,
  isCard,
} from "@/components/ai-result";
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
import { describeCard, previewCard, type CardOutput } from "@/lib/ai";
import type { AiMessage } from "@/lib/ai-server";
import { cn } from "@/lib/utils";

type AiChat = Chat<AiMessage>;

const SUGGESTIONS = [
  {
    icon: Wallet,
    text: "Berapa pengeluaran saya bulan ini, dan paling banyak untuk apa?",
  },
  { icon: CalendarDays, text: "Ada meeting apa saja dalam 7 hari ke depan?" },
  { icon: ReceiptText, text: "Catat pengeluaran makan siang 50 ribu hari ini" },
];

const WRITING = "Sedang menulis...";

const transport = new DefaultChatTransport<AiMessage>({
  api: "/api/ai/chat",
  // Only the words, so the AI looks the data up again instead of trusting old figures.
  prepareSendMessagesRequest: ({ messages }) => ({
    body: {
      messages: messages
        .map((message) => ({
          role: message.role,
          content: textOf(message).slice(0, 50_000),
        }))
        .filter(({ content }) => content.trim()),
    },
  }),
  async fetch(input, init) {
    // Without a session the server redirects to the sign-in page.
    const response = await fetch(input, { ...init, redirect: "manual" });
    if (response.type === "opaqueredirect")
      throw new Error(
        "Sesi Anda berakhir. Muat ulang halaman lalu masuk lagi.",
      );
    return response;
  },
});

const newChat = (): AiChat => new Chat({ transport });

/** A message as the AI gets it. */
const textOf = ({ parts }: AiMessage) =>
  parts
    .map((part) =>
      isCard(part) ? describeCard(part) : part.type === "text" && part.text,
    )
    .filter(Boolean)
    .join("\n\n");

/** A message in one line of the chat history. */
const previewOf = (message: AiMessage) =>
  message.parts.filter(isCard).map(previewCard).join(". ") || textOf(message);

// Not addToolOutput: some models reuse their call ids, which would change an older card.
function setCard(chat: AiChat, id: string, output: CardOutput) {
  chat.messages = chat.messages.map((message) => ({
    ...message,
    parts: message.parts.map((part) =>
      isCard(part) && part.input.id === id
        ? { ...part, state: "output-available", output }
        : part,
    ),
  }));
}

const isAnswering = ({ status }: Pick<AiChat, "status">) =>
  status === "submitted" || status === "streaming";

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
  const [chats, setChats] = useState<AiChat[]>([]);
  const [active, setActive] = useState(newChat);
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const { messages, status, error } = useChat({ chat: active });
  const answering = isAnswering({ status });
  const last = messages.at(-1);
  const answered = last?.role === "assistant" && !!textOf(last);

  function send(text: string) {
    const question = text.trim();
    if (!question || problem || answering) return;
    setChats((chats) => [active, ...chats.filter((chat) => chat !== active)]);
    active.sendMessage({ text: question });
  }

  function remove(chat: AiChat) {
    chat.stop();
    setChats((chats) => chats.filter((other) => other !== chat));
    if (chat === active) setActive(newChat);
  }

  function open(chat: AiChat) {
    setActive(chat);
    setHistoryOpen(false);
  }

  const history = (
    <History chats={chats} active={active} onOpen={open} onDelete={remove} />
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
        {last ? (
          // The reversed column keeps the newest message in view.
          <div
            key={active.id}
            role="log"
            aria-busy={answering}
            className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto p-4 sm:p-6"
          >
            <ol className="mb-auto grid grid-cols-1 gap-4">
              {messages.map((message) => (
                <Message
                  key={message.id}
                  message={message}
                  answering={answering && message === last}
                  onCard={(id, output) => setCard(active, id, output)}
                />
              ))}
              {answering && last.role === "user" && <Message answering />}
            </ol>
          </div>
        ) : (
          <Welcome title={welcome} disabled={!!problem} onPick={send} />
        )}
        {last && !answering && (error || !answered) && (
          <div className="flex flex-wrap items-center gap-2 px-4 sm:px-5">
            <p role="alert" className="min-w-0 break-words text-destructive">
              {error && explain(error, answered)}
            </p>
            {/* A new answer would replace a card that may be saved already. */}
            {!last.parts.some(isCard) && (
              <Button
                variant="outline"
                size="sm"
                disabled={!!problem}
                onClick={() => active.regenerate()}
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
          answering={answering}
          onDraft={setDraft}
          onSend={() => {
            setDraft("");
            send(draft);
          }}
          onStop={() => active.stop()}
        />
      </section>
    </Card>
  );
}

// The browser's own words for a broken connection are in English.
const explain = (error: Error, answered: boolean) => {
  if (!(error instanceof TypeError)) return error.message;
  return answered
    ? "Jawaban terputus."
    : "Pesan gagal dikirim. Periksa koneksi Anda lalu coba lagi.";
};

function History({
  chats,
  active,
  onOpen,
  onDelete,
}: {
  chats: AiChat[];
  active: AiChat;
  onOpen: (chat: AiChat) => void;
  onDelete: (chat: AiChat) => void;
}) {
  const [query, setQuery] = useState("");
  const found = chats.filter(({ messages }) =>
    messages.some(
      (message) =>
        message.role === "user" &&
        textOf(message).toLowerCase().includes(query.trim().toLowerCase()),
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
          {found.map((chat) => (
            <HistoryItem
              key={chat.id}
              chat={chat}
              active={chat === active}
              onOpen={() => onOpen(chat)}
              onDelete={() => onDelete(chat)}
            />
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
        <Button className="w-full" onClick={() => onOpen(newChat())}>
          Percakapan baru
        </Button>
      </div>
    </div>
  );
}

function HistoryItem({
  chat,
  active,
  onOpen,
  onDelete,
}: {
  chat: AiChat;
  active: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const { messages, status } = useChat({ chat });
  const title = textOf(messages[0]);

  return (
    <li
      className={cn(
        "flex items-center rounded-md pr-2 hover:bg-muted",
        active && "bg-muted",
      )}
    >
      <button
        type="button"
        aria-current={active ? "true" : undefined}
        onClick={onOpen}
        className="min-w-0 flex-1 rounded-md px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="block truncate font-medium">{title}</span>
        <span className="block truncate text-muted-foreground">
          {isAnswering({ status })
            ? WRITING
            : previewOf(messages[messages.length - 1]) || "Belum dijawab."}
        </span>
      </button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Hapus percakapan ${title}`}
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </li>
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
          <p className="mx-auto mt-2 max-w-prose text-muted-foreground">
            AI bisa membaca keuangan, anggaran, tagihan, utang piutang, jadwal,
            proyek, klien, faktur, catatan, dan aset Anda, serta menyiapkan
            transaksi, meeting, dan catatan baru untuk Anda simpan. Data yang
            dibaca dikirim ke server AI di Pengaturan.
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

/** Without a message, the AI has not started its answer yet. */
function Message({
  message,
  answering,
  onCard,
}: {
  message?: AiMessage;
  answering: boolean;
  onCard?: (id: string, output: CardOutput) => void;
}) {
  const mine = message?.role === "user";
  const Icon = mine ? User : Sparkles;
  const current = message?.parts.at(-1);
  const task = currentTask(current);
  const bubble = cn(
    "w-fit max-w-full rounded-md p-3 break-words whitespace-pre-wrap",
    mine ? "justify-self-end bg-primary/5" : "bg-muted",
  );

  const parts = (message?.parts ?? []).filter((part) =>
    part.type === "text" ? part.text.trim() : hasResult(part),
  );
  // Stopped or failed before there was anything to show.
  if (parts.length === 0 && !answering) return null;

  return (
    <li className={cn("flex items-start gap-3", mine && "flex-row-reverse")}>
      <span className="shrink-0 rounded-full border p-2">
        <Icon aria-hidden className="size-4" />
        <span className="sr-only">{mine ? "Anda" : "AI"}</span>
      </span>
      <div className="grid max-w-prose min-w-0 flex-1 grid-cols-1 gap-2">
        {parts.map((part, index) =>
          part.type === "text" ? (
            <p key={index} className={bubble}>
              {part.text.trim()}
            </p>
          ) : (
            <AiResult
              key={index}
              part={part}
              disabled={answering}
              onOutput={onCard}
            />
          ),
        )}
        {answering && !(current?.type === "text" && current.text.trim()) && (
          <p className={bubble}>{task ? `${task}...` : WRITING}</p>
        )}
      </div>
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
