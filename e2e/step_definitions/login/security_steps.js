const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

When('I attempt to login {int} times with wrong credentials', async function (attempts) {
  for (let i = 0; i < attempts; i++) {
    await this.page.goto('http://localhost:3000/login');
    await this.page.fill('input[type="email"]', 'hacker@example.com');
    await this.page.fill('input[type="password"]', `guess${i}`);
    await this.page.click('button[type="submit"]');
    await this.page.waitForTimeout(500);
  }
});

Then('I should see rate limiting message', async function () {
  const errorText = await this.page.textContent('body');
  expect(errorText).toMatch(/too many attempts|rate limit|попробуйте позже/i);
});

Then('I should be temporarily blocked', async function () {
  const isDisabled = await this.page.isDisabled('button[type="submit"]');
  expect(isDisabled).toBe(true);
});

Then('the password field should be masked', async function () {
  const passwordField = await this.page.$('input[type="password"]');
  const type = await passwordField.getAttribute('type');
  expect(type).toBe('password');
});