const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

// Навигация
Given('I am on the login page', async function () {
  await this.page.goto('http://localhost:3000/login');
});

Given('I am logged in as {string}', async function (email) {
  await this.page.goto('http://localhost:3000/login');
  await this.page.fill('input[type="email"]', email);
  await this.page.fill('input[type="password"]', 'password123');
  await this.page.click('button[type="submit"]');
  await this.page.waitForURL('http://localhost:3000/');
});

Given('I am not logged in', async function () {
  await this.page.goto('http://localhost:3000/logout');
  await this.page.waitForTimeout(1000);
});

// Основные действия
When('I enter email {string}', async function (email) {
  await this.page.fill('input[type="email"], input[name="email"]', email);
});

When('I enter password {string}', async function (password) {
  await this.page.fill('input[type="password"], input[name="password"]', password);
});

When('I click the login button', async function () {
  await this.page.click('button[type="submit"]');
  await this.page.waitForTimeout(2000);
});

// Базовые проверки
Then('I should be redirected to the dashboard', async function () {
  await this.page.waitForURL('http://localhost:3000/');
  const currentUrl = this.page.url();
  expect(currentUrl).toBe('http://localhost:3000/');
});

Then('I should see my username {string}', async function (username) {
  const pageText = await this.page.textContent('body');
  expect(pageText).toContain(username);
});

Then('I should remain on login page', async function () {
  const currentUrl = this.page.url();
  expect(currentUrl).toMatch(/login/);
});