import { useLocation, Link } from 'react-router-dom'

function QuizResults() {
  const location = useLocation()
  const { results } = location.state || {}

  if (!results) {
    return (
      <div className="max-w-xl mx-auto text-center py-12">
        <p className="text-gray-500 mb-4">No quiz results found</p>
        <Link to="/quiz" className="text-snowflake-blue hover:underline">Start a new quiz</Link>
      </div>
    )
  }

  const { score, correct, total, results: questionResults } = results

  const getScoreColor = () => {
    if (score >= 80) return 'text-green-500'
    if (score >= 60) return 'text-yellow-500'
    return 'text-red-500'
  }

  const getScoreMessage = () => {
    if (score >= 90) return 'Excellent! You have mastered this material!'
    if (score >= 80) return 'Great job! Keep up the good work!'
    if (score >= 70) return 'Good effort! Review the missed questions.'
    if (score >= 60) return 'Not bad, but there is room for improvement.'
    return 'Keep studying! Review the explanations below.'
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Score */}
      <div className="bg-white rounded-xl shadow-sm border p-8 text-center mb-8">
        <h1 className="text-2xl font-bold text-snowflake-dark mb-4">Quiz Complete!</h1>
        <div className={`text-6xl font-bold ${getScoreColor()} mb-2`}>{score}%</div>
        <p className="text-gray-500 text-lg mb-4">{correct} out of {total} correct</p>
        <p className="text-gray-600 mb-6">{getScoreMessage()}</p>
        <div className="flex justify-center gap-4">
          <Link to="/quiz" className="px-6 py-3 bg-snowflake-blue text-white rounded-lg hover:bg-blue-600">
            Take Another Quiz
          </Link>
          <Link to="/dashboard" className="px-6 py-3 border rounded-lg hover:bg-gray-50">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Detailed Results */}
      <h2 className="text-xl font-semibold text-snowflake-dark mb-4">Question Review</h2>
      <div className="space-y-4">
        {questionResults.map((result, index) => (
          <div
            key={result.questionId}
            className={`bg-white rounded-xl shadow-sm border overflow-hidden ${
              result.isCorrect ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-red-500'
            }`}
          >
            <div className="p-4">
              <div className="flex items-start gap-3">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  result.isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                }`}>
                  {result.isCorrect ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <div className="flex-1">
                  <span className="text-sm text-gray-500">Question {index + 1}</span>
                  <p className="text-gray-800 font-medium">{result.questionText}</p>
                </div>
              </div>

              <div className="mt-4 ml-11 space-y-2">
                {result.options.map((opt) => {
                  const isSelected = result.selectedOptionIds.includes(opt.id)
                  const isCorrectOption = result.correctOptionIds.includes(opt.id)

                  let className = 'p-3 rounded-lg '
                  if (isCorrectOption) className += 'bg-green-100 border border-green-300'
                  else if (isSelected) className += 'bg-red-100 border border-red-300'
                  else className += 'bg-gray-50 border border-gray-200'

                  return (
                    <div key={opt.id} className={className}>
                      <div className="flex items-center justify-between">
                        <span className={isCorrectOption ? 'text-green-700' : isSelected ? 'text-red-700' : 'text-gray-600'}>
                          {opt.option_text}
                        </span>
                        <div className="flex gap-2">
                          {isSelected && <span className="text-xs px-2 py-1 rounded bg-gray-200">Your answer</span>}
                          {isCorrectOption && <span className="text-xs px-2 py-1 rounded bg-green-200 text-green-700">Correct</span>}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {result.explanation && (
                <div className="mt-4 ml-11 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800"><strong>Explanation:</strong> {result.explanation}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default QuizResults
