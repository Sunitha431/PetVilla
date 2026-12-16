
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sellerLogin, API_BASE_URL } from './api'
import './Login.css'

function Login({ onLoginSuccess }) {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (event) => {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      // Try seller login first
      try {
        await sellerLogin(username.trim(), password)
        onLoginSuccess?.()


        setMessage('Seller login successful! Redirecting...')
        navigate('/seller-dashboard', { replace: true })
        return
      } catch (sellerError) {
        // Continue to customer login ONLY when account is not a seller
        if (
          sellerError.message !==
          'This account is not registered as a seller.'
        ) {
          throw sellerError
        }
      }

      // Customer login
      const response = await fetch(
        `${API_BASE_URL}/api/users/login/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username: username.trim(),
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.message ||
          'Invalid username or password.'
        )
      }

      // Clear previous seller session
      localStorage.removeItem('sellerAccessToken')
      localStorage.removeItem('sellerRefreshToken')

      // Save customer session
      localStorage.setItem('accessToken', data.access)
      localStorage.setItem('refreshToken', data.refresh)

      // Update App.jsx login state
      onLoginSuccess?.()

      setMessage('Customer login successful! Redirecting...')
      navigate('/', { replace: true })

    } catch (error) {
      console.error('Login Error:', error)
      setMessage(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-card">
          <h2 className="login-logo">ðŸ¾ PetVilla</h2>
          <h2 className="login-title">Welcome Back!</h2>

          <p className="login-subtitle">
            Login to continue caring for your lovely pets.
          </p>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>USERNAME</label>
              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>PASSWORD</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          {message && (
            <p className="login-message">{message}</p>
          )}

          <p className="register-text">
            Don't have an account?{' '}
            <Link to="/register">Register</Link>
          </p>
        </div>
      </div>

      <div className="login-right">
        <img
          src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=1200"
          alt="Cute dogs and pets"
        />

        <div className="login-image-text">
          <h2>Love. Care. Happiness.</h2>
          <p>
            Everything your lovely pets need, all in one place.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login





