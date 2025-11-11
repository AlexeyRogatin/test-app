import { NextRequest, NextResponse } from "next/server";
import { submitAnswers, AnswerData } from "../../../../../lib/attemptService";

interface RouteParams {
  params: Promise<{ attemptId: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { attemptId } = await params;
    const body = await request.json();
    const { answers } = body;

    if (!Array.isArray(answers)) {
      return NextResponse.json(
        { error: "Answers must be an array" },
        { status: 400 }
      );
    }

    for (const answer of answers) {
      if (!answer.questionId) {
        return NextResponse.json(
          { error: "Each answer must have a questionId" },
          { status: 400 }
        );
      }

      if (
        !answer.textAnswer &&
        (!answer.selectedOptionIds || !Array.isArray(answer.selectedOptionIds))
      ) {
        return NextResponse.json(
          {
            error:
              "Each answer must have either textAnswer or selectedOptionIds",
          },
          { status: 400 }
        );
      }
    }

    const results = await submitAnswers(attemptId, answers as AnswerData[]);

    return NextResponse.json({
      message: "Answers submitted successfully",
      answers: results,
    });
  } catch (error: unknown) {
    console.error("Error submitting answers:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Attempt not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
