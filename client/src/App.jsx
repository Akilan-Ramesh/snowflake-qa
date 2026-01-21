import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import UserDashboard from './pages/UserDashboard'
import UserQuiz from './pages/UserQuiz'
import Practice from './pages/Practice'
import QuizResults from './pages/QuizResults'
import Tags from './pages/Tags'
import AdminDashboard from './pages/AdminDashboard'
import AdminQuestions from './pages/AdminQuestions'
import QuestionForm from './pages/QuestionForm'

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-snowflake-blue"></div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" />
  }

  return children
}

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-snowflake-blue"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {user && <Navbar />}
      <main className={user ? "container mx-auto px-4 py-8" : ""}>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Protected user routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute><UserDashboard /></ProtectedRoute>
          } />
          <Route path="/quiz" element={
            <ProtectedRoute><UserQuiz /></ProtectedRoute>
          } />
          <Route path="/practice" element={
            <ProtectedRoute><Practice /></ProtectedRoute>
          } />
          <Route path="/quiz/results" element={
            <ProtectedRoute><QuizResults /></ProtectedRoute>
          } />
          <Route path="/tags" element={
            <ProtectedRoute><Tags /></ProtectedRoute>
          } />

          {/* Protected admin routes */}
          <Route path="/admin" element={
            <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/admin/questions" element={
            <ProtectedRoute adminOnly><AdminQuestions /></ProtectedRoute>
          } />
          <Route path="/admin/questions/new" element={
            <ProtectedRoute adminOnly><QuestionForm /></ProtectedRoute>
          } />
          <Route path="/admin/questions/edit/:id" element={
            <ProtectedRoute adminOnly><QuestionForm /></ProtectedRoute>
          } />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
