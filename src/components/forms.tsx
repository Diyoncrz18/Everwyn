import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactElement, ReactNode } from "react";

import {
  deleteCategory,
  deleteMeeting,
  deleteProject,
  deleteTransaction,
  saveCategory,
  saveMeeting,
  saveProject,
  saveTransaction,
} from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { ClientOption } from "@/lib/clients";
import type { Tables } from "@/lib/database.types";
import { formatDay, formatRupiah, formatTimes } from "@/lib/format";
import { PROJECT_STATUS } from "@/lib/project-status";

export type Transaction = Pick<
  Tables<"transactions">,
  "id" | "type" | "amount" | "category" | "note" | "occurred_on" | "project_id"
>;

/** A project to choose from in the forms. */
export type ProjectOption = Pick<Tables<"projects">, "id" | "name">;

export function AddTransaction({
  today,
  projects,
  projectId,
  variant,
}: {
  today: string;
  projects: ProjectOption[];
  projectId?: string;
  variant?: ComponentProps<typeof Button>["variant"];
}) {
  return (
    <FormDialog
      title="Tambah transaksi"
      action={saveTransaction}
      trigger={<AddButton variant={variant}>Tambah transaksi</AddButton>}
    >
      <TransactionFields
        today={today}
        projects={projects}
        projectId={projectId}
      />
    </FormDialog>
  );
}

export function EditTransaction({
  today,
  projects,
  transaction,
}: {
  today: string;
  projects: ProjectOption[];
  transaction: Transaction;
}) {
  return (
    <FormDialog
      title="Edit transaksi"
      action={saveTransaction}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit ${describe(transaction)}`}
        >
          <Pencil />
        </Button>
      }
    >
      <input type="hidden" name="id" value={transaction.id} />
      <TransactionFields
        today={today}
        projects={projects}
        projectId={transaction.project_id}
        transaction={transaction}
      />
    </FormDialog>
  );
}

export function DeleteTransaction({
  transaction,
}: {
  transaction: Transaction;
}) {
  return (
    <FormDialog
      title="Hapus transaksi?"
      action={deleteTransaction}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Hapus ${describe(transaction)}`}
        >
          <Trash2 />
        </Button>
      }
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
    >
      <input type="hidden" name="id" value={transaction.id} />
      <p className="text-muted-foreground">
        {describe(transaction)} akan dihapus permanen.
      </p>
    </FormDialog>
  );
}

const describe = ({ type, category, amount, occurred_on }: Transaction) =>
  `${category ?? (type === "income" ? "Pemasukan" : "Pengeluaran")} ${formatRupiah(amount)}, ${formatDay(occurred_on)}`;

function TransactionFields({
  today,
  projects,
  projectId,
  transaction,
}: {
  today: string;
  projects: ProjectOption[];
  projectId?: string | null;
  transaction?: Transaction;
}) {
  return (
    <>
      <Field label="Jenis">
        <NativeSelect
          name="type"
          defaultValue={transaction?.type ?? "expense"}
          className="w-full"
        >
          <NativeSelectOption value="expense">Pengeluaran</NativeSelectOption>
          <NativeSelectOption value="income">Pemasukan</NativeSelectOption>
        </NativeSelect>
      </Field>
      <InputField
        label="Jumlah (Rp), tanpa titik"
        name="amount"
        type="number"
        inputMode="numeric"
        min={1}
        max={999_999_999_999}
        defaultValue={transaction?.amount}
        required
      />
      <InputField
        label="Kategori (opsional)"
        name="category"
        maxLength={60}
        defaultValue={transaction?.category ?? ""}
      />
      <ProjectField projects={projects} projectId={projectId} />
      <InputField
        label="Catatan (opsional)"
        name="note"
        maxLength={200}
        defaultValue={transaction?.note ?? ""}
      />
      <InputField
        label="Tanggal"
        name="occurred_on"
        type="date"
        defaultValue={transaction?.occurred_on ?? today}
        max={today}
        required
      />
    </>
  );
}

export type Project = Pick<
  Tables<"projects">,
  | "id"
  | "name"
  | "status"
  | "github_repo"
  | "start_date"
  | "due_date"
  | "client_id"
>;

export type Category = Pick<
  Tables<"meeting_categories">,
  "id" | "name" | "color"
>;

export type Meeting = Pick<
  Tables<"meetings">,
  "id" | "title" | "location" | "notes" | "project_id"
> & { date: string; start: string; end: string; category?: Category };

