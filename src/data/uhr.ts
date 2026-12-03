// Zentrale Uhr, damit Tests die Zeit festlegen können.
let versatz: (() => Date) | null = null;

export function jetzt(): Date {
  return versatz ? versatz() : new Date();
}

export function uhrSetzen(f: (() => Date) | null) {
  versatz = f;
}

export function neueId(): string {
  return crypto.randomUUID();
}
