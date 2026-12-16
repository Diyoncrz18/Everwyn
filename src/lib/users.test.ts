import assert from "node:assert/strict";
import { test } from "node:test";

import { matchesUser, toUser } from "./users.ts";

const row = {
  id: "1",
  email: "raka@example.com",
  display_name: null,
  full_name: "Raka Pratama",
  providers: ["google"],
  status: "active",
  created_at: "2026-12-10T03:00:00Z",
  last_sign_in_at: "2026-12-17T03:00:00Z",
};

test("prepares a user for the list, also without a name or a sign-in", () => {
  const today = "2026-12-17";
  assert.deepEqual(toUser(row, today), {
    id: "1",
    email: "raka@example.com",
    name: "Raka Pratama",
    providers: ["google"],
    status: "active",
    joined: "10 Des 2026",
    lastSignIn: "Hari ini",
  });
  assert.equal(toUser(row, "2026-12-18").lastSignIn, "17 Des 2026");
  assert.equal(
    toUser({ ...row, last_sign_in_at: null }, today).lastSignIn,
    "Belum pernah",
  );
  assert.equal(toUser({ ...row, full_name: null }, today).name, "raka");
});

test("finds a user by part of the name or email", () => {
  const user = { name: "Raka Pratama", email: "raka@example.com" };
  for (const found of ["", "  ", "PRATAMA", "raka@", " raka "])
    assert.ok(matchesUser(user, found), found);
  assert.ok(!matchesUser(user, "budi"));
});
