"use client";

import {
  ArchiveRestore,
  Ban,
  Car,
  Gem,
  HandCoins,
  House,
  Laptop,
  Package,
  Pencil,
  Trash2,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { markAsset } from "@/app/(app)/actions";
import { DeleteAsset, EditAsset } from "@/components/asset-forms";
import { CardMenu, useSave } from "@/components/note-card";
import { SearchInput } from "@/components/search-input";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ASSET_CATEGORIES,
  type Asset,
  valueChange,
  warrantyLabel,
  worthOf,
} from "@/lib/assets";
import { formatDay, formatRupiah } from "@/lib/format";

const ICONS: Record<string, LucideIcon> = {
  electronics: Laptop,
  vehicle: Car,
  property: House,
  investment: TrendingUp,
  jewelry: Gem,
  other: Package,
};

const matches = ({ name, location }: Asset, search: string) =>
  `${name}\n${location ?? ""}`
    .toLowerCase()
    .includes(search.trim().toLowerCase());

export function AssetList({
  assets,
  today,
}: {
  assets: Asset[];
  today: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const found = assets.filter(
    (asset) =>
      matches(asset, search) && (!category || asset.category === category),
  );

  return (
    <>
      <div className="grid gap-2 border-b px-4 py-3 sm:grid-cols-[1fr_auto] sm:px-6">
        <SearchInput
          label="Cari nama atau lokasi"
          value={search}
          onChange={setSearch}
        />
        <NativeSelect
          aria-label="Kategori"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="w-full [&_select]:h-10"
        >
          <NativeSelectOption value="">Semua kategori</NativeSelectOption>
          {Object.entries(ASSET_CATEGORIES).map(([value, { label }]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {found.length > 0 ? (
        <div className="@container">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4 @xl:px-6">Aset</TableHead>
                <TableHead className="hidden px-6 @4xl:table-cell">
                  Dibeli
                </TableHead>
                <TableHead className="hidden px-6 text-right @4xl:table-cell">
                  Harga beli
                </TableHead>
                <TableHead className="hidden px-6 text-right @4xl:table-cell">
                  Nilai sekarang
                </TableHead>
                <TableHead className="hidden px-6 @4xl:table-cell">
                  Garansi
                </TableHead>
                <TableHead className="px-2 text-right @xl:px-6">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {found.map((asset) => (
                <AssetRow key={asset.id} asset={asset} today={today} />
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
          Tidak ada aset yang cocok.
        </p>
      )}
    </>
  );
}

function AssetRow({ asset, today }: { asset: Asset; today: string }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const { save, error } = useSave();
  const { id, name, category, status, location } = asset;
  const Icon = ICONS[category] ?? Package;
  const bought = asset.purchased_on
    ? formatDay(asset.purchased_on, { dateStyle: "medium" })
    : "-";
  const price =
    asset.purchase_price === null ? "-" : formatRupiah(asset.purchase_price);
  const value =
    asset.current_value !== null
      ? formatRupiah(asset.current_value)
      : worthOf(asset) === null
        ? "Belum ada nilai"
        : "Belum diisi";
  const change = valueChange(asset);
  const warranty = warrantyLabel(asset.warranty_until, today) ?? "-";
  const mark = (next: string) => save(() => markAsset(id, next));
  const closeDialog = () => setDialog(null);

  return (
    <TableRow>
      <TableCell className="w-full max-w-0 px-4 py-4 @xl:px-6">
        <div className="flex items-start gap-3">
          <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-muted @sm:grid">
            <Icon aria-hidden className="size-4 text-muted-foreground" />
          </span>
          <div className="min-w-0 text-muted-foreground">
            <p title={name} className="truncate font-medium text-foreground">
              {name}
            </p>
            <p title={location ?? undefined} className="truncate">
              {[ASSET_CATEGORIES[category]?.label ?? category, location]
                .filter(Boolean)
                .join(", ")}
            </p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 whitespace-normal @4xl:hidden">
              <dt>Dibeli</dt>
              <dd>{bought}</dd>
              <dt>Harga beli</dt>
              <dd className="tabular-nums">{price}</dd>
              <dt>Nilai</dt>
              <dd className="tabular-nums">
                {value}
                {change && `, ${change}`}
              </dd>
              <dt>Garansi</dt>
              <dd>{warranty}</dd>
            </dl>
            <p role="alert" className="text-destructive empty:hidden">
              {error}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden px-6 @4xl:table-cell">{bought}</TableCell>
      <TableCell className="hidden px-6 text-right tabular-nums @4xl:table-cell">
        {price}
      </TableCell>
      <TableCell className="hidden px-6 text-right tabular-nums @4xl:table-cell">
        {value}
        {change && (
          <span className="block text-xs text-muted-foreground">{change}</span>
        )}
      </TableCell>
      <TableCell className="hidden px-6 @4xl:table-cell">{warranty}</TableCell>
      <TableCell className="px-2 text-right align-top @xl:px-6 @4xl:align-middle">
        <CardMenu label={`Menu aset ${name}`} className="m-0">
          <DropdownMenuItem onClick={() => setDialog("edit")}>
            <Pencil />
            Ubah
          </DropdownMenuItem>
          {status === "owned" ? (
            <>
              <DropdownMenuItem onClick={() => mark("sold")}>
                <HandCoins />
                Tandai dijual
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => mark("gone")}>
                <Ban />
                Tandai hilang atau rusak
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem onClick={() => mark("owned")}>
              <ArchiveRestore />
              Tandai dimiliki lagi
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDialog("delete")}
          >
            <Trash2 />
            Hapus
          </DropdownMenuItem>
        </CardMenu>
        <EditAsset
          asset={asset}
          today={today}
          open={dialog === "edit"}
          onOpenChange={closeDialog}
        />
        <DeleteAsset
          asset={asset}
          open={dialog === "delete"}
          onOpenChange={closeDialog}
        />
      </TableCell>
    </TableRow>
  );
}
