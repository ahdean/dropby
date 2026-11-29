/**
 * Reading phone numbers out of contacts files (src/lib/contacts.ts).
 */
import { describe, expect, it } from "vitest";
import { contactNumbers, parseVCards } from "@/lib/contacts";
import { storedForm } from "@/lib/data/find-people";

const FILE = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "N:Chen;Mika;;;",
  "FN:Mika Chen",
  "TEL;type=CELL;type=VOICE;type=pref:(202) 555-0101",
  "item1.TEL;type=HOME:+1 202 555 0109",
  "END:VCARD",
  "BEGIN:VCARD",
  "VERSION:4.0",
  "N:Okafor;Sam;;;",
  "TEL;VALUE=uri;TYPE=cell:tel:+1-415-555-0102",
  "END:VCARD",
  "BEGIN:VCARD",
  "VERSION:2.1",
  "FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Ren=C3=A9e",
  "TEL;CELL:+44 20 7946 0958",
  "END:VCARD",
  "BEGIN:VCARD",
  "FN:No Number",
  "EMAIL:someone@example.com",
  "END:VCARD",
].join("\r\n");

describe("contacts files", () => {
  it("reads each contact's name and numbers, in the vCard versions phones and computers export", () => {
    expect(parseVCards(FILE)).toEqual([
      { name: "Mika Chen", phones: ["(202) 555-0101", "+1 202 555 0109"] },
      { name: "Sam Okafor", phones: ["+1-415-555-0102"] },
      { name: "Renée", phones: ["+44 20 7946 0958"] },
    ]);
  });

  it("unfolds long lines and unescapes names", () => {
    const folded = "BEGIN:VCARD\r\nFN:Priya\\, the\r\n  Great\r\nTEL:2025550103\r\nEND:VCARD\r\n";
    expect(parseVCards(folded)).toEqual([{ name: "Priya, the Great", phones: ["2025550103"] }]);
  });

  it("keeps the US numbers, once each, named after the first contact with them", () => {
    const numbers = contactNumbers([...parseVCards(FILE), { name: "Mika again", phones: ["202-555-0101"] }]);
    expect([...numbers]).toEqual([
      ["+12025550101", "Mika Chen"],
      ["+12025550109", "Mika Chen"],
      ["+14155550102", "Sam Okafor"],
    ]);
    expect(storedForm("+12025550101")).toBe("12025550101");
    expect(storedForm("(202) 555-0101")).toBe("12025550101");
  });
});
