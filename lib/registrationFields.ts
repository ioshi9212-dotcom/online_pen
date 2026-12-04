import { formatPhone } from "@/lib/format";
import { parseBirthDate } from "@/lib/validation";

export type RegistrationFieldIssue = "firstName" | "lastName" | "phone" | "birthDate";
export type RegistrationFieldInput = { firstName: string; lastName: string; phone: string; birthDate: string };

/** Only return the name of the invalid field: never leak names, phone numbers or dates in URLs. */
export function invalidRegistrationField(input: RegistrationFieldInput): RegistrationFieldIssue | null {
  if (!input.firstName.trim()) return "firstName";
  if (!input.lastName.trim()) return "lastName";
  if (formatPhone(input.phone).replace(/\D/g, "").length < 10) return "phone";
  try { parseBirthDate(input.birthDate); }
  catch { return "birthDate"; }
  return null;
}
