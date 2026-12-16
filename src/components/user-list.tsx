"use client";

import { useState } from "react";

import { SearchInput } from "@/components/search-input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserAvatar } from "@/components/user-avatar";
import { BlockUser, DeleteUser } from "@/components/user-forms";
import { matchesUser, USER_STATUS, type User } from "@/lib/users";
import { cn } from "@/lib/utils";

const PROVIDERS: Record<string, string> = { email: "Email", google: "Google" };

/** The row of the super admin, who has this id, cannot be changed. */
export function UserList({ users, ownId }: { users: User[]; ownId: string }) {
  const [search, setSearch] = useState("");
  const found = users.filter((user) => matchesUser(user, search));

  return (
    <>
      <div className="border-b px-4 py-3 sm:px-6">
        <SearchInput
          label="Cari nama atau email"
          value={search}
          onChange={setSearch}
        />
      </div>
      {found.length > 0 ? (
        <div className="@container">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4 @xl:px-6">Pengguna</TableHead>
                <TableHead className="hidden px-6 @4xl:table-cell">
                  Masuk lewat
                </TableHead>
                <TableHead className="hidden px-6 @4xl:table-cell">
                  Bergabung
                </TableHead>
                <TableHead className="hidden px-6 @4xl:table-cell">
                  Terakhir masuk
                </TableHead>
                <TableHead className="px-2 text-right @xl:px-6">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {found.map((user) => {
                const status = USER_STATUS[user.status];
                return (
                  <TableRow key={user.id}>
                    <TableCell className="w-full max-w-0 px-4 py-4 @xl:px-6">
                      <div className="flex items-start gap-3">
                        <UserAvatar
                          name={user.name}
                          className="hidden @sm:grid"
                        />
                        <div className="min-w-0 text-muted-foreground">
                          <p
                            title={user.name}
                            className="truncate font-medium text-foreground"
                          >
                            {user.name}
                          </p>
                          <p className="wrap-anywhere whitespace-normal">
                            {user.email}
                          </p>
                          <p className="whitespace-normal @4xl:hidden">
                            Bergabung {user.joined}
                            <br />
                            Terakhir masuk: {user.lastSignIn}
                          </p>
                          {user.id === ownId ? (
                            <Badge className="mt-1">Super admin</Badge>
                          ) : (
                            <Badge className={cn("mt-1", status?.className)}>
                              {status?.label ?? user.status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden px-6 @4xl:table-cell">
                      {user.providers
                        .map((provider) => PROVIDERS[provider] ?? provider)
                        .join(", ")}
                    </TableCell>
                    <TableCell className="hidden px-6 @4xl:table-cell">
                      {user.joined}
                    </TableCell>
                    <TableCell className="hidden px-6 @4xl:table-cell">
                      {user.lastSignIn}
                    </TableCell>
                    <TableCell className="px-2 text-right @xl:px-6">
                      {user.id !== ownId && (
                        <>
                          <BlockUser user={user} />
                          <DeleteUser user={user} />
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="grid min-h-40 place-items-center p-4 text-center text-muted-foreground">
          Tidak ada pengguna yang cocok.
        </p>
      )}
    </>
  );
}
