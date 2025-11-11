"use client";

import { useState } from "react";

interface ApiResponse {
  status?: number;
  data?: unknown;
  error?: string;
}

interface FormData {
  email: string;
  password: string;
  testTitle: string;
  testDescription: string;
  testId: string;
  attemptId: string;
  slug: string;
}

interface Question {
  question: string;
  type: "CHOICE" | "SHORT_ANSWER" | "ESSAY";
  options?: Array<{ text: string }>;
}

interface Answer {
  questionId: string;
  selectedOptionIds?: string[];
  textAnswer?: string;
}

export default function Home() {
  const [results, setResults] = useState<Record<string, ApiResponse>>({});
  const [formData, setFormData] = useState<FormData>({
    email: "test@example.com",
    password: "password123",
    testTitle: "Programming Skills Test",
    testDescription: "Test your programming knowledge",
    testId: "",
    attemptId: "",
    slug: "",
  });

  const BASE_URL = "/api";

  const updateResult = (key: string, data: ApiResponse) => {
    setResults((prev) => ({ ...prev, [key]: data }));
  };

  const updateFormData = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // 1. Login
  const login = async () => {
    try {
      const result = await fetch(`${BASE_URL}/auth/csrf`);
      const { csrfToken } = await result.json();

      const loginResponse = await fetch(
        `${BASE_URL}/auth/callback/credentials`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            email: formData.email,
            password: formData.password,
            redirect: "false",
            csrfToken,
            callbackUrl: "/test",
          }),
          credentials: "include",
        }
      );

      if (loginResponse.ok) {
        updateResult("login", {
          status: loginResponse.status,
          data: { success: true, message: "Login successful" },
        });

        // Check session
        setTimeout(checkSession, 1000);
      } else {
        const errorData = await loginResponse.text();
        updateResult("login", {
          status: loginResponse.status,
          data: { error: "Login failed", details: errorData },
        });
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("login", { error: errorMessage });
    }
  };

  const checkSession = async () => {
    try {
      const response = await fetch(`${BASE_URL}/auth/session`, {
        credentials: "include",
      });

      const session = await response.json();
      updateResult("session", { status: response.status, data: session });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("session", { error: errorMessage });
    }
  };

  // 2. Register
  const register = async () => {
    try {
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const result = await response.json();
      updateResult("register", { status: response.status, data: result });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("register", { error: errorMessage });
    }
  };

  // 3. Create Test
  const createTest = async () => {
    const questions: Question[] = [
      {
        question: "Which programming languages do you know?",
        type: "CHOICE",
        options: [
          { text: "JavaScript" },
          { text: "Python" },
          { text: "Java" },
          { text: "C++" },
        ],
      },
      {
        question: "What is your experience level?",
        type: "SHORT_ANSWER",
      },
      {
        question: "Describe your most challenging programming project:",
        type: "ESSAY",
      },
    ];

    try {
      const response = await fetch(`${BASE_URL}/tests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.testTitle,
          description: formData.testDescription,
          questions,
        }),
        credentials: "include",
      });

      const result = await response.json();
      updateResult("createTest", { status: response.status, data: result });

      if (
        result &&
        typeof result === "object" &&
        "id" in result &&
        "slug" in result
      ) {
        const testResult = result as { id: string; slug: string };
        updateFormData("testId", testResult.id);
        updateFormData("slug", testResult.slug);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("createTest", { error: errorMessage });
    }
  };

  // 4. Get My Tests
  const getMyTests = async () => {
    try {
      const response = await fetch(`${BASE_URL}/tests`, {
        credentials: "include",
      });

      const result = await response.json();
      updateResult("getTests", { status: response.status, data: result });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("getTests", { error: errorMessage });
    }
  };

  // 5. Get Test by Slug
  const getTestBySlug = async () => {
    try {
      const response = await fetch(`${BASE_URL}/tests/slug/${formData.slug}`);
      const result = await response.json();
      updateResult("getTestBySlug", { status: response.status, data: result });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("getTestBySlug", { error: errorMessage });
    }
  };

  // 6. Create Attempt
  const createAttempt = async () => {
    try {
      const response = await fetch(`${BASE_URL}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId: formData.testId }),
        credentials: "include",
      });

      const result = await response.json();
      updateResult("createAttempt", { status: response.status, data: result });

      if (result && typeof result === "object" && "attempt" in result) {
        const attemptResult = result as { attempt: { id: string } };
        updateFormData("attemptId", attemptResult.attempt.id);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("createAttempt", { error: errorMessage });
    }
  };

  // 7. Submit Answers
  const submitAnswers = async () => {
    const answers: Answer[] = [
      {
        questionId: "QUESTION_1_ID",
        selectedOptionIds: ["OPTION_1_ID", "OPTION_2_ID"],
      },
      {
        questionId: "QUESTION_2_ID",
        textAnswer: "Intermediate level with 3 years experience",
      },
      {
        questionId: "QUESTION_3_ID",
        textAnswer:
          "My most challenging project was building a real-time chat application with WebSockets",
      },
    ];

    try {
      const response = await fetch(
        `${BASE_URL}/attempts/${formData.attemptId}/answers`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers }),
          credentials: "include",
        }
      );

      const result = await response.json();
      updateResult("submitAnswers", { status: response.status, data: result });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("submitAnswers", { error: errorMessage });
    }
  };

  // 8. Get Test Results
  const getTestResults = async () => {
    try {
      const response = await fetch(
        `${BASE_URL}/tests/${formData.testId}/results`,
        {
          credentials: "include",
        }
      );

      const result = await response.json();
      updateResult("getResults", { status: response.status, data: result });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("getResults", { error: errorMessage });
    }
  };

  // 9. Get User Profile
  const getUserProfile = async () => {
    try {
      const response = await fetch(`${BASE_URL}/user/profile`, {
        credentials: "include",
      });

      const result = await response.json();
      updateResult("getProfile", { status: response.status, data: result });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      updateResult("getProfile", { error: errorMessage });
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-black dark:text-white">
          Testing System API Dashboard
        </h1>

        {/* Authentication Section */}
        <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 mb-6 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">
            Authentication
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <input
              className="px-3 py-2 border border-gray-300 rounded dark:bg-zinc-800 dark:text-white"
              value={formData.email}
              onChange={(e) => updateFormData("email", e.target.value)}
              placeholder="Email"
            />
            <input
              type="password"
              className="px-3 py-2 border border-gray-300 rounded dark:bg-zinc-800 dark:text-white"
              value={formData.password}
              onChange={(e) => updateFormData("password", e.target.value)}
              placeholder="Password"
            />
          </div>
          <div className="flex gap-2">
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              onClick={register}
            >
              Register
            </button>
            <button
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              onClick={login}
            >
              Login
            </button>
          </div>
          {results.login && (
            <pre className="mt-4 p-3 bg-gray-100 dark:bg-zinc-800 rounded text-sm overflow-auto">
              {JSON.stringify(results.login, null, 2)}
            </pre>
          )}
        </div>

        {/* Test Management Section */}
        <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 mb-6 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">
            Test Management
          </h2>
          <div className="grid grid-cols-1 gap-4 mb-4">
            <input
              className="px-3 py-2 border border-gray-300 rounded dark:bg-zinc-800 dark:text-white"
              value={formData.testTitle}
              onChange={(e) => updateFormData("testTitle", e.target.value)}
              placeholder="Test Title"
            />
            <input
              className="px-3 py-2 border border-gray-300 rounded dark:bg-zinc-800 dark:text-white"
              value={formData.testDescription}
              onChange={(e) =>
                updateFormData("testDescription", e.target.value)
              }
              placeholder="Test Description"
            />
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              onClick={createTest}
            >
              Create Test
            </button>
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              onClick={getMyTests}
            >
              Get My Tests
            </button>
          </div>
          {results.createTest && (
            <pre className="mt-4 p-3 bg-gray-100 dark:bg-zinc-800 rounded text-sm overflow-auto">
              {JSON.stringify(results.createTest, null, 2)}
            </pre>
          )}
        </div>

        {/* Attempts Section */}
        <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 mb-6 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">
            Attempts & Answers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <input
              className="px-3 py-2 border border-gray-300 rounded dark:bg-zinc-800 dark:text-white"
              value={formData.testId}
              onChange={(e) => updateFormData("testId", e.target.value)}
              placeholder="Test ID"
            />
            <input
              className="px-3 py-2 border border-gray-300 rounded dark:bg-zinc-800 dark:text-white"
              value={formData.attemptId}
              onChange={(e) => updateFormData("attemptId", e.target.value)}
              placeholder="Attempt ID"
            />
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
              onClick={createAttempt}
            >
              Create Attempt
            </button>
            <button
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
              onClick={submitAnswers}
            >
              Submit Answers
            </button>
          </div>
        </div>

        {/* Results & Profile Section */}
        <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 shadow-sm">
          <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">
            Results & Profile
          </h2>
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
              onClick={getTestResults}
            >
              Get Test Results
            </button>
            <button
              className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700"
              onClick={getUserProfile}
            >
              Get Profile
            </button>
            <button
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              onClick={getTestBySlug}
            >
              Get Test by Slug
            </button>
          </div>
          {(results.getResults ||
            results.getProfile ||
            results.getTestBySlug) && (
            <pre className="mt-4 p-3 bg-gray-100 dark:bg-zinc-800 rounded text-sm overflow-auto">
              {JSON.stringify(
                results.getResults ||
                  results.getProfile ||
                  results.getTestBySlug,
                null,
                2
              )}
            </pre>
          )}
        </div>

        {/* Current IDs Display */}
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900 rounded-lg">
          <h3 className="font-semibold mb-2">
            Current IDs (copy these for testing):
          </h3>
          <p>
            <strong>Test ID:</strong> {formData.testId || "None"}
          </p>
          <p>
            <strong>Attempt ID:</strong> {formData.attemptId || "None"}
          </p>
          <p>
            <strong>Slug:</strong> {formData.slug || "None"}
          </p>
        </div>
      </div>
    </div>
  );
}
