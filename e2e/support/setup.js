const { Before, After } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
Before(async function () {
    this.browser = await chromium.launch({
        headless: false,
        slowMo: 1000
    });
    this.context = await this.browser.newContext();
    this.page = await this.context.newPage();

    // // Регистрируем тестового пользователя
    // console.log('🔧 Регистрируем тестового пользователя...');
    // await this.page.goto('http://localhost:3000/register');

    // // ДЕБАГ: Смотрим какие поля есть на странице
    // const allInputs = await this.page.$$('input');
    // console.log(`📝 Найдено полей: ${allInputs.length}`);
    // for (let input of allInputs) {
    //     const inputType = await input.getAttribute('type');
    //     const inputName = await input.getAttribute('name');
    //     const inputPlaceholder = await input.getAttribute('placeholder');
    //     console.log(`   - type: ${inputType}, name: ${inputName}, placeholder: ${inputPlaceholder}`);
    // }

    // // Заполняем форму регистрации (попробуем разные варианты)
    // await this.page.fill('input[type="email"]', 'test@example.com');
    // await this.page.fill('input[type="password"]', 'password123');
    // await this.page.fill('input[name="confirmPassword"], input[placeholder*="confirm"], input[type="password"]:nth-of-type(2)', 'password123');
    // await this.page.fill('input[name="name"], input[type="text"]', 'Test User');

    // // Ждем и нажимаем кнопку
    // await this.page.waitForTimeout(1000);
    // await this.page.click('button[type="submit"]');

    // // Ждем и проверяем результат
    // await this.page.waitForTimeout(3000);
    // const currentUrl = this.page.url();
    // console.log(`📍 URL после регистрации: ${currentUrl}`);
});

After(async function () {
    await this.page.waitForTimeout(3000);
    if (this.browser) {
        await this.browser.close();
    }
});