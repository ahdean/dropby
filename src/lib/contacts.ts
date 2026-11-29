/**
 * Reading people's phone numbers out of an address book, to look up who is
 * on wheet: a contacts file (vCard, .vcf: what iCloud, Google Contacts and
 * the Mac's Contacts app export) or the phone's contact picker. Nothing here
 * is stored; the numbers are only sent to be looked up.
 */
import { normalizeUsPhone } from "./phone";

export interface Contact {
  name: string;
  phones: string[];
}

/** Undo quoted-printable encoding ("=C3=A9" → "é"), which older vCards use for names. */
function decodeQuotedPrintable(value: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "=" && /^[0-9A-F]{2}$/i.test(value.slice(i + 1, i + 3))) {
      bytes.push(parseInt(value.slice(i + 1, i + 3), 16));
      i += 2;
    } else bytes.push(value.charCodeAt(i));
  }
  try {
    return new TextDecoder().decode(new Uint8Array(bytes));
  } catch {
    return value;
  }
}

/** vCard text escapes: "\," "\;" "\n". */
function unescape(value: string): string {
  return value.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
}

/** Every contact in a vCard file, with its name and phone numbers (as written). */
export function parseVCards(text: string): Contact[] {
  // Long lines are folded onto the next line, which starts with a space or tab.
  const lines = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const contacts: Contact[] = [];
  let current: { fn: string; n: string; phones: string[] } | null = null;
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const head = line.slice(0, colon);
    const value = line.slice(colon + 1);
    // "item1.TEL;type=CELL" → property TEL, parameters type=CELL.
    const [property, ...params] = head.split(";");
    const key = property.replace(/^[^.]*\./, "").toUpperCase();
    const quoted = params.some((p) => /quoted-printable/i.test(p));
    const read = (v: string) => unescape(quoted ? decodeQuotedPrintable(v) : v);
    if (key === "BEGIN" && /vcard/i.test(value)) current = { fn: "", n: "", phones: [] };
    else if (!current) continue;
    else if (key === "END") {
      const name = current.fn || current.n;
      if (current.phones.length > 0) contacts.push({ name, phones: current.phones });
      current = null;
    } else if (key === "FN") current.fn = read(value);
    else if (key === "N") current.n = read(value.split(";").slice(0, 2).reverse().join(" "));
    else if (key === "TEL") current.phones.push(value.replace(/^tel:/i, "").trim());
  }
  return contacts;
}

/**
 * The US numbers among some contacts, each with the contact's name: E.164
 * ("+12025550123") → name. Numbers that aren't US mobile-style numbers are
 * left out (only US numbers can sign up for now).
 */
export function contactNumbers(contacts: Contact[]): Map<string, string> {
  const numbers = new Map<string, string>();
  for (const c of contacts) {
    for (const raw of c.phones) {
      const phone = normalizeUsPhone(raw);
      if (phone && !numbers.has(phone)) numbers.set(phone, c.name);
    }
  }
  return numbers;
}

/** The phone's contact picker (Chrome on Android), where there is one. */
interface ContactsManager {
  select(properties: ("name" | "tel")[], options?: { multiple?: boolean }): Promise<{ name?: string[]; tel?: string[] }[]>;
}

export function contactPicker(): ContactsManager | null {
  if (typeof navigator === "undefined") return null;
  const contacts = (navigator as Navigator & { contacts?: ContactsManager }).contacts;
  return contacts && typeof contacts.select === "function" ? contacts : null;
}

/** Contacts chosen in the phone's picker, in the same shape as a file's. */
export async function pickContacts(): Promise<Contact[]> {
  const picker = contactPicker();
  if (!picker) return [];
  const chosen = await picker.select(["name", "tel"], { multiple: true });
  return chosen.map((c) => ({ name: c.name?.[0] ?? "", phones: c.tel ?? [] })).filter((c) => c.phones.length > 0);
}
