// Nur für Bildschirmfotos zur Kontrolle: KOMPASS_BILDER=Pfad npx playwright test bilder
import { test } from '@playwright/test';
import { einrichten, erfassen, inboxEinplanen, oeffnen, zuReiter } from './hilfen';

const ziel = process.env.KOMPASS_BILDER;
test.skip(!ziel, 'nur auf Wunsch');

test('Bildschirmfotos', async ({ page }, info) => {
  const foto = (n: string) => page.screenshot({ path: `${ziel}/${info.project.name}-${n}.png`, fullPage: true });
  await oeffnen(page, '2026-12-03T07:30:00');
  await foto('0-einrichtung');
  await einrichten(page);
  await foto('1-morgencheck');
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  for (const t of ['Couch bei Kleinanzeigen einstellen', 'Treffen für Samstag vorschlagen', 'Sporttasche packen', 'Rechnung prüfen']) await erfassen(page, t);
  await zuReiter(page, 'Inbox');
  await foto('2-inbox');
  await inboxEinplanen(page, 'Alltag und Projekte');
  await inboxEinplanen(page, 'Sozialleben');
  await inboxEinplanen(page, 'Sport und Körper');
  await zuReiter(page, 'Heute');
  await page.getByRole('button', { name: /^Lesen: 0 von 7/ }).click();
  await foto('3-heute');
  await zuReiter(page, 'Kompass');
  await foto('4-kompass');
  await page.goto('./#/projekte');
  await foto('5-projekte');
  await page.clock.fastForward('14:00:00');
  await page.goto('./#/');
  await foto('6-heute-abend');
});
