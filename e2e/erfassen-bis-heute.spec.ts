import { expect, test } from '@playwright/test';
import { einrichten, erfassen, inboxEinplanen, oeffnen, zuReiter } from './hilfen';

test('vom Erfassen bis in Heute', async ({ page }) => {
  await oeffnen(page, '2026-12-03T07:30:00');
  await einrichten(page);

  // Morgen-Check
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByText('Grün · Energie 4')).toBeVisible();

  // Erfassen landet in der Inbox und zählt als offene Entscheidung
  for (const t of ['Couch bei Kleinanzeigen einstellen', 'Treffen für Samstag vorschlagen', 'Sporttasche packen', 'Steuerbescheid ablegen'])
    await erfassen(page, t);
  await expect(page.getByTestId('offene-entscheidungen')).toHaveText('4 offene Entscheidungen');

  await zuReiter(page, 'Inbox');
  await expect(page.getByText('1 von 4')).toBeVisible();
  await inboxEinplanen(page, 'Alltag und Projekte');
  await inboxEinplanen(page, 'Sozialleben');
  await inboxEinplanen(page);
  // die vierte Priorität landet im Bonus
  await page.getByRole('button', { name: /^Einplanen/ }).click();
  await expect(page.getByRole('button', { name: 'Priorität (voll)' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: /^Einplanen für/ }).click();
  await expect(page.getByText('Die Inbox ist leer.')).toBeVisible();

  await zuReiter(page, 'Heute');
  const prios = page.getByTestId('prioritaeten');
  await expect(prios.getByText('Couch bei Kleinanzeigen einstellen')).toBeVisible();
  await expect(prios.getByText('Treffen für Samstag vorschlagen')).toBeVisible();
  await expect(prios.getByText('Sporttasche packen')).toBeVisible();
  await expect(prios.getByText('Steuerbescheid ablegen')).toHaveCount(0);
  await page.getByText('Bonus (1)').click();
  await expect(page.getByTestId('bonus').getByText('Steuerbescheid ablegen')).toBeVisible();
  await expect(page.getByTestId('offene-entscheidungen')).toHaveText('0 offene Entscheidungen');

  // Abhaken mit einem Tipp
  await page.getByRole('button', { name: 'Sporttasche packen erledigt' }).click();
  await expect(page.getByRole('button', { name: 'Sporttasche packen erledigt' })).toHaveAttribute('aria-pressed', 'true');

  // Gewohnheit eintragen
  await page.getByRole('button', { name: /^Lesen: 0 von 7/ }).click();
  await expect(page.getByRole('button', { name: /^Lesen: 1 von 7/ })).toBeVisible();
});

test('Hinweis, wenn keine Priorität zu einem Zielbereich gehört', async ({ page }) => {
  await oeffnen(page, '2026-12-03T07:30:00');
  await einrichten(page);
  await erfassen(page, 'Steuerbescheid ablegen');
  await zuReiter(page, 'Inbox');
  await inboxEinplanen(page, 'Alltag und Projekte');
  await zuReiter(page, 'Heute');
  await expect(page.getByText('Keine deiner 3 gehört zu einem Zielbereich.')).toBeVisible();
});
