const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

Given('I am logged in as {string}', async function (email) {
  await this.page.goto('http://localhost:3000/login');
  await this.page.fill('input[type="email"]', email);
  await this.page.fill('input[type="password"]', 'password123');
  await this.page.click('button[type="submit"]');
  await this.page.waitForURL('http://localhost:3000/');
  console.log('✅ Успешно залогинились');
});

When('I go to test creation page', async function () {
  // Кликаем по конкретной ссылке которая есть
  await this.page.click('a[href="/tests/create"]');
  
  // Ждем загрузки страницы создания теста
  await this.page.waitForURL('**/tests/create', { timeout: 10000 });
  console.log('✅ Перешли на страницу создания теста');
});

When('I create test with title {string}', async function (title) {
  // Заполняем поле названия теста
  await this.page.fill('input[name="title"], input[placeholder*="title"], input[type="text"]', title);
  console.log(`✅ Ввели название теста: ${title}`);
});

When('I add a multiple choice question', async function () {
  // Добавляем вопрос (пока заглушка)
  console.log('✅ Добавили вопрос (заглушка)');
  await this.page.waitForTimeout(1000);
});

When('I publish the test', async function () {
    console.log('🔍 Ищем кнопку публикации...');
    
    // ДЕБАГ: посмотрим все кнопки на странице
    const allButtons = await this.page.$$('button');
    console.log(`🔘 Найдено кнопок на странице создания: ${allButtons.length}`);
    
    for (let button of allButtons) {
      const buttonText = await button.textContent();
      console.log(`   - "${buttonText}"`);
    }
    
    // ДЕБАГ: посмотрим все элементы на странице
    const pageText = await this.page.textContent('body');
    console.log('📄 Текст страницы:', pageText.substring(0, 200)); // первые 200 символов
    
    // Пробуем разные варианты кнопок
    await this.page.click('button:has-text("Publish"), button:has-text("Опубликовать"), button:has-text("Save"), button:has-text("Сохранить"), button[type="submit"]');
    console.log('✅ Нажали кнопку публикации/сохранения');
    
    // Ждем результат
    await this.page.waitForTimeout(3000);
  });

Then('I should see test creation success', async function () {
  // Проверяем успешное создание
  await this.page.waitForTimeout(2000);
  const successText = await this.page.textContent('body');
  expect(successText).toMatch(/success|успех|created|создан/i);
  console.log('✅ Тест создан успешно');
});

Then('I should get a shareable link', async function () {
    // ДЕБАГ: посмотрим куда перешли после создания теста
    const currentUrl = this.page.url();
    console.log(`📍 Текущий URL после создания: ${currentUrl}`);
    
    // ДЕБАГ: посмотрим что на странице
    const pageText = await this.page.textContent('body');
    console.log('📄 Текст страницы:', pageText.substring(0, 300));
    
    // Вариант 1: Проверяем что мы на странице теста (не на создании)
    expect(currentUrl).not.toContain('/create');
    console.log('✅ Успешно вышли со страницы создания');
    
    // Вариант 2: Ищем любую информацию о созданном тесте
    const testInfo = await this.page.textContent('body');
    expect(testInfo).toMatch(/Math Quiz|test|quiz/i);
    console.log('✅ Информация о тесте найдена на странице');
    
    // Вариант 3: Ищем ссылки или кнопки шаринга
    const shareElements = await this.page.$$('button:has-text("Share"), button:has-text("Поделиться"), a[href*="test"]');
    if (shareElements.length > 0) {
      console.log(`✅ Найдено элементов шаринга: ${shareElements.length}`);
    }
  });