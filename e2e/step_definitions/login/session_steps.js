const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

// Действия сессии
When('I click logout button', async function () {
  await this.page.click('button:has-text("Sign Out"), :has-text("Logout")');
  await this.page.waitForTimeout(2000);
});

When('I refresh the page', async function () {
  await this.page.reload();
});

When('I check {string}', async function (checkboxText) {
  await this.page.check(`label:has-text("${checkboxText}")`);
});

When('I close and reopen browser', async function () {
  await this.context.storageState({ path: 'state.json' });
  await this.page.close();
  this.page = await this.context.newPage();
});

When('I try to access dashboard', async function () {
  await this.page.goto('http://localhost:3000/dashboard');
});

When('I wait for session to expire', async function () {
  await this.page.waitForTimeout(1000);
});

// Проверки сессии
Then('I should see navigation menu', async function () {
  const nav = await this.page.$('nav, [role="navigation"]');
  expect(nav).toBeTruthy();
});

Then('I should remain logged in', async function () {
  const pageText = await this.page.textContent('body');
  expect(pageText).toContain('Test User');
});

Then('I should still see my username {string}', async function (username) {
  const pageText = await this.page.textContent('body');
  expect(pageText).toContain(username);
});

Then('I should be redirected to login page', async function () {
  await this.page.waitForURL('**/login');
  const currentUrl = this.page.url();
  expect(currentUrl).toMatch(/login/);
});

Then('I should see logout success message', async function () {
  const pageText = await this.page.textContent('body');
  expect(pageText).toMatch(/logged out|logout|выход/i);
});

Then('I should not access protected pages', async function () {
  await this.page.goto('http://localhost:3000/dashboard');
  const currentUrl = this.page.url();
  expect(currentUrl).toMatch(/login/);
});

Then('I should see session expired message', async function () {
  const pageText = await this.page.textContent('body');
  expect(pageText).toMatch(/session expired|сессия истекла/i);
});

Then('I should see login required message', async function () {
  const pageText = await this.page.textContent('body');
  expect(pageText).toMatch(/login required|sign in|войдите/i);
});