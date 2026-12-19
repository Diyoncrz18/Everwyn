import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Client,
  clientStats,
  clientSummary,
  isEmail,
  isPhone,
  telHref,
} from "./clients.ts";

const client = (id: string): Client => ({
  id,
  name: `Klien ${id}`,
  company: null,
  email: null,
  phone: null,
  notes: null,
});

test("isEmail accepts an address with a domain", () => {
  assert.equal(isEmail("budi@sinarjaya.test"), true);
});

test("isEmail refuses addresses the database would refuse", () => {
  for (const value of ["budi@", "@b.co", "budi sinar@x.co"])
    assert.equal(isEmail(value), false, value);
  assert.equal(isEmail(`${"a".repeat(250)}@b.co`), false, "255 characters");
});

test("isPhone accepts digits with +, spaces, dashes and brackets", () => {
  for (const value of [
    "+62 812-0000-1111",
    "(021) 555 1234",
    "0812-3456-7890",
  ])
    assert.equal(isPhone(value), true, value);
});

test("isPhone refuses letters, too few or many digits, and long text", () => {
  const long = `${"1--".repeat(10)}1`; // 31 characters, 11 digits
  for (const value of ["abc", "12345", "1234567890123456", long])
    assert.equal(isPhone(value), false, value);
});

test("telHref keeps only digits and +", () => {
  assert.equal(telHref("+62 812-0000-1111"), "tel:+6281200001111");
  assert.equal(telHref("(021) 555 1234"), "tel:0215551234");
});

test("clientStats adds up each client's projects and their income", () => {
  const stats = clientStats(
    [
      { id: "p1", client_id: "c1", status: "active" },
      { id: "p2", client_id: "c1", status: "done" },
      { id: "p3", client_id: null, status: "active" },
      { id: "p4", client_id: "c2", status: "planned" },
    ],
    [
      { project_id: "p1", income: 1_000_000 },
      { project_id: "p2", income: 500_000 },
      { project_id: "p3", income: 9_000_000 },
      { project_id: null, income: 7_000_000 },
    ],
  );
  assert.deepEqual(stats.get("c1"), {
    projects: 2,
    active: 1,
    income: 1_500_000,
  });
  assert.deepEqual(stats.get("c2"), { projects: 1, active: 0, income: 0 });
  assert.equal(stats.size, 2, "projects without a client are left out");
});

test("clientStats counts a project with no income as 0", () => {
  const stats = clientStats(
    [{ id: "p1", client_id: "c1", status: "active" }],
    [{ project_id: "p1", income: null }],
  );
  assert.deepEqual(stats.get("c1"), { projects: 1, active: 1, income: 0 });
});

test("clientSummary of no clients is all zero", () => {
  assert.deepEqual(clientSummary([], new Map()), {
    clients: 0,
    withProjects: 0,
    active: 0,
    projects: 0,
    income: 0,
  });
});

test("clientSummary skips clients without projects in withProjects", () => {
  const stats = new Map([
    ["c1", { projects: 2, active: 1, income: 15_000_000 }],
    ["c2", { projects: 1, active: 1, income: 3_500_000 }],
  ]);
  const clients = [client("c1"), client("c2"), client("c3")];
  assert.deepEqual(clientSummary(clients, stats), {
    clients: 3,
    withProjects: 2,
    active: 2,
    projects: 3,
    income: 18_500_000,
  });
});
