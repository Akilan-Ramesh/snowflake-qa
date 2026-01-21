import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'

function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [categoryStats, setCategoryStats] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCategories, setShowCategories] = useState(false)
  const [deletingCategory, setDeletingCategory] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [statsRes, catStatsRes] = await Promise.all([
        api.getAdminStats(),
        api.getCategoryStats()
      ])
      if (statsRes.success) setStats(statsRes.data)
      if (catStatsRes.success) setCategoryStats(catStatsRes.data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteCategory = async (categoryName) => {
    const category = categoryStats.find(c => c.name === categoryName)
    if (!confirm(`Are you sure you want to delete the category "${categoryName}" and all ${category?.question_count || 0} questions in it? This action cannot be undone.`)) {
      return
    }

    setDeletingCategory(categoryName)
    try {
      const res = await api.deleteCategory(categoryName)
      if (res.success) {
        setCategoryStats(prev => prev.filter(c => c.name !== categoryName))
        setStats(prev => ({
          ...prev,
          totalQuestions: prev.totalQuestions - (category?.question_count || 0),
          categories: prev.categories - 1
        }))
        alert(res.message)
      } else {
        alert(res.error || 'Failed to delete category')
      }
    } catch (error) {
      console.error('Failed to delete category:', error)
      alert('Failed to delete category')
    } finally {
      setDeletingCategory(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-snowflake-blue"></div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-snowflake-dark">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">Manage questions and monitor user activity</p>
        </div>
        <Link
          to="/admin/questions/new"
          className="bg-snowflake-blue text-white px-4 py-2 rounded-lg hover:bg-blue-600"
        >
          + Add Question
        </Link>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <div className="text-4xl font-bold text-snowflake-blue">{stats?.totalQuestions || 0}</div>
          <div className="text-gray-500 mt-1">Total Questions</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <div className="text-4xl font-bold text-green-500">{stats?.totalUsers || 0}</div>
          <div className="text-gray-500 mt-1">Registered Users</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <div className="text-4xl font-bold text-purple-500">{stats?.totalAttempts || 0}</div>
          <div className="text-gray-500 mt-1">Quiz Attempts</div>
        </div>
        <button
          onClick={() => setShowCategories(!showCategories)}
          className="bg-white rounded-xl shadow-sm p-6 border text-left hover:border-orange-300 transition-colors"
        >
          <div className="text-4xl font-bold text-orange-500">{stats?.categories || 0}</div>
          <div className="text-gray-500 mt-1">Categories {showCategories ? '▲' : '▼'}</div>
        </button>
      </div>

      {/* Category Management */}
      {showCategories && (
        <div className="bg-white rounded-xl shadow-sm p-6 border mb-8">
          <h2 className="text-xl font-semibold text-snowflake-dark mb-4">Category Management</h2>
          <p className="text-gray-500 text-sm mb-4">Click on a category to delete it along with all its questions.</p>

          {categoryStats.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No categories found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left border-b">
                    <th className="pb-3 font-medium text-gray-600">Category Name</th>
                    <th className="pb-3 font-medium text-gray-600 text-center">Total</th>
                    <th className="pb-3 font-medium text-gray-600 text-center">Easy</th>
                    <th className="pb-3 font-medium text-gray-600 text-center">Medium</th>
                    <th className="pb-3 font-medium text-gray-600 text-center">Hard</th>
                    <th className="pb-3 font-medium text-gray-600 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryStats.map((cat) => (
                    <tr key={cat.name} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-3 font-medium">{cat.name}</td>
                      <td className="py-3 text-center">{cat.question_count || 0}</td>
                      <td className="py-3 text-center">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                          {cat.easy_count || 0}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs">
                          {cat.medium_count || 0}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs">
                          {cat.hard_count || 0}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => handleDeleteCategory(cat.name)}
                          disabled={deletingCategory === cat.name}
                          className="px-3 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 disabled:opacity-50 text-sm"
                        >
                          {deletingCategory === cat.name ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Link
          to="/admin/questions"
          className="bg-white border-2 border-snowflake-blue rounded-xl p-6 hover:bg-blue-50 transition-colors"
        >
          <h2 className="text-xl font-semibold text-snowflake-dark mb-2">Manage Questions</h2>
          <p className="text-gray-500">View, edit, and delete questions in your database</p>
        </Link>

        <Link
          to="/admin/questions/new"
          className="bg-gradient-to-r from-snowflake-blue to-blue-600 text-white rounded-xl p-6 hover:shadow-lg transition-shadow"
        >
          <h2 className="text-xl font-semibold mb-2">Create New Question</h2>
          <p className="text-blue-100">Add a new question to the question bank</p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm p-6 border">
        <h2 className="text-xl font-semibold text-snowflake-dark mb-4">Recent Quiz Attempts</h2>

        {!stats?.recentAttempts || stats.recentAttempts.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No quiz attempts yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left border-b">
                  <th className="pb-3 font-medium text-gray-600">User</th>
                  <th className="pb-3 font-medium text-gray-600">Score</th>
                  <th className="pb-3 font-medium text-gray-600">Questions</th>
                  <th className="pb-3 font-medium text-gray-600">Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentAttempts.map((attempt) => (
                  <tr key={attempt.id} className="border-b last:border-0">
                    <td className="py-3">{attempt.username}</td>
                    <td className="py-3">
                      <span className={`font-semibold ${
                        attempt.score >= 80 ? 'text-green-500' :
                        attempt.score >= 60 ? 'text-yellow-500' : 'text-red-500'
                      }`}>
                        {attempt.score}%
                      </span>
                    </td>
                    <td className="py-3">{attempt.total_questions}</td>
                    <td className="py-3 text-gray-500">
                      {new Date(attempt.completed_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
