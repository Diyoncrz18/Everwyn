import { deleteAsset, saveAsset } from "@/app/(app)/actions";
import { FormDialog } from "@/components/form-dialog";
import { AddButton, Field, InputField } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { ASSET_CATEGORIES, ASSET_STATUS, type Asset } from "@/lib/assets";
import { cn } from "@/lib/utils";

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

const assetDialog = {
  action: saveAsset,
  disablePointerDismissal: true,
  className: "max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg",
};

export function AddAsset({ today }: { today: string }) {
  return (
    <FormDialog
      title="Tambah aset"
      trigger={<AddButton>Tambah aset</AddButton>}
      {...assetDialog}
    >
      <AssetFields today={today} />
    </FormDialog>
  );
}

export function EditAsset({
  asset,
  today,
  ...dialog
}: { asset: Asset; today: string } & Controlled) {
  return (
    <FormDialog title="Ubah aset" {...assetDialog} {...dialog}>
      <input type="hidden" name="id" value={asset.id} />
      <AssetFields asset={asset} today={today} />
    </FormDialog>
  );
}

export function DeleteAsset({
  asset,
  ...dialog
}: { asset: Asset } & Controlled) {
  return (
    <FormDialog
      title="Hapus aset?"
      action={deleteAsset}
      submit={
        <Button type="submit" variant="destructive">
          Hapus
        </Button>
      }
      {...dialog}
    >
      <input type="hidden" name="id" value={asset.id} />
      <p className="min-w-0 break-words text-muted-foreground">
        {asset.name} akan dihapus permanen.
        {asset.status === "owned" &&
          " Kalau ingin menyimpan riwayatnya, pakai Tandai dijual."}
      </p>
    </FormDialog>
  );
}

function AssetFields({ asset, today }: { asset?: Asset; today: string }) {
  const money = {
    type: "number",
    inputMode: "decimal",
    min: 0,
    max: 999_999_999_999.99,
    step: "any",
  } as const;

  return (
    <>
      <InputField
        label="Nama"
        name="name"
        maxLength={120}
        defaultValue={asset?.name}
        required
      />
      <div className={cn("grid gap-4", asset && "sm:grid-cols-2")}>
        <Field label="Kategori">
          <NativeSelect
            name="category"
            defaultValue={asset?.category ?? "electronics"}
            className="w-full"
          >
            {Object.entries(ASSET_CATEGORIES).map(([value, { label }]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        {asset && (
          <Field label="Status">
            <NativeSelect
              name="status"
              defaultValue={asset.status}
              className="w-full"
            >
              {Object.entries(ASSET_STATUS).map(([value, { label }]) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Harga beli (Rp, opsional)"
          name="purchase_price"
          defaultValue={asset?.purchase_price ?? ""}
          {...money}
        />
        <InputField
          label="Nilai sekarang (Rp, opsional)"
          name="current_value"
          defaultValue={asset?.current_value ?? ""}
          {...money}
        />
        <InputField
          label="Tanggal beli (opsional)"
          name="purchased_on"
          type="date"
          max={today}
          defaultValue={asset?.purchased_on ?? ""}
        />
        <InputField
          label="Garansi sampai (opsional)"
          name="warranty_until"
          type="date"
          defaultValue={asset?.warranty_until ?? ""}
        />
      </div>
      <InputField
        label="Lokasi (opsional)"
        name="location"
        maxLength={200}
        placeholder="Rumah, kantor, brankas"
        defaultValue={asset?.location ?? ""}
      />
      <InputField
        label="Catatan (opsional)"
        name="notes"
        maxLength={1000}
        defaultValue={asset?.notes ?? ""}
      />
    </>
  );
}
