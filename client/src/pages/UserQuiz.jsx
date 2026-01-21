import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../services/api'

function UserQuiz() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [showSetup, setShowSetup] = useState(true)
  const [selectedCategories, setSelectedCategories] = useState(
    searchParams.get('category') ? [searchParams.get('category')] : []
  )
  const [selectedDifficulty, setSelectedDifficulty] = useState('')
  const [questionCount, setQuestionCount] = useState(10)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Timer state
  const [timerMinutes, setTimerMinutes] = useState(10)
  const [timeLeft, setTimeLeft] = useState(0)
  const [showTimer, setShowTimer] = useState(true)
  const timerRef = useRef(null)

  useEffect(() => {
    loadCategories()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // Countdown timer effect
  useEffect(() => {
    if (!showSetup && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            // Auto-submit when time runs out
            handleTimeUp()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [showSetup])

  const handleTimeUp = () => {
    alert('Time is up! Submitting your quiz...')
    submitQuiz()
  }

  const loadCategories = async () => {
    try {
      const res = await api.getCategories()
      if (res.success) setCategories(res.data)
    } catch (error) {
      console.error('Failed to load categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleCategory = (cat) => {
    setSelectedCategories(prev =>
      prev.includes(cat)
        ? prev.filter(c => c !== cat)
        : [...prev, cat]
    )
  }

  const selectAllCategories = () => {
    setSelectedCategories(categories)
  }

  const clearCategories = () => {
    setSelectedCategories([])
  }

  const startQuiz = async () => {
    setLoading(true)
    try {
      const params = { limit: questionCount }
      if (selectedCategories.length > 0) {
        params.categories = selectedCategories.join(',')
      }
      if (selectedDifficulty) params.difficulty = selectedDifficulty

      const res = await api.getQuizQuestions(params)
      if (res.success && res.data.length > 0) {
        setQuestions(res.data)
        setAnswers({})
        setCurrentIndex(0)
        setTimeLeft(timerMinutes * 60)
        setShowSetup(false)
      } else {
        alert('No questions available for the selected criteria')
      }
    } catch (error) {
      console.error('Failed to start quiz:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOptionSelect = (questionId, optionId) => {
    const question = questions.find(q => q.id === questionId)
    const current = answers[questionId] || []

    if (question.question_type === 'single') {
      setAnswers({ ...answers, [questionId]: [optionId] })
    } else {
      if (current.includes(optionId)) {
        setAnswers({ ...answers, [questionId]: current.filter(id => id !== optionId) })
      } else {
        setAnswers({ ...answers, [questionId]: [...current, optionId] })
      }
    }
  }

  const submitQuiz = async () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setSubmitting(true)
    const answerData = questions.map(q => ({
      questionId: q.id,
      selectedOptionIds: answers[q.id] || []
    }))

    try {
      const res = await api.submitQuiz(answerData)
      if (res.success) {
        navigate('/quiz/results', { state: { results: res.data, questions } })
      }
    } catch (error) {
      console.error('Failed to submit quiz:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getTimerColor = () => {
    if (timeLeft <= 60) return 'text-red-600 bg-red-50'
    if (timeLeft <= 180) return 'text-orange-600 bg-orange-50'
    return 'text-snowflake-blue bg-blue-50'
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-snowflake-blue"></div>
      </div>
    )
  }

  if (showSetup) {
    return (
      <div className="max-w-xl mx-auto">
        <h1 className="text-2xl font-bold text-snowflake-dark mb-6">Quiz Mode</h1>
        <p className="text-gray-500 mb-6">Answers are revealed at the end of the quiz</p>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          {/* Multiple Category Selection */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Categories</label>
              <div className="flex gap-2">
                <button
                  onClick={selectAllCategories}
                  className="text-xs text-snowflake-blue hover:underline"
                >
                  Select All
                </button>
                <button
                  onClick={clearCategories}
                  className="text-xs text-gray-500 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-gray-50 max-h-48 overflow-y-auto">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                    selectedCategories.includes(cat)
                      ? 'bg-snowflake-blue text-white'
                      : 'bg-white border text-gray-700 hover:border-snowflake-blue'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {selectedCategories.length === 0
                ? 'All categories selected'
                : `${selectedCategories.length} categor${selectedCategories.length === 1 ? 'y' : 'ies'} selected`}
            </p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Number of Questions</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(parseInt(e.target.value))}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            >
              <option value={5}>5 Questions</option>
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
              <option value={20}>20 Questions</option>
              <option value={30}>30 Questions</option>
            </select>
          </div>

          {/* Timer Setting */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Time Limit</label>
            <select
              value={timerMinutes}
              onChange={(e) => setTimerMinutes(parseInt(e.target.value))}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            >
              <option value={5}>5 Minutes</option>
              <option value={10}>10 Minutes</option>
              <option value={15}>15 Minutes</option>
              <option value={20}>20 Minutes</option>
              <option value={30}>30 Minutes</option>
              <option value={45}>45 Minutes</option>
              <option value={60}>60 Minutes</option>
            </select>
          </div>

          <button
            onClick={startQuiz}
            className="w-full bg-snowflake-blue text-white py-3 rounded-lg hover:bg-blue-600 transition-colors text-lg font-semibold"
          >
            Start Quiz
          </button>
        </div>
      </div>
    )
  }

  const currentQuestion = questions[currentIndex]
  const selectedOptions = answers[currentQuestion.id] || []
  const progress = ((currentIndex + 1) / questions.length) * 100

  return (
    <div className="max-w-2xl mx-auto">
      {/* Timer and Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">
            Question {currentIndex + 1} of {questions.length}
          </span>

          {/* Countdown Timer with Hide/Show Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTimer(!showTimer)}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              {showTimer ? 'Hide Timer' : 'Show Timer'}
            </button>
            {showTimer && (
              <div className={`px-4 py-1.5 rounded-lg font-mono font-bold ${getTimerColor()}`}>
                {formatTime(timeLeft)}
              </div>
            )}
          </div>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-snowflake-blue h-2 rounded-full transition-all" style={{ width: `${progress}%` }}></div>
        </div>
      </div>

      {/* Question */}
      <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className={`px-2 py-1 text-xs rounded-full ${
            currentQuestion.question_type === 'single' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
          }`}>
            {currentQuestion.question_type === 'single' ? 'Single Choice' : 'Multiple Choice'}
          </span>
          <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-600">{currentQuestion.category}</span>
          <span className={`px-2 py-1 text-xs rounded-full ${
            currentQuestion.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
            currentQuestion.difficulty === 'hard' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
          }`}>
            {currentQuestion.difficulty}
          </span>
        </div>

        <h2 className="text-xl text-gray-800 mb-6">{currentQuestion.question_text}</h2>

        <div className="space-y-3">
          {currentQuestion.options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => handleOptionSelect(currentQuestion.id, opt.id)}
              className={`w-full p-4 text-left rounded-lg border-2 transition-colors ${
                selectedOptions.includes(opt.id)
                  ? 'border-snowflake-blue bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center">
                <div className={`w-5 h-5 mr-3 rounded-${currentQuestion.question_type === 'single' ? 'full' : 'md'} border-2 flex items-center justify-center ${
                  selectedOptions.includes(opt.id) ? 'border-snowflake-blue bg-snowflake-blue' : 'border-gray-300'
                }`}>
                  {selectedOptions.includes(opt.id) && (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <span className="text-gray-700">{opt.option_text}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setCurrentIndex(i => i - 1)}
          disabled={currentIndex === 0}
          className="px-6 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
        >
          Previous
        </button>

        {currentIndex === questions.length - 1 ? (
          <button
            onClick={submitQuiz}
            disabled={submitting}
            className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        ) : (
          <button
            onClick={() => setCurrentIndex(i => i + 1)}
            className="px-6 py-2 bg-snowflake-blue text-white rounded-lg hover:bg-blue-600"
          >
            Next
          </button>
        )}
      </div>

      {/* Question dots */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600 mb-2">Jump to:</p>
        <div className="flex flex-wrap gap-2">
          {questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentIndex(i)}
              className={`w-8 h-8 rounded-full text-sm font-medium ${
                i === currentIndex ? 'bg-snowflake-blue text-white' :
                answers[q.id]?.length ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default UserQuiz