export function AddMeeting({
  today,
  date = today,
  categories,
  categoryId,
  projects,
  projectId,
  className,
}: {
  today: string;
  date?: string;
  categories: Category[];
  categoryId?: string;
  projects: ProjectOption[];
  projectId?: string;
  className?: string;
}) {
  return (
    <FormDialog
      title="Tambah meeting"
      action={saveMeeting}
      trigger={<AddButton className={className}>Tambah meeting</AddButton>}
    >
      <MeetingFields
        date={date > today ? date : today}
        min={today}
        categories={categories}
        categoryId={categoryId}
        projects={projects}
        projectId={projectId}
      />
    </FormDialog>
  );
}

/** Details of a meeting, opened from the given trigger, with edit and delete. */
export function MeetingDialog({
  meeting,
  categories,
  projects,
  showProject = true,
  trigger,
}: {
  meeting: Meeting;
  categories: Category[];
  projects: ProjectOption[];
  showProject?: boolean;
  trigger: ReactElement;
}) {
  const { title, location, notes, date, start, end, category } = meeting;
  const project =
    showProject && projects.find(({ id }) => id === meeting.project_id);

  return (
    <Dialog>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pr-6 break-words">{title}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2 break-words text-muted-foreground">
          <p>
            {formatDay(date, { dateStyle: "full" })}, {formatTimes(start, end)}
          </p>
          {category && (
            <p className="flex items-center gap-2">
              <span
                aria-hidden
                style={{ backgroundColor: category.color }}
                className="size-2 shrink-0 rounded-full"
              />
              {category.name}
            </p>
          )}
          {project && (
            <p>
              Proyek{" "}
              <Link
                href={`/proyek/${project.id}`}
                className="text-foreground underline underline-offset-4"
              >
                {project.name}
              </Link>
            </p>
          )}
          {location &&
            (/^https?:\/\//i.test(location) ? (
              <a
                href={location}
                target="_blank"
                rel="noreferrer"
                className="break-all text-foreground underline underline-offset-4"
              >
                {location}
              </a>
            ) : (
              <p>{location}</p>
            ))}
          {notes && <p>{notes}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <FormDialog
            title="Edit meeting"
            action={saveMeeting}
            trigger={
              <Button variant="outline">
                <Pencil />
                Edit
              </Button>
            }
          >
            <input type="hidden" name="id" value={meeting.id} />
            <MeetingFields
              date={date}
              meeting={meeting}
              categories={categories}
              categoryId={category?.id}
              projects={projects}
              projectId={meeting.project_id}
            />
          </FormDialog>
          <FormDialog
            title="Hapus meeting?"
            action={deleteMeeting}
            trigger={
              <Button variant="outline">
                <Trash2 />
                Hapus
              </Button>
            }
            submit={
              <Button type="submit" variant="destructive">
                Hapus
              </Button>
            }
          >
            <input type="hidden" name="id" value={meeting.id} />
            <p className="text-muted-foreground">
              {title} akan dihapus permanen.
            </p>
          </FormDialog>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MeetingFields({
  date,
  min,
  meeting,
  categories,
  categoryId,
  projects,
  projectId,
}: {
  date: string;
  min?: string;
  meeting?: Meeting;
  categories: Category[];
  categoryId?: string;
  projects: ProjectOption[];
  projectId?: string | null;
}) {
  return (
    <>
      <InputField
        label="Judul"
        name="title"
        maxLength={120}
        defaultValue={meeting?.title}
        required
      />
      <InputField
        label="Tanggal"
        name="date"
        type="date"
        defaultValue={date}
        min={min}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <InputField
          label="Mulai"
          name="start"
          type="time"
          defaultValue={meeting?.start}
          required
        />
        <InputField
          label="Selesai"
          name="end"
          type="time"
          defaultValue={meeting?.end}
          required
        />
      </div>
      <Field label="Kategori">
        <NativeSelect
          name="category_id"
          defaultValue={categoryId ?? ""}
          className="w-full"
        >
          <NativeSelectOption value="">Tanpa kategori</NativeSelectOption>
          {categories.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <ProjectField projects={projects} projectId={projectId} />
      <InputField
        label="Lokasi atau tautan (opsional)"
        name="location"
        maxLength={200}
        defaultValue={meeting?.location ?? ""}
      />
      <InputField
        label="Catatan (opsional)"
        name="notes"
        maxLength={500}
        defaultValue={meeting?.notes ?? ""}
      />
    </>
  );
}

export function AddCategory({ color }: { color: string }) {
  return (
    <FormDialog
      title="Tambah kategori"
      action={saveCategory}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label="Tambah kategori">
          <Plus />
        </Button>
      }
    >
      <CategoryFields color={color} />
    </FormDialog>
  );
}

export function EditCategory({ category }: { category: Category }) {
  return (
    <FormDialog
      title="Edit kategori"
      action={saveCategory}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit kategori ${category.name}`}
        >
          <Pencil />
        </Button>
      }
    >
      <input type="hidden" name="id" value={category.id} />
      <CategoryFields name={category.name} color={category.color} />
    </FormDialog>
  );
}

export function DeleteCategory({ category }: { category: Category }) {
  return (
    <FormDialog
      title="Hapus kategori?"
      action={deleteCategory}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Hapus kategori ${category.name}`}
        >
          <Trash2 />
        </Button>
      }
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
    >
      <input type="hidden" name="id" value={category.id} />
      <p className="text-muted-foreground">
        {category.name} akan dihapus permanen. Meeting di dalamnya tetap ada,
        tetapi menjadi tanpa kategori.
      </p>
    </FormDialog>
  );
}

