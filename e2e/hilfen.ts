import { expect, type Page } from '@playwright/test';

/** Uhr festlegen (Zeit in Berlin) und App öffnen. */
export async function oeffnen(page: Page, berlinZeit: string) {
  await page.clock.install({ time: new Date(`${berlinZeit}+01:00`) });
  await page.goto('./');
}

/** Einrichtungsassistent mit Beispielwerten durchlaufen. */
export async function einrichten(page: Page) {
  const weiter = () => page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByRole('heading', { name: 'Zielbild' })).toBeVisible();
  await weiter();
  // Bereiche und Ziele
  await page.getByLabel('Ziel', { exact: true }).fill('Zertifizierung Projektmanagement');
  await page.getByLabel('Zielwert').fill('1');
  await page.getByLabel('Einheit').fill('Zertifikat');
  await page.getByLabel('Zielgewicht in Kilogramm').fill('82');
  await page.getByLabel('Lernzeit in Minuten pro Woche').fill('180');
  await weiter();
  // Gewohnheiten
  await page.getByLabel('Wochenziel Ausdauer am Morgen').fill('3');
  await weiter();
  // Standardwoche: Training Mo, Mi; Lernen Di, Do, Fr
  await page.getByRole('button', { name: 'Training Montag' }).click();
  await page.getByRole('button', { name: 'Training Mittwoch' }).click();
  await page.getByRole('button', { name: 'Lernfenster Dienstag' }).click();
  await page.getByRole('button', { name: 'Lernfenster Donnerstag' }).click();
  await page.getByRole('button', { name: 'Lernfenster Freitag' }).click();
  await weiter();
  // Projekte
  await page.getByLabel('Nächster Schritt Umzug in die neue Wohnung').fill('Couch fotografieren');
  await page.getByLabel('Nächster Schritt Webseite des Tierschutzvereins neu gestalten').fill('Inhalte sammeln');
  await weiter();
  await page.getByRole('button', { name: 'Einrichtung abschließen' }).click();
  await expect(page.getByRole('heading', { name: 'Heute', exact: true })).toBeVisible();
}

export async function erfassen(page: Page, text: string) {
  const feld = page.getByLabel('Gedanke erfassen');
  await feld.fill(text);
  await feld.press('Enter');
  await expect(feld).toHaveValue('');
}

/** Ersten Inbox-Eintrag als Priorität für heute einplanen. */
export async function inboxEinplanen(page: Page, bereich?: string) {
  await page.getByRole('button', { name: /^Einplanen/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Einplanen' });
  if (bereich) await dialog.getByLabel('Bereich').selectOption({ label: bereich });
  await dialog.getByRole('button', { name: /^Einplanen für/ }).click();
  await expect(dialog).toBeHidden();
}

export async function zuReiter(page: Page, name: 'Heute' | 'Inbox' | 'Kompass' | 'Rückblick') {
  const nav = page.getByRole('navigation', { name: /Reiter|Hauptnavigation/ }).filter({ visible: true });
  await nav.getByRole('link', { name: new RegExp(`^${name}`) }).first().click();
}
