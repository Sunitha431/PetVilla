import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Register.css'
import { API_BASE_URL } from './api'

function Register() {
  const navigate = useNavigate()

  const [role, setRole] = useState('customer')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [shopName, setShopName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async (event) => {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    const isSeller = role === 'seller'

    const url = isSeller
      ? `${API_BASE_URL}/api/seller/register/`
      : `${API_BASE_URL}/api/users/register/`

    const body = isSeller
      ? {
          username: name.trim(),
          email: email.trim(),
          password,
          shop_name: shopName.trim(),
          phone: phone.trim(),
          address: address.trim(),
        }
      : {
          username: name.trim(),
          email: email.trim(),
          password,
        }

    try {
      let response
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      } catch (error) {
        console.error('Register request failed:', error)
        throw new Error(
          'Cannot connect to backend. Please check Django server.'
        )
      }

      const responseText = await response.text()
      let data
      try {
        data = JSON.parse(responseText)
      } catch {
        throw new Error(
          `Registration failed (HTTP ${response.status}). The server returned an invalid response.`
        )
      }

      if (response.ok) {
        setMessage('Registration successful! Redirecting to login...')

        setName('')
        setEmail('')
        setPassword('')
        setShopName('')
        setPhone('')
        setAddress('')

        setTimeout(() => {
          navigate(isSeller ? '/seller-login' : '/login', {
            replace: true,
          })
        }, 1500)
      } else {
        const errorMessage =
          data.username?.[0] ||
          data.email?.[0] ||
          data.password?.[0] ||
          data.shop_name?.[0] ||
          data.phone?.[0] ||
          data.address?.[0] ||
          data.detail ||
          data.error ||
          JSON.stringify(data)

        setMessage(errorMessage)
      }
    } catch (error) {
      console.error('Register Error:', error)
      setMessage(error.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-icon">🐾</div>

        <h2>Create Account</h2>

        <p className="register-subtitle">
          Join PetVilla and give your pets the best care!
        </p>

        <form onSubmit={handleRegister}>
          <div className="register-input-group">
            <label>Register As</label>
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value)
                setMessage('')
              }}
              required
            >
              <option value="customer">Customer</option>
              <option value="seller">Seller</option>
            </select>
          </div>

          <div className="register-input-group">
            <label>Username</label>
            <input
              type="text"
              placeholder="Enter your username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="register-input-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="register-input-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>

          {role === 'seller' && (
            <>
              <div className="register-input-group">
                <label>Shop Name</label>
                <input
                  type="text"
                  placeholder="Enter your shop name"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
              </div>

              <div className="register-input-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  placeholder="Enter your phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  maxLength={15}
                />
              </div>

              <div className="register-input-group">
                <label>Shop Address</label>
                <textarea
                  placeholder="Enter your shop address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? 'Registering...'
              : role === 'seller'
                ? 'Register as Seller'
                : 'Create Account'}
          </button>
        </form>

        {message && <p className="register-message">{message}</p>}

        <p className="register-login">
          Already have an account?{' '}
          <Link to={role === 'seller' ? '/seller-login' : '/login'}>
            Login here
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register



