import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/authOptions";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: {
    id: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const test = await prisma.test.findFirst({
      where: { id, authorId: session.user.id },
      include: {
        attempts: {
          include: {
            answers: {
              include: {
                selectedOptions: true,
                question: {
                  include: {
                    options: true,
                  },
                },
              },
            },
          },
        },
        questions: {
          include: {
            options: {
              include: {
                answers: true,
              },
            },
            answers: true,
          },
        },
      },
    });

    if (!test) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }

    // Calculate basic statistics
    const stats = {
      totalAttempts: test.attempts.length,
      completedAttempts: test.attempts.filter((a) => a.submittedAt).length,
      averageAnswersPerAttempt:
        test.attempts.length > 0
          ? test.attempts.reduce(
              (acc, attempt) => acc + attempt.answers.length,
              0
            ) / test.attempts.length
          : 0,
      questionStats: test.questions.map((question) => ({
        id: question.id,
        question: question.question,
        type: question.type,
        totalAnswers: question.answers.length,
        optionStats: question.options.map((option) => ({
          id: option.id,
          text: option.text,
          count: option.answers.length,
          isCorrect: option.isCorrect,
        })),
      })),
    };

    return NextResponse.json({
      test: {
        id: test.id,
        title: test.title,
        description: test.description,
        createdAt: test.createdAt,
      },
      stats,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