function CategoryFields({ name, color }: { name?: string; color: string }) {
  return (
    <>
      <InputField
        label="Nama"
        name="name"
        maxLength={60}
        defaultValue={name}
        required
      />
      <InputField
        label="Warna"
        name="color"
        type="color"
        defaultValue={color}
        className="p-1"
      />
    </>
  );
}

export function AddProject({
  status,
  clients,
  clientId,
}: {
  status?: string;
  clients: ClientOption[];
  clientId?: string;
}) {
  return (
    <FormDialog
      title="Tambah proyek"
      action={saveProject}
      trigger={<AddButton>Tambah proyek</AddButton>}
    >
      <ProjectFields status={status} clients={clients} clientId={clientId} />
    </FormDialog>
  );
}

export function EditProject({
  project,
  clients,
}: {
  project: Project;
  clients: ClientOption[];
}) {
  return (
    <FormDialog
      title="Edit proyek"
      action={saveProject}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit proyek ${project.name}`}
        >
          <Pencil />
        </Button>
      }
    >
      <input type="hidden" name="id" value={project.id} />
      <ProjectFields project={project} clients={clients} />
    </FormDialog>
  );
}

export function DeleteProject({ project }: { project: Project }) {
  return (
    <FormDialog
      title="Hapus proyek?"
      action={deleteProject}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Hapus proyek ${project.name}`}
        >
          <Trash2 />
        </Button>
      }
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
    >
      <input type="hidden" name="id" value={project.id} />
      <p className="min-w-0 break-words text-muted-foreground">
        {project.name} akan dihapus permanen. Transaksi dan meeting di dalamnya
        tetap ada, tetapi menjadi tanpa proyek.
      </p>
    </FormDialog>
  );
}

function ProjectFields({
  project,
  status = project?.status ?? "active",
  clients,
  clientId = project?.client_id ?? "",
}: {
  project?: Project;
  status?: string;
  clients: ClientOption[];
  clientId?: string;
}) {
  return (
    <>
      <InputField
        label="Nama"
        name="name"
        maxLength={120}
        defaultValue={project?.name}
        required
      />
      <Field label="Status">
        <NativeSelect name="status" defaultValue={status} className="w-full">
          {Object.entries(PROJECT_STATUS).map(([value, { label }]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Klien">
        <NativeSelect
          name="client_id"
          defaultValue={clientId}
          className="w-full"
        >
          <NativeSelectOption value="">Tanpa klien</NativeSelectOption>
          {clients.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <InputField
        label="Repositori GitHub (opsional)"
        name="github_repo"
        maxLength={300}
        placeholder="https://github.com/pemilik/nama"
        defaultValue={project?.github_repo ?? ""}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Tanggal mulai (opsional)"
          name="start_date"
          type="date"
          defaultValue={project?.start_date ?? ""}
        />
        <InputField
          label="Tanggal selesai (opsional)"
          name="due_date"
          type="date"
          defaultValue={project?.due_date ?? ""}
        />
      </div>
    </>
  );
}

function ProjectField({
  projects,
  projectId,
}: {
  projects: ProjectOption[];
  projectId?: string | null;
}) {
  return (
    <Field label="Proyek">
      <NativeSelect
        name="project_id"
        defaultValue={projectId ?? ""}
        className="w-full"
      >
        <NativeSelectOption value="">Tanpa proyek</NativeSelectOption>
        {projects.map(({ id, name }) => (
          <NativeSelectOption key={id} value={id}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function AddButton({
  children,
  variant = "outline",
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button variant={variant} {...props}>
      <Plus />
      {children}
    </Button>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Label className="grid gap-2">
      {label}
      {children}
    </Label>
  );
}

export function InputField({
  label,
  ...props
}: { label: string } & ComponentProps<typeof Input>) {
  return (
    <Field label={label}>
      <Input {...props} />
    </Field>
  );
}
