/**
 * Phone numbers from the phone's contact picker (Chrome on Android; iPhones
 * don't let websites read contacts), to look up who is on wheet. Nothing
 * here is stored; the numbers are only sent to be looked up.
 */
import { normalizeUsPhone } from "./phone";

export interface Contact {
  name: string;
  phones: string[];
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

/** Contacts chosen in the phone's picker. */
export async function pickContacts(): Promise<Contact[]> {
  const picker = contactPicker();
  if (!picker) return [];
  const chosen = await picker.select(["name", "tel"], { multiple: true });
  return chosen.map((c) => ({ name: c.name?.[0] ?? "", phones: c.tel ?? [] })).filter((c) => c.phones.length > 0);
}
