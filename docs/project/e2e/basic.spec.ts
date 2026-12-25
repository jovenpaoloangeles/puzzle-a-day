import { test, expect, type Locator } from '@playwright/test';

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

  test('drags pieces onto, around and off the board', async ({ page }) => {
    await page.goto('./#2026-12-25');
    await page.getByRole('button', { name: 'Play' }).click();
    const board = page.getByRole('group', { name: /^Board/ });
    const onBoard = page.getByRole('button', { name: /, piece I$/ });
    const middle = async (target: Locator) => {
      const box = (await target.boundingBox())!;
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };
    const drag = async (from: Locator, to: readonly [number, number]) => {
      await page.mouse.move(...(await middle(from)));
      await page.mouse.down();
      await page.mouse.move(...to, { steps: 8 });
      await page.mouse.up();
    };

    // The middle of the upright I piece goes two squares below the top of the board.
    const jan = (await board.getByRole('button', { name: /^Jan,/ }).boundingBox())!;
    await drag(page.getByRole('button', { name: 'Piece I', exact: true }), [jan.x + jan.width / 2, jan.y + jan.height * 2]);
    await expect(onBoard).toHaveCount(4);
    await expect(board.getByRole('button', { name: 'Jan, piece I' })).toBeVisible();

    // One square to the right.
    await drag(board.locator('[data-piece=I]'), [jan.x + jan.width * 1.6, jan.y + jan.height * 2]);
    await expect(board.getByRole('button', { name: 'Feb, piece I' })).toBeVisible();
    await expect(board.getByRole('button', { name: 'Jan, empty' })).toBeVisible();

    await drag(board.locator('[data-piece=I]'), [jan.x + jan.width * 2, 5]);
    await expect(onBoard).toHaveCount(0);
  });

  test('plays with the keyboard, and checks the board', async ({ page }) => {
    await page.goto('./#2026-12-25');
    await page.getByRole('button', { name: 'Play' }).click();
    await page.getByRole('button', { name: 'Piece I', exact: true }).press('Enter');
    await page.keyboard.press('r');
    const jan = page.getByRole('button', { name: /^Jan,/ });
    await jan.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: /, piece I$/ })).toHaveCount(4);
    await page.getByRole('button', { name: 'Can I still finish from here?' }).click();
    await expect(page.getByText(/^Yes\. There are \d+ ways to finish from here\.$/)).toBeVisible();
    await page.getByRole('button', { name: 'Place one piece for me' }).click();
    await expect(page.getByRole('button', { name: /, piece A$/ })).toHaveCount(5);
  });

  test('opens a day from the calendar', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./#2026-12-25');
    await page.getByRole('button', { name: 'Calendar' }).click();
    const day = page.getByRole('button', { name: /^Monday, July 6: / });
    await expect(day).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await expect(day).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    // The text about the day that is pointed at must not move the days.
    const top = () => day.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const before = await top();
    await day.hover();
    await expect(page.getByText(/^Monday, July 6: /)).toBeVisible();
    expect(await top()).toBeCloseTo(before, 1); // browsers round differently
    await day.click();
    await expect(page).toHaveURL(/#2026-07-06$/);
    await expect(page.getByRole('group', { name: /^Board with Jul, 6, Mon/ })).toBeVisible();
  });

  test('drags a placed piece by touch, without scrolling', async ({ browser, browserName, baseURL }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium lets a test move a finger.');
    const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto('./#2026-12-25');
    await page.getByRole('button', { name: 'Play' }).tap();
    await page.getByRole('button', { name: 'Piece I', exact: true }).tap();
    await page.getByRole('button', { name: 'Jan, empty' }).tap();

    const box = (await page.getByRole('group', { name: /^Board/ }).locator('[data-piece=I]').boundingBox())!;
    const [x, y, square] = [box.x + box.width / 2, box.y + box.height / 2, box.height / 4];
    const finger = await context.newCDPSession(page);
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 5; i++) {
      // Two squares right and two down. The piece floats 1.5 squares above the finger.
      const point = { x: x + (square * 2 * i) / 5, y: y + (square * 3.5 * i) / 5 };
      await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
    }
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.getByRole('button', { name: '3, piece I' })).toBeVisible();
    await expect(page.getByRole('button', { name: '24, piece I' })).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await context.close();
  });
});
