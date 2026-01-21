import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'

function Practice() {
  const [categories, setCategories] = useState([])
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [showSetup, setShowSetup] = useState(true)
  const [selectedCategories, setSelectedCategories] = useState([])
  const [selectedDifficulty, setSelectedDifficulty] = useState('')
  const [questionCount, setQuestionCount] = useState(10)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [currentResult, setCurrentResult] = useState(null)
  const [stats, setStats] = useState({ correct: 0, total: 0 })
  const [tags, setTags] = useState([])
  const [questionTags, setQuestionTags] = useState({})

  // Stopwatch state
  const [elapsedTime, setElapsedTime] = useState(0)
  const [showStopwatch, setShowStopwatch] = useState(true)
  const stopwatchRef = useRef(null)

  useEffect(() => {
    loadInitialData()
    return () => {
      if (stopwatchRef.current) clearInterval(stopwatchRef.current)
    }
  }, [])

  // Stopwatch effect
  useEffect(() => {
    if (!showSetup) {
      stopwatchRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1)
      }, 1000)
    }
    return () => {
      if (stopwatchRef.current) clearInterval(stopwatchRef.current)
    }
  }, [showSetup])

  const loadInitialData = async () => {
    try {
      const [catRes, tagsRes] = await Promise.all([
        api.getCategories(),
        api.getTags()
      ])
      if (catRes.success) setCategories(catRes.data)
      if (tagsRes.success) setTags(tagsRes.data)
    } catch (error) {
      console.error('Failed to load:', error)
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

  const startPractice = async () => {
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
        setCurrentResult(null)
        setStats({ correct: 0, total: 0 })
        setQuestionTags({})
        setElapsedTime(0)
        setShowSetup(false)
      } else {
        alert('No questions available')
      }
    } catch (error) {
      console.error('Failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOptionSelect = (questionId, optionId) => {
    if (currentResult) return // Don't allow changes after checking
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

  const checkAnswer = async () => {
    const question = questions[currentIndex]
    const selected = answers[question.id] || []

    setChecking(true)
    try {
      const res = await api.checkAnswer(question.id, selected)
      if (res.success) {
        setCurrentResult(res.data)
        setStats(prev => ({
          correct: prev.correct + (res.data.isCorrect ? 1 : 0),
          total: prev.total + 1
        }))
      }
    } catch (error) {
      console.error('Failed:', error)
    } finally {
      setChecking(false)
    }
  }

  const nextQuestion = () => {
    setCurrentResult(null)
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1)
    }
  }

  const addTagToQuestion = async (tagId) => {
    const question = questions[currentIndex]
    try {
      await api.addTagToQuestion(question.id, tagId)
      setQuestionTags(prev => ({
        ...prev,
        [question.id]: [...(prev[question.id] || []), tagId]
      }))
    } catch (error) {
      console.error('Failed to add tag:', error)
    }
  }

  const removeTagFromQuestion = async (tagId) => {
    const question = questions[currentIndex]
    try {
      await api.removeTagFromQuestion(question.id, tagId)
      setQuestionTags(prev => ({
        ...prev,
        [question.id]: (prev[question.id] || []).filter(id => id !== tagId)
      }))
    } catch (error) {
      console.error('Failed:', error)
    }
  }

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const finishPractice = () => {
    if (stopwatchRef.current) clearInterval(stopwatchRef.current)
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
        <h1 className="text-2xl font-bold text-snowflake-dark mb-6">Practice Mode</h1>
        <p className="text-gray-500 mb-6">Answers are revealed immediately after each question</p>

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
                      ? 'bg-green-500 text-white'
                      : 'bg-white border text-gray-700 hover:border-green-500'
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
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Questions</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(parseInt(e.target.value))}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value={5}>5 Questions</option>
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
              <option value={20}>20 Questions</option>
              <option value={30}>30 Questions</option>
            </select>
          </div>

          <button
            onClick={startPractice}
            className="w-full bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition-colors text-lg font-semibold"
          >
            Start Practice
          </button>
        </div>
      </div>
    )
  }

  const currentQuestion = questions[currentIndex]
  const selectedOptions = answers[currentQuestion.id] || []
  const currentQuestionTags = questionTags[currentQuestion.id] || []

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress & Stats with Stopwatch */}
      <div className="flex justify-between items-center mb-4">
        <span className="text-gray-600">Question {currentIndex + 1} of {questions.length}</span>
        <div className="flex items-center gap-4">
          <span className="text-gray-600">
            Score: <span className="font-bold text-green-600">{stats.correct}</span>/{stats.total}
          </span>
          {/* Stopwatch with Hide/Show Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowStopwatch(!showStopwatch)}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              {showStopwatch ? 'Hide' : 'Show'}
            </button>
            {showStopwatch && (
              <div className="px-3 py-1 rounded-lg font-mono font-bold text-green-600 bg-green-50">
                {formatTime(elapsedTime)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Question Card */}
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
          {(currentResult ? currentResult.options : currentQuestion.options).map((opt) => {
            const optionId = opt.id
            const isSelected = selectedOptions.includes(optionId)
            const isCorrect = currentResult?.correctOptionIds?.includes(optionId)

            let className = 'w-full p-4 text-left rounded-lg border-2 transition-colors '
            if (currentResult) {
              if (isCorrect) {
                className += 'border-green-500 bg-green-50'
              } else if (isSelected && !isCorrect) {
                className += 'border-red-500 bg-red-50'
              } else {
                className += 'border-gray-200 bg-gray-50'
              }
            } else {
              className += isSelected
                ? 'border-snowflake-blue bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }

            return (
              <button
                key={optionId}
                onClick={() => handleOptionSelect(currentQuestion.id, optionId)}
                disabled={!!currentResult}
                className={className}
              >
                <div className="flex items-center justify-between">
                  <span className={currentResult && isCorrect ? 'text-green-700 font-medium' : 'text-gray-700'}>
                    {opt.option_text || opt.text}
                  </span>
                  {currentResult && isCorrect && <span className="text-green-600">✓</span>}
                  {currentResult && isSelected && !isCorrect && <span className="text-red-600">✗</span>}
                </div>
              </button>
            )
          })}
        </div>

        {/* Result & Explanation */}
        {currentResult && (
          <div className={`mt-6 p-4 rounded-lg ${currentResult.isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <p className={`font-semibold ${currentResult.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
              {currentResult.isCorrect ? 'Correct!' : 'Incorrect'}
            </p>
            {currentResult.explanation && (
              <p className="text-gray-700 mt-2"><strong>Explanation:</strong> {currentResult.explanation}</p>
            )}
          </div>
        )}

        {/* Tags */}
        {currentResult && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700 mb-2">Tag this question:</p>
            <div className="flex flex-wrap gap-2">
              {tags.map(tag => {
                const isActive = currentQuestionTags.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    onClick={() => isActive ? removeTagFromQuestion(tag.id) : addTagToQuestion(tag.id)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                    style={isActive ? { backgroundColor: tag.color } : {}}
                  >
                    {tag.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-between">
        <button
          onClick={() => { setCurrentResult(null); setCurrentIndex(i => i - 1); }}
          disabled={currentIndex === 0}
          className="px-6 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
        >
          Previous
        </button>

        {!currentResult ? (
          <button
            onClick={checkAnswer}
            disabled={checking || selectedOptions.length === 0}
            className="px-6 py-2 bg-snowflake-blue text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {checking ? 'Checking...' : 'Check Answer'}
          </button>
        ) : currentIndex === questions.length - 1 ? (
          <Link
            to="/dashboard"
            onClick={finishPractice}
            className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
          >
            Finish ({stats.correct}/{stats.total}) - {formatTime(elapsedTime)}
          </Link>
        ) : (
          <button
            onClick={nextQuestion}
            className="px-6 py-2 bg-snowflake-blue text-white rounded-lg hover:bg-blue-600"
          >
            Next Question
          </button>
        )}
      </div>
    </div>
  )
}

export default Practice
