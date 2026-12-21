import { Ban, LockOpen, Trash2, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { deleteUser, setUserBlocked } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import type { User } from "@/lib/users";

export function BlockUser({ user }: { user: User }) {
  const blocked = user.status === "blocked";
  const label = blocked ? "Buka blokir" : "Blokir";
  return (
    <FormDialog
      title={`${label} pengguna?`}
      action={setUserBlocked}
      trigger={
        <RowButton
          icon={blocked ? LockOpen : Ban}
          label={label}
          name={user.name}
        />
      }
      submit={
        <Button type="submit" variant={blocked ? "default" : "destructive"}>
          {label}
        </Button>
      }
    >
      <input type="hidden" name="id" value={user.id} />
      <input type="hidden" name="blocked" value={String(!blocked)} />
      <p className="min-w-0 break-words text-muted-foreground">
        {/* Anyone can pick the name of someone else, so the email says who it is. */}
        {user.name} ({user.email}){" "}
        {blocked
          ? "bisa masuk lagi dengan akun yang sama."
          : "tidak bisa masuk lagi sampai blokirnya dibuka. Datanya tetap tersimpan. Kalau sedang membuka Everwyn, aksesnya berhenti paling lama 1 jam lagi."}
      </p>
    </FormDialog>
  );
}

export function DeleteUser({ user }: { user: User }) {
  return (
    <FormDialog
      title="Hapus pengguna?"
      action={deleteUser}
      trigger={<RowButton icon={Trash2} label="Hapus" name={user.name} />}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
    >
      <input type="hidden" name="id" value={user.id} />
      <input type="hidden" name="email" value={user.email} />
      <p className="min-w-0 break-words text-muted-foreground">
        Akun {user.email} dan semua isinya akan dihapus permanen: transaksi,
        anggaran, tagihan, utang piutang, meeting, proyek, klien, faktur,
        catatan, aset, dan pengaturan AI. Orang ini bisa mendaftar lagi. Untuk
        mencegahnya, pakai Blokir.
      </p>
      <InputField
        label="Ketik email akun ini untuk menghapus"
        name="confirm"
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        required
      />
    </FormDialog>
  );
}

/** Shows only its icon where the list is narrow. */
function RowButton({
  icon: Icon,
  label,
  name,
  ...props
}: { icon: LucideIcon; label: string; name: string } & ComponentProps<
  typeof Button
>) {
  return (
    <Button variant="ghost" aria-label={`${label} ${name}`} {...props}>
      <Icon />
      <span className="hidden @4xl:inline">{label}</span>
    </Button>
  );
}
