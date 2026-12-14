import { useEffect, useState } from 'react'
import './SellerDashboard.css'

import {
  getSellerDashboard,
  updateSellerDashboard,
  getSellerProducts,
  addSellerProduct,
  updateSellerProduct,
  deleteSellerProduct,
  getSellerOrders,
  updateSellerOrderStatus,
  getSellerDashboardStats,
} from './api'

const initialProduct = {
  title: '',
  brand: '',
  unit: '',
  pet_type: 'Dog',
  category: 'Food',
  price: '',
  imageUrl: '',
  rating: 0,
  total_reviews: 0,
  availability: true,
  stock_quantity: 0,
  prescription_note: '',
  is_prescription: false,
}

const initialStats = {
  total_products: 0,
  total_orders: 0,
  pending_orders: 0,
  shipped_orders: 0,
}

function SellerDashboard() {
  const [seller, setSeller] = useState({
    username: '',
    email: '',
    shop_name: '',
    phone: '',
    address: '',
  })

  const [product, setProduct] = useState({ ...initialProduct })
  const [products, setProducts] = useState([])

  const [sellerOrders, setSellerOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [orderMessage, setOrderMessage] = useState('')
  const [updatingOrderItemId, setUpdatingOrderItemId] = useState(null)

  const [editingId, setEditingId] = useState(null)

  const [stats, setStats] = useState(initialStats)
  const [statsLoading, setStatsLoading] = useState(true)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [adding, setAdding] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [message, setMessage] = useState('')
  const [productMessage, setProductMessage] = useState('')

  // Load Dashboard Statistics
  const refreshStats = async () => {
    const data = await getSellerDashboardStats()
    setStats(data)
  }

  // Load Seller Profile and Products
  useEffect(() => {
    const loadData = async () => {
      try {
        const sellerData = await getSellerDashboard()
        setSeller(sellerData)
      } catch (error) {
        setMessage(error.message)
      }

      try {
        const productData = await getSellerProducts()
        setProducts(productData)
      } catch (error) {
        setProductMessage(error.message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Load Seller Orders
  useEffect(() => {
    const loadSellerOrders = async () => {
      try {
        const data = await getSellerOrders()
        setSellerOrders(data)
      } catch (error) {
        setOrderMessage(error.message)
      } finally {
        setOrdersLoading(false)
      }
    }

    loadSellerOrders()
  }, [])

  // Load Dashboard Statistics
  useEffect(() => {
    const loadSellerStats = async () => {
      try {
        await refreshStats()
      } catch (error) {
        console.error('Seller Statistics Error:', error)
      } finally {
        setStatsLoading(false)
      }
    }

    loadSellerStats()
  }, [])

  // Seller Profile Input Change
  const handleChange = (event) => {
    const { name, value } = event.target

    setSeller((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Update Seller Profile
  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setMessage('')

      const updatedData = await updateSellerDashboard({
        shop_name: seller.shop_name,
        phone: seller.phone,
        address: seller.address,
      })

      setSeller((previous) => ({
        ...previous,
        ...updatedData,
      }))

      setMessage('Shop details updated successfully!')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  // Product Input Change
  const handleProductChange = (event) => {
    const { name, value, type, checked } = event.target

    setProduct((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  // Convert Product Data
  const prepareProductData = () => ({
    ...product,
    price: Number(product.price),
    rating: Number(product.rating),
    total_reviews: Number(product.total_reviews),
    stock_quantity: Number(product.stock_quantity),
  })

  // Add New Product
  const handleAddProduct = async (event) => {
    event.preventDefault()

    try {
      setAdding(true)
      setProductMessage('')

      const productData = prepareProductData()
      const newProduct = await addSellerProduct(productData)

      setProducts((previous) => [...previous, newProduct])
      setProduct({ ...initialProduct })

      await refreshStats()

      setProductMessage('Product added successfully!')
    } catch (error) {
      setProductMessage(error.message)
    } finally {
      setAdding(false)
    }
  }

  // Start Editing Product
  const handleEditProduct = (item) => {
    setEditingId(item.id)

    setProduct({
      title: item.title || '',
      brand: item.brand || '',
      unit: item.unit || '',
      pet_type: item.pet_type || 'Dog',
      category: item.category || 'Food',
      price: item.price ?? '',
      imageUrl: item.imageUrl || '',
      rating: item.rating ?? 0,
      total_reviews: item.total_reviews ?? 0,
      availability: item.availability ?? true,
      stock_quantity: item.stock_quantity ?? 0,
      prescription_note: item.prescription_note || '',
      is_prescription: item.is_prescription ?? false,
    })

    setProductMessage('Editing product: ' + item.title)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // Update Existing Product
  const handleUpdateProduct = async (event) => {
    event.preventDefault()

    if (editingId === null) return

    try {
      setUpdating(true)
      setProductMessage('')

      const productData = prepareProductData()

      const updatedProduct = await updateSellerProduct(
        editingId,
        productData
      )

      setProducts((previous) =>
        previous.map((item) =>
          item.id === editingId ? updatedProduct : item
        )
      )

      setProduct({ ...initialProduct })
      setEditingId(null)

      await refreshStats()

      setProductMessage('Product updated successfully!')
    } catch (error) {
      setProductMessage(error.message)
    } finally {
      setUpdating(false)
    }
  }

  // Cancel Editing
  const handleCancelEdit = () => {
    setProduct({ ...initialProduct })
    setEditingId(null)
    setProductMessage('')
  }

  // Delete Product
  const handleDeleteProduct = async (productId) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this product?'
    )

    if (!confirmDelete) return

    try {
      setDeletingId(productId)
      setProductMessage('')

      await deleteSellerProduct(productId)

      setProducts((previous) =>
        previous.filter((item) => item.id !== productId)
      )

      if (editingId === productId) {
        handleCancelEdit()
      }

      await refreshStats()

      setProductMessage('Product deleted successfully!')
    } catch (error) {
      setProductMessage(error.message)
    } finally {
      setDeletingId(null)
    }
  }

  // Update Seller Order Status
  const handleUpdateOrderStatus = async (orderItemId, newStatus) => {
    try {
      setUpdatingOrderItemId(orderItemId)
      setOrderMessage('')

      await updateSellerOrderStatus(orderItemId, newStatus)

      const updatedOrders = await getSellerOrders()
      setSellerOrders(updatedOrders)

      await refreshStats()

      setOrderMessage('Order status updated successfully!')
    } catch (error) {
      setOrderMessage(error.message)
    } finally {
      setUpdatingOrderItemId(null)
    }
  }

  // Seller Logout
  const handleLogout = () => {
    localStorage.removeItem('sellerAccessToken')
    localStorage.removeItem('sellerRefreshToken')
    window.location.href = '/seller-login'
  }

  if (loading) {
    return <h2>Loading Seller Dashboard...</h2>
  }

  const inputStyle = {
    display: 'block',
    width: '100%',
    padding: '10px',
    marginBottom: '15px',
    boxSizing: 'border-box',
  }

  return (
    <div className="seller-dashboard">

      {/* Navigation Bar */}

      <nav className="seller-navbar">
        <a href="/products">Shop</a>
        <a href="#my-products">My Products</a>
        <a href="#my-orders">My Orders</a>
        <a href="#add-products">Add Products</a>
        <a href="/cart">Cart</a>

        <button type="button" onClick={handleLogout}>
          Seller Logout
        </button>
      </nav>

      <h1>Seller Dashboard</h1>

      <p>Welcome, {seller.username}!</p>

      {/* Dashboard Statistics */}

      <div
        className="seller-section"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '20px',
          marginBottom: '25px',
        }}
      >
        <div className="product-card">
          <h3>Total Products</h3>
          <h2>{statsLoading ? '...' : stats.total_products}</h2>
        </div>

        <div className="product-card">
          <h3>Total Orders</h3>
          <h2>{statsLoading ? '...' : stats.total_orders}</h2>
        </div>

        <div className="product-card">
          <h3>Pending Orders</h3>
          <h2>{statsLoading ? '...' : stats.pending_orders}</h2>
        </div>

        <div className="product-card">
          <h3>Shipped Orders</h3>
          <h2>{statsLoading ? '...' : stats.shipped_orders}</h2>
        </div>
      </div>

      {/* Seller Profile */}

      <div className="seller-section">

        {message && <p>{message}</p>}

        <form onSubmit={handleSubmit}>
          <h2>Shop Details</h2>

          <label>Email</label>
          <input
            value={seller.email}
            readOnly
            style={inputStyle}
          />

          <label>Shop Name</label>
          <input
            name="shop_name"
            value={seller.shop_name}
            onChange={handleChange}
            required
            style={inputStyle}
          />

          <label>Phone</label>
          <input
            name="phone"
            value={seller.phone}
            onChange={handleChange}
            required
            style={inputStyle}
          />

          <label>Address</label>
          <textarea
            name="address"
            value={seller.address}
            onChange={handleChange}
            required
            style={inputStyle}
          />

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

      </div>

      {/* Add / Edit Product */}

      <div id="add-products" className="seller-section">

        <h2>
          {editingId !== null ? '✏️ Edit Product' : '➕ Add New Product'}
        </h2>

        {productMessage && <p>{productMessage}</p>}

        <form
          onSubmit={
            editingId !== null
              ? handleUpdateProduct
              : handleAddProduct
          }
        >

          <label>Product Name</label>
          <input
            name="title"
            value={product.title}
            onChange={handleProductChange}
            placeholder="Enter product name"
            required
            style={inputStyle}
          />

          <label>Brand</label>
          <input
            name="brand"
            value={product.brand}
            onChange={handleProductChange}
            placeholder="Enter brand"
            required
            style={inputStyle}
          />

          <label>Unit</label>
          <input
            name="unit"
            value={product.unit}
            onChange={handleProductChange}
            placeholder="Example: 1 Kg"
            required
            style={inputStyle}
          />

          <label>Pet Type</label>
          <select
            name="pet_type"
            value={product.pet_type}
            onChange={handleProductChange}
            style={inputStyle}
          >
            <option value="Dog">Dog</option>
            <option value="Cat">Cat</option>
            <option value="Bird">Bird</option>
            <option value="Fish">Fish</option>
            <option value="Other">Other</option>
          </select>

          <label>Category</label>
          <select
            name="category"
            value={product.category}
            onChange={handleProductChange}
            style={inputStyle}
          >
            <option value="Food">Food</option>
            <option value="Medicine">Medicine</option>
            <option value="Toys">Toys</option>
            <option value="Accessories">Accessories</option>
            <option value="Grooming">Grooming</option>
          </select>

          <label>Price (₹)</label>
          <input
            type="number"
            name="price"
            value={product.price}
            onChange={handleProductChange}
            placeholder="Enter price"
            min="0.01"
            step="0.01"
            required
            style={inputStyle}
          />

          <label>Stock Quantity</label>
          <input
            type="number"
            name="stock_quantity"
            value={product.stock_quantity}
            onChange={handleProductChange}
            placeholder="Enter available stock"
            min="0"
            step="1"
            required
            style={inputStyle}
          />

          <label>Product Image URL</label>
          <input
            type="url"
            name="imageUrl"
            value={product.imageUrl}
            onChange={handleProductChange}
            placeholder="Enter image URL (optional)"
            style={inputStyle}
          />

          <label>Rating</label>
          <input
            type="number"
            name="rating"
            value={product.rating}
            onChange={handleProductChange}
            min="0"
            max="5"
            step="0.1"
            style={inputStyle}
          />

          <label>Total Reviews</label>
          <input
            type="number"
            name="total_reviews"
            value={product.total_reviews}
            onChange={handleProductChange}
            min="0"
            step="1"
            style={inputStyle}
          />

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="availability"
              checked={product.availability}
              onChange={handleProductChange}
            />
            Product Available
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="is_prescription"
              checked={product.is_prescription}
              onChange={handleProductChange}
            />
            Prescription Required
          </label>

          <label>Prescription Note</label>
          <textarea
            name="prescription_note"
            value={product.prescription_note}
            onChange={handleProductChange}
            placeholder="Enter prescription details if needed"
            style={inputStyle}
          />

          <button
            type="submit"
            disabled={adding || updating}
          >
            {editingId !== null
              ? updating ? 'Updating Product...' : 'Update Product'
              : adding ? 'Adding Product...' : 'Add Product'}
          </button>

          {editingId !== null && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="cancel-button"
            >
              Cancel Editing
            </button>
          )}

        </form>
      </div>

      {/* My Products */}

      <div id="my-products" className="seller-section">

        <h2>🛍️ My Products</h2>

        {products.length === 0 ? (
          <p>No products added yet.</p>
        ) : (
          products.map((item) => (
            <div key={item.id} className="product-card">

              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="seller-product-image"
                />
              )}

              <h3>{item.title}</h3>

              <p>Brand: {item.brand}</p>
              <p>Pet Type: {item.pet_type}</p>
              <p>Category: {item.category}</p>
              <p>Unit: {item.unit}</p>
              <p>Price: ₹{item.price}</p>
              <p>Stock Quantity: {item.stock_quantity ?? 0}</p>

              <p>
                Availability: {item.availability ? 'Available' : 'Not Available'}
              </p>

              <button
                type="button"
                onClick={() => handleEditProduct(item)}
                className="edit-button"
                disabled={deletingId === item.id}
              >
                Edit Product
              </button>

              <button
                type="button"
                onClick={() => handleDeleteProduct(item.id)}
                className="delete-button"
                disabled={deletingId === item.id}
              >
                {deletingId === item.id ? 'Deleting...' : 'Delete Product'}
              </button>

            </div>
          ))
        )}

      </div>

      {/* Seller Orders */}

      <div id="my-orders" className="seller-section">

        <h2>📦 Seller Orders</h2>

        {orderMessage && <p>{orderMessage}</p>}

        {ordersLoading ? (
          <p>Loading seller orders...</p>
        ) : sellerOrders.length === 0 ? (
          <p>No orders received yet.</p>
        ) : (
          sellerOrders.map((item) => (
            <div className="product-card" key={item.order_item_id}>

              <h3>Order #{item.order_id}</h3>

              <p><strong>Product:</strong> {item.product_name}</p>
              <p><strong>Brand:</strong> {item.product_brand}</p>
              <p><strong>Customer:</strong> {item.customer_name}</p>
              <p><strong>Phone:</strong> {item.phone}</p>

              <p>
                <strong>Delivery Address:</strong>{' '}
                {item.address}, {item.city}, {item.state} - {item.pincode}
              </p>

              <p><strong>Quantity:</strong> {item.quantity}</p>

              <p>
                <strong>Price:</strong> ₹
                {Number(item.price).toFixed(2)}
              </p>

              <p>
                <strong>Amount:</strong> ₹
                {Number(item.amount).toFixed(2)}
              </p>

              <p>
                <strong>Status:</strong> {item.status}
              </p>

              {item.status === 'Pending' && (
                <button
                  type="button"
                  disabled={updatingOrderItemId === item.order_item_id}
                  onClick={() =>
                    handleUpdateOrderStatus(item.order_item_id, 'Shipped')
                  }
                >
                  {updatingOrderItemId === item.order_item_id
                    ? 'Updating...'
                    : 'Mark as Shipped'}
                </button>
              )}

              {item.status === 'Shipped' && (
                <button
                  type="button"
                  disabled={updatingOrderItemId === item.order_item_id}
                  onClick={() =>
                    handleUpdateOrderStatus(item.order_item_id, 'Delivered')
                  }
                >
                  {updatingOrderItemId === item.order_item_id
                    ? 'Updating...'
                    : 'Mark as Delivered'}
                </button>
              )}

              {item.status === 'Delivered' && (
                <p>✅ Order delivered successfully!</p>
              )}

            </div>
          ))
        )}

      </div>

      {/* Seller Logout */}

      <button
        type="button"
        onClick={handleLogout}
        className="logout-button"
      >
        Seller Logout
      </button>

    </div>
  )
}

export default SellerDashboard