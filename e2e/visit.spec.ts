// What a visitor does on their way through: arrive, answer Blue, help a neighbour, fund a bucket,
// use the live picture, ask Blue something, take part in the session, and finish a lesson.
import type { Page } from '@playwright/test';
import { expect, test } from './test.ts';

test.describe('arriving for the first time', () => {
  test.use({ booted: false, contextOptions: { reducedMotion: 'no-preference' } });

  test('the boot sequence asks the three questions once, and the answers reach Home and the Blueprint', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('progressbar', { name: 'Starting CACOON' })).toBeVisible();
    const ask = page.getByRole('form', { name: 'Your Blueprint' });
    // A quick answer, a typed one, and one taken from the suggestions again.
    await expect(ask.getByRole('heading', { name: 'What do you have?' })).toBeVisible({ timeout: 30_000 });
    await expect(ask.getByRole('textbox')).toBeFocused();
    await ask.getByRole('button', { name: 'I can fix bikes' }).click();
    await expect(ask.getByRole('heading', { name: 'What do you want?' })).toBeVisible();
    await ask.getByRole('textbox').fill('Someone to teach me to sew');
    await page.keyboard.press('Enter');
    await expect(ask.getByRole('heading', { name: 'What is your project?' })).toBeVisible();
    await ask.getByRole('button', { name: 'A tool library' }).click();
    await expect(ask).toContainText('3 DDATs are in your Resource Tree');

    await expect(page.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('region', { name: 'Blue' })).toContainText('Someone to teach me to sew');

    await page.getByRole('link', { name: 'Your Blueprint DNA' }).click();
    const tree = page.getByRole('region', { name: 'Your branch of the Resource Tree' });
    await expect(tree).toContainText('I can fix bikes');
    await expect(tree).toContainText('Someone to teach me to sew');
    await expect(tree).toContainText('A tool library');

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Starting CACOON' })).toHaveCount(0);
  });

  test('the questions can be skipped, and are not asked of a member who has been here before', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    const ask = page.getByRole('form', { name: 'Your Blueprint' });
    await expect(ask.getByRole('heading', { name: 'What do you have?' })).toBeVisible({ timeout: 30_000 });
    await ask.getByRole('button', { name: 'Skip this one' }).click();
    await expect(ask.getByRole('heading', { name: 'What do you want?' })).toBeVisible();
    await page.getByRole('button', { name: 'Skip to Home' }).click();
    const blue = page.getByRole('region', { name: 'Blue' });
    await expect(blue.getByRole('button', { name: 'I’ll be there' })).toBeVisible({ timeout: 30_000 });
    await blue.getByRole('button', { name: 'I’ll be there' }).click();
    await expect(blue).toContainText('You are on the list');

    // A new session in the same browser: the boot plays, the questions do not.
    const later = await context.newPage();
    await later.goto('/');
    await expect(later.getByRole('progressbar', { name: 'Starting CACOON' })).toBeVisible();
    await expect(later.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible({ timeout: 30_000 });
    await expect(later.getByRole('form', { name: 'Your Blueprint' })).toHaveCount(0);
    await later.close();
  });
});

test('the skip link is the first stop and leads to the page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await expect(page.locator('#main-content')).toHaveCount(1);
});

const credits = (page: Page) => page.locator('.cc-top-credits b');

test('saying yes to Blue changes the world, and the world is remembered', async ({ page }) => {
  await page.goto('/?hold');
  await expect(credits(page)).toHaveText('0');
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('2 waiting for you');
  await blue.getByRole('button', { name: 'Why me?' }).click();
  await expect(blue).toContainText('Schedule: When you are free.');
  await blue.getByRole('button', { name: 'I’ll be there' }).click();
  await expect(blue).toContainText('You are on the list');
  await page.reload();
  // The next thing Blue has is put in its place. What was answered does not come back.
  await expect(blue).toContainText('waiting for you');
  await expect(blue.getByRole('button', { name: 'Why me?' })).toBeVisible();
  await expect(blue).not.toContainText('Listening session is');
});

