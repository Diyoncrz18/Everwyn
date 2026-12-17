import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const internal = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const)
  internal.addSubnet(network, prefix);

// Every public IPv6 address is in 2000::/3, but 2002::/16 can wrap an IPv4 address.
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const wrapped = new BlockList();
wrapped.addSubnet("2002::", 16, "ipv6");

/** False for loopback, private, link-local and other special addresses. */
export function isPublicAddress(address: string) {
  switch (isIP(address)) {
    case 4:
      return !internal.check(address);
    case 6:
      return publicV6.check(address, "ipv6") && !wrapped.check(address, "ipv6");
    default:
      return false;
  }
}

/** False when any address of the name is not public. */
export async function isPublicHost(hostname: string) {
  const addresses = await lookup(hostname.replace(/^\[|\]$/g, ""), {
    all: true,
  });
  return addresses.every(({ address }) => isPublicAddress(address));
}
