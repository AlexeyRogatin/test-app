const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

Then('I should see authentication error', async function () {
    // Точный селектор для ошибки аутентификации
    const errorElement = await this.page.$('.bg-red-50.border-red-200.text-red-600');
    expect(errorElement).toBeTruthy();
    
    const errorText = await errorElement.textContent();
    expect(errorText).toBe('Invalid email or password');
    console.log('✅ Найдена ошибка аутентификации:', errorText);
    
    // Проверяем что остались на логине
    const currentUrl = this.page.url();
    expect(currentUrl).toMatch(/login/);
  });
  
  Then('I should see generic authentication error', async function () {
    // Более гибкий селектор для разных типов ошибок
    const errorSelectors = [
      '.bg-red-50',
      '.text-red-600', 
      '[role="alert"]'
    ];
    
    let foundError = false;
    for (const selector of errorSelectors) {
      const errorElement = await this.page.$(selector);
      if (errorElement) {
        const errorText = await errorElement.textContent();
        expect(errorText).toMatch(/invalid|error|неверн/i);
        foundError = true;
        console.log(`✅ Найдена ошибка (${selector}): ${errorText}`);
        break;
      }
    }
    
    expect(foundError).toBe(true);
    
    const currentUrl = this.page.url();
    expect(currentUrl).toMatch(/login/);
  });

Then('I should not see {string} specific message', async function (message) {
    const pageText = await this.page.textContent('body');
    expect(pageText).not.toContain(message);
});

Then('debug find error element', async function () {
    console.log('🔍 ДЕБАГ: Ищем элемент с ошибкой аутентификации...');

    // Смотрим все div элементы (скорее всего ошибка в div)
    const allDivs = await this.page.$$('div');
    console.log(`📝 Всего div элементов: ${allDivs.length}`);

    for (let div of allDivs) {
        const text = await div.textContent();
        if (text && text.includes('Invalid')) {
            const className = await div.getAttribute('class');
            const styles = await div.evaluate(el => {
                return window.getComputedStyle(el).color + ' ' +
                    window.getComputedStyle(el).backgroundColor;
            });

            console.log(`🎯 Найден div с текстом "Invalid":`);
            console.log(`   - Class: ${className}`);
            console.log(`   - Styles: ${styles}`);
            console.log(`   - Full text: "${text.trim()}"`);
        }
    }

    // Также проверим другие возможные контейнеры
    const possibleContainers = ['p', 'span', 'div', 'section', 'article'];
    for (const tag of possibleContainers) {
        const elements = await this.page.$$(tag);
        for (let element of elements) {
            const text = await element.textContent();
            if (text && text.includes('Invalid email or password')) {
                const className = await element.getAttribute('class');
                console.log(`🔥 НАЙДЕНО! ${tag} с классом "${className}": "${text.trim()}"`);
            }
        }
    }
});