test('helping a neighbour shows at once, and is not something the member said', async ({ page }) => {
  await page.goto('/?hold');
  const around = page.getByRole('region', { name: 'Around you' });
  await around.getByRole('button', { name: 'Requests' }).click();
  await around.getByRole('button', { name: 'I can help' }).first().click();
  await expect(around).toContainText('You are helping');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Blue' })).toContainText('waiting for you');
  await expect(page.getByRole('region', { name: 'Blue' })).not.toContainText('You said');
});

test('what the member says in the session earns credits, reaches Home, and can fund the bucket', async ({
  page,
}) => {
  await page.goto('/?hold');
  await expect(page.getByRole('button', { name: 'No credits to put in yet' })).toBeDisabled();
  // The address the session had before Learn still leads to it.
  await page.goto('/studio?t=42&hold');
  await expect(page).toHaveURL(/\/learn\/orchestrator\/stone-soup\?t=42&hold$/);
  await page.locator('.bp-answer').first().click();
  await expect(credits(page)).toHaveText('20');
  await page.getByRole('link', { name: 'CACOON, home' }).click();
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('You said “');
  await expect(blue).toContainText('I am watching for someone it fits');
  await page.getByRole('button', { name: 'Fund with 20 credits' }).click();
  await expect(credits(page)).toHaveText('0');
  await expect(page.getByText('You have put in 20 credits.')).toBeVisible();
  // The movement is on the cohort's ledger the moment it is made.
  await page.locator('.cc-top-credits').click();
  const ledger = page.getByRole('dialog', { name: 'Your credits' });
  await expect(ledger.getByRole('table')).toContainText('backing');
  await expect(ledger).toContainText('You hold 0 and may go 50 below zero.');
  await expect(ledger).toContainText('Every account in the cohort added together comes to 0.');
  await ledger.getByRole('button', { name: 'Close' }).click();
  await expect(ledger).toHaveCount(0);
});

