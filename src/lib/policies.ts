import "server-only";
import { getPolicy } from "./site";

/** The terms + cancellation versions a guest accepts; stored on every reservation. */
export async function getPolicyVersion(): Promise<string> {
  const [terms, cancellation] = await Promise.all([getPolicy("terms"), getPolicy("cancellation")]);
  return `terms:${terms?.version ?? "none"};cancellation:${cancellation?.version ?? "none"}`;
}
