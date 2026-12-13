
import { useState } from 'react'
import { sellerLogin } from './api'

function SellerLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await sellerLogin(username, password)

      console.log('Seller Login Successful')
      console.log('Seller Username:', username)

      window.location.href = '/seller-dashboard#add-products'
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      maxWidth: '400px',
      margin: '60px auto',
      padding: '30px',
      boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
      borderRadius: '12px',
    }}>
      <h2>Seller Login</h2>
      <p>Login to manage your shop.</p>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>Username</label>
        <input
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
          style={{
            display: 'block',
            width: '100%',
            marginBottom: '15px'
          }}
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          style={{
            display: 'block',
            width: '100%',
            marginBottom: '20px'
          }}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Seller Login'}
        </button>
      </form>
    </div>
  )
}

export default SellerLogin