test('any card opens what is under its surface, by keyboard, and hands focus back', async ({ page }) => {
  await page.goto('/?hold');
  const blue = page.getByRole('region', { name: 'Blue' });
  const opener = blue.getByRole('button', { name: /^Under the surface/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  const trace = page.getByRole('dialog', { name: 'Listening session' });
  await expect(trace.getByRole('heading', { name: /^What was said/ })).toBeVisible();
  await expect(trace.getByRole('heading', { name: /^How it is linked/ })).toBeVisible();
  await expect(trace.getByRole('heading', { name: 'Who can see it' })).toBeVisible();
  await expect(trace).toContainText('signature checked against their key');
  await expect(trace).toContainText('You hold a copy');
  await page.keyboard.press('Escape');
  await expect(trace).toHaveCount(0);
  await expect(opener).toBeFocused();
  // After a yes, the member's own promise is the newest record under the same card.
  await blue.getByRole('button', { name: 'I’ll be there' }).click();
  await expect(blue).toContainText('You are on the list');
  await opener.click();
  await expect(trace.locator('.tr-said li').nth(1)).toContainText('You · did:key');
});

test('every card on Home and in the session has a way under the surface', async ({ page }) => {
  await page.goto('/?hold');
  await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
  for (const region of ['Blue', 'Around you', /Stone Soup/]) {
    await expect(page.getByRole('region', { name: region }).locator('.cc-under').first()).toBeVisible();
  }
  await expect(page.locator('.hm-fund .cc-under')).toBeVisible();
  await expect(page.locator('.hu .cc-under')).toBeVisible();
  await page.goto('/learn/orchestrator/stone-soup?t=44&hold');
  await expect(page.locator('html[data-world="ready"]')).toHaveCount(1);
  await expect(page.locator('.ep-lower .cc-under')).toBeVisible();
  await expect(page.locator('.ep-blue > header .cc-under')).toBeVisible();
  await page.locator('.ep-bucket .cc-under').click();
  await expect(page.getByRole('dialog')).toContainText('A place is an agent with its own key');
});

test('days go by on their own until the member holds them', async ({ page }) => {
  await page.goto('/');
  const cycle = page.getByRole('heading', { name: /^Day \d+ of 90/ });
  await expect(cycle).toContainText('Day 1 of');
  await expect(cycle).toContainText('Day 2 of', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Hold the day' }).click();
  await expect(page.getByRole('button', { name: 'Let days pass' })).toHaveAttribute('aria-pressed', 'true');
});

test('the live picture plays and pauses, and Join opens the session', async ({ page }) => {
  await page.goto('/');
  const live = page.getByRole('region', { name: /Stone Soup/ });
  await live.getByRole('button', { name: 'Play', exact: true }).click();
  await live.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(live.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await live.getByRole('link', { name: 'Join' }).click();
  await expect(page).toHaveURL(/\/learn\/orchestrator\/stone-soup$/);
});

test('Blue answers a question on its own page', async ({ page }) => {
  await page.goto('/blue');
  await page.getByRole('button', { name: 'Visualize this cycle' }).click();
  await expect(page.getByRole('log')).toContainText('has moved between neighbours');
});

test('the session can be listened to, watched and joined in', async ({ page }) => {
  await page.goto('/learn/orchestrator/stone-soup?t=60');
  for (const mode of ['Listen', 'Interact', 'Watch']) {
    const button = page.getByRole('button', { name: mode, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
});

test('a lesson moves on when the member acts', async ({ page }) => {
  await page.goto('/academy');
  await expect(page).toHaveURL(/\/learn$/);
  await page.getByRole('link', { name: /Stone Soup.*3 steps/ }).click();
  await page.getByRole('button', { name: 'Drop in the stone' }).click();
  await expect(page.getByRole('list', { name: 'Step 2 of 3' })).toBeVisible();
});

test('an address that does not exist leads Home', async ({ page }) => {
  await page.goto('/sim');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Good / })).toBeVisible();
});

test('a typed need is asked around, and its way through the network can be opened', async ({ page }) => {
  await page.goto('/blue?hold');
  await expect(page.getByText('Listening', { exact: true })).toBeVisible();
  const log = page.getByRole('log');
  await page.getByRole('textbox').fill('zebra husbandry');
  await page.keyboard.press('Enter');
  await expect(log).toContainText('I asked around for “zebra husbandry”');
  await expect(log).toContainText('Your stake came back');

  await page.goto('/?hold');
  const blue = page.getByRole('region', { name: 'Blue' });
  await expect(blue).toContainText('I asked around for “zebra husbandry”');
  await blue.getByRole('button', { name: /^Under the surface/ }).click();
  const trace = page.getByRole('dialog');
  await expect(trace.getByRole('heading', { name: 'The way it went' })).toBeVisible();
  await expect(trace).toContainText('SynergyFuel');
});

test('a question the pod’s rule stops shows the rule that decided, and nobody is paid', async ({ page }) => {
  await page.goto('/blue?hold');
  await expect(page.getByText('Listening', { exact: true })).toBeVisible();
  await page.getByRole('textbox').fill('A massage');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('asks for more trust between you first');

  await page.goto('/?hold');
  const blue = page.getByRole('region', { name: 'Blue' });
  await blue.getByRole('button', { name: /^Under the surface/ }).click();
  const trace = page.getByRole('dialog');
  await expect(trace.getByRole('heading', { name: 'The way it went' })).toBeVisible();
  await expect(trace.getByRole('heading', { name: /^The rule that decides/ })).toBeVisible();
  await expect(trace).toContainText('Restore the Village');
});

test('the Blueprint grows as the member answers, and privacy withdraws what was shared', async ({ page }) => {
  await page.goto('/me?hold');
  const journey = page.getByRole('region', { name: 'Your journey' });
  await expect(journey.getByRole('button', { name: /Personal Resources/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );

  // A talent in the member's own words becomes a token.
  await journey.getByRole('button', { name: /Talents & Strengths/ }).click();
  await journey.getByRole('textbox', { name: 'Describe a strength' }).fill('I can juggle');
  await page.keyboard.press('Enter');
  await expect(journey.getByRole('status')).toContainText('It is a DDAT you own now');
  const tree = page.getByRole('region', { name: 'Your branch of the Resource Tree' });
  await expect(tree).toContainText('Juggle');

  // The identity test: five answers, then the identity is kept.
  await journey.getByRole('button', { name: /Economic Identity Test/ }).click();
  for (let question = 0; question < 5; question++)
    await journey.getByRole('group').getByRole('button').first().click();
  await journey.getByRole('button', { name: /^Make \w+ mine$/ }).click();
  await expect(journey.getByRole('button', { name: /Economic Identity Test/ })).toContainText('100%');
  await expect(tree.locator('.me-kind-name', { hasText: 'Identity' })).toBeVisible();

  // Saying hello to someone in the pod.
  await journey.getByRole('button', { name: /Pod Introduction Room/ }).click();
  await journey
    .getByRole('button', { name: /^Introduce yourself to / })
    .first()
    .click();
  await expect(journey.getByRole('button', { name: /Pod Introduction Room/ })).toContainText('1 of 11 met');

  // A request, kept to the member alone, is held only in their own perspective.
  await journey.getByRole('button', { name: /Needs & Goals/ }).click();
  await journey.getByRole('textbox', { name: 'What do you need this season?' }).fill('Help moving a couch');
  await page.keyboard.press('Enter');
  await expect(tree).toContainText('Help moving a couch');
  const privacy = page.getByRole('region', { name: 'Who can see what' });
  await privacy
    .getByRole('group', { name: /^What you need/ })
    .getByRole('radio', { name: 'Only you' })
    .click();
  await expect(tree.locator('.me-kind-name', { hasText: 'Requests' })).toContainText('Shared with: only you');
  await tree.getByRole('button', { name: 'Under the surface: Help moving a couch' }).click();
  const trace = page.getByRole('dialog');
  await expect(trace.getByRole('heading', { name: 'Who can see it' })).toBeVisible();
  await expect(trace.locator('.tr-spaces li')).toHaveCount(1);
});

test('from the shelf to a series, its episode, an interaction point and back, with the session still running', async ({
  page,
}) => {
  await page.goto('/learn');
  const bar = page.getByRole('complementary', { name: 'Tonight’s session' });
  await expect(bar).toContainText('Live');

  // The shelf: what Blue recommends, and a series to open.
  const recommended = page.getByRole('region', { name: 'Recommended for you' });
  await expect(recommended.getByRole('link')).toHaveCount(3);
  await page
    .getByRole('region', { name: /Stone Soup/ })
    .getByRole('link', { name: 'The Orchestrator Podcast' })
    .click();
  await expect(page).toHaveURL(/\/learn\/orchestrator$/);
  await expect(bar).toContainText('Live');
  await expect(page.getByRole('heading', { level: 1, name: 'The Orchestrator Podcast' })).toBeVisible();
  const episodes = page.getByRole('region', { name: 'Episodes' });
  await expect(episodes.getByRole('listitem').filter({ hasText: 'Coming this cycle' })).toHaveCount(5);

  // An interaction point of the live episode opens the session at that moment.
  const points = episodes.getByRole('list', { name: 'Interaction points in this episode' });
  await expect(points.getByRole('link')).toHaveCount(5);
  await points.getByRole('link', { name: /Who made the soup\?/ }).click();
  await expect(page).toHaveURL(/\/learn\/orchestrator\/stone-soup$/);
  const blue = page.getByRole('complementary', { name: 'Blue' });
  await expect(blue).toContainText('Quiz interaction point');
  await blue.getByRole('button', { name: 'The whole village, a little each' }).click();
  await expect(blue).toContainText('Yes. Nobody had a meal alone.');

  // Back to the series, then the shelf. The session has carried on, and the series is under Continue.
  await page.getByRole('link', { name: 'The Orchestrator Podcast', exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/orchestrator$/);
  await expect(bar).toContainText('Live');
  await page.getByRole('link', { name: 'Learn', exact: true }).first().click();
  await expect(page).toHaveURL(/\/learn$/);
  await expect(bar).toContainText('Live');
  // Continue says where the member is, and goes back into the episode.
  const carryOn = page.getByRole('region', { name: 'Continue' }).getByRole('link');
  await expect(carryOn).toContainText('The Orchestrator Podcast');
  await expect(carryOn).toContainText(/Part \d of 5/);
  await carryOn.click();
  await expect(page).toHaveURL(/\/learn\/orchestrator\/stone-soup$/);
});

test('a series can be put on the member’s list, and an episode that is not out leads back to its series', async ({
  page,
}) => {
  await page.goto('/learn/bioregional-design');
  const add = page.getByRole('button', { name: 'Add to your list' });
  await add.click();
  await expect(page.getByRole('button', { name: 'On your list' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/learn');
  await expect(page.getByRole('region', { name: 'Continue' })).toContainText('Bioregional Design');
  await page.goto('/learn/bioregional-design/watershed');
  await expect(page).toHaveURL(/\/learn\/bioregional-design$/);
  await page.goto('/learn/nothing-here');
  await expect(page).toHaveURL(/\/learn$/);
});

test('a guest’s network opens from their name in the episode', async ({ page }) => {
  await page.goto('/learn/orchestrator/stone-soup?t=4&hold');
  await page.getByRole('button', { name: 'Theo Vance: their network' }).click();
  const panel = page.getByRole('dialog', { name: 'Theo Vance' });
  await expect(panel.getByRole('heading', { name: 'How you are connected' })).toBeVisible();
  await expect(panel).toContainText('Theo is in your pod.');
  await panel.getByRole('button', { name: 'Say hello' }).click();
  await expect(panel).toContainText('you have said hello');
  await expect(panel.getByRole('heading', { name: /Theo’s network/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  // Someone in another pod is reached through the people in between.
  await page.getByRole('button', { name: 'Mara Quinn: their network' }).click();
  await expect(page.getByRole('dialog', { name: 'Mara Quinn' })).toContainText('between you');
});

test('an interaction point that went by can be gone back to from the session', async ({ page }) => {
  await page.goto('/learn/orchestrator/stone-soup?t=70&hold');
  const blue = page.getByRole('complementary', { name: 'Blue' });
  const points = page.getByRole('list', { name: 'Interaction points in this session' });
  await expect(points.getByRole('listitem')).toHaveCount(5);
  await points.getByRole('button', { name: /What do you have\? Go back to/ }).click();
  await expect(blue).toContainText('Data interaction point');
  await expect(
    blue.getByRole('heading', { name: 'What do you have that your neighborhood could use?' }),
  ).toBeVisible();
});

test('the other screens are already here when the network goes', async ({ page }) => {
  await page.goto('/learn');
  await page.waitForFunction(() => {
    const here = performance.getEntriesByType('resource').map((file) => file.name);
    const files = ['Home', 'SeriesPage', 'EpisodeRoute'].flatMap((name) => [`${name}-.*js`, `${name}-.*css`]);
    return [...files, 'talk-.*js'].every((file) => here.some((name) => new RegExp(`/${file}$`).test(name)));
  });
  await page.route(/\/assets\/.*\.(js|css)$/, (route) => route.abort());
  await page
    .getByRole('region', { name: /Stone Soup/ })
    .getByRole('link', { name: 'The Orchestrator Podcast' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'The Orchestrator Podcast' })).toBeVisible();
  await page.getByRole('link', { name: 'Join the live episode' }).click();
  await expect(page.getByRole('complementary', { name: 'Blue' })).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
