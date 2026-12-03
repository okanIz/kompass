import { expect, test } from '@playwright/test';
import { einrichten, erfassen, oeffnen, zuReiter } from './hilfen';

test('Wochenrückblick: abschließen erst mit Fokus je Zielbereich und 3 Prioritäten für Montag', async ({ page }) => {
  await oeffnen(page, '2026-12-06T18:00:00');
  await einrichten(page);
  await page.getByRole('button', { name: '5', exact: true }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await erfassen(page, 'Idee für Vereinswebseite');
  await erfassen(page, 'Rechnung prüfen');

  await zuReiter(page, 'Rückblick');
  await page.getByRole('link', { name: 'Wochenrückblick starten' }).click();
  await expect(page.getByTestId('timer')).toHaveText(/^(20:00|19:5\d)$/);

  // 1. Inbox: einen Eintrag verarbeiten, einer bleibt
  await page.getByRole('button', { name: /^Später/ }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 2. Woche bewerten
  await page.getByLabel('Was lief gut? Ein bis zwei Sätze.').fill('Zwei Trainings geschafft.');
  await page.getByLabel('Was hat blockiert?').fill('Zu spät ins Bett.');
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 3. Erfolge
  await page.getByLabel('Erfolg').fill('Workshop zur Roadmap moderiert');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 4. Projekte
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 5. Fokus, zunächst nur für zwei Bereiche
  await page.getByLabel('Fokus Beruf und Aufstieg').fill('Kapitel 1 der Zertifizierung');
  await page.getByLabel('Fokus Sport und Körper').fill('Zwei Trainings, nicht mehr');
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 6. Standardwoche: Ausnahme eintragen
  await page.getByRole('button', { name: 'Lernfenster' }).first().click();
  await page.getByRole('button', { name: 'Entfällt an diesem Tag' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 7. Montag
  for (let i = 0; i < 3; i++) {
    await page.getByLabel('Titel der neuen Priorität').fill(`Montag ${i + 1}`);
    await page.getByRole('button', { name: 'Hinzufügen' }).click();
  }
  await expect(page.getByText(/3 von 3 festgelegt/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abschließen' })).toBeDisabled();
  await expect(page.getByText(/Es fehlt noch ein Fokus für: Lesen und Weiterbildung, Sozialleben/)).toBeVisible();
  // zurück zum Fokus
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByLabel('Fokus Lesen und Weiterbildung').fill('Buch fertig lesen');
  await page.getByLabel('Fokus Sozialleben').fill('Treffen mit Freunden');
  await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();

  // nach 20 Minuten: Hinweis, Inbox-Rest bleibt
  await page.clock.fastForward('20:30');
  await expect(page.getByText('Die 20 Minuten sind um.')).toBeVisible();
  await page.getByRole('button', { name: 'Abschließen' }).click();

  await expect(page.getByTestId('erfolgsliste')).toContainText('Workshop zur Roadmap moderiert');
  await expect(page.getByText(/Der Wochenrückblick dieser Woche ist abgeschlossen/)).toBeVisible();
  await zuReiter(page, 'Inbox');
  await expect(page.getByText('Letzter Eintrag')).toBeVisible();
});
