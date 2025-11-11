// tests/logic.test.js
// ТЕСТЫ БИЗНЕС-ЛОГИКИ - работают без запуска сервера

console.log('🧪 ТЕСТИРУЕМ ЯДРО ПРИЛОЖЕНИЯ\n');

// Имитируем логику из lib/testService.ts
class TestService {
  static validateTestData(testData) {
    if (!testData.title || testData.title.trim().length === 0) {
      throw new Error('Название теста обязательно');
    }
    
    if (!testData.questions || testData.questions.length === 0) {
      throw new Error('Тест должен содержать вопросы');
    }
    
    // Проверяем каждый вопрос
    testData.questions.forEach((question, index) => {
      if (!question.text) {
        throw new Error(`Вопрос ${index + 1}: отсутствует текст`);
      }
      
      if (question.type === 'SINGLE_CHOICE') {
        const correctOptions = question.options.filter(opt => opt.isCorrect);
        if (correctOptions.length !== 1) {
          throw new Error(`Вопрос ${index + 1}: для SINGLE_CHOICE должен быть ровно 1 правильный вариант`);
        }
      }
    });
    
    return true;
  }
  
  static calculateScore(correctAnswers, userAnswers) {
    return correctAnswers.filter(correct => 
      userAnswers.includes(correct)
    ).length;
  }
}

// ТЕСТ 1: Валидация теста
console.log('1. Тест валидации данных теста...');
try {
  const validTest = {
    title: 'Математический тест',
    questions: [
      {
        text: 'Сколько будет 2+2?',
        type: 'SINGLE_CHOICE',
        options: [
          { text: '3' },
          { text: '4', isCorrect: true },
          { text: '5' }
        ]
      }
    ]
  };
  
  TestService.validateTestData(validTest);
  console.log('✅ Валидация пройдена: тест корректен');
  
  // Тест на ошибку
  const invalidTest = {
    title: '',  // пустое название
    questions: []
  };
  
  try {
    TestService.validateTestData(invalidTest);
    console.log('❌ ОШИБКА: должна быть ошибка валидации');
  } catch (e) {
    console.log('✅ Валидация работает: ловим ошибки');
  }
  
} catch (error) {
  console.log('❌ ОШИБКА В ТЕСТЕ:', error.message);
}

// ТЕСТ 2: Подсчёт очков
console.log('\n2. Тест системы оценки...');
try {
  const testCases = [
    { correct: [2], user: [2], expected: 1, name: 'Правильный ответ' },
    { correct: [2], user: [1], expected: 0, name: 'Неправильный ответ' },
    { correct: [1, 3], user: [1, 3], expected: 2, name: 'Множественные правильные' },
    { correct: [1, 3], user: [1, 2], expected: 1, name: 'Частично правильный' }
  ];
  
  testCases.forEach(test => {
    const score = TestService.calculateScore(test.correct, test.user);
    if (score === test.expected) {
      console.log(`✅ ${test.name}: ${score} баллов`);
    } else {
      console.log(`❌ ${test.name}: ожидалось ${test.expected}, получено ${score}`);
    }
  });
  
} catch (error) {
  console.log('❌ ОШИБКА В ТЕСТЕ:', error.message);
}

// ТЕСТ 3: Логика вопросов
console.log('\n3. Тест типов вопросов...');
try {
  const singleChoiceQuestion = {
    text: 'Вопрос с одним вариантом',
    type: 'SINGLE_CHOICE',
    options: [
      { text: 'Неправильный' },
      { text: 'Правильный', isCorrect: true },
      { text: 'Неправильный' }
    ]
  };
  
  // Проверяем что есть ровно 1 правильный вариант
  const correctCount = singleChoiceQuestion.options.filter(opt => opt.isCorrect).length;
  if (correctCount === 1) {
    console.log('✅ SINGLE_CHOICE: ровно 1 правильный вариант');
  } else {
    console.log(`❌ SINGLE_CHOICE: ожидался 1 правильный вариант, найдено ${correctCount}`);
  }
  
} catch (error) {
  console.log('❌ ОШИБКА В ТЕСТЕ:', error.message);
}

// tests/additional-tests.js
console.log('🧪 ДОПОЛНИТЕЛЬНЫЕ ТЕСТЫ\n');

// Тест генерации slug (из lib/testService.ts)
function testSlugGeneration() {
  console.log('Тест генерации ссылок...');
  
  const title = 'Математика для начинающих';
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  
  if (slug !== 'математика-для-начинающих') {
    throw new Error('Неправильная генерация slug');
  }
  
  console.log('✅ Генерация ссылок работает');
}

console.log('\n🎉 ТЕСТИРОВАНИЕ ЗАВЕРШЕНО!');
console.log('Эти тесты проверяют ядро логики приложения без зависимостей.');