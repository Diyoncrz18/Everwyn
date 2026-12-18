"use client";

import { useId } from "react";

import { deleteBudget, saveBudget } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import type { Budget } from "@/lib/budgets";

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

const budgetDialog = { action: saveBudget, disablePointerDismissal: true };

/** With a category, it is the "Buat anggaran" button for that spending. */
export function AddBudget({
  suggestions,
  category,
}: {
  suggestions: string[];
  category?: string;
}) {
  return (
    <FormDialog
      title="Tambah anggaran"
      trigger={
        category ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={`Buat anggaran ${category}`}
          >
            Buat anggaran
          </Button>
        ) : (
          <AddButton variant="default">Tambah anggaran</AddButton>
        )
      }
      {...budgetDialog}
    >
      <BudgetFields suggestions={suggestions} category={category} />
    </FormDialog>
  );
}

export function EditBudget({
  budget,
  suggestions,
  ...dialog
}: { budget: Budget; suggestions: string[] } & Controlled) {
  return (
    <FormDialog title="Ubah anggaran" {...budgetDialog} {...dialog}>
      <input type="hidden" name="id" value={budget.id} />
      <BudgetFields
        suggestions={suggestions}
        category={budget.category}
        amount={budget.amount}
      />
    </FormDialog>
  );
}

export function DeleteBudget({
  budget,
  ...dialog
}: { budget: Budget } & Controlled) {
  return (
    <FormDialog
      title="Hapus anggaran?"
      action={deleteBudget}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={budget.id} />
      <p className="min-w-0 wrap-anywhere text-muted-foreground">
        Anggaran {budget.category} akan dihapus. Transaksinya tetap ada di
        Keuangan.
      </p>
    </FormDialog>
  );
}

function BudgetFields({
  suggestions,
  category,
  amount,
}: {
  suggestions: string[];
  category?: string;
  amount?: number;
}) {
  const listId = useId();
  return (
    <>
      <InputField
        label="Kategori"
        name="category"
        list={listId}
        maxLength={60}
        autoComplete="off"
        placeholder="Makan, Transportasi, Tagihan"
        defaultValue={category}
        required
      />
      <datalist id={listId}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <InputField
        label="Jumlah per bulan (Rp, tanpa titik)"
        name="amount"
        type="number"
        inputMode="decimal"
        min={1}
        max={999_999_999_999.99}
        step="any"
        placeholder="2000000"
        defaultValue={amount}
        required
      />
    </>
  );
}
