const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

// Действия с полями
When('I clear the email field', async function () {
  await this.page.fill('input[type="email"]', '');
});

When('I clear the password field', async function () {
  await this.page.fill('input[type="password"]', '');
});

When('I click on password field', async function () {
  await this.page.click('input[type="password"]');
});

// Проверки ошибок валидации
Then('I should see email validation error', async function () {
  // Для браузерной валидации проверяем атрибут validity
  const emailField = await this.page.$('input[type="email"]');
  const isValid = await emailField.evaluate(field => field.validity.valid);
  expect(isValid).toBe(false);
  
  // Также проверяем что есть сообщение об ошибке
  const validationMessage = await emailField.evaluate(field => field.validationMessage);
  expect(validationMessage).toMatch(/@|email/i);
  console.log(`✅ Браузерная ошибка валидации email: ${validationMessage}`);
});

Then('I should see email format error', async function () {
  const emailField = await this.page.$('input[type="email"]');
  const isValid = await emailField.evaluate(field => field.validity.valid);
  expect(isValid).toBe(false);
});

Then('I should see email required error', async function () {
  const emailField = await this.page.$('input[type="email"]');
  const isValueMissing = await emailField.evaluate(field => field.validity.valueMissing);
  expect(isValueMissing).toBe(true);
  console.log('✅ Браузерная ошибка: email обязателен');
});

Then('I should see password required error', async function () {
  const passwordField = await this.page.$('input[type="password"]');
  const isValueMissing = await passwordField.evaluate(field => field.validity.valueMissing);
  expect(isValueMissing).toBe(true);
  console.log('✅ Браузерная ошибка: password обязателен');
});

Then('I should see password length error', async function () {
  const passwordField = await this.page.$('input[type="password"]');
  const isTooShort = await passwordField.evaluate(field => field.validity.tooShort);
  expect(isTooShort).toBe(true);
  console.log('✅ Браузерная ошибка: password слишком короткий');
});

Then('I should see immediate email validation error', async function () {
  // Для браузерной валидации проверяем invalid состояние
  const emailField = await this.page.$('input[type="email"]');
  const isInvalid = await emailField.evaluate(field => field.validity.valid === false);
  expect(isInvalid).toBe(true);
});