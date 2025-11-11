"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { QuestionType, TestStatus } from "@prisma/client";
import { QuestionData, Test } from "@/lib/testService";

export default function TestForm({
  mode,
  test,
}: {
  mode: "create" | "edit";
  test?: Test;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [testData, setTestData] = useState({
    title: "",
    description: "",
  });
  const [questions, setQuestions] = useState<QuestionData[]>([]);

  const isEditable = mode === "create" || test?.status === TestStatus.DRAFT;

  useEffect(() => {
    if (mode === "edit" && test) {
      setTestData({
        title: test.title,
        description: test.description || "",
      });

      const formattedQuestions = test.questions.map((q) => ({
        question: q.question,
        type: q.type,
        options: q.options.map((opt) => ({
          text: opt.text,
          isCorrect: opt.isCorrect,
        })),
      }));

      setQuestions(formattedQuestions);
      setLoading(false);
    }
  }, [mode, test]);

  const handleTestDataChange = (field: string, value: string) => {
    if (!isEditable) return;
    setTestData((prev) => ({ ...prev, [field]: value }));
  };

  const handleQuestionChange = (
    index: number,
    field: string,
    value: string
  ) => {
    if (!isEditable) return;
    const updatedQuestions = [...questions];
    updatedQuestions[index] = { ...updatedQuestions[index], [field]: value };

    if (field === "type") {
      if (value === QuestionType.SHORT_ANSWER || value === QuestionType.ESSAY) {
        updatedQuestions[index].options = [];
      } else if (updatedQuestions[index].options?.length === 0) {
        updatedQuestions[index].options = [
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ];
      }
    }

    setQuestions(updatedQuestions);
  };

  const handleOptionChange = (
    qIndex: number,
    oIndex: number,
    field: string,
    value: string | boolean
  ) => {
    if (!isEditable) return;
    const updatedQuestions = [...questions];
    updatedQuestions[qIndex].options[oIndex] = {
      ...updatedQuestions[qIndex].options[oIndex],
      [field]: value,
    };
    setQuestions(updatedQuestions);
  };

  const addQuestion = () => {
    if (!isEditable) return;
    setQuestions((prev) => [
      ...prev,
      {
        question: "",
        type: QuestionType.SINGLE_CHOICE,
        options: [
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ],
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    if (!isEditable) return;
    if (questions.length > 1) {
      setQuestions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const addOption = (qIndex: number) => {
    if (!isEditable) return;
    const updatedQuestions = [...questions];
    updatedQuestions[qIndex].options.push({ text: "", isCorrect: false });
    setQuestions(updatedQuestions);
  };

  const removeOption = (qIndex: number, oIndex: number) => {
    if (!isEditable) return;
    const updatedQuestions = [...questions];
    if (updatedQuestions[qIndex].options.length > 2) {
      updatedQuestions[qIndex].options = updatedQuestions[
        qIndex
      ].options.filter((_, i) => i !== oIndex);
      setQuestions(updatedQuestions);
    }
  };

  const handleCorrectAnswerChange = (
    qIndex: number,
    oIndex: number,
    questionType: QuestionType
  ) => {
    if (!isEditable) return;
    const updatedQuestions = [...questions];

    if (questionType === QuestionType.SINGLE_CHOICE) {
      updatedQuestions[qIndex].options.forEach((option, index) => {
        option.isCorrect = index === oIndex;
      });
    } else {
      updatedQuestions[qIndex].options[oIndex].isCorrect =
        !updatedQuestions[qIndex].options[oIndex].isCorrect;
    }

    setQuestions(updatedQuestions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable) return;

    setSaving(true);

    try {
      const url = mode === "create" ? "/api/tests" : `/api/tests/${test!.id}`;
      const method = mode === "create" ? "POST" : "PUT";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: testData.title,
          description: testData.description,
          questions: questions.map((q) => ({
            question: q.question,
            type: q.type,
            options:
              q.type !== QuestionType.SHORT_ANSWER &&
              q.type !== QuestionType.ESSAY
                ? q.options.map((opt) => ({
                    text: opt.text,
                    isCorrect: opt.isCorrect,
                  }))
                : undefined,
          })),
        }),
      });

      if (response.ok) {
        if (mode === "create") {
          const result = await response.json();
          router.push(`/tests/${result.slug}`);
        } else {
          alert("Test updated successfully!");
        }
      }
    } catch (error) {
      console.error(
        `Error ${mode === "create" ? "creating" : "updating"} test:`,
        error
      );
      alert(`Failed to ${mode === "create" ? "create" : "update"} test`);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (
      !test ||
      !confirm(
        "Are you sure you want to publish this test? This will make it available to all users."
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/tests/${test.id}/publish`, {
        method: "POST",
      });

      if (response.ok) {
        alert("Test published successfully!");
        router.refresh();
      } else {
        const error = await response.json();
        alert(error.error || "Failed to publish test");
      }
    } catch (error) {
      console.error("Error publishing test:", error);
      alert("Failed to publish test");
    }
  };

  const handleDelete = async () => {
    if (
      !test ||
      !confirm(
        "Are you sure you want to delete this test? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/tests/${test.id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        alert("Test deleted successfully!");
        router.push("/tests");
      } else {
        const error = await response.json();
        alert(error.error || "Failed to close test");
      }
    } catch (error) {
      console.error("Error deleting test:", error);
      alert("Failed to close test");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {mode === "create" ? "Create New Test" : "Edit Test"}
              </h1>
              {mode === "edit" && test && (
                <div className="flex items-center gap-3 mt-2">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      test.status === TestStatus.PUBLISHED
                        ? "bg-green-100 text-green-800"
                        : test.status === TestStatus.DRAFT
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {test.status}
                  </span>
                  <span className="text-sm text-gray-500">
                    {test.questions.length} questions •{" "}
                    {test._count?.attempts || 0} attempts
                  </span>
                </div>
              )}
            </div>
          </div>

          {!isEditable && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-yellow-800">
                This test is published and cannot be edited. Unpublish the test
                to make changes.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Test Information
              </h2>

              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Test Title *
                </label>
                <input
                  type="text"
                  id="title"
                  required
                  value={testData.title}
                  onChange={(e) =>
                    handleTestDataChange("title", e.target.value)
                  }
                  disabled={!isEditable}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="Enter test title"
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  rows={3}
                  value={testData.description}
                  onChange={(e) =>
                    handleTestDataChange("description", e.target.value)
                  }
                  disabled={!isEditable}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="Enter test description"
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-900">
                  Questions
                </h2>
                {isEditable && (
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm"
                  >
                    Add Question
                  </button>
                )}
              </div>

              {questions.map((question, qIndex) => (
                <div
                  key={qIndex}
                  className="border border-gray-200 rounded-lg p-6"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-md font-medium text-gray-900">
                      Question {qIndex + 1}
                    </h3>
                    {isEditable && questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(qIndex)}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Question Text *
                      </label>
                      <input
                        type="text"
                        required
                        value={question.question}
                        onChange={(e) =>
                          handleQuestionChange(
                            qIndex,
                            "question",
                            e.target.value
                          )
                        }
                        disabled={!isEditable}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                        placeholder="Enter your question"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Question Type
                      </label>
                      <select
                        value={question.type}
                        onChange={(e) =>
                          handleQuestionChange(
                            qIndex,
                            "type",
                            e.target.value as QuestionType
                          )
                        }
                        disabled={!isEditable}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value={QuestionType.SINGLE_CHOICE}>
                          Single Choice
                        </option>
                        <option value={QuestionType.MULTIPLE_CHOICE}>
                          Multiple Choice
                        </option>
                        <option value={QuestionType.SHORT_ANSWER}>
                          Text Answer
                        </option>
                        <option value={QuestionType.ESSAY}>Essay</option>
                      </select>
                    </div>

                    {(question.type === QuestionType.SINGLE_CHOICE ||
                      question.type === QuestionType.MULTIPLE_CHOICE) && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="block text-sm font-medium text-gray-700">
                            Options
                          </label>
                          {isEditable && (
                            <button
                              type="button"
                              onClick={() => addOption(qIndex)}
                              className="text-blue-600 hover:text-blue-700 text-sm"
                            >
                              Add Option
                            </button>
                          )}
                        </div>

                        {question.options?.map((option, oIndex) => (
                          <div
                            key={oIndex}
                            className="flex items-center space-x-3"
                          >
                            <input
                              type={
                                question.type === QuestionType.SINGLE_CHOICE
                                  ? "radio"
                                  : "checkbox"
                              }
                              checked={option.isCorrect}
                              onChange={() =>
                                handleCorrectAnswerChange(
                                  qIndex,
                                  oIndex,
                                  question.type
                                )
                              }
                              disabled={!isEditable}
                              className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 disabled:cursor-not-allowed"
                            />
                            <input
                              type="text"
                              required
                              value={option.text}
                              onChange={(e) =>
                                handleOptionChange(
                                  qIndex,
                                  oIndex,
                                  "text",
                                  e.target.value
                                )
                              }
                              disabled={!isEditable}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                              placeholder="Enter option text"
                            />
                            {isEditable &&
                              question.options &&
                              question.options.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeOption(qIndex, oIndex)}
                                  className="text-red-600 hover:text-red-700 text-sm"
                                >
                                  Remove
                                </button>
                              )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-6 border-t border-gray-200">
              <div>
                {test && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="text-red-600 hover:text-red-700 font-medium"
                  >
                    Close Test
                  </button>
                )}
              </div>

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>

                {mode === "edit" &&
                  test &&
                  test.status === TestStatus.DRAFT && (
                    <button
                      type="button"
                      onClick={handlePublish}
                      className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors"
                    >
                      Publish Test
                    </button>
                  )}

                {isEditable && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving
                      ? "Saving..."
                      : mode === "create"
                      ? "Create Test"
                      : "Save Changes"}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
