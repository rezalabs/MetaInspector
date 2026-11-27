import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isSafeAddress } from "./validators";

/**
 * Rejects a hostname that resolves to any private or reserved address.
 * IP literals are skipped because isSafeUrl already evaluates them.
 *
 * The check and the later connection resolve the name separately, so a
 * DNS server that answers differently the second time can still bypass
 * it. Deployments that need a hard guarantee must also restrict egress at
 * the network level.
 */
export async function assertPublicHost(
  hostname: string
): Promise<void> {
  const bare = hostname.replace(/^\[|\]$/g, "");
  if (isIP(bare) !== 0) return;

  let addresses: { address: string }[];
  try {
    addresses = await lookup(bare, { all: true, verbatim: true });
  } catch {
    throw new Error(`Could not resolve host: ${bare}`);
  }

  if (addresses.length === 0) {
    throw new Error(`Could not resolve host: ${bare}`);
  }

  const allPublic = addresses.every(
    ({ address }) =>
      isIP(address.split("%")[0]) !== 0 && isSafeAddress(address)
  );
  if (!allPublic) {
    throw new Error(
      "URL resolves to a private or internal address"
    );
  }
}
