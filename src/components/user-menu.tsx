"use client";

import { LogOut, Settings, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { startTransition } from "react";

import { signOut } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";

export function UserMenu({
  name,
  email,
  isSuperAdmin,
  canSignOut,
}: {
  name: string;
  email: string;
  isSuperAdmin: boolean;
  canSignOut: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Menu akun"
            className="rounded-full"
          />
        }
      >
        <UserAvatar name={name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm font-medium text-foreground">
              {name}
            </span>
            <span className="block truncate">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/profil" />}>
          <UserRound />
          Profil
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/pengaturan" />}>
          <Settings />
          Pengaturan
        </DropdownMenuItem>
        {isSuperAdmin && (
          <DropdownMenuItem render={<Link href="/pengguna" />}>
            <Users />
            Pengguna
          </DropdownMenuItem>
        )}
        {canSignOut && (
          <DropdownMenuItem onClick={() => startTransition(signOut)}>
            <LogOut />
            Keluar
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
