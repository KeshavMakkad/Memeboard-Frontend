import {
  expect,
  request,
  test,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';
import { makeWav } from './wav';

/**
 * One real user session, in order, against the live backend:
 * sign up → upload (public + private) → play → seek → search → tag filter →
 * like → crate → library → stats → profile/follow → edit/delete →
 * second-user visibility → reload persistence → logout.
 *
 * Throughout: zero API 4xx/5xx from the app, zero console errors.
 */

const API = 'http://localhost:8000';
const ts = Date.now().toString(36);

const U1 = { email: `u1_${ts}@example.com`, name: `Keyboard Warrior ${ts}`, pass: 'superSecret123' };
const U2 = { email: `u2_${ts}@example.com`, name: `Lurker Prime ${ts}`, pass: 'superSecret123' };

const S1 = `alphaclip${ts}`; // public, tagged TA
const S2 = `betaclip${ts}`; // public, tagged TB
const S3 = `gammaclip${ts}`; // public, tagged TC — later renamed + deleted
const SP = `privclip${ts}`; // private
const S3_RENAMED = `deltaclip${ts}`;
const U2_CLIP = `lurkerclip${ts}`;

const TA = `ta${ts}`;
const TB = `tb${ts}`;
const TC = `tc${ts}`;
const TD = `td${ts}`; // added during the edit step
const CRATE = `certified crate ${ts}`;

test.describe.configure({ mode: 'serial' });

let context: BrowserContext;
let page: Page;
let api: APIRequestContext;
let token1 = '';

const consoleErrors: string[] = [];
const apiFailures: string[] = [];

function watchContext(ctx: BrowserContext) {
  ctx.on('response', (r) => {
    if (r.url().startsWith(API) && r.status() >= 400) {
      apiFailures.push(`${r.status()} ${r.request().method()} ${r.url()}`);
    }
  });
}

function watchPage(p: Page) {
  p.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  p.on('pageerror', (e) => consoleErrors.push(String(e)));
}

function board(): Locator {
  return page.getByTestId('board');
}

function pad(title: string): Locator {
  return board().locator(`article[aria-label="${title}"]`);
}

async function uploadClip(
  title: string,
  tags: string[],
  emoji: string | null,
  isPublic: boolean,
  freq: number,
) {
  await page.getByTestId('upload-open').click();
  await page.locator('input[type=file]').setInputFiles({
    name: `${title}.wav`,
    mimeType: 'audio/wav',
    buffer: makeWav(1.4, freq),
  });
  await page.getByLabel('title', { exact: true }).fill(title);
  if (tags.length) await page.getByLabel('tags', { exact: true }).fill(tags.join(', '));
  if (emoji) await page.getByRole('button', { name: `Emoji ${emoji}` }).click();
  if (!isPublic) await page.getByRole('button', { name: '🔒 just me' }).click();
  await page.getByRole('button', { name: 'send it 🚀' }).click();
  // The new pad lands on the board (upload can take a moment on real storage).
  await expect(pad(title)).toBeVisible({ timeout: 20_000 });
}

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  watchContext(context);
  page = await context.newPage();
  watchPage(page);
  api = await request.newContext();
});

test.afterAll(async () => {
  await context?.close();
  await api?.dispose();
});

test('1. sign up a fresh user and land in the app', async () => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'new here' }).click();
  await page.getByLabel('email').fill(U1.email);
  await page.getByLabel('display name').fill(U1.name);
  await page.getByLabel('password').fill(U1.pass);
  await page.getByRole('button', { name: 'sign me up' }).click();
  // Landed: the shell nav and home greeting exist.
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' }).first()).toBeVisible();
});

test('2. upload three public clips with title, tags, and emoji', async () => {
  await page.getByRole('link', { name: 'the board' }).first().click();
  await expect(board()).toBeVisible();

  await uploadClip(S1, [TA], '💀', true, 440);
  await uploadClip(S2, [TB], '🐸', true, 660);
  await uploadClip(S3, [TC], '🚨', true, 880);

  // Tags must actually render on the pads — silently dropped tags are a bug.
  await expect(pad(S1).getByText(`#${TA}`)).toBeVisible();
  await expect(pad(S2).getByText(`#${TB}`)).toBeVisible();
  await expect(pad(S3).getByText(`#${TC}`)).toBeVisible();
});

test('3. upload a private clip; the owner sees it', async () => {
  await uploadClip(SP, [], '🫡', false, 550);
  // Explicitly under "mine" too — the owner's catalogue includes private.
  await page.getByRole('button', { name: 'mine' }).click();
  await expect(pad(SP)).toBeVisible();
  await expect(pad(SP).getByLabel('Private')).toBeVisible();
  await page.getByRole('button', { name: 'trending' }).click();
  await expect(pad(S1)).toBeVisible();
});

