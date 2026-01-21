import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

function UserDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [history, setHistory] = useState([])
  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [statsRes, historyRes, catRes, tagsRes] = await Promise.all([
        api.getQuizStats(),
        api.getQuizHistory(),
        api.getCategories(),
        api.getTags()
      ])
      if (statsRes.success) setStats(statsRes.data)
      if (historyRes.success) setHistory(historyRes.data)
      if (catRes.success) setCategories(catRes.data)
      if (tagsRes.success) setTags(tagsRes.data)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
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
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-snowflake-dark mb-2">Welcome, {user?.username}!</h1>
      <p className="text-gray-500 mb-8">Track your progress and continue learning</p>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <div className="text-4xl font-bold text-snowflake-blue">{stats?.totalAttempts || 0}</div>
          <div className="text-gray-500 mt-1">Quizzes Taken</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <div className="text-4xl font-bold text-green-500">{stats?.averageScore || 0}%</div>
          <div className="text-gray-500 mt-1">Average Score</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <div className="text-4xl font-bold text-purple-500">{stats?.bestScore || 0}%</div>
          <div className="text-gray-500 mt-1">Best Score</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Link
          to="/practice"
          className="bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl p-6 hover:shadow-lg transition-shadow"
        >
          <h2 className="text-xl font-semibold mb-2">Practice Mode</h2>
          <p className="text-green-100">Learn with immediate feedback after each question</p>
        </Link>

        <Link
          to="/quiz"
          className="bg-gradient-to-r from-snowflake-blue to-blue-600 text-white rounded-xl p-6 hover:shadow-lg transition-shadow"
        >
          <h2 className="text-xl font-semibold mb-2">Quiz Mode</h2>
          <p className="text-blue-100">Test yourself - answers revealed at the end</p>
        </Link>
      </div>

      {/* My Tags */}
      <div className="bg-white rounded-xl shadow-sm p-6 border mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-snowflake-dark">My Tags</h2>
          <Link to="/tags" className="text-snowflake-blue hover:underline text-sm">
            Manage Tags
          </Link>
        </div>
        {tags.length === 0 ? (
          <p className="text-gray-500">
            No tags yet. <Link to="/tags" className="text-snowflake-blue hover:underline">Create tags</Link> to organize your learning.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <span
                key={tag.id}
                className="px-3 py-1.5 rounded-full text-white text-sm"
                style={{ backgroundColor: tag.color }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Categories */}
      <div className="bg-white rounded-xl shadow-sm p-6 border mb-8">
        <h2 className="text-xl font-semibold text-snowflake-dark mb-4">Practice by Category</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Link
              key={cat}
              to={`/practice?category=${encodeURIComponent(cat)}`}
              className="px-4 py-2 bg-gray-100 rounded-full text-gray-700 hover:bg-snowflake-blue hover:text-white transition-colors"
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Attempts */}
      <div className="bg-white rounded-xl shadow-sm p-6 border">
        <h2 className="text-xl font-semibold text-snowflake-dark mb-4">Recent Quiz Attempts</h2>

        {history.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            No quiz attempts yet. <Link to="/quiz" className="text-snowflake-blue hover:underline">Start your first quiz!</Link>
          </p>
        ) : (
          <div className="space-y-3">
            {history.slice(0, 5).map((attempt) => (
              <div key={attempt.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-700">
                    {attempt.total_questions} Questions
                  </div>
                  <div className="text-sm text-gray-500">
                    {new Date(attempt.completed_at).toLocaleDateString()} at{' '}
                    {new Date(attempt.completed_at).toLocaleTimeString()}
                  </div>
                </div>
                <div className={`text-2xl font-bold ${
                  attempt.score >= 80 ? 'text-green-500' :
                  attempt.score >= 60 ? 'text-yellow-500' : 'text-red-500'
                }`}>
                  {attempt.score}%
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default UserDashboard
