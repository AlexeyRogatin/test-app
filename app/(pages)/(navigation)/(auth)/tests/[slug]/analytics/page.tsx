import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/authOptions";
import { getTestAnalytics } from "@/lib/testService";
import { QuestionType } from "@prisma/client";
import Link from "next/link";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TestAnalyticsPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  const { slug } = await params;

  if (!session?.user?.id) {
    redirect("/login");
  }

  const analytics = await getTestAnalytics(slug);

  if (!analytics) {
    notFound();
  }

  if (analytics.test.authorId !== session.user.id) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {analytics.test.title} - Analytics
              </h1>
              <p className="text-gray-600 mt-2">{analytics.test.description}</p>
            </div>
            <Link
              href={`/tests/${analytics.test.slug}`}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              View Test
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-2xl font-bold text-blue-600">
              {analytics.totalAttempts}
            </div>
            <div className="text-sm text-gray-500">Total Attempts</div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-2xl font-bold text-green-600">
              {Math.round(analytics.completionRate)}%
            </div>
            <div className="text-sm text-gray-500">Completion Rate</div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-2xl font-bold text-purple-600">
              {analytics.test.questions.length}
            </div>
            <div className="text-sm text-gray-500">Questions</div>
          </div>
        </div>

        <div className="space-y-8">
          {analytics.questions.map((question, index) => (
            <div
              key={question.questionId}
              className="bg-white rounded-lg shadow-sm p-6"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {index + 1}. {question.questionText}
                  </h3>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <span className="capitalize">
                      {question.questionType.toLowerCase().replace("_", " ")}
                    </span>
                    <span>•</span>
                    <span>{question.totalAnswers} responses</span>
                  </div>
                </div>
              </div>

              {(question.questionType === QuestionType.SINGLE_CHOICE ||
                question.questionType === QuestionType.MULTIPLE_CHOICE) &&
                question.optionAnalytics && (
                  <div className="space-y-4">
                    {question.optionAnalytics.map((option) => (
                      <div
                        key={option.optionId}
                        className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                      >
                        <div className="flex items-center space-x-3 flex-1">
                          <div
                            className={`w-3 h-3 rounded-full ${
                              option.isCorrect ? "bg-green-500" : "bg-gray-300"
                            }`}
                          ></div>
                          <span
                            className={`font-medium ${
                              option.isCorrect
                                ? "text-green-700"
                                : "text-gray-900"
                            }`}
                          >
                            {option.optionText}
                          </span>
                          {option.isCorrect && (
                            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                              Correct
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900">
                            {option.count}
                          </div>
                          <div className="text-sm text-gray-500">
                            {Math.round(option.percentage)}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              {(question.questionType === QuestionType.SHORT_ANSWER ||
                question.questionType === QuestionType.ESSAY) &&
                question.textAnswers && (
                  <div className="space-y-3">
                    {question.textAnswers
                      .slice(0, 10)
                      .map((textAnswer, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center p-3 border border-gray-200 rounded-lg"
                        >
                          <div className="flex-1">
                            <p className="text-gray-900">{textAnswer.answer}</p>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-gray-900">
                              {textAnswer.count}
                            </div>
                            <div className="text-xs text-gray-500">
                              {Math.round(
                                (textAnswer.count / question.totalAnswers) * 100
                              )}
                              %
                            </div>
                          </div>
                        </div>
                      ))}

                    {question.textAnswers.length > 10 && (
                      <div className="text-center text-sm text-gray-500 pt-2">
                        ... and {question.textAnswers.length - 10} more unique
                        answers
                      </div>
                    )}

                    {question.textAnswers.length === 0 && (
                      <div className="text-center text-gray-500 py-4">
                        No text answers yet
                      </div>
                    )}
                  </div>
                )}

              {question.totalAnswers === 0 && (
                <div className="text-center text-gray-500 py-8">
                  No responses yet for this question
                </div>
              )}
            </div>
          ))}
        </div>

        {analytics.questions.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <svg
              className="w-16 h-16 text-gray-400 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Analytics Data Yet
            </h3>
            <p className="text-gray-500 mb-4">
              Share your test link to start collecting responses and analytics
              data.
            </p>
            <Link
              href={`/tests/${analytics.test.slug}`}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              View Test Page
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
