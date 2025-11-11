"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Option, Question, QuestionType } from "@prisma/client";
import { Test } from "@/lib/testService";

interface TestAttemptClientProps {
  test: Test;
}

interface AnswerData {
  questionId: string;
  textAnswer?: string;
  selectedOptionIds?: string[];
}

export default function TestAttemptClient({ test }: TestAttemptClientProps) {
  const router = useRouter();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerData[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentQuestion = test.questions[currentQuestionIndex];
  const totalQuestions = test.questions.length;

  // Initialize attempt
  useEffect(() => {
    const initializeAttempt = async () => {
      try {
        const response = await fetch("/api/attempts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            testId: test.id,
          }),
        });

        if (response.ok) {
          const { attempt } = await response.json();
          setAttemptId(attempt.id);
        } else {
          console.error("Failed to create attempt");
        }
      } catch (error) {
        console.error("Error creating attempt:", error);
      }
    };

    initializeAttempt();
  }, [test.id]);

  const getCurrentAnswer = (questionId: string): AnswerData => {
    return answers.find((a) => a.questionId === questionId) || { questionId };
  };

  const handleAnswerChange = (
    questionId: string,
    answer: Partial<AnswerData>
  ) => {
    setAnswers((prev) => {
      const existingAnswerIndex = prev.findIndex(
        (a) => a.questionId === questionId
      );

      if (existingAnswerIndex >= 0) {
        const updated = [...prev];
        updated[existingAnswerIndex] = {
          ...updated[existingAnswerIndex],
          ...answer,
        };
        return updated;
      } else {
        return [...prev, { questionId, ...answer }];
      }
    });
  };

  const handleSingleChoiceSelect = (questionId: string, optionId: string) => {
    handleAnswerChange(questionId, { selectedOptionIds: [optionId] });
  };

  const handleMultipleChoiceToggle = (questionId: string, optionId: string) => {
    const currentAnswer = getCurrentAnswer(questionId);
    const currentSelections = currentAnswer.selectedOptionIds || [];

    const newSelections = currentSelections.includes(optionId)
      ? currentSelections.filter((id) => id !== optionId)
      : [...currentSelections, optionId];

    handleAnswerChange(questionId, { selectedOptionIds: newSelections });
  };

  const handleTextAnswerChange = (questionId: string, text: string) => {
    handleAnswerChange(questionId, { textAnswer: text });
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
    }
  };

  const goToQuestion = (index: number) => {
    setCurrentQuestionIndex(index);
  };

  const handleSubmit = async () => {
    if (!attemptId) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/attempts/${attemptId}/answers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          answers: answers,
        }),
      });

      if (response.ok) {
        router.push(`/attempt/${test.slug}/results`);
      } else {
        const error = await response.json();
        alert(error.error || "Failed to submit test");
      }
    } catch (error) {
      console.error("Error submitting test:", error);
      alert("Failed to submit test");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAnswered = (questionId: string) => {
    const answer = getCurrentAnswer(questionId);
    return (
      (answer.selectedOptionIds && answer.selectedOptionIds.length > 0) ||
      (answer.textAnswer && answer.textAnswer.trim() !== "")
    );
  };

  const calculateProgress = () => {
    const answeredCount = test.questions.filter((q: Question) =>
      isAnswered(q.id)
    ).length;
    return Math.round((answeredCount / totalQuestions) * 100);
  };

  const getAnsweredCount = () => {
    return test.questions.filter((q: Question) => isAnswered(q.id)).length;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {test.title}
              </h1>
              <p className="text-gray-600">{test.description}</p>
            </div>
            <div className="mt-4 lg:mt-0 lg:ml-8">
              <div className="text-center">
                <div className="text-lg font-bold text-gray-900">
                  {currentQuestionIndex + 1} / {totalQuestions}
                </div>
                <div className="text-sm text-gray-500">Questions</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Questions Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-4 sticky top-4">
              <h3 className="font-semibold mb-3">Questions</h3>
              <div className="grid grid-cols-4 lg:grid-cols-2 gap-2">
                {test.questions.map((question: Question, index: number) => (
                  <button
                    key={question.id}
                    onClick={() => goToQuestion(index)}
                    className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                      currentQuestionIndex === index
                        ? "bg-blue-600 text-white"
                        : isAnswered(question.id)
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <div className="flex justify-between text-sm text-blue-800 mb-1">
                  <span>Progress</span>
                  <span>
                    {getAnsweredCount()}/{totalQuestions}
                  </span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${calculateProgress()}%` }}
                  ></div>
                </div>
                <div className="text-xs text-blue-600 text-center mt-1">
                  {calculateProgress()}% Complete
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={isSubmitting || answers.length === 0}
                className="w-full mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isSubmitting ? "Submitting..." : "Submit Test"}
              </button>

              {getAnsweredCount() === totalQuestions && (
                <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-700 text-sm text-center">
                    All questions answered! Ready to submit.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="mb-6">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>
                    Question {currentQuestionIndex + 1} of {totalQuestions}
                  </span>
                  <span>{calculateProgress()}% Complete</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${
                        ((currentQuestionIndex + 1) / totalQuestions) * 100
                      }%`,
                    }}
                  ></div>
                </div>
              </div>

              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  {currentQuestion.question}
                </h2>

                {currentQuestion.type === QuestionType.SINGLE_CHOICE && (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option: Option) => {
                      const currentAnswer = getCurrentAnswer(
                        currentQuestion.id
                      );
                      const isSelected =
                        currentAnswer.selectedOptionIds?.includes(option.id);

                      return (
                        <label
                          key={option.id}
                          className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                            isSelected
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-300 hover:border-gray-400"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${currentQuestion.id}`}
                            checked={isSelected}
                            onChange={() =>
                              handleSingleChoiceSelect(
                                currentQuestion.id,
                                option.id
                              )
                            }
                            className="mr-3 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-gray-900">{option.text}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.type === QuestionType.MULTIPLE_CHOICE && (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option: Option) => {
                      const currentAnswer = getCurrentAnswer(
                        currentQuestion.id
                      );
                      const isSelected =
                        currentAnswer.selectedOptionIds?.includes(option.id);

                      return (
                        <label
                          key={option.id}
                          className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                            isSelected
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-300 hover:border-gray-400"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              handleMultipleChoiceToggle(
                                currentQuestion.id,
                                option.id
                              )
                            }
                            className="mr-3 text-blue-600 focus:ring-blue-500 rounded"
                          />
                          <span className="text-gray-900">{option.text}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.type === QuestionType.SHORT_ANSWER && (
                  <div>
                    <input
                      type="text"
                      value={
                        getCurrentAnswer(currentQuestion.id).textAnswer || ""
                      }
                      onChange={(e) =>
                        handleTextAnswerChange(
                          currentQuestion.id,
                          e.target.value
                        )
                      }
                      placeholder="Type your answer here..."
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    />
                  </div>
                )}

                {currentQuestion.type === QuestionType.ESSAY && (
                  <div>
                    <textarea
                      value={
                        getCurrentAnswer(currentQuestion.id).textAnswer || ""
                      }
                      onChange={(e) =>
                        handleTextAnswerChange(
                          currentQuestion.id,
                          e.target.value
                        )
                      }
                      placeholder="Type your answer here..."
                      rows={6}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-between pt-6 border-t border-gray-200">
                <button
                  onClick={goToPreviousQuestion}
                  disabled={currentQuestionIndex === 0}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {currentQuestionIndex < totalQuestions - 1 ? (
                  <button
                    onClick={goToNextQuestion}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Test"}
                  </button>
                )}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
              <h3 className="font-semibold text-blue-900 mb-2">
                Test Instructions
              </h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Answer all questions before submitting</li>
                <li>• Use the question navigation to jump between questions</li>
                <li>• Your progress is saved automatically</li>
                <li>• This test is anonymous - no login required</li>
                <li>• Take your time - there&apos;s no time limit</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
