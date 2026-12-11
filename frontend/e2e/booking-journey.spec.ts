import { expect, test } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOTS_DIR = path.resolve(__dirname, '../../screenshots');

test.describe('EventPulse Full-Stack E2E Journey', () => {
  test('user registers, searches events, books tickets, views & cancels booking, and admin manages events', async ({
    page,
  }) => {
    const uniqueEmail = `e2e-${Date.now()}@example.com`;
    const eventCode = `EVT-E2E-${Date.now().toString().slice(-5)}`;

    // 1. Explore Events Landing Page
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Discover live experiences/i })).toBeVisible();
    await expect(page.getByText('Global Systems Engineering Summit').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-explore-events.png'), fullPage: false });

    // Search & filter
    await page.getByLabel('Search events').fill('Synthwave');
    await expect(page.getByText('Midnight Neon Synthwave Live').first()).toBeVisible();
    await page.getByLabel('Search events').fill('');

    // 2. Register new user
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page).toHaveURL(/\/register/);
    await page.getByLabel('Full Name').fill('E2E Test User');
    await page.getByLabel('Email address').fill(uniqueEmail);
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByText('E2E Test User', { exact: true })).toBeVisible();

    // 3. View Event Details and Book 2 Tickets
    await page.getByText('Global Systems Engineering Summit').first().click();
    await expect(page).toHaveURL(/\/events\/.+/);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-event-details.png'), fullPage: false });

    await page.getByRole('button', { name: 'Increase tickets' }).click();
    await expect(page.locator('#ticket-qty')).toHaveValue('2');
    await page.getByRole('button', { name: 'Book Now' }).click();

    await expect(page).toHaveURL(/\/events\/.+\/book\?tickets=2/);
    await page.getByRole('button', { name: /Confirm & Book 2 Tickets/i }).click();
    await expect(page.getByRole('heading', { name: 'Booking Confirmed!' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-booking-confirmed.png'), fullPage: false });

    // 4. View My Bookings & Cancel Booking
    await page.getByRole('link', { name: 'View My Bookings' }).click();
    await expect(page).toHaveURL('/my-bookings');
    await expect(page.getByText('Global Systems Engineering Summit').first()).toBeVisible();
    await expect(page.getByText('CONFIRMED').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-my-bookings.png'), fullPage: false });

    await page.getByRole('button', { name: 'Cancel Booking' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Yes, Cancel Booking' }).click();
    await expect(page.getByText('CANCELLED').first()).toBeVisible();

    // 5. Log out & Log in as Admin
    await page.getByRole('button', { name: 'Logout' }).click();
    await page.getByRole('link', { name: 'Log in' }).click();
    await page.getByLabel('Email address').fill('admin@eventpulse.local');
    await page.getByLabel('Password').fill('AdminPassword123!');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL('/admin');
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-admin-dashboard.png'), fullPage: false });

    // 6. Create Event, Add Seats, Edit Event, Delete Event
    await page.getByRole('link', { name: 'Create Event' }).click();
    await expect(page).toHaveURL('/admin/events/new');

    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const dtValue = `${nextWeek.getFullYear()}-${pad(nextWeek.getMonth() + 1)}-${pad(nextWeek.getDate())}T18:00`;

    await page.getByPlaceholder('EVT-2027-01').fill(eventCode);
    await page.getByPlaceholder('Global Systems Engineering Summit').fill('E2E Playwright Live');
    await page.getByPlaceholder('Describe what attendees can expect...').fill('Automated end-to-end verified event.');
    await page.getByPlaceholder('Moscone West, San Francisco').fill('Virtual Stage');
    await page.locator('input[type="datetime-local"]').fill(dtValue);
    await page.getByRole('button', { name: 'Publish Event' }).click();

    await expect(page).toHaveURL('/admin');
    await expect(page.locator('table').getByText('E2E Playwright Live')).toBeVisible();

    const row = page.locator('tr', { hasText: eventCode });
    await row.getByRole('button', { name: 'Seats' }).click();
    await page.getByRole('button', { name: /Add 10 Seats/i }).click();
    await expect(row).toContainText('110 / 110');

    await row.getByRole('link', { name: 'Edit' }).click();
    await expect(page).toHaveURL(/\/admin\/events\/.+\/edit/);
    await page.getByPlaceholder('Global Systems Engineering Summit').fill('E2E Playwright Updated');
    await page.getByRole('button', { name: 'Save Changes' }).click();

    await expect(page).toHaveURL('/admin');
    await expect(page.locator('table').getByText('E2E Playwright Updated')).toBeVisible();

    const updatedRow = page.locator('tr', { hasText: eventCode });
    await updatedRow.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete Event' }).click();
    await expect(page.getByText(eventCode)).toHaveCount(0);
  });

  test('renders responsive mobile layout cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Discover live experiences/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Toggle navigation menu' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06-mobile-explore.png'), fullPage: false });
  });
});