test('4. play a sound: transport shows it and the seek position advances', async () => {
  await pad(S1).getByRole('button', { name: `Play ${S1}` }).click();
  await expect(page.getByTestId('transport-title')).toHaveText(S1);
  await expect(page.getByTestId('play-pause')).toHaveAccessibleName('Pause');
  // Clips are ~1.4s; sample mid-flight, not after it has already ended.
  await page.waitForTimeout(700);
  const pos = parseFloat(await page.getByTestId('seek').inputValue());
  expect(pos).toBeGreaterThan(0);
  // Let it finish so the listen (and history) is recorded.
  await page.waitForTimeout(1500);
});

test('5. the audio endpoint serves HTTP 206 for a ranged request', async () => {
  const login = await api.post(`${API}/api/auth/login`, {
    data: { email: U1.email, password: U1.pass },
  });
  expect(login.ok()).toBe(true);
  token1 = (await login.json()).access_token;

  const list = await api.get(`${API}/api/sounds?q=${S1}`, {
    headers: { Authorization: `Bearer ${token1}` },
  });
  const soundId = (await list.json()).items[0].id;

  const ranged = await api.get(`${API}/api/sounds/${soundId}/audio`, {
    headers: { Authorization: `Bearer ${token1}`, Range: 'bytes=0-99' },
  });
  expect(ranged.status()).toBe(206);
});

test('6. search narrows the board and excludes non-matches', async () => {
  await page.getByRole('searchbox', { name: 'Search sounds' }).fill(S1);
  await expect(pad(S1)).toBeVisible();
  await expect(pad(S2)).toHaveCount(0); // scoped to the board — not the transport
  await page.getByRole('searchbox', { name: 'Search sounds' }).clear();
  await expect(pad(S2)).toBeVisible();
});

test('7. a tag chip filters the board; clearing restores the list', async () => {
  await page
    .getByRole('group', { name: 'Filter by tag' })
    .getByRole('button', { name: `#${TB}` })
    .click();
  await expect(pad(S2)).toBeVisible();
  await expect(pad(S1)).toHaveCount(0);
  await page.getByLabel(`Clear tag filter ${TB}`).click();
  await expect(pad(S1)).toBeVisible();
});

test('8. like toggles the count up and back down', async () => {
  await pad(S1).getByRole('button', { name: `Like ${S1}`, exact: true }).click();
  await expect(
    pad(S1).getByRole('button', { name: `Unlike ${S1}`, exact: true }),
  ).toContainText('1');
  await pad(S1).getByRole('button', { name: `Unlike ${S1}`, exact: true }).click();
  await expect(pad(S1).getByRole('button', { name: `Like ${S1}`, exact: true })).toContainText(
    '0',
  );
});

test('9. crate: create, add a sound, see it there, remove it', async () => {
  await page.getByRole('link', { name: 'crates' }).first().click();
  await page.getByLabel('New crate name').fill(CRATE);
  await page.getByRole('button', { name: 'make it' }).click();
  await expect(page.getByRole('link', { name: new RegExp(CRATE) })).toBeVisible();

  // Add from the board via the sound's kebab.
  await page.getByRole('link', { name: 'the board' }).first().click();
  await pad(S1).getByLabel(`More actions for ${S1}`).click();
  await page.getByRole('menuitem', { name: 'add to crate' }).click();
  await page.getByRole('button', { name: new RegExp(CRATE) }).click();
  await expect(page.getByText(`yeeted into “${CRATE}”`)).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  // It shows in the crate…
  await page.getByRole('link', { name: 'crates' }).first().click();
  await page.getByRole('link', { name: new RegExp(CRATE) }).click();
  await expect(page.locator(`[data-sound-row="${S1}"]`)).toBeVisible();

  // …and removal empties it.
  await page.getByLabel(`Remove ${S1} from crate`).click();
  await expect(page.locator(`[data-sound-row="${S1}"]`)).toHaveCount(0);
  await expect(page.getByText('empty crate')).toBeVisible();
});

test('10. library shows the played sound in history and a liked sound in Ws', async () => {
  // Give S2 a lasting W first.
  await page.getByRole('link', { name: 'the board' }).first().click();
  await pad(S2).getByRole('button', { name: `Like ${S2}`, exact: true }).click();
  await expect(
    pad(S2).getByRole('button', { name: `Unlike ${S2}`, exact: true }),
  ).toContainText('1');

  await page.getByRole('link', { name: 'library' }).first().click();
  await expect(page.getByTestId('history-list').locator(`[data-sound-row="${S1}"]`)).toBeVisible();
  await page.getByRole('tab', { name: 'certified Ws' }).click();
  await expect(page.getByTestId('liked-list').locator(`[data-sound-row="${S2}"]`)).toBeVisible();
});

