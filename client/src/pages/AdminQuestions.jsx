import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'

function AdminQuestions() {
  const [questions, setQuestions] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  useEffect(() => {
    loadData()
  }, [selectedCategory, search])

  const loadData = async () => {
    setLoading(true)
    try {
      const params = {}
      if (selectedCategory) params.category = selectedCategory
      if (search) params.search = search

      const [questionsRes, categoriesRes] = await Promise.all([
        api.getAdminQuestions(params),
        api.getCategories()
      ])

      if (questionsRes.success) setQuestions(questionsRes.data)
      if (categoriesRes.success) setCategories(categoriesRes.data)
    } catch (error) {
      console.error('Failed to load:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this question?')) return
    try {
      const res = await api.deleteQuestion(id)
      if (res.success) {
        setQuestions(questions.filter(q => q.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete:', error)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-snowflake-dark">Manage Questions</h1>
        <Link
          to="/admin/questions/new"
          className="bg-snowflake-blue text-white px-4 py-2 rounded-lg hover:bg-blue-600"
        >
          + Add Question
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6 border">
        <div className="flex flex-wrap gap-4">
          <input
            type="text"
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-snowflake-blue"></div>
        </div>
      ) : questions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border">
          <p className="text-gray-500">No questions found</p>
          <Link to="/admin/questions/new" className="text-snowflake-blue hover:underline mt-2 inline-block">
            Create your first question
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <div key={q.id} className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div
                className="p-4 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        q.question_type === 'single' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                      }`}>
                        {q.question_type === 'single' ? 'Single' : 'Multiple'}
                      </span>
                      <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-600">{q.category}</span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        q.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                        q.difficulty === 'hard' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {q.difficulty}
                      </span>
                    </div>
                    <p className="text-gray-800">{q.question_text}</p>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${expandedId === q.id ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {expandedId === q.id && (
                <div className="px-4 pb-4 border-t bg-gray-50">
                  <div className="mt-4 space-y-2">
                    {q.options.map((opt) => (
                      <div
                        key={opt.id}
                        className={`p-3 rounded-lg ${opt.is_correct ? 'bg-green-100 border border-green-300' : 'bg-white border'}`}
                      >
                        <span className={opt.is_correct ? 'text-green-700 font-medium' : 'text-gray-700'}>
                          {opt.option_text}
                        </span>
                        {opt.is_correct === 1 && <span className="ml-2 text-green-600">✓</span>}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-800"><strong>Explanation:</strong> {q.explanation}</p>
                    </div>
                  )}
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/admin/questions/edit/${q.id}`}
                      className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(q.id); }}
                      className="px-4 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminQuestions
