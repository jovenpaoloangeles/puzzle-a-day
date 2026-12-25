import { test, expect } from '@playwright/test';

test.describe('Puzzle-A-Day', () => {
  test('gives hints, then the whole solution', async ({ page }) => {
    await page.goto('./#2026-12-25');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Friday, December 25, 2026');
    await expect(page.getByText('765 ways to solve this day')).toBeVisible();

    const pieces = page.locator('[data-piece]').and(page.locator('.piece-in'));
    await expect(pieces).toHaveCount(0);
    await page.getByRole('button', { name: 'Show one piece' }).click();
    await expect(pieces).toHaveCount(1);
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(pieces).toHaveCount(10);
    await page.getByRole('button', { name: 'Next solution' }).click();
    await expect(page.getByText('Solution 2 of the first 200')).toBeVisible();
    await expect(pieces).toHaveCount(10);
  });

  test('solves again for another side', async ({ page }) => {
    await page.goto('./#2026-12-25');
    await page.getByRole('button', { name: 'Rough side' }).click();
    await expect(page.getByText('25 ways to solve this day', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Smooth side' }).click();
    await expect(page.getByText('2 ways to solve this day', { exact: true })).toBeVisible();
  });

  test('changes the date, and opens a link to one', async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Date', { exact: true }).fill('2027-02-14');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sunday, February 14, 2027');
    await expect(page).toHaveURL(/#2027-02-14$/);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sunday, February 14, 2027');
  });

  test('fits a phone screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./#2026-09-30');
    await expect(page.getByText(/ways to solve this day/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