test('11. stats reflect the session with non-zero values', async () => {
  await page.getByRole('link', { name: 'receipts' }).first().click();
  await expect(page.getByTestId('stat-total-plays')).not.toHaveText('0');
  await expect(page.getByTestId('stat-uploads')).toHaveText('4');
  await expect(page.getByRole('img', { name: 'Plays per day, last 30 days' })).toBeVisible();
});

test('12. profile: follow another creator, count changes, unfollow', async () => {
  // A second creator with a public clip, provisioned through the API.
  const reg = await api.post(`${API}/api/auth/register`, {
    data: { email: U2.email, display_name: U2.name, password: U2.pass },
  });
  expect(reg.ok()).toBe(true);
  const regBody = await reg.json();
  await api.post(`${API}/api/sounds/upload`, {
    headers: { Authorization: `Bearer ${regBody.access_token}` },
    multipart: {
      title: U2_CLIP,
      is_public: 'true',
      file: { name: `${U2_CLIP}.wav`, mimeType: 'audio/wav', buffer: makeWav(1.2, 330) },
    },
  });

  // Reach the profile by clicking their name where their sound appears.
  await page.getByRole('link', { name: 'the board' }).first().click();
  await page.getByRole('searchbox', { name: 'Search sounds' }).fill(U2_CLIP);
  await expect(pad(U2_CLIP)).toBeVisible();
  await pad(U2_CLIP).getByLabel(`View ${U2.name}'s profile`).click();

  await expect(page.getByTestId('profile')).toBeVisible();
  await expect(page.getByTestId('follower-count')).toHaveText(/^0 followers$/);
  await page.getByTestId('follow-btn').click();
  await expect(page.getByTestId('follower-count')).toHaveText(/^1 followers$/);
  await page.getByTestId('follow-btn').click();
  await expect(page.getByTestId('follower-count')).toHaveText(/^0 followers$/);
});

test('13. edit a sound (rename + re-tag), then delete one', async () => {
  await page.getByRole('link', { name: 'the board' }).first().click();
  await pad(S3).getByLabel(`More actions for ${S3}`).click();
  await page.getByRole('menuitem', { name: 'edit' }).click();
  await page.getByLabel('title', { exact: true }).fill(S3_RENAMED);
  await page.getByLabel('tags', { exact: true }).fill(TD);
  await page.getByRole('button', { name: 'save changes' }).click();

  await expect(pad(S3_RENAMED)).toBeVisible();
  await expect(pad(S3_RENAMED).getByText(`#${TD}`)).toBeVisible();
  await expect(pad(S3)).toHaveCount(0);

  // Now delete it.
  await pad(S3_RENAMED).getByLabel(`More actions for ${S3_RENAMED}`).click();
  await page.getByRole('menuitem', { name: 'delete' }).click();
  await page.getByRole('button', { name: 'delete forever' }).click();
  await expect(pad(S3_RENAMED)).toHaveCount(0);

  // And confirm the server agrees (no GET /sounds/{id}; the listing is truth).
  const gone = await api.get(`${API}/api/sounds?q=${S3_RENAMED}`, {
    headers: { Authorization: `Bearer ${token1}` },
  });
  expect((await gone.json()).items).toHaveLength(0);
});

test('14. a second user sees public sounds but not the private one', async ({ browser }) => {
  const context2 = await (browser as Browser).newContext();
  watchContext(context2);
  const page2 = await context2.newPage();
  watchPage(page2);

  await page2.goto('/');
  await page2.getByLabel('email').fill(U2.email);
  await page2.getByLabel('password').fill(U2.pass);
  await page2.getByRole('button', { name: 'let me in' }).click();
  await expect(page2.getByTestId('home')).toBeVisible();

  await page2.getByRole('link', { name: 'the board' }).first().click();
  const board2 = page2.getByTestId('board');
  await page2.getByRole('searchbox', { name: 'Search sounds' }).fill(S1);
  await expect(board2.locator(`article[aria-label="${S1}"]`)).toBeVisible();
  await page2.getByRole('searchbox', { name: 'Search sounds' }).fill(SP);
  await expect(board2.locator(`article[aria-label="${SP}"]`)).toHaveCount(0);
  await expect(board2.getByText('nothing goes')).toBeVisible();

  await context2.close();
});

test('15. reload keeps the session; logout returns the auth screen', async () => {
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Main' }).first()).toBeVisible();
  await page.getByTestId('logout').first().click();
  await expect(page.getByRole('button', { name: 'let me in' })).toBeVisible();
});

test('16. zero API failures and zero console errors across the whole session', async () => {
  expect(apiFailures, `API calls that failed:\n${apiFailures.join('\n')}`).toEqual([]);
  expect(consoleErrors, `Console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
});
