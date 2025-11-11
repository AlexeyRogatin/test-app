import { notFound } from "next/navigation";
import { getTestBySlug } from "@/lib/testService";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TestResultsPage({ params }: PageProps) {
  const { slug } = await params;
  const test = await getTestBySlug(slug);

  if (!test) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Test Submitted Successfully!
          </h1>
          <p className="text-gray-600 mb-6">
            Thank you for completing &quot;{test.title}&quot;. Your anonymous
            responses have been recorded.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {test.questions.length}
              </div>
              <div className="text-sm text-gray-500">Questions Answered</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">Complete</div>
              <div className="text-sm text-gray-500">Status</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {test._count?.attempts || 0}
              </div>
              <div className="text-sm text-gray-500">Total Responses</div>
            </div>
          </div>

          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              Your responses are anonymous and will be used for analytics
              purposes only. The test author may review the aggregated results
              to improve the test quality.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
