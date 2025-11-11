import { prisma } from "./prisma";

export interface AnswerData {
  questionId: string;
  textAnswer?: string;
  selectedOptionIds?: string[];
}

export async function createAttempt(testId: string) {
  return prisma.attempt.create({
    data: {
      testId,
    },
    include: {
      test: {
        include: {
          questions: {
            orderBy: { order: "asc" },
            include: {
              options: true,
            },
          },
        },
      },
    },
  });
}

export async function submitAnswer(
  attemptId: string,
  questionId: string,
  answerData: AnswerData
) {
  const { textAnswer, selectedOptionIds } = answerData;

  const answer = await prisma.answer.create({
    data: {
      attemptId,
      questionId,
      textAnswer,
    },
  });

  if (selectedOptionIds && selectedOptionIds.length > 0) {
    await prisma.answer.update({
      where: { id: answer.id },
      data: {
        selectedOptions: {
          connect: selectedOptionIds.map((id) => ({ id })),
        },
      },
    });
  }

  return prisma.answer.findUnique({
    where: { id: answer.id },
    include: {
      selectedOptions: true,
    },
  });
}

export async function submitAnswers(attemptId: string, answers: AnswerData[]) {
  const answerPromises = answers.map((answer) =>
    submitAnswer(attemptId, answer.questionId, answer)
  );

  const results = await Promise.all(answerPromises);

  await prisma.attempt.update({
    where: { id: attemptId },
    data: { submittedAt: new Date() },
  });

  return results;
}

export async function getAttemptById(attemptId: string) {
  return prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
        include: {
          questions: {
            include: {
              options: true,
              answers: true,
            },
          },
        },
      },
      answers: {
        include: {
          selectedOptions: true,
          question: {
            include: {
              options: true,
              answers: true,
            },
          },
        },
      },
    },
  });
}

export async function getAttemptsByTest(testId: string) {
  return prisma.attempt.findMany({
    where: { testId },
    include: {
      answers: {
        include: {
          selectedOptions: true,
          question: {
            include: {
              options: true,
              answers: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
