export interface Contact { id: string; name: string; number: string }
export interface PhoneState { number: string; contacts: Contact[] }

/** A fictional, local-only number, not a real telephone service. */
export function createPhoneState(): PhoneState {
  return { number: `0555${String(Math.floor(Math.random() * 10000000)).padStart(7, '0')}`, contacts: [] };
}
export function normalizeNumber(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, '');
  return /^05\d{9}$/.test(digits) ? digits : null;
}
export function normalizePhone(value: unknown, fallback: PhoneState): PhoneState {
  if (!value || typeof value !== 'object') return fallback;
  const phone = value as Partial<PhoneState>;
  const number = typeof phone.number === 'string' ? normalizeNumber(phone.number) : null;
  const seen = new Set<string>();
  const contacts: Contact[] = [];
  if (Array.isArray(phone.contacts)) for (const c of phone.contacts) {
    if (!c || typeof c.name !== 'string' || typeof c.number !== 'string') continue;
    const cleanNumber = normalizeNumber(c.number), name = c.name.trim().slice(0, 40);
    if (!cleanNumber || !name || seen.has(cleanNumber) || contacts.length >= 100) continue;
    seen.add(cleanNumber); contacts.push({ id: cleanNumber, name, number: cleanNumber });
  }
  return { number: number ?? fallback.number, contacts };
}
export function addContact(phone: PhoneState, name: string, input: string): { phone: PhoneState; error?: string } {
  const number = normalizeNumber(input), cleanName = name.trim();
  if (!cleanName || cleanName.length > 40) return { phone, error: 'İsim 1–40 karakter olmalı.' };
  if (!number) return { phone, error: 'Numara 05 ile başlayan 11 rakam olmalı.' };
  if (number === phone.number || phone.contacts.some(c => c.number === number)) return { phone, error: 'Bu numara zaten kayıtlı veya kendi numaran.' };
  if (phone.contacts.length >= 100) return { phone, error: 'Rehber dolu.' };
  return { phone: { ...phone, contacts: [...phone.contacts, { id: number, name: cleanName, number }] } };
}
export function removeContact(phone: PhoneState, id: string): PhoneState {
  return { ...phone, contacts: phone.contacts.filter(c => c.id !== id) };
}
