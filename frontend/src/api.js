
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
// ==========================================
// Automatic JWT Token Refresh - Customer
// ==========================================

async function authorizedFetch(url, options = {}) {
  const isSellerSession =
    !localStorage.getItem('accessToken') &&
    Boolean(localStorage.getItem('sellerAccessToken'))

  const accessTokenKey = isSellerSession ? 'sellerAccessToken' : 'accessToken'
  const refreshTokenKey = isSellerSession ? 'sellerRefreshToken' : 'refreshToken'

  let token = localStorage.getItem(accessTokenKey)

  if (!token) {
    throw new Error('Please login first')
  }

  const sendRequest = (accessToken) => {
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
      },
    })
  }

  let response = await sendRequest(token)

  if (response.status !== 401) {
    return response
  }

  const refreshToken = localStorage.getItem(refreshTokenKey)

  if (!refreshToken) {
    localStorage.removeItem(accessTokenKey)
    throw new Error('Session expired. Please login again.')
  }

  const refreshResponse = await fetch(
    `${API_BASE_URL}/api/users/token/refresh/`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        refresh: refreshToken,
      }),
    }
  )

  const refreshData = await refreshResponse.json()

  if (!refreshResponse.ok || !refreshData.access) {
    localStorage.removeItem(accessTokenKey)
    localStorage.removeItem(refreshTokenKey)
    throw new Error('Session expired. Please login again.')
  }

  localStorage.setItem(accessTokenKey, refreshData.access)

  response = await sendRequest(refreshData.access)

  return response
}

// Get All Products
// ==========================================

export async function getProducts() {
  try {
    let url = `${API_BASE_URL}/api/products/`
    const allProducts = []

    while (url) {
      const response = await fetch(url, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to fetch products')
      }

      const data = await response.json()

      if (Array.isArray(data.results)) {
        allProducts.push(...data.results)
        url = data.next
      } else {
        allProducts.push(...(Array.isArray(data) ? data : []))
        url = null
      }
    }

    return allProducts
  } catch (error) {
    console.error('Products API Error:', error)
    return []
  }
}


// ==========================================
// Add Product to Cart
// ==========================================

export async function addToCart(productId, quantity = 1) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/cart/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product: productId,
          quantity: quantity,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || JSON.stringify(data))
    }

    return data
  } catch (error) {
    console.error('Add to Cart Error:', error)
    throw error
  }
}


// ==========================================
// Get Cart Items
// ==========================================

export async function getCart() {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/cart/`,
      {
        method: 'GET',
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch cart')
    }

    return data
  } catch (error) {
    console.error('Get Cart Error:', error)
    throw error
  }
}


// ==========================================
// Update Cart Quantity
// ==========================================

export async function updateCartItem(cartItemId, quantity) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/cart/${cartItemId}/`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quantity: quantity,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || JSON.stringify(data))
    }

    return data
  } catch (error) {
    console.error('Update Cart Error:', error)
    throw error
  }
}


// ==========================================
// Remove Cart Item
// ==========================================

export async function removeCartItem(cartItemId) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/cart/${cartItemId}/`,
      {
        method: 'DELETE',
      }
    )

    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.detail || 'Failed to remove cart item')
    }

    return true
  } catch (error) {
    console.error('Remove Cart Error:', error)
    throw error
  }
}


// ==========================================
// Place Order - Checkout
// ==========================================

export async function placeOrder(checkoutData) {
  try {
    const deliveryDetails =
      checkoutData.address &&
      typeof checkoutData.address === 'object'
        ? checkoutData.address
        : checkoutData

    const orderPayload = {
      payment_method: checkoutData.payment_method,
      packaging: checkoutData.packaging,

      address: {
        full_name: deliveryDetails.full_name || '',
        phone: deliveryDetails.phone || '',
        address:
          typeof deliveryDetails.address === 'string'
            ? deliveryDetails.address
            : '',
        city: deliveryDetails.city || '',
        state: deliveryDetails.state || '',
        pincode: deliveryDetails.pincode || '',
      },
    }

    console.log('Checkout Data:', orderPayload)

    const response = await authorizedFetch(
      `${API_BASE_URL}/api/orders/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.error || data.detail || JSON.stringify(data)
      )
    }

    return data
  } catch (error) {
    console.error('Place Order Error:', error)
    throw error
  }
}


// ==========================================
// Get My Orders
// ==========================================

export async function getOrders() {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/orders/`,
      {
        method: 'GET',
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.detail || 'Failed to fetch orders'
      )
    }

    return data
  } catch (error) {
    console.error('Get Orders Error:', error)
    throw error
  }
}


// ==========================================
// Cancel Order
// ==========================================

export async function cancelOrder(orderId) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/orders/${orderId}/cancel/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.error || data.detail || 'Failed to cancel order'
      )
    }

    return data
  } catch (error) {
    console.error('Cancel Order Error:', error)
    throw error
  }
}


// ==========================================
// Get Customer Profile
// ==========================================

export async function getProfile() {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/users/profile/`,
      {
        method: 'GET',
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch profile')
    }

    return data
  } catch (error) {
    console.error('Get Profile Error:', error)
    throw error
  }
}


// ==========================================
// Update Customer Profile
// ==========================================

