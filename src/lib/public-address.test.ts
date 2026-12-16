import assert from "node:assert/strict";
import { test } from "node:test";

import { isPublicAddress } from "./public-address.ts";

test("isPublicAddress refuses addresses inside the server's own network", () => {
  for (const address of [
    "127.0.0.1",
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "169.254.169.254",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "224.0.0.1",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:a9fe:a9fe",
    "64:ff9b::7f00:1",
    "2002:7f00:1::",
    "bukan alamat",
  ])
    assert.equal(isPublicAddress(address), false, address);
});

test("isPublicAddress accepts addresses on the internet", () => {
  for (const address of [
    "1.1.1.1",
    "172.32.0.1",
    "100.128.0.1",
    "2606:4700:4700::1111",
  ])
    assert.equal(isPublicAddress(address), true, address);
});
