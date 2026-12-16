/**
 * ShopEase - Frontend REST API Client
 * Connects to the Node.js + Express REST API (http://localhost:5000/api)
 * and falls back to local browser storage when the backend server is offline.
 */

(function (global) {
  const hostname =
    global.location && global.location.hostname ? global.location.hostname : "localhost";
  const isHttpsPublic =
    global.location && global.location.protocol === "https:" && hostname !== "localhost";
  const API_ORIGIN = global.SHOPEASE_API_ORIGIN || (isHttpsPublic ? "" : `http://${hostname}:5000`);
  const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : "";
  const TOKEN_KEY = "shopease_token";
  const USER_KEY = "shopease_user";
  const LOCAL_PRODUCTS_KEY = "shopease_local_products";
  const LOCAL_CART_KEY = "shopease_local_cart";
  const LOCAL_ORDERS_KEY = "shopease_local_orders";

  const SEED_PRODUCTS = [
    {
      _id: "seed-1",
      name: "Wireless Noise-Cancelling Headphones",
      description:
        "Over-ear Bluetooth 5.3 headphones with active noise cancellation, 35-hour battery life, and USB-C fast charging.",
      price: 2499,
      category: "Electronics",
      stock: 12,
      image: "images/cat-electronics.svg",
    },
    {
      _id: "seed-2",
      name: "Smart Fitness Watch",
      description:
        "AMOLED fitness tracker with continuous heart-rate monitoring, sleep insights, and 5ATM water resistance.",
      price: 2999,
      category: "Electronics",
      stock: 8,
      image: "images/cat-electronics.svg",
    },
    {
      _id: "seed-3",
      name: "RGB Gaming Mouse",
      description:
        "Lightweight 65g wired optical mouse with 12,000 DPI sensor, programmable buttons, and braided cable.",
      price: 899,
      category: "Electronics",
      stock: 15,
      image: "images/cat-electronics.svg",
    },
    {
      _id: "seed-4",
      name: "Mechanical Keyboard 75%",
      description:
        "Compact tactile mechanical keyboard with hot-swappable switches, PBT keycaps, and aluminum top frame.",
      price: 3499,
      category: "Electronics",
      stock: 6,
      image: "images/cat-electronics.svg",
    },
    {
      _id: "seed-5",
      name: "Casual Cotton T-Shirt",
      description:
        "220 GSM combed ring-spun cotton crew-neck tee in a relaxed tailored fit for daily wear.",
      price: 499,
      category: "Fashion",
      stock: 25,
      image: "images/cat-fashion.svg",
    },
    {
      _id: "seed-6",
      name: "Slim Fit Denim Jacket",
      description:
        "Mid-wash stretch denim trucker jacket with metal shank buttons and reinforced chest pockets.",
      price: 1899,
      category: "Fashion",
      stock: 10,
      image: "images/cat-fashion.svg",
    },
    {
      _id: "seed-7",
      name: "Everyday Chino Trousers",
      description:
        "Breathable cotton-twill tapered chinos with concealed coin pocket and wrinkle-resistant finish.",
      price: 1299,
      category: "Fashion",
      stock: 14,
      image: "images/cat-fashion.svg",
    },
    {
      _id: "seed-8",
      name: "Minimalist Leather Wallet",
      description:
        "Full-grain bifold wallet with RFID-shielded lining, six card slots, and slim cash sleeve.",
      price: 799,
      category: "Accessories",
      stock: 20,
      image: "images/cat-accessories.svg",
    },
    {
      _id: "seed-9",
      name: "Polarized Classic Sunglasses",
      description:
        "Acetate frame sunglasses with UV400 polarized lenses and hard protective storage case.",
      price: 1199,
      category: "Accessories",
      stock: 11,
      image: "images/cat-accessories.svg",
    },
    {
      _id: "seed-10",
      name: "Canvas Laptop Backpack",
      description:
        "Water-repellent 22L commuter pack with padded 16-inch laptop compartment and luggage pass-through.",
      price: 1599,
      category: "Accessories",
      stock: 9,
      image: "images/cat-accessories.svg",
    },
    {
      _id: "seed-11",
      name: "Lightweight Running Shoes",
      description:
        "Engineered mesh upper with responsive EVA midsole cushioning built for daily road runs.",
      price: 2799,
      category: "Footwear",
      stock: 7,
      image: "images/cat-footwear.svg",
    },
    {
      _id: "seed-12",
      name: "Everyday Canvas Sneakers",
      description:
        "Low-top vulcanized rubber sole sneakers with cushioned insole and reinforced toe cap.",
      price: 1499,
      category: "Footwear",
      stock: 16,
      image: "images/cat-footwear.svg",
    },
  ];

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function ensureLocalProducts() {
    let items = readJSON(LOCAL_PRODUCTS_KEY, null);
    if (!Array.isArray(items) || items.length === 0) {
      items = SEED_PRODUCTS.map((item) => ({ ...item }));
      writeJSON(LOCAL_PRODUCTS_KEY, items);
    }
    return items;
  }

  function getLocalCart() {
    const products = ensureLocalProducts();
    const cart = readJSON(LOCAL_CART_KEY, { items: [], totalPrice: 0 });
    const hydratedItems = (cart.items || [])
      .map((entry) => {
        const pid = typeof entry.productId === "object" ? entry.productId._id : entry.productId;
        const product = products.find((p) => p._id === pid);
        if (!product) return null;
        return {
          productId: product,
          quantity: entry.quantity,
          price: product.price,
        };
      })
      .filter(Boolean);

    const totalPrice = hydratedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return { items: hydratedItems, totalPrice };
  }

  function saveLocalCart(items) {
    const compact = items.map((item) => ({
      productId: typeof item.productId === "object" ? item.productId._id : item.productId,
      quantity: item.quantity,
      price: item.price,
    }));
    const totalPrice = compact.reduce((sum, item) => sum + item.price * item.quantity, 0);
    writeJSON(LOCAL_CART_KEY, { items: compact, totalPrice });
    return getLocalCart();
  }

  const ShopEaseAPI = {
    mode: "checking",

    getToken() {
      return localStorage.getItem(TOKEN_KEY) || "";
    },

    getUser() {
      return readJSON(USER_KEY, null);
    },

    setAuth(user, token) {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      if (user) writeJSON(USER_KEY, user);
    },

    clearAuth() {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },

    async syncPhpSession() {
      if (this.getToken()) return;
      try {
        const res = await fetch("../php/session_status.php", { credentials: "same-origin" });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.loggedIn && data.token) {
          this.setAuth(data.user, data.token);
        }
      } catch {
        // Ignore when not served by PHP
      }
    },

    async request(path, options = {}) {
      if (!API_BASE) {
        throw new Error("Backend API offline in public preview");
      }
      const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      };
      const token = this.getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const err = new Error(payload.message || `Request failed (${response.status})`);
        err.status = response.status;
        throw err;
      }
      this.mode = "live";
      return payload;
    },

    async checkConnection() {
      if (!API_ORIGIN) {
        this.mode = "local";
        return this.mode;
      }
      try {
        const res = await fetch(`${API_ORIGIN}/`, { method: "GET" });
        this.mode = res.ok ? "live" : "local";
      } catch {
        this.mode = "local";
      }
      return this.mode;
    },

    async getProducts({ search = "", category = "all", sort = "" } = {}) {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category && category.toLowerCase() !== "all") params.set("category", category);
      if (sort) params.set("sort", sort);
      const query = params.toString() ? `?${params.toString()}` : "";

      try {
        return await this.request(`/products${query}`);
      } catch (err) {
        if (err.status) throw err;
        this.mode = "local";
        let list = ensureLocalProducts();
        const term = search.trim().toLowerCase();
        if (term) {
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(term) ||
              p.description.toLowerCase().includes(term)
          );
        }
        if (category && category.toLowerCase() !== "all") {
          list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
        }
        if (sort === "price_asc") list = [...list].sort((a, b) => a.price - b.price);
        if (sort === "price_desc") list = [...list].sort((a, b) => b.price - a.price);
        return list;
      }
    },

    async getProductById(id) {
      try {
        return await this.request(`/products/${encodeURIComponent(id)}`);
      } catch (err) {
        if (err.status) throw err;
        this.mode = "local";
        const product = ensureLocalProducts().find((p) => p._id === id);
        if (!product) throw new Error("Product not found");
        return product;
      }
    },

    async getCart() {
      if (this.getToken()) {
        try {
          return await this.request("/cart");
        } catch (err) {
          if (err.status && err.status !== 401) throw err;
          if (!err.status) this.mode = "local";
        }
      }
      if (this.mode === "checking") await this.checkConnection();
      return getLocalCart();
    },

    async addToCart(productId, quantity = 1) {
      if (this.getToken()) {
        try {
          return await this.request("/cart/add", {
            method: "POST",
            body: JSON.stringify({ productId, quantity }),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const product = products.find((p) => p._id === productId);
      if (!product) throw new Error("Product not found");

      const cart = getLocalCart();
      const idx = cart.items.findIndex((i) => i.productId._id === productId);
      const nextQty = idx > -1 ? cart.items[idx].quantity + Number(quantity) : Number(quantity);

      if (product.stock < nextQty) {
        throw new Error(`Only ${product.stock} units available in stock`);
      }

      if (idx > -1) {
        cart.items[idx].quantity = nextQty;
      } else {
        cart.items.push({ productId: product, quantity: Number(quantity), price: product.price });
      }

      const updated = saveLocalCart(cart.items);
      return { message: "Item added to cart", cart: updated };
    },

    async updateCartItem(productId, quantity) {
      if (this.getToken()) {
        try {
          return await this.request("/cart/update", {
            method: "PUT",
            body: JSON.stringify({ productId, quantity }),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const product = products.find((p) => p._id === productId);
      const cart = getLocalCart();
      const nextQty = Number(quantity);

      if (nextQty <= 0) {
        cart.items = cart.items.filter((i) => i.productId._id !== productId);
      } else {
        if (!product || product.stock < nextQty) {
          throw new Error(`Only ${product ? product.stock : 0} units available in stock`);
        }
        const idx = cart.items.findIndex((i) => i.productId._id === productId);
        if (idx > -1) cart.items[idx].quantity = nextQty;
      }

      const updated = saveLocalCart(cart.items);
      return { message: "Cart updated", cart: updated };
    },

    async removeFromCart(productId) {
      if (this.getToken()) {
        try {
          return await this.request(`/cart/remove/${encodeURIComponent(productId)}`, {
            method: "DELETE",
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const cart = getLocalCart();
      cart.items = cart.items.filter((i) => i.productId._id !== productId);
      const updated = saveLocalCart(cart.items);
      return { message: "Item removed from cart", cart: updated };
    },

    async clearCart() {
      if (this.getToken()) {
        try {
          return await this.request("/cart/clear", { method: "DELETE" });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      writeJSON(LOCAL_CART_KEY, { items: [], totalPrice: 0 });
      return { message: "Cart cleared successfully" };
    },

    async createOrder({ shippingAddress, paymentMethod = "COD" }) {
      if (this.getToken()) {
        try {
          return await this.request("/orders/create", {
            method: "POST",
            body: JSON.stringify({ shippingAddress, paymentMethod }),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const cart = getLocalCart();
      if (!cart.items.length) {
        throw new Error("Cart is empty");
      }

      for (const item of cart.items) {
        const prod = products.find((p) => p._id === item.productId._id);
        if (!prod || prod.stock < item.quantity) {
          throw new Error(`Not enough stock for: ${item.productId.name}`);
        }
      }

      const orderItems = cart.items.map((item) => ({
        productId: item.productId._id,
        name: item.productId.name,
        price: item.price,
        quantity: item.quantity,
      }));

      for (const item of cart.items) {
        const prod = products.find((p) => p._id === item.productId._id);
        prod.stock -= item.quantity;
      }
      writeJSON(LOCAL_PRODUCTS_KEY, products);

      const order = {
        _id: `ORD-${Date.now().toString().slice(-6)}`,
        items: orderItems,
        shippingAddress,
        totalAmount: cart.totalPrice,
        paymentMethod,
        status: "Placed",
        createdAt: new Date().toISOString(),
      };

      const orders = readJSON(LOCAL_ORDERS_KEY, []);
      orders.unshift(order);
      writeJSON(LOCAL_ORDERS_KEY, orders);
      writeJSON(LOCAL_CART_KEY, { items: [], totalPrice: 0 });

      return { message: "Order placed successfully", order };
    },

    async getMyOrders() {
      if (this.getToken()) {
        try {
          return await this.request("/orders/my-orders");
        } catch (err) {
          if (err.status && err.status !== 401) throw err;
          if (!err.status) this.mode = "local";
        }
      }
      return readJSON(LOCAL_ORDERS_KEY, []);
    },

    async cancelOrder(orderId) {
      if (this.getToken()) {
        try {
          return await this.request(`/orders/cancel/${encodeURIComponent(orderId)}`, {
            method: "PUT",
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const orders = readJSON(LOCAL_ORDERS_KEY, []);
      const order = orders.find((o) => o._id === orderId);
      if (!order) throw new Error("Order not found");
      if (order.status === "Cancelled") throw new Error("Order is already cancelled");

      order.status = "Cancelled";
      writeJSON(LOCAL_ORDERS_KEY, orders);

      const products = ensureLocalProducts();
      for (const item of order.items) {
        const prod = products.find((p) => p._id === item.productId);
        if (prod) prod.stock += item.quantity;
      }
      writeJSON(LOCAL_PRODUCTS_KEY, products);

      return { message: "Order cancelled and stock restored", order };
    },

    async login(email, password) {
      try {
        const res = await this.request("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        this.setAuth(res.user, res.token);
        return res;
      } catch (err) {
        if (err.status) throw err;
        this.mode = "local";
        const demoUser = {
          id: "local-user-1",
          name: email.split("@")[0],
          email,
          role: email.startsWith("admin") ? "admin" : "customer",
        };
        this.setAuth(demoUser, "local-preview-token");
        return { message: "Signed in (local preview)", user: demoUser, token: "local-preview-token" };
      }
    },

    async signup(name, email, password) {
      try {
        return await this.request("/auth/signup", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
      } catch (err) {
        if (err.status) throw err;
        this.mode = "local";
        return {
          message: "Account created (local preview). Please sign in.",
          user: { id: "local-user-1", name, email, role: "customer" },
        };
      }
    },

    async getAdminStats() {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request("/admin/stats");
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const orders = readJSON(LOCAL_ORDERS_KEY, []);
      const totalRevenue = orders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

      return {
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue,
        totalCustomers: 1,
      };
    },

    async getAllOrders({ status = "", search = "" } = {}) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        const params = new URLSearchParams();
        if (status) params.set("status", status);
        if (search.trim()) params.set("search", search.trim());
        const query = params.toString() ? `?${params.toString()}` : "";
        try {
          return await this.request(`/admin/orders${query}`);
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      let orders = readJSON(LOCAL_ORDERS_KEY, []);
      if (status) {
        orders = orders.filter((o) => o.status === status);
      }
      const term = search.trim().toLowerCase();
      if (term) {
        orders = orders.filter((o) => {
          const id = String(o._id || "").toLowerCase();
          const name = String(o.userId?.name || "Demo Customer").toLowerCase();
          const email = String(o.userId?.email || "").toLowerCase();
          return id.includes(term) || name.includes(term) || email.includes(term);
        });
      }
      return orders;
    },

    async updateOrderStatus(orderId, status) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
            method: "PUT",
            body: JSON.stringify({ status }),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const orders = readJSON(LOCAL_ORDERS_KEY, []);
      const order = orders.find((o) => o._id === orderId);
      if (!order) throw new Error("Order not found");

      const prevStatus = order.status;
      if (prevStatus !== "Cancelled" && status === "Cancelled") {
        const products = ensureLocalProducts();
        for (const item of order.items || []) {
          const prod = products.find((p) => p._id === item.productId);
          if (prod) prod.stock += Number(item.quantity || 0);
        }
        writeJSON(LOCAL_PRODUCTS_KEY, products);
      } else if (prevStatus === "Cancelled" && status !== "Cancelled") {
        const products = ensureLocalProducts();
        for (const item of order.items || []) {
          const prod = products.find((p) => p._id === item.productId);
          if (!prod || prod.stock < Number(item.quantity || 0)) {
            throw new Error(`Insufficient stock to reactivate order for: ${item.name}`);
          }
        }
        for (const item of order.items || []) {
          const prod = products.find((p) => p._id === item.productId);
          prod.stock -= Number(item.quantity || 0);
        }
        writeJSON(LOCAL_PRODUCTS_KEY, products);
      }

      order.status = status;
      writeJSON(LOCAL_ORDERS_KEY, orders);
      return { message: `Order status updated to ${status}`, order };
    },

    async createProduct(productData) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request("/products", {
            method: "POST",
            body: JSON.stringify(productData),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const newProduct = {
        _id: `prod-${Date.now()}`,
        name: productData.name,
        description: productData.description,
        price: Number(productData.price),
        category: productData.category,
        stock: Number(productData.stock || 0),
        image: productData.image || "",
      };
      products.unshift(newProduct);
      writeJSON(LOCAL_PRODUCTS_KEY, products);
      return { message: "Product added successfully", product: newProduct };
    },

    async updateProduct(id, productData) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request(`/products/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(productData),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const idx = products.findIndex((p) => p._id === id);
      if (idx === -1) throw new Error("Product not found");

      products[idx] = {
        ...products[idx],
        name: productData.name,
        description: productData.description,
        price: Number(productData.price),
        category: productData.category,
        stock: Number(productData.stock || 0),
        image: productData.image || "",
      };
      writeJSON(LOCAL_PRODUCTS_KEY, products);
      return { message: "Product updated successfully", product: products[idx] };
    },

    async deleteProduct(id) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request(`/products/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const next = products.filter((p) => p._id !== id);
      if (next.length === products.length) throw new Error("Product not found");
      writeJSON(LOCAL_PRODUCTS_KEY, next);
      return { message: "Product deleted successfully" };
    },

    logout() {
      this.clearAuth();
    },
  };

  global.ShopEaseAPI = ShopEaseAPI;
})(window);
