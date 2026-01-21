import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../services/api'

function QuestionForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    questionText: '',
    questionType: 'single',
    category: '',
    newCategory: '',
    explanation: '',
    difficulty: 'medium',
    options: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ]
  })

  useEffect(() => {
    loadCategories()
    if (isEdit) loadQuestion()
  }, [id])

  const loadCategories = async () => {
    try {
      const res = await api.getCategories()
      if (res.success) setCategories(res.data)
    } catch (error) {
      console.error('Failed to load categories:', error)
    }
  }

  const loadQuestion = async () => {
    try {
      const res = await api.getAdminQuestions()
      if (res.success) {
        const q = res.data.find(question => question.id === parseInt(id))
        if (q) {
          setForm({
            questionText: q.question_text,
            questionType: q.question_type,
            category: q.category,
            newCategory: '',
            explanation: q.explanation || '',
            difficulty: q.difficulty || 'medium',
            options: q.options.map(o => ({ text: o.option_text, isCorrect: o.is_correct === 1 }))
          })
        }
      }
    } catch (error) {
      console.error('Failed to load question:', error)
    }
  }

  const addOption = () => {
    if (form.options.length >= 6) return
    setForm({ ...form, options: [...form.options, { text: '', isCorrect: false }] })
  }

  const removeOption = (index) => {
    if (form.options.length <= 2) return
    setForm({ ...form, options: form.options.filter((_, i) => i !== index) })
  }

  const updateOption = (index, field, value) => {
    const options = [...form.options]
    options[index] = { ...options[index], [field]: value }

    if (field === 'isCorrect' && value && form.questionType === 'single') {
      options.forEach((opt, i) => { if (i !== index) opt.isCorrect = false })
    }

    setForm({ ...form, options })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = {
        questionText: form.questionText,
        questionType: form.questionType,
        category: form.newCategory || form.category,
        explanation: form.explanation,
        difficulty: form.difficulty,
        options: form.options.filter(o => o.text.trim())
      }

      if (!data.questionText || data.questionText.length < 10) {
        throw new Error('Question must be at least 10 characters')
      }
      if (!data.options.some(o => o.isCorrect)) {
        throw new Error('At least one answer must be marked as correct')
      }
      if (!data.category) {
        throw new Error('Please select or enter a category')
      }

      const res = isEdit
        ? await api.updateQuestion(id, data)
        : await api.createQuestion(data)

      if (res.success) {
        navigate('/admin/questions')
      } else {
        throw new Error(res.error || 'Failed to save question')
      }
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-snowflake-dark mb-6">
        {isEdit ? 'Edit Question' : 'Add New Question'}
      </h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-6">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Question Text</label>
          <textarea
            value={form.questionText}
            onChange={(e) => setForm({ ...form, questionText: e.target.value })}
            className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            rows={3}
            placeholder="Enter your question..."
            required
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Question Type</label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                value="single"
                checked={form.questionType === 'single'}
                onChange={(e) => setForm({ ...form, questionType: e.target.value })}
                className="mr-2"
              />
              Single Choice
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="multiple"
                checked={form.questionType === 'multiple'}
                onChange={(e) => setForm({ ...form, questionType: e.target.value })}
                className="mr-2"
              />
              Multiple Choice
            </label>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
          <div className="flex gap-2">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value, newCategory: '' })}
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            >
              <option value="">Select a category...</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <span className="py-2 text-gray-400">or</span>
            <input
              type="text"
              value={form.newCategory}
              onChange={(e) => setForm({ ...form, newCategory: e.target.value, category: '' })}
              placeholder="New category"
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            />
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
          <select
            value={form.difficulty}
            onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Answer Options</label>
          <div className="space-y-3">
            {form.options.map((opt, index) => (
              <div key={index} className="flex items-center gap-3">
                <input
                  type={form.questionType === 'single' ? 'radio' : 'checkbox'}
                  checked={opt.isCorrect}
                  onChange={(e) => updateOption(index, 'isCorrect', e.target.checked)}
                  className="w-5 h-5"
                  name="correctAnswer"
                />
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => updateOption(index, 'text', e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
                />
                {form.options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
          {form.options.length < 6 && (
            <button type="button" onClick={addOption} className="mt-3 text-snowflake-blue hover:underline text-sm">
              + Add another option
            </button>
          )}
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Explanation (Optional)</label>
          <textarea
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
            rows={2}
            placeholder="Explain why this answer is correct..."
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-snowflake-blue text-white py-3 rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Saving...' : isEdit ? 'Update Question' : 'Create Question'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/questions')}
            className="px-6 py-3 border rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default QuestionForm
