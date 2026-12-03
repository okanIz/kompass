import { expect, test } from '@playwright/test';
import { einrichten, erfassen, inboxEinplanen, oeffnen, zuReiter } from './hilfen';

test('Tagesabschluss: jede offene Aufgabe bekommt einen Zustand, morgen startet mit 3 Prioritäten', async ({ page }) => {
  await oeffnen(page, '2026-12-03T20:55:00');
  await einrichten(page);
  await page.getByRole('button', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();

  for (const t of ['Fernseher verkaufen', 'Bewerbungsunterlagen aktualisieren', 'Kapitel 3 lesen']) await erfassen(page, t);
  await zuReiter(page, 'Inbox');
  await inboxEinplanen(page, 'Alltag und Projekte');
  await inboxEinplanen(page, 'Beruf und Aufstieg');
  await inboxEinplanen(page, 'Lesen und Weiterbildung');
  await zuReiter(page, 'Heute');

  await page.getByRole('link', { name: 'Tagesabschluss starten' }).click();
  // 1. Erledigtes abhaken
  await page.getByRole('button', { name: 'Kapitel 3 lesen erledigt' }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 2. Offenes entscheiden: erst geht es nicht weiter
  await expect(page.getByRole('button', { name: 'Weiter' })).toBeDisabled();
  const offen = page.getByTestId('offen-heute');
  await offen.getByRole('button', { name: 'Morgen' }).first().click();
  await offen.getByRole('button', { name: 'Später' }).first().click();
  await expect(offen.getByText('Alles entschieden.')).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 3. Kopf leeren
  await page.getByLabel('Was ist noch im Kopf?').fill('Geschenk für Mama');
  await page.getByRole('button', { name: 'In die Inbox' }).first().click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  // 4. 3 Prioritäten für morgen
  await expect(page.getByRole('button', { name: 'Abschließen' })).toBeDisabled();
  await page.getByRole('button', { name: 'Übernehmen' }).first().click();
  await expect(page.getByText(/1 von 3 festgelegt/)).toBeVisible();
  await page.getByRole('button', { name: 'Übernehmen' }).first().click();
  await expect(page.getByText(/2 von 3 festgelegt/)).toBeVisible();
  await page.getByLabel('Titel der neuen Priorität').fill('Laufschuhe kaufen');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.getByText(/3 von 3 festgelegt/)).toBeVisible();
  await page.getByRole('button', { name: 'Abschließen' }).click();
  // 5. Feierabend
  await expect(page.getByTestId('feierabend')).toContainText('Als Nächstes: Lesen');

  // Nächster Tag
  await page.clock.fastForward('10:00:00');
  await page.goto('./#/');
  await expect(page.getByText('Freitag, 4. Dezember')).toBeVisible();
  await expect(page.getByTestId('prioritaeten').locator('.zeile')).toHaveCount(3);
  await expect(page.getByTestId('offene-entscheidungen')).toHaveText('1 offene Entscheidung');
});
