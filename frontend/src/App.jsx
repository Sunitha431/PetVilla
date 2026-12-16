
import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import {
  getProducts,
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  placeOrder,
  getOrders,
  cancelOrder,
  getProfile,
  updateProfile,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  getProductReviews,
  addProductReview,
} from './api'

import Login from './Login'
import Register from './Register'

// Seller Components
import SellerLogin from './SellerLogin'
import SellerDashboard from './SellerDashboard'

import './App.css'

// Product Image URL
function getProductImageUrl(imageUrl, productId) {
  if (!imageUrl) return '/pet-placeholder.svg'

  if (
    /^https?:\/\/loremflickr\.com\//i.test(imageUrl) &&
    Number.isInteger(productId) &&
    productId >= 1 &&
    productId <= 50
  ) {
    return `/product-images/product_${productId + 12}.jpg`
  }

  if (
    imageUrl.startsWith('http://') ||
    imageUrl.startsWith('https://') ||
    imageUrl.startsWith('/')
  ) {
    return imageUrl
  }

  return `/${imageUrl.replace(/^\/+/, '')}`
}

// API Response Helper
function getResponseItems(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

// API Error Helper
function getApiErrorMessage(error) {
  const data = error?.response?.data

  if (data) {
    if (typeof data === 'string') return data

    if (typeof data === 'object') {
      const messages = Object.entries(data).map(([field, value]) => {
        const message = Array.isArray(value)
          ? value.join(', ')
          : String(value)

        return `${field}: ${message}`
      })

      return messages.join(' | ')
    }
  }

  return error?.message || 'Something went wrong. Please try again.'
}

function App() {
  const location = useLocation()
  const currentPath = location.pathname

  const isProductsPage = currentPath === '/products'
  const isOrdersPage = currentPath === '/my-orders'
  const isCartPage = currentPath === '/cart'
  const isCheckoutPage = currentPath === '/checkout'
  const isProfilePage = currentPath === '/my-profile'
  const isWishlistPage = currentPath === '/wishlist'

  // Seller Pages
  const isSellerLoginPage = currentPath === '/seller-login'
  const isSellerDashboardPage = currentPath === '/seller-dashboard'
  const isSeller = Boolean(localStorage.getItem('sellerAccessToken'))

  // Products
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  // Product Details
  const [selectedProduct, setSelectedProduct] = useState(null)

  // Product Reviews
  const [productReviews, setProductReviews] = useState([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewMessage, setReviewMessage] = useState('')

  // Search and Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sortOption, setSortOption] = useState('default')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const productsPerPage = 6

  // Authentication
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem('accessToken') ||
    !!localStorage.getItem('sellerAccessToken')
  )

  // Cart
  const [cartItems, setCartItems] = useState([])
  const [cartLoading, setCartLoading] = useState(false)
  const [cartMessage, setCartMessage] = useState('')
  const [addingProduct, setAddingProduct] = useState(null)

  // Wishlist
  const [wishlistItems, setWishlistItems] = useState([])
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [wishlistMessage, setWishlistMessage] = useState('')

  // Checkout
  const [checkoutData, setCheckoutData] = useState({
    full_name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    payment_method: 'COD',
    packaging: 'STANDARD',
  })

  const [placingOrder, setPlacingOrder] = useState(false)

  // Orders
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [orderMessage, setOrderMessage] = useState('')
  const [cancellingOrder, setCancellingOrder] = useState(null)

  // Profile States
  const [profile, setProfile] = useState({
    username: '',
    email: '',
  })

  const [profileLoading, setProfileLoading] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')

  // Load Products
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true)

        const data = await getProducts()
        setProducts(getResponseItems(data))
      } catch (error) {
        console.error('Load Products Error:', error)
        setProducts([])
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  // Load Product Reviews
  useEffect(() => {
    if (!selectedProduct?.id) {
      setProductReviews([])
      return
    }

    const loadProductReviews = async () => {
      try {
        setReviewLoading(true)
        setReviewMessage('')

        const data = await getProductReviews(selectedProduct.id)

        setProductReviews(getResponseItems(data))
      } catch (error) {
        console.error('Load Product Reviews Error:', error)
        setReviewMessage(getApiErrorMessage(error))
      } finally {
        setReviewLoading(false)
      }
    }

    loadProductReviews()
  }, [selectedProduct?.id])

  // Submit Product Review
  const handleSubmitReview = async (e) => {
    e.preventDefault()

    if (!selectedProduct) return

    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      window.location.href = '/login'
      return
    }

    if (!reviewComment.trim()) {
      setReviewMessage('Please enter your review.')
      return
    }

    try {
      setReviewSubmitting(true)
      setReviewMessage('')

      await addProductReview(
        selectedProduct.id,
        Number(reviewRating),
        reviewComment.trim()
      )

      setReviewComment('')
      setReviewRating(5)

      // Reload reviews
      const reviewData = await getProductReviews(selectedProduct.id)

      setProductReviews(getResponseItems(reviewData))

      // Reload products to get updated average rating
      const productData = await getProducts()
      const productList = getResponseItems(productData)

      setProducts(productList)

      const updatedProduct = productList.find(
        (product) =>
          Number(product.id) === Number(selectedProduct.id)
      )

      if (updatedProduct) {
        setSelectedProduct(updatedProduct)
      }

      setReviewMessage('Review submitted successfully!')
    } catch (error) {
      console.error('Submit Product Review Error:', error)
      setReviewMessage(getApiErrorMessage(error))
    } finally {
      setReviewSubmitting(false)
    }
  }

  // Load Cart
  const loadCart = async () => {
    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      setCartItems([])
      setCartLoading(false)
      return
    }

    try {
      setCartLoading(true)

      const data = await getCart()
      setCartItems(getResponseItems(data))
    } catch (error) {
      console.error('Load Cart Error:', error)
      setCartMessage(getApiErrorMessage(error))
    } finally {
      setCartLoading(false)
    }
  }

  useEffect(() => {
    loadCart()
  }, [isLoggedIn])

  // Load Wishlist
  const loadWishlist = async () => {
    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      setWishlistItems([])
      setWishlistLoading(false)
      return
    }

    try {
      setWishlistLoading(true)

      const data = await getWishlist()
      setWishlistItems(getResponseItems(data))
    } catch (error) {
      console.error('Load Wishlist Error:', error)
      setWishlistMessage(getApiErrorMessage(error))
    } finally {
      setWishlistLoading(false)
    }
  }

  useEffect(() => {
    loadWishlist()
  }, [isLoggedIn])

  // Check Product in Wishlist
  const isProductWishlisted = (productId) => {
    return wishlistItems.some((item) => {
      const itemProductId =
        item.product?.id ??
        item.product_id ??
        item.product

      return Number(itemProductId) === Number(productId)
    })
  }

  // Add or Remove Wishlist Product
  const handleToggleWishlist = async (productId) => {
    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      window.location.href = '/login'
      return
    }

    try {
      setWishlistMessage('')

      const alreadyWishlisted = isProductWishlisted(productId)

      if (alreadyWishlisted) {
        await removeFromWishlist(productId)

        setWishlistItems((previous) =>
          previous.filter((item) => {
            const itemProductId =
              item.product?.id ??
              item.product_id ??
              item.product

            return Number(itemProductId) !== Number(productId)
          })
        )

        setWishlistMessage('Product removed from wishlist.')
      } else {
        await addToWishlist(productId)
        await loadWishlist()

        setWishlistMessage('Product added to wishlist.')
      }
    } catch (error) {
      console.error('Wishlist Error:', error)
      setWishlistMessage(getApiErrorMessage(error))
    }
  }

  // Load Orders
  const loadMyOrders = async () => {
    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      window.location.href = '/login'
      return
    }

    try {
      setOrdersLoading(true)
      setOrderMessage('')

      const data = await getOrders()
      setOrders(getResponseItems(data))
    } catch (error) {
      console.error('Load Orders Error:', error)
      setOrderMessage(getApiErrorMessage(error))
    } finally {
      setOrdersLoading(false)
    }
  }

  useEffect(() => {
    if (isOrdersPage && isLoggedIn) {
      loadMyOrders()
    }
  }, [isOrdersPage, isLoggedIn])

  // Load Customer Profile
  useEffect(() => {
    if (isProfilePage && isLoggedIn) {
      const loadProfile = async () => {
        try {
          setProfileLoading(true)
          setProfileMessage('')

          const data = await getProfile()

          setProfile({
            username: data.username || '',
            email: data.email || '',
          })
        } catch (error) {
          console.error('Load Profile Error:', error)
          setProfileMessage(getApiErrorMessage(error))
        } finally {
          setProfileLoading(false)
        }
      }

      loadProfile()
    } else if (isProfilePage && !isLoggedIn) {
      window.location.href = '/login'
    }
  }, [isProfilePage, isLoggedIn])

  // Wishlist Login Check
  useEffect(() => {
    if (isWishlistPage && !isLoggedIn) {
      window.location.href = '/login'
    }
  }, [isWishlistPage, isLoggedIn])

  // Categories
  const categories = [
    ...new Set(
      products
        .map((product) => product.category)
        .filter(Boolean)
    ),
  ]

  // Search and Category Filter
  const filteredProducts = products.filter((product) => {
    const title = (product.title || '').toLowerCase()
    const brand = (product.brand || '').toLowerCase()
    const category = (product.category || '').toLowerCase()
    const search = searchTerm.toLowerCase()

    const matchesSearch =
      title.includes(search) ||
      brand.includes(search) ||
      category.includes(search)

    const matchesCategory =
      selectedCategory === 'All' ||
      product.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  // Sort Products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortOption === 'lowToHigh') {
      return Number(a.price) - Number(b.price)
    }

    if (sortOption === 'highToLow') {
      return Number(b.price) - Number(a.price)
    }

    if (sortOption === 'name') {
      return (a.title || '').localeCompare(b.title || '')
    }

    return 0
  })

  // Pagination Calculation
  const totalPages = Math.ceil(
    sortedProducts.length / productsPerPage
  )

  const startIndex = (currentPage - 1) * productsPerPage

  const currentProducts = sortedProducts.slice(
    startIndex,
    startIndex + productsPerPage
  )

  // Wishlist Products
  const wishlistProducts = products.filter((product) =>
    isProductWishlisted(product.id)
  )

  // Reset pagination when search, category or sort changes
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, selectedCategory, sortOption])

  // Cart Count
  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  )

  // Cart Total
  const cartTotal = cartItems.reduce(
    (total, item) =>
      total +
      Number(item.product_price || 0) *
      Number(item.quantity || 0),
    0
  )

  // Logout
  const handleLogout = () => {
    const wasSeller = Boolean(localStorage.getItem('sellerAccessToken'))

    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('sellerAccessToken')
    localStorage.removeItem('sellerRefreshToken')

    setCartItems([])
    setWishlistItems([])
    setIsLoggedIn(false)

    window.location.href = wasSeller ? '/seller-login' : '/login'
  }

  // Add to Cart
  const handleAddToCart = async (productId) => {
    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      window.location.href = '/login'
      return
    }

    try {
      setAddingProduct(productId)
      setCartMessage('')

      await addToCart(productId, 1)

      const data = await getCart()
      setCartItems(getResponseItems(data))

      setCartMessage('Product added to cart successfully!')
    } catch (error) {
      console.error('Add to Cart Error:', error)
      setCartMessage(getApiErrorMessage(error))
    } finally {
      setAddingProduct(null)
    }
  }

  // View Product Details
  const handleViewDetails = (product) => {
    setSelectedProduct(product)
    setProductReviews([])
    setReviewMessage('')
    setReviewComment('')
    setReviewRating(5)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // Update Cart Quantity
  const handleUpdateQuantity = async (cartItemId, quantity) => {
    if (quantity < 1) return

    try {
      setCartMessage('')

      await updateCartItem(cartItemId, quantity)
      await loadCart()
    } catch (error) {
      setCartMessage(getApiErrorMessage(error))
    }
  }

  // Remove Cart Item
  const handleRemoveItem = async (cartItemId) => {
    try {
      setCartMessage('')

      await removeCartItem(cartItemId)
      await loadCart()

      setCartMessage('Product removed from cart.')
    } catch (error) {
      setCartMessage(getApiErrorMessage(error))
    }
  }

  // Checkout Input Changes
  const handleCheckoutChange = (e) => {
    const { name, value } = e.target

    setCheckoutData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setCartMessage('')
  }

  // Place Order
  const handlePlaceOrder = async (e) => {
    e.preventDefault()

    if (placingOrder) return

    if (
      !localStorage.getItem('accessToken') &&
      !localStorage.getItem('sellerAccessToken')
    ) {
      window.location.href = '/login'
      return
    }

    if (cartItems.length === 0) {
      setCartMessage('Your cart is empty.')
      return
    }

    // Validate delivery details
    const requiredFields = [
      'full_name',
      'phone',
      'address',
      'city',
      'state',
      'pincode',
    ]

    for (const field of requiredFields) {
      if (!String(checkoutData[field] || '').trim()) {
        setCartMessage(
          `${field.replace('_', ' ')} is required.`
        )
        return
      }
    }

    if (!/^[0-9]{10}$/.test(checkoutData.phone.trim())) {
      setCartMessage('Please enter a valid 10-digit phone number.')
      return
    }

    if (!/^[0-9]{6}$/.test(checkoutData.pincode.trim())) {
      setCartMessage('Please enter a valid 6-digit pincode.')
      return
    }

    try {
      setPlacingOrder(true)
      setOrderMessage('')
      setCartMessage('')

      // Prepare exact checkout fields
      const orderPayload = {
        full_name: checkoutData.full_name.trim(),
        phone: checkoutData.phone.trim(),
        address: checkoutData.address.trim(),
        city: checkoutData.city.trim(),
        state: checkoutData.state.trim(),
        pincode: checkoutData.pincode.trim(),
        payment_method: checkoutData.payment_method,
        packaging: checkoutData.packaging,
      }

      console.log('Checkout Payload:', orderPayload)

      const response = await placeOrder(orderPayload)

      // Handle API response
      const data = response?.data ?? response

      setCartItems([])

      alert(
        data.message ||
        `Order placed successfully! Order ID: ${data.order?.id || data.id || ''}`
      )

      window.location.href = '/my-orders'
    } catch (error) {
      console.error(
        'Place Order Error:',
        error?.response?.data || error
      )

      setCartMessage(getApiErrorMessage(error))
    } finally {
      setPlacingOrder(false)
    }
  }

  // Cancel Order
  const handleCancelOrder = async (orderId) => {
    const confirmCancel = window.confirm(
      'Are you sure you want to cancel this order?'
    )

    if (!confirmCancel) return

    try {
      setCancellingOrder(orderId)
      setOrderMessage('')

      const response = await cancelOrder(orderId)
      const data = response?.data ?? response

      setOrderMessage(
        data.message || 'Order cancelled successfully.'
      )

      await loadMyOrders()
    } catch (error) {
      setOrderMessage(getApiErrorMessage(error))
    } finally {
      setCancellingOrder(null)
    }
  }

  // Profile Input Changes
  const handleProfileChange = (e) => {
    const { name, value } = e.target

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Update Customer Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault()

    try {
      setProfileSaving(true)
      setProfileMessage('')

      const data = await updateProfile(profile)

      setProfile({
        username: data.username || '',
        email: data.email || '',
      })

      setProfileMessage('Profile updated successfully!')
    } catch (error) {
      console.error('Update Profile Error:', error)
      setProfileMessage(getApiErrorMessage(error))
    } finally {
      setProfileSaving(false)
    }
  }

  // Seller Login
  if (isSellerLoginPage) {
    return <SellerLogin />
  }

  // Login and Register
  // Login and Register
  if (currentPath === '/login') {
    return (
    <Login
    onLoginSuccess={() => {
      setIsLoggedIn(true)
    }}
    />
  )}

  if (currentPath === '/register') {
    return <Register />
  }

  // Category Button Class
  const categoryButtonClass = (category) =>
    selectedCategory === category ? 'active' : ''

  // Sort Button Class
  const sortButtonClass = (option) =>
    sortOption === option ? 'active' : ''

  // Product Card
  const renderProductCard = (product) => (
    <div className="product-card" key={product.id}>
      <img
        src={getProductImageUrl(product.imageUrl, product.id)}
        alt={product.title || 'Pet product'}
        onError={(e) => {
          e.currentTarget.onerror = null
          e.currentTarget.src = '/pet-placeholder.svg'
        }}
      />

      <div className="product-card-content">
        {/* Wishlist Button */}
        <button
          type="button"
          className="wishlist-heart-button"
          onClick={() => handleToggleWishlist(product.id)}
          aria-label={
            isProductWishlisted(product.id)
              ? 'Remove from wishlist'
              : 'Add to wishlist'
          }
        >
          {isProductWishlisted(product.id) ? '❤️' : '🤍'}
        </button>

        <h3>{product.title}</h3>

        <p className="product-brand">
          {product.brand || 'PetVilla'}
        </p>

        <p className="product-price">
          ₹{Number(product.price || 0).toFixed(2)}
        </p>

        <div className="product-buttons">
          <button
            className="view-details-button"
            onClick={() => handleViewDetails(product)}
          >
            View Details
          </button>

          <button
            className="add-cart-button"
            onClick={() => handleAddToCart(product.id)}
            disabled={addingProduct === product.id}
          >
            {addingProduct === product.id
              ? 'Adding...'
              : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="app">
      {/* Navbar */}
      <nav className="navbar">
        <a href="/" className="navbar-logo">
          🐾 PetVilla
        </a>

        <div className="navbar-links">
          <a href="/">Home</a>
          <a href="/products">Products</a>
          <a href="/#about">About</a>

          {isLoggedIn ? (
            <>
              <a href="/my-orders">My Orders</a>

              {!isSeller && <a href="/my-profile">My Profile</a>}

              <a href="/wishlist">
                Wishlist ({wishlistItems.length})
              </a>

              <a href="/cart" className="navbar-cart">
                🛒 Cart ({cartCount})
              </a>

              {isSeller && (
                <>
                  <a href="/seller-dashboard#add-products">Add Products</a>
                  <a href="/seller-dashboard#my-products">My Products</a>
                  <a href="/seller-dashboard#my-orders">Seller Orders</a>
                </>
              )}

              <button
                className="navbar-logout"
                onClick={handleLogout}
              >
                {isSeller ? 'Seller Logout' : 'Logout'}
              </button>
            </>
          ) : (
            <>
              <a href="/login">Login</a>
              <a href="/register">Register</a>
            </>
          )}
        </div>
      </nav>

      {isSellerDashboardPage && isSeller && <SellerDashboard />}

      {/* Home Page */}
      {!isSellerDashboardPage &&
        !isProductsPage &&
        !isOrdersPage &&
        !isCartPage &&
        !isCheckoutPage &&
        !isProfilePage &&
        !isWishlistPage &&
        !selectedProduct && (
          <>
            <section className="hero">
              <div className="hero-content">
                <span className="hero-tag">
                  WELCOME TO PETVILLA
                </span>

                <h1>Everything Your Pet Needs!</h1>

                <p>
                  Give your lovely pets the best food,
                  accessories and care products.
                </p>

                <a href="/products" className="hero-button">
                  Shop Now
                </a>
              </div>
            </section>

            {/* Featured Products */}
            <section className="products-section">
              <div className="section-heading">
                <span>OUR COLLECTION</span>
                <h2>Featured Products</h2>
                <p>
                  Discover our best products for your lovely pets.
                </p>
              </div>

              {loading ? (
                <p className="loading-message">
                  Loading products...
                </p>
              ) : products.length === 0 ? (
                <p className="loading-message">
                  No products available.
                </p>
              ) : (
                <div className="products-container">
                  {products.slice(0, 4).map(renderProductCard)}
                </div>
              )}

              <a href="/products" className="view-all-link">
                View All Products →
              </a>
            </section>

            {/* About */}
            <section className="about-section" id="about">
              <div className="about-container">
                <div className="about-content">
                  <span className="about-tag">ABOUT US</span>
                  <h2>Life Is Better With Pets! 🐾</h2>
                  <p>Pets are wonderful companions who fill our lives
                    with happiness, love and unforgettable memories.
                    They are not just animals; they are an important
                    part of our families.</p>
                  <p>Dogs bring loyalty and friendship, cats bring
                    comfort and affection, birds fill our homes with
                    beautiful sounds, and every little pet has its
                    own special way of making us happy.</p>
                  <p>Every pet deserves love, healthy food, proper
                    care, fun toys and a comfortable life. Understanding
                    their needs and giving them attention helps them
                    stay happy and active.</p>
                  <h3>Every Paw Has a Story, Every Pet Deserves Love! ❤️</h3>
                </div>
              </div>
            </section>

          </>
        )}

      {/* Products Page */}
      {isProductsPage && !selectedProduct && (
        <section className="products-section all-products-section">
          <div className="section-heading">
            <span>SHOP FOR YOUR PETS</span>
            <h2>Our Pet Products</h2>

            <p>
              {loading
                ? 'Loading products...'
                : `Showing ${sortedProducts.length} products`}
            </p>
          </div>

          {/* Search */}
          <div className="product-search-wrapper">
            <span>⌕</span>

            <input
              type="text"
              className="product-search"
              placeholder="Search products by name, brand or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Category Buttons */}
          <div className="filter-section">
            <h3>Categories</h3>

            <div className="category-buttons">
              <button
                type="button"
                className={categoryButtonClass('All')}
                onClick={() => setSelectedCategory('All')}
              >
                All Categories
              </button>

              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={categoryButtonClass(category)}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Sort Buttons */}
          <div className="filter-section sort-section">
            <h3>Sort By</h3>

            <div className="sort-buttons">
              <button
                type="button"
                className={sortButtonClass('default')}
                onClick={() => setSortOption('default')}
              >
                Recommended
              </button>

              <button
                type="button"
                className={sortButtonClass('lowToHigh')}
                onClick={() => setSortOption('lowToHigh')}
              >
                Price: Low to High
              </button>

              <button
                type="button"
                className={sortButtonClass('highToLow')}
                onClick={() => setSortOption('highToLow')}
              >
                Price: High to Low
              </button>

              <button
                type="button"
                className={sortButtonClass('name')}
                onClick={() => setSortOption('name')}
              >
                Name: A to Z
              </button>
            </div>
          </div>

          {cartMessage && (
            <p className="cart-message">{cartMessage}</p>
          )}

          {wishlistMessage && (
            <p className="cart-message">{wishlistMessage}</p>
          )}

          {/* Products */}
          {loading ? (
            <p className="loading-message">
              Loading products...
            </p>
          ) : products.length === 0 ? (
            <p className="loading-message">
              No products available.
            </p>
          ) : sortedProducts.length === 0 ? (
            <p className="loading-message">
              No matching products found.
            </p>
          ) : (
            <div className="products-container">
              {currentProducts.map(renderProductCard)}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              className="pagination"
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '15px',
                marginTop: '30px',
              }}
            >
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((page) => page - 1)}
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((page) => page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}

      {/* Product Details */}
      {selectedProduct && (
        <section className="product-details-section">
          <button
            className="close-details"
            onClick={() => setSelectedProduct(null)}
          >
            ← Back to Products
          </button>

          <div className="product-details-card">
            <div className="product-details-image">
              <img
                src={getProductImageUrl(
                  selectedProduct.imageUrl,
                  selectedProduct.id
                )}
                alt={selectedProduct.title || 'Pet product'}
                onError={(e) => {
                  e.currentTarget.onerror = null
                  e.currentTarget.src = '/pet-placeholder.svg'
                }}
              />
            </div>

            <div className="product-details-info">
              <span className="details-category">
                {selectedProduct.category || 'Pet Products'}
              </span>

              <h2>{selectedProduct.title}</h2>

              <p>
                Brand: {selectedProduct.brand || 'PetVilla'}
              </p>

              <p>
                Pet Type: {selectedProduct.pet_type || 'All Pets'}
              </p>

              <p>
                Pack Size: {selectedProduct.unit || 'N/A'}
              </p>

              <p>
                ⭐ {Number(selectedProduct.rating || 0).toFixed(1)} / 5
                {' '}({selectedProduct.total_reviews || 0} reviews)
              </p>

              <h3 className="details-price">
                ₹{Number(selectedProduct.price || 0).toFixed(2)}
              </h3>

              {selectedProduct.description && (
                <p className="details-description">
                  {selectedProduct.description}
                </p>
              )}

              {selectedProduct.prescription_note && (
                <p className="prescription-note">
                  {selectedProduct.prescription_note}
                </p>
              )}

              <button
                className="details-cart-button"
                onClick={() => handleAddToCart(selectedProduct.id)}
                disabled={addingProduct === selectedProduct.id}
              >
                {addingProduct === selectedProduct.id
                  ? 'Adding...'
                  : '🛒 Add to Cart'}
              </button>

              {cartMessage && (
                <p className="cart-message">{cartMessage}</p>
              )}
            </div>
          </div>

          {/* Product Reviews Section */}
          <div className="product-reviews-section">
            <h2>⭐ Customer Reviews</h2>

            <div className="review-summary">
              <h3>
                Average Rating: ⭐{' '}
                {Number(selectedProduct.rating || 0).toFixed(1)} / 5
              </h3>

              <p>
                Total Reviews: {selectedProduct.total_reviews || 0}
              </p>
            </div>

            {/* Existing Reviews */}
            <div className="reviews-list">
              <h3>Customer Feedback</h3>

              {reviewLoading ? (
                <p>Loading reviews...</p>
              ) : productReviews.length === 0 ? (
                <p>
                  No reviews yet. Be the first to review this product!
                </p>
              ) : (
                productReviews.map((review) => (
                  <div className="review-card" key={review.id}>
                    <div className="review-card-header">
                      <strong>
                        {review.user || 'Customer'}
                      </strong>

                      <span>
                        {'⭐'.repeat(Number(review.rating || 0))}
                        {' '}
                        ({review.rating}/5)
                      </span>
                    </div>

                    <p>{review.comment}</p>

                    <small>
                      {review.created_at
                        ? new Date(review.created_at).toLocaleString()
                        : ''}
                    </small>
                  </div>
                ))
              )}
            </div>

            {/* Add Review Form */}
            <div className="add-review-section">
              <h3>Write Your Review</h3>

              <form
                className="review-form"
                onSubmit={handleSubmitReview}
              >
                <label htmlFor="review-rating">
                  Your Rating
                </label>

                <select
                  id="review-rating"
                  value={reviewRating}
                  onChange={(e) => setReviewRating(e.target.value)}
                >
                  <option value="5">5 - Excellent ⭐⭐⭐⭐⭐</option>
                  <option value="4">4 - Very Good ⭐⭐⭐⭐</option>
                  <option value="3">3 - Good ⭐⭐⭐</option>
                  <option value="2">2 - Average ⭐⭐</option>
                  <option value="1">1 - Poor ⭐</option>
                </select>

                <label htmlFor="review-comment">
                  Your Comment
                </label>

                <textarea
                  id="review-comment"
                  value={reviewComment}
                  onChange={(e) => {
                    setReviewComment(e.target.value)
                    setReviewMessage('')
                  }}
                  placeholder="Write your experience with this product..."
                  rows="4"
                  required
                />

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting
                    ? 'Submitting Review...'
                    : 'Submit Review'}
                </button>
              </form>

              {reviewMessage && (
                <p className="review-message">
                  {reviewMessage}
                </p>
              )}

              {!isLoggedIn && (
                <p>
                  Please login to submit a review.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Wishlist Page */}
      {isWishlistPage && (
        <section className="products-section all-products-section">
          <div className="section-heading">
            <span>PETVILLA ACCOUNT</span>
            <h2>❤️ My Wishlist</h2>
            <p>
              Your favourite pet products are saved here.
            </p>
          </div>

          <button
            className="continue-shopping-button"
            onClick={() => {
              window.location.href = '/products'
            }}
          >
            ← Continue Shopping
          </button>

          {wishlistMessage && (
            <p className="cart-message">{wishlistMessage}</p>
          )}

          {wishlistLoading || loading ? (
            <p className="loading-message">
              Loading wishlist...
            </p>
          ) : wishlistProducts.length === 0 ? (
            <div className="cart-empty">
              <div>❤️</div>
              <h3>Your Wishlist is Empty</h3>
              <p>
                Add your favourite products to your wishlist.
              </p>

              <button
                onClick={() => {
                  window.location.href = '/products'
                }}
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="products-container">
              {wishlistProducts.map(renderProductCard)}
            </div>
          )}
        </section>
      )}

      {/* Cart Page */}
      {isCartPage && (
        <section className="cart-section">
          <div className="section-heading">
            <span>YOUR SHOPPING BAG</span>
            <h2>🛒 My Cart</h2>
          </div>

          <button
            className="continue-shopping-button"
            onClick={() => {
              window.location.href = '/products'
            }}
          >
            ← Continue Shopping
          </button>

          {cartMessage && (
            <p className="cart-message">{cartMessage}</p>
          )}

          {cartLoading ? (
            <p>Loading cart...</p>
          ) : cartItems.length === 0 ? (
            <div className="cart-empty">
              <div>🛍️</div>
              <h3>Your Cart is Empty</h3>
              <p>Please add some products before checkout.</p>

              <button
                onClick={() => {
                  window.location.href = '/products'
                }}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <>
              <div className="cart-items-list">
                {cartItems.map((item) => (
                  <div className="cart-item" key={item.id}>
                    <div className="cart-item-info">
                      <h3>{item.product_title}</h3>

                      <p>
                        Price: ₹
                        {Number(item.product_price || 0).toFixed(2)}
                      </p>

                      <p>
                        Subtotal: ₹
                        {(
                          Number(item.product_price || 0) *
                          Number(item.quantity || 0)
                        ).toFixed(2)}
                      </p>
                    </div>

                    <div className="quantity-controls">
                      <button
                        onClick={() =>
                          handleUpdateQuantity(
                            item.id,
                            Number(item.quantity) - 1
                          )
                        }
                        disabled={Number(item.quantity) <= 1}
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() =>
                          handleUpdateQuantity(
                            item.id,
                            Number(item.quantity) + 1
                          )
                        }
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="remove-cart-button"
                      onClick={() => handleRemoveItem(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <h3>
                  Grand Total:
                  <strong> ₹{cartTotal.toFixed(2)}</strong>
                </h3>

                <button
                  className="checkout-button"
                  onClick={() => {
                    window.location.href = '/checkout'
                  }}
                >
                  Proceed to Checkout →
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Checkout Page */}
      {isCheckoutPage && (
        <section className="cart-section checkout-section">
          <div className="section-heading">
            <span>ALMOST THERE</span>
            <h2>🧾 Checkout</h2>
            <p>Enter your delivery details to place your order.</p>
          </div>

          <button
            className="continue-shopping-button"
            type="button"
            onClick={() => {
              window.location.href = '/cart'
            }}
          >
            ← Back to Cart
          </button>

          {cartLoading ? (
            <p>Loading cart...</p>
          ) : cartItems.length === 0 ? (
            <div className="cart-empty">
              <h3>Your Cart is Empty</h3>
              <p>
                Your cart is empty. Please add products before checkout.
              </p>

              <button
                type="button"
                onClick={() => {
                  window.location.href = '/products'
                }}
              >
                Shop Products
              </button>
            </div>
          ) : (
            <form
              className="checkout-form"
              onSubmit={handlePlaceOrder}
            >
              <div className="checkout-block">
                <h3>📍 Delivery Details</h3>

                <div className="address-grid">
                  <input
                    type="text"
                    name="full_name"
                    placeholder="Full Name"
                    value={checkoutData.full_name}
                    onChange={handleCheckoutChange}
                    autoComplete="name"
                    required
                  />

                  <input
                    type="tel"
                    name="phone"
                    placeholder="Phone Number"
                    value={checkoutData.phone}
                    onChange={handleCheckoutChange}
                    autoComplete="tel"
                    pattern="[0-9]{10}"
                    title="Enter a valid 10-digit phone number"
                    required
                  />

                  <textarea
                    name="address"
                    placeholder="Delivery Address"
                    value={checkoutData.address}
                    onChange={handleCheckoutChange}
                    autoComplete="street-address"
                    required
                  />

                  <input
                    type="text"
                    name="city"
                    placeholder="City"
                    value={checkoutData.city}
                    onChange={handleCheckoutChange}
                    autoComplete="address-level2"
                    required
                  />

                  <input
                    type="text"
                    name="state"
                    placeholder="State"
                    value={checkoutData.state}
                    onChange={handleCheckoutChange}
                    autoComplete="address-level1"
                    required
                  />

                  <input
                    type="text"
                    name="pincode"
                    placeholder="Pincode"
                    value={checkoutData.pincode}
                    onChange={handleCheckoutChange}
                    autoComplete="postal-code"
                    pattern="[0-9]{6}"
                    title="Enter a valid 6-digit pincode"
                    required
                  />
                </div>
              </div>

              <div className="checkout-block">
                <h3>💳 Payment Method</h3>

                <div className="payment-options">
                  <label>
                    <input
                      type="radio"
                      name="payment_method"
                      value="COD"
                      checked={checkoutData.payment_method === 'COD'}
                      onChange={handleCheckoutChange}
                    />
                    💵 Cash on Delivery
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="payment_method"
                      value="PHONEPE"
                      checked={checkoutData.payment_method === 'PHONEPE'}
                      onChange={handleCheckoutChange}
                    />
                    PhonePe
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="payment_method"
                      value="GPAY"
                      checked={checkoutData.payment_method === 'GPAY'}
                      onChange={handleCheckoutChange}
                    />
                    Google Pay
                  </label>
                </div>
              </div>

              <div className="checkout-block">
                <h3>🎁 Packaging</h3>

                <div className="packaging-options">
                  <label>
                    <input
                      type="radio"
                      name="packaging"
                      value="STANDARD"
                      checked={checkoutData.packaging === 'STANDARD'}
                      onChange={handleCheckoutChange}
                    />
                    Standard Packaging
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="packaging"
                      value="GIFT"
                      checked={checkoutData.packaging === 'GIFT'}
                      onChange={handleCheckoutChange}
                    />
                    Gift Packaging
                  </label>
                </div>
              </div>

              <div className="checkout-summary">
                <h3>Order Summary</h3>

                {cartItems.map((item) => (
                  <div className="checkout-summary-row" key={item.id}>
                    <span>
                      {item.product_title} × {item.quantity}
                    </span>

                    <strong>
                      ₹
                      {(
                        Number(item.product_price || 0) *
                        Number(item.quantity || 0)
                      ).toFixed(2)}
                    </strong>
                  </div>
                ))}

                <div className="checkout-total">
                  <span>Order Total</span>
                  <strong>₹{cartTotal.toFixed(2)}</strong>
                </div>
              </div>

              {cartMessage && (
                <p className="checkout-message">{cartMessage}</p>
              )}

              <button
                className="place-order-button"
                type="submit"
                disabled={placingOrder || cartItems.length === 0}
              >
                {placingOrder
                  ? 'Placing Order...'
                  : `Place Order • ₹${cartTotal.toFixed(2)}`}
              </button>
            </form>
          )}
        </section>
      )}

      {/* My Orders */}
      {isOrdersPage && (
        <section className="orders-page">
          <div className="orders-heading">
            <div>
              <span className="orders-eyebrow">
                PETVILLA ACCOUNT
              </span>

              <h2>📦 My Orders</h2>

              <p>
                Track and manage all your pet product orders.
              </p>
            </div>

            <div className="orders-heading-actions">
              <button
                className="orders-back-button"
                onClick={() => {
                  window.location.href = '/'
                }}
              >
                ← Back to Home
              </button>

              <button
                className="orders-refresh-button"
                onClick={loadMyOrders}
                disabled={ordersLoading}
              >
                {ordersLoading
                  ? 'Refreshing...'
                  : '↻ Refresh Orders'}
              </button>
            </div>
          </div>

          {orderMessage && (
            <div className="orders-message">
              {orderMessage}
            </div>
          )}

          {ordersLoading ? (
            <div className="orders-empty">
              <h3>Loading your orders...</h3>
              <p>Please wait while we fetch your orders.</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <div className="orders-empty-icon">🛍️</div>

              <h3>No Orders Yet!</h3>

              <p>
                Your orders will appear here after checkout.
              </p>

              <button
                onClick={() => {
                  window.location.href = '/products'
                }}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => {
                const status = (
                  order.status || 'Pending'
                ).toLowerCase()

                const statusClass = status.replace(/\s+/g, '-')

                const canCancel = [
                  'pending',
                  'confirmed',
                ].includes(status)

                return (
                  <article
                    className="order-card"
                    key={order.id}
                  >
                    <div className="order-card-header">
                      <div>
                        <span className="order-label">
                          ORDER ID
                        </span>

                        <h3>#{order.id}</h3>

                        <p>
                          {order.created_at
                            ? new Date(order.created_at).toLocaleString()
                            : 'Date unavailable'}
                        </p>
                      </div>

                      <span
                        className={`order-status ${statusClass}`}
                      >
                        {order.status || 'Pending'}
                      </span>
                    </div>

                    <div className="order-info-grid">
                      <div className="order-info-box">
                        <span>Total Amount</span>

                        <strong>
                          ₹{Number(order.total_amount || 0).toFixed(2)}
                        </strong>
                      </div>

                      <div className="order-info-box">
                        <span>Payment Method</span>

                        <strong>
                          {order.payment_method || 'COD'}
                        </strong>
                      </div>

                      <div className="order-info-box">
                        <span>Packaging</span>

                        <strong>
                          {order.packaging || 'STANDARD'}
                        </strong>
                      </div>
                    </div>

                    <div className="order-address">
                      <h4>📍 Delivery Address</h4>

                      <p>
                        <strong>{order.full_name || 'N/A'}</strong>
                      </p>

                      <p>{order.phone || 'N/A'}</p>

                      <p>
                        {order.address || 'N/A'}
                        {order.city ? `, ${order.city}` : ''}
                      </p>

                      <p>
                        {order.state || ''}
                        {order.pincode ? ` - ${order.pincode}` : ''}
                      </p>
                    </div>

                    <div className="order-products">
                      <h4>🛍️ Order Items</h4>

                      {order.items && order.items.length > 0 ? (
                        order.items.map((item) => (
                          <div
                            className="order-product-row"
                            key={item.id}
                          >
                            <div className="order-product-icon">
                              <img
                                src={getProductImageUrl(
                                  item.product_image,
                                  item.product
                                )}
                                alt={item.product_title || 'Pet product'}
                                onError={(e) => {
                                  e.currentTarget.onerror = null
                                  e.currentTarget.src = '/pet-placeholder.svg'
                                }}
                              />
                            </div>

                            <div className="order-product-details">
                              <strong>
                                {item.product_title || 'Product name unavailable'}
                              </strong>

                              {item.brand && (
                                <span>Brand: {item.brand}</span>
                              )}

                              {item.unit && (
                                <span>Pack Size: {item.unit}</span>
                              )}

                              <span>
                                Quantity: {item.quantity}
                              </span>

                              <span>
                                Current Stock: {item.stock_quantity ?? 'Not available'}
                              </span>
                            </div>

                            <strong className="order-product-price">
                              ₹{Number(item.price || 0).toFixed(2)}
                            </strong>
                          </div>
                        ))
                      ) : (
                        <p>No order items found.</p>
                      )}
                    </div>

                    <div className="order-card-footer">
                      <div>
                        <span>Order Total</span>

                        <strong>
                          ₹{Number(order.total_amount || 0).toFixed(2)}
                        </strong>
                      </div>

                      {canCancel && (
                        <button
                          className="cancel-order-button"
                          onClick={() => handleCancelOrder(order.id)}
                          disabled={cancellingOrder === order.id}
                        >
                          {cancellingOrder === order.id
                            ? 'Cancelling...'
                            : '✕ Cancel Order'}
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* My Profile */}
      {isProfilePage && (
        <section className="profile-section">
          <div className="section-heading">
            <span>PETVILLA ACCOUNT</span>
            <h2>👤 My Profile</h2>
            <p>View and update your account details.</p>
          </div>

          {profileLoading ? (
            <p className="loading-message">
              Loading profile...
            </p>
          ) : (
            <form
              className="profile-form"
              onSubmit={handleSaveProfile}
            >
              <label htmlFor="profile-username">
                Username
              </label>

              <input
                id="profile-username"
                type="text"
                name="username"
                value={profile.username}
                onChange={handleProfileChange}
                required
              />

              <label htmlFor="profile-email">
                Email
              </label>

              <input
                id="profile-email"
                type="email"
                name="email"
                value={profile.email}
                onChange={handleProfileChange}
                required
              />

              {profileMessage && (
                <p className="profile-message">
                  {profileMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={profileSaving}
              >
                {profileSaving
                  ? 'Saving...'
                  : 'Save Changes'}
              </button>
            </form>
          )}
        </section>
      )}

      {/* About Section */}
      {(isProductsPage ||
        isOrdersPage ||
        isCartPage ||
        isCheckoutPage ||
        isProfilePage ||
        isWishlistPage) && (
        <section className="about-section" id="about">
          <span>ABOUT US</span>
          <h2>About PetVilla</h2>

          <p>
            PetVilla provides quality products for your
            lovely pets. We care about your pets!
          </p>
        </section>
      )}

      {/* Footer */}
      <footer className="footer">
        <p>© 2026 PetVilla. All Rights Reserved.</p>
        <p>Made with ❤️ for your lovely pets.</p>
      </footer>
    </div>
  )
}

export default App