export async function updateProfile(profileData) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/users/profile/`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.detail || JSON.stringify(data)
      )
    }

    return data
  } catch (error) {
    console.error('Update Profile Error:', error)
    throw error
  }
}


// ==========================================
// Seller Login
// ==========================================

export async function sellerLogin(username, password) {
  const response = await fetch(
    `${API_BASE_URL}/api/seller/login/`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Seller login failed'
    )
  }

  // Clear previous customer session
  localStorage.removeItem('accessToken')
  localStorage.removeItem('refreshToken')

  localStorage.setItem('sellerAccessToken', data.access)
  localStorage.setItem('sellerRefreshToken', data.refresh)

  return data
}


// ==========================================
// Seller Authorized Fetch
// ==========================================

async function sellerAuthorizedFetch(url, options = {}) {
  let token = localStorage.getItem('sellerAccessToken')

  if (!token) {
    throw new Error('Please login as seller first')
  }

  const sendRequest = (accessToken) =>
    fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
      },
    })

  let response = await sendRequest(token)

  if (response.status !== 401) {
    return response
  }

  const refreshToken = localStorage.getItem('sellerRefreshToken')

  if (!refreshToken) {
    throw new Error('Seller session expired. Please login again.')
  }

  const refreshResponse = await fetch(
    `${API_BASE_URL}/api/users/token/refresh/`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh: refreshToken }),
    }
  )

  const refreshData = await refreshResponse.json()

  if (!refreshResponse.ok || !refreshData.access) {
    localStorage.removeItem('sellerAccessToken')
    localStorage.removeItem('sellerRefreshToken')
    throw new Error('Seller session expired. Please login again.')
  }

  localStorage.setItem('sellerAccessToken', refreshData.access)

  response = await sendRequest(refreshData.access)

  return response
}


// ==========================================
// Get Seller Dashboard
// ==========================================

export async function getSellerDashboard() {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/seller/dashboard/`,
    { method: 'GET' }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Failed to fetch seller dashboard')
  }

  return data
}


// ==========================================
// Update Seller Dashboard
// ==========================================

export async function updateSellerDashboard(profileData) {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/seller/dashboard/`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profileData),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || JSON.stringify(data))
  }

  return data
}


// ==========================================
// Get Seller Products
// ==========================================

export async function getSellerProducts() {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/products/seller/`,
    { method: 'GET' }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Failed to fetch seller products'
    )
  }

  return data.results || data
}


// ==========================================
// Add New Seller Product
// ==========================================

export async function addSellerProduct(productData) {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/products/seller/`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(productData),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(JSON.stringify(data))
  }

  return data
}


// ==========================================
// Update Seller Product
// ==========================================

export async function updateSellerProduct(productId, productData) {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/products/seller/${productId}/`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(productData),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(JSON.stringify(data))
  }

  return data
}


// ==========================================
// Delete Seller Product
// ==========================================

export async function deleteSellerProduct(productId) {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/products/seller/${productId}/`,
    { method: 'DELETE' }
  )

  if (!response.ok) {
    const data = await response.json()
    throw new Error(
      data.detail || 'Failed to delete product'
    )
  }

  return true
}

// ==========================================
// Get Seller Orders
// ==========================================

export async function getSellerOrders() {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/seller/orders/`,
    { method: 'GET' }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch seller orders')
  }

  return data
}


// ==========================================
// Update Seller Order Item Status
// ==========================================

export async function updateSellerOrderStatus(orderItemId, newStatus) {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/seller/orders/${orderItemId}/status/`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: newStatus }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Failed to update order status')
  }

  return data
}


// ==========================================
// Get Seller Dashboard Statistics
// ==========================================

export async function getSellerDashboardStats() {
  const response = await sellerAuthorizedFetch(
    `${API_BASE_URL}/api/seller/dashboard/stats/`,
    { method: 'GET' }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.error || 'Failed to fetch seller dashboard statistics'
    )
  }

  return data
}

// ==========================================
// Wishlist APIs
// ==========================================

// Get Wishlist Items
export async function getWishlist() {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/wishlist/`,
      {
        method: 'GET',
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch wishlist')
    }

    return data.results || data
  } catch (error) {
    console.error('Get Wishlist Error:', error)
    throw error
  }
}


// Add Product to Wishlist
export async function addToWishlist(productId) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/wishlist/add/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product: productId,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || JSON.stringify(data))
    }

    return data
  } catch (error) {
    console.error('Add to Wishlist Error:', error)
    throw error
  }
}


// Remove Product from Wishlist
export async function removeFromWishlist(productId) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/wishlist/remove/${productId}/`,
      {
        method: 'DELETE',
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to remove wishlist item')
    }

    return data
  } catch (error) {
    console.error('Remove from Wishlist Error:', error)
    throw error
  }
}

// ==========================================
// Product Reviews APIs
// ==========================================

// Get Product Reviews
export async function getProductReviews(productId) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/products/${productId}/reviews/`,
      {
        method: 'GET',
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch product reviews')
    }

    return data.results || data
  } catch (error) {
    console.error('Get Product Reviews Error:', error)
    throw error
  }
}


// Add Product Review
export async function addProductReview(productId, rating, comment) {
  try {
    const response = await authorizedFetch(
      `${API_BASE_URL}/api/products/${productId}/reviews/add/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rating: rating,
          comment: comment,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.detail || JSON.stringify(data)
      )
    }

    return data
  } catch (error) {
    console.error('Add Product Review Error:', error)
    throw error
  }
}





