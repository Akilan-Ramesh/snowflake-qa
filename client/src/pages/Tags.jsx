import { useState, useEffect } from 'react'
import { api } from '../services/api'

const COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6',
  '#EC4899', '#6B7280', '#14B8A6', '#F97316', '#6366F1'
]

function Tags() {
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTag, setEditingTag] = useState(null)
  const [formData, setFormData] = useState({ name: '', color: '#6B7280' })
  const [error, setError] = useState('')

  useEffect(() => {
    loadTags()
  }, [])

  const loadTags = async () => {
    try {
      const res = await api.getTags()
      if (res.success) setTags(res.data)
    } catch (error) {
      console.error('Failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.name.trim()) {
      setError('Tag name is required')
      return
    }

    try {
      const res = editingTag
        ? await api.updateTag(editingTag.id, formData.name, formData.color)
        : await api.createTag(formData.name, formData.color)

      if (res.success) {
        loadTags()
        setShowForm(false)
        setEditingTag(null)
        setFormData({ name: '', color: '#6B7280' })
      } else {
        setError(res.error || 'Failed to save tag')
      }
    } catch (error) {
      setError('An error occurred')
    }
  }

  const handleEdit = (tag) => {
    setEditingTag(tag)
    setFormData({ name: tag.name, color: tag.color })
    setShowForm(true)
    setError('')
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this tag? It will be removed from all questions.')) return

    try {
      const res = await api.deleteTag(id)
      if (res.success) {
        setTags(tags.filter(t => t.id !== id))
      }
    } catch (error) {
      console.error('Failed:', error)
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingTag(null)
    setFormData({ name: '', color: '#6B7280' })
    setError('')
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-snowflake-blue"></div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-snowflake-dark">My Tags</h1>
          <p className="text-gray-500 mt-1">Organize questions with custom tags</p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-snowflake-blue text-white px-4 py-2 rounded-lg hover:bg-blue-600"
          >
            + New Tag
          </button>
        )}
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">
            {editingTag ? 'Edit Tag' : 'Create New Tag'}
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Tag Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue"
                placeholder="e.g., Needs Review, Memorized"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.color === color ? 'border-gray-800 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="px-4 py-2 rounded-full text-white text-sm"
                style={{ backgroundColor: formData.color }}
              >
                {formData.name || 'Preview'}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                className="flex-1 bg-snowflake-blue text-white py-2 rounded-lg hover:bg-blue-600"
              >
                {editingTag ? 'Update Tag' : 'Create Tag'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2 border rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tags List */}
      {tags.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
          <p className="text-gray-500 mb-4">No tags yet</p>
          <button
            onClick={() => setShowForm(true)}
            className="text-snowflake-blue hover:underline"
          >
            Create your first tag
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border divide-y">
          {tags.map(tag => (
            <div key={tag.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: tag.color }}
                />
                <span className="font-medium text-gray-800">{tag.name}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(tag)}
                  className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(tag.id)}
                  className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Info */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-sm text-blue-800">
          <strong>Tip:</strong> Use tags to organize questions during practice.
          For example, tag questions as "Completed" when you've mastered them,
          or "Needs Review" for ones you want to revisit.
        </p>
      </div>
    </div>
  )
}

export default Tags
