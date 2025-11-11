import { prisma } from "./prisma";
import { Prisma, QuestionType, TestStatus } from "@prisma/client";

export interface TestData {
  title: string;
  description?: string;
  questions: QuestionData[];
}

export interface QuestionData {
  question: string;
  type: QuestionType;
  options: OptionData[];
}

export interface OptionData {
  text: string;
  isCorrect?: boolean;
}

export type TestInfo = Prisma.TestGetPayload<{
  include: { _count: { select: { questions: true; attempts: true } } };
}>;

export type Test = TestInfo &
  Prisma.TestGetPayload<{
    include: {
      questions: { include: { options: true } };
      author: { omit: { password: true } };
    };
  }>;

export type Attempt = Prisma.AttemptGetPayload<{
  include: { answers: true };
}>;

export async function getTestsInfoByUser(userId: string): Promise<TestInfo[]> {
  return prisma.test.findMany({
    where: { authorId: userId },
    include: {
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getTestsByUser(userId: string): Promise<Test[]> {
  return prisma.test.findMany({
    where: { authorId: userId },
    include: {
      questions: {
        include: {
          options: true,
          answers: true,
        },
      },
      author: true,
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getTestBySlug(slug: string): Promise<Test | null> {
  return prisma.test.findUnique({
    where: { slug },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          options: true,
          answers: true,
        },
      },
      author: true,
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
  });
}

export async function getTestById(id: string): Promise<Test | null> {
  return prisma.test.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          options: true,
          answers: true,
        },
      },
      author: true,
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
  });
}

export async function createTest(userId: string, testData: TestData) {
  const { title, description, questions } = testData;
  const slug = await generateSlug(title);

  const test = await prisma.test.create({
    data: {
      title,
      description,
      slug,
      authorId: userId,
      questions: {
        create: questions.map((question, index) => ({
          question: question.question,
          type: question.type,
          order: index,
          options: question.options
            ? {
                create: question.options.map((option) => ({
                  text: option.text,
                  isCorrect: option.isCorrect || false,
                })),
              }
            : undefined,
        })),
      },
      status: TestStatus.DRAFT,
    },
    include: {
      questions: {
        include: {
          options: true,
        },
      },
    },
  });

  return test;
}

export async function updateTest(
  testId: string,
  testData: Partial<TestData>
): Promise<void> {
  const { title, description, questions } = testData;
  const slug = title ? await generateSlug(title, testId) : undefined;

  console.log(slug);

  await prisma.test.update({
    where: { id: testId, status: TestStatus.DRAFT },
    data: {
      title,
      description,
      slug,
      questions: {
        create: questions?.map((question, index) => ({
          question: question.question,
          type: question.type,
          order: index,
          options: question.options
            ? {
                create: question.options.map((option) => ({
                  text: option.text,
                  isCorrect: option.isCorrect || false,
                })),
              }
            : undefined,
        })),
      },
    },
    include: {
      questions: {
        include: {
          options: true,
        },
      },
    },
  });
}

export async function publishTest(testId: string): Promise<void> {
  await prisma.test.update({
    where: { id: testId, status: TestStatus.DRAFT },
    data: { status: TestStatus.PUBLISHED },
  });
}

export async function deleteTest(testId: string): Promise<void> {
  await prisma.test.update({
    where: { id: testId },
    data: { status: TestStatus.CLOSED },
  });
}

async function generateSlug(
  title: string,
  testId: string = ""
): Promise<string> {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
  const tests = await prisma.test.findMany({
    where: { slug: { startsWith: slug } },
  });
  const copy = tests.filter((t) => t.id === testId)[0];
  if (copy) {
    return copy.slug;
  }
  const count = tests.length;
  if (count > 0) {
    return slug + count;
  }
  return slug;
}

export interface QuestionAnalytics {
  questionId: string;
  questionText: string;
  questionType: QuestionType;
  totalAnswers: number;

  optionAnalytics?: OptionAnalytics[];

  textAnswers?: TextAnswer[];
}

export interface OptionAnalytics {
  optionId: string;
  optionText: string;
  isCorrect: boolean;
  count: number;
  percentage: number;
}

export interface TextAnswer {
  answer: string;
  count: number;
}

export interface TestAnalytics {
  test: Test;
  totalAttempts: number;
  completionRate: number;
  averageScore?: number;
  questions: QuestionAnalytics[];
}

export async function getTestAnalytics(
  slug: string
): Promise<TestAnalytics | null> {
  const test = await prisma.test.findUnique({
    where: { slug },
    include: {
      author: true,
      questions: {
        orderBy: { order: "asc" },
        include: {
          options: true,
        },
      },
      attempts: {
        include: {
          answers: {
            include: {
              selectedOptions: true,
            },
          },
        },
      },
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
  });

  if (!test) {
    return null;
  }

  const totalAttempts = test.attempts.length;
  const submittedAttempts = test.attempts.filter(
    (attempt) => attempt.submittedAt !== null
  ).length;
  const completionRate =
    totalAttempts > 0 ? (submittedAttempts / totalAttempts) * 100 : 0;

  const questionsAnalytics: QuestionAnalytics[] = test.questions.map(
    (question) => {
      const questionAnswers = test.attempts.flatMap((attempt) =>
        attempt.answers.filter((answer) => answer.questionId === question.id)
      );

      const totalAnswers = questionAnswers.length;

      if (
        question.type === QuestionType.SINGLE_CHOICE ||
        question.type === QuestionType.MULTIPLE_CHOICE
      ) {
        const optionAnalytics: OptionAnalytics[] = question.options.map(
          (option) => {
            const count = questionAnswers.filter((answer) =>
              answer.selectedOptions.some(
                (selected) => selected.id === option.id
              )
            ).length;

            const percentage =
              totalAnswers > 0 ? (count / totalAnswers) * 100 : 0;

            return {
              optionId: option.id,
              optionText: option.text,
              isCorrect: option.isCorrect,
              count,
              percentage,
            };
          }
        );

        return {
          questionId: question.id,
          questionText: question.question,
          questionType: question.type,
          totalAnswers,
          optionAnalytics,
        };
      } else {
        const textAnswersMap = new Map<string, number>();

        questionAnswers.forEach((answer) => {
          if (answer.textAnswer) {
            const normalizedAnswer = answer.textAnswer.trim().toLowerCase();
            const currentCount = textAnswersMap.get(normalizedAnswer) || 0;
            textAnswersMap.set(normalizedAnswer, currentCount + 1);
          }
        });

        const textAnswers: TextAnswer[] = Array.from(textAnswersMap.entries())
          .map(([answer, count]) => ({
            answer,
            count,
          }))
          .sort((a, b) => b.count - a.count);

        return {
          questionId: question.id,
          questionText: question.question,
          questionType: question.type,
          totalAnswers,
          textAnswers,
        };
      }
    }
  );

  return {
    test,
    totalAttempts,
    completionRate,
    questions: questionsAnalytics,
  };
}
