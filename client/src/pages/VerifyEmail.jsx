import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const email = location.state?.email || ''

  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!email) {
      navigate('/register')
    }
  }, [email, navigate])

  const handleVerify = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const res = await api.verifyEmail(email, code)
      if (res.success) {
        localStorage.setItem('token', res.data.token)
        setSuccess('Email verified! Redirecting...')
        setTimeout(() => {
          window.location.href = '/dashboard'
        }, 1500)
      } else {
        setError(res.error || 'Verification failed')
      }
    } catch (err) {
      setError('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setError('')
    setSuccess('')
    setResending(true)

    try {
      const res = await api.resendVerification(email)
      if (res.success) {
        setSuccess('New verification code sent! Check your email.')
      } else {
        setError(res.error || 'Failed to resend code')
      }
    } catch (err) {
      setError('An error occurred')
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-snowflake-blue to-blue-700 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <svg className="w-16 h-16 text-white mx-auto mb-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L9.19 8.63L2 9.24L7.46 13.97L5.82 21L12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.63L12 2Z"/>
          </svg>
          <h1 className="text-3xl font-bold text-white">Verify Your Email</h1>
          <p className="text-blue-100 mt-2">We sent a code to {email}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
              {success}
            </div>
          )}

          <form onSubmit={handleVerify}>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Verification Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-4 py-4 text-center text-2xl tracking-widest border rounded-lg focus:outline-none focus:ring-2 focus:ring-snowflake-blue font-mono"
                placeholder="000000"
                maxLength={6}
                required
              />
              <p className="text-sm text-gray-500 mt-2 text-center">Enter the 6-digit code from your email</p>
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-snowflake-blue text-white py-3 rounded-lg hover:bg-blue-600 transition-colors font-semibold disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify Email'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              Didn't receive the code?{' '}
              <button
                onClick={handleResend}
                disabled={resending}
                className="text-snowflake-blue hover:underline font-medium disabled:opacity-50"
              >
                {resending ? 'Sending...' : 'Resend Code'}
              </button>
            </p>
          </div>

          <div className="mt-4 text-center">
            <Link to="/login" className="text-gray-500 hover:text-gray-700 text-sm">
              Back to Login
            </Link>
          </div>
        </div>

        <p className="text-center text-blue-100 text-sm mt-6">
          Check your spam folder if you don't see the email
        </p>
      </div>
    </div>
  )
}

export default VerifyEmail
