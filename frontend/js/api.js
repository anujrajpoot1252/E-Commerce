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
  const PUBLIC_API_ORIGIN = "https://shopease-backend-d36b.onrender.com";
  const API_ORIGIN = global.SHOPEASE_API_ORIGIN || (isHttpsPublic ? PUBLIC_API_ORIGIN : `http://${hostname}:5000`);
  const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : "";
  const TOKEN_KEY = "shopease_token";
  const USER_KEY = "shopease_user";
  const LOCAL_PRODUCTS_KEY = "shopease_local_products";
  const LOCAL_CART_KEY = "shopease_local_cart";
  const LOCAL_ORDERS_KEY = "shopease_local_orders";
  const LOCAL_USERS_KEY = "shopease_local_users";

  const SEED_USERS = [
    { _id: "local-owner-1", name: "ShopEase Owner", email: "owner@shopease.com", role: "owner", createdAt: "2026-12-01T09:00:00.000Z" },
    { _id: "local-admin-1", name: "ShopEase Admin", email: "admin@shopease.com", role: "admin", createdAt: "2026-12-01T09:05:00.000Z" },
    { _id: "local-user-1", name: "Demo Customer", email: "user@shopease.com", role: "customer", createdAt: "2026-12-02T10:00:00.000Z" },
  ];

  const SEED_PRODUCTS = [
    {
      _id: "seed-1",
      name: "Wireless Noise-Cancelling Headphones",
      description:
        "Over-ear Bluetooth 5.3 headphones with active noise cancellation, 35-hour battery life, and USB-C fast charging.",
      price: 2499,
      category: "Electronics",
      stock: 12,
      image: "images/products/headphones.jpg",
    },
    {
      _id: "seed-2",
      name: "Smart Fitness Watch",
      description:
        "AMOLED fitness tracker with continuous heart-rate monitoring, sleep insights, and 5ATM water resistance.",
      price: 2999,
      category: "Electronics",
      stock: 8,
      image: "images/products/smartwatch.jpg",
    },
    {
      _id: "seed-3",
      name: "RGB Gaming Mouse",
      description:
        "Lightweight 65g wired optical mouse with 12,000 DPI sensor, programmable buttons, and braided cable.",
      price: 899,
      category: "Electronics",
      stock: 15,
      image: "images/products/gaming-mouse.jpg",
    },
    {
      _id: "seed-4",
      name: "Mechanical Keyboard 75%",
      description:
        "Compact tactile mechanical keyboard with hot-swappable switches, PBT keycaps, and aluminum top frame.",
      price: 3499,
      category: "Electronics",
      stock: 6,
      image: "images/products/keyboard.jpg",
    },
    {
      _id: "seed-5",
      name: "Casual Cotton T-Shirt",
      description:
        "220 GSM combed ring-spun cotton crew-neck tee in a relaxed tailored fit for daily wear.",
      price: 499,
      category: "Fashion",
      stock: 25,
      image: "images/products/tshirt.jpg",
    },
    {
      _id: "seed-6",
      name: "Slim Fit Denim Jacket",
      description:
        "Mid-wash stretch denim trucker jacket with metal shank buttons and reinforced chest pockets.",
      price: 1899,
      category: "Fashion",
      stock: 10,
      image: "images/products/denim-jacket.jpg",
    },
    {
      _id: "seed-7",
      name: "Everyday Chino Trousers",
      description:
        "Breathable cotton-twill tapered chinos with concealed coin pocket and wrinkle-resistant finish.",
      price: 1299,
      category: "Fashion",
      stock: 14,
      image: "images/products/chinos.jpg",
    },
    {
      _id: "seed-8",
      name: "Minimalist Leather Wallet",
      description:
        "Full-grain bifold wallet with RFID-shielded lining, six card slots, and slim cash sleeve.",
      price: 799,
      category: "Accessories",
      stock: 20,
      image: "images/products/wallet.jpg",
    },
    {
      _id: "seed-9",
      name: "Polarized Classic Sunglasses",
      description:
        "Acetate frame sunglasses with UV400 polarized lenses and hard protective storage case.",
      price: 1199,
      category: "Accessories",
      stock: 11,
      image: "images/products/sunglasses.webp",
    },
    {
      _id: "seed-10",
      name: "Canvas Laptop Backpack",
      description:
        "Water-repellent 22L commuter pack with padded 16-inch laptop compartment and luggage pass-through.",
      price: 1599,
      category: "Accessories",
      stock: 9,
      image: "images/products/backpack.webp",
    },
    {
      _id: "seed-11",
      name: "Lightweight Running Shoes",
      description:
        "Engineered mesh upper with responsive EVA midsole cushioning built for daily road runs.",
      price: 2799,
      category: "Footwear",
      stock: 7,
      image: "images/products/running-shoes.webp",
    },
    {
      _id: "seed-12",
      name: "Everyday Canvas Sneakers",
      description:
        "Low-top vulcanized rubber sole sneakers with cushioned insole and reinforced toe cap.",
      price: 1499,
      category: "Footwear",
      stock: 16,
      image: "images/products/sneakers.webp",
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

  function createAuthError(message = "Please sign in to continue.") {
    const err = new Error(message);
    err.status = 401;
    return err;
  }

  function isLiveToken(token) {
    return Boolean(token && token !== "local-preview-token");
  }

  function ensureLocalProducts() {
    let items = readJSON(LOCAL_PRODUCTS_KEY, null);
    if (!Array.isArray(items) || items.length === 0) {
      items = SEED_PRODUCTS.map((item) => ({ ...item }));
      writeJSON(LOCAL_PRODUCTS_KEY, items);
      return items;
    }
    const seedById = new Map(SEED_PRODUCTS.map((s) => [s._id, s]));
    let changed = false;
    items = items.map((item) => {
      const seed = seedById.get(item._id);
      if (seed && (!item.image || item.image.startsWith("images/cat-"))) {
        changed = true;
        return { ...item, image: seed.image };
      }
      return item;
    });
    if (changed) writeJSON(LOCAL_PRODUCTS_KEY, items);
    return items;
  }

  function ensureLocalUsers() {
    let users = readJSON(LOCAL_USERS_KEY, null);
    if (!Array.isArray(users) || users.length === 0) {
      users = SEED_USERS.map((u) => ({ ...u }));
      writeJSON(LOCAL_USERS_KEY, users);
    }
    return users;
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

    resolveImageUrl(imagePath) {
      const value = String(imagePath || "").trim();
      if (!value) return "";
      if (/^\/?uploads\//i.test(value) && API_ORIGIN) {
        const normalized = value.startsWith("/") ? value : `/${value}`;
        return `${API_ORIGIN}${normalized}`;
      }
      return value;
    },

    async request(path, options = {}) {
      if (!API_BASE) {
        throw new Error("Backend API offline in public preview");
      }
      const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
      const headers = {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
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
        if (response.status === 401) {
          this.clearAuth();
        }
        const message =
          response.status === 401
            ? "Please sign in again to continue."
            : payload.message || `Request failed (${response.status})`;
        const err = new Error(message);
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
        const liveList = await this.request(`/products${query}`);
        if (!query && Array.isArray(liveList)) {
          writeJSON(LOCAL_PRODUCTS_KEY, liveList);
        }
        return liveList;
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
      const token = this.getToken();
      if (isLiveToken(token)) {
        try {
          return await this.request("/cart");
        } catch (err) {
          if (err.status && (err.status !== 401 || isHttpsPublic)) throw err;
          if (isHttpsPublic) {
            throw new Error("Unable to reach server. Please wait a moment and try again.");
          }
          if (!err.status) this.mode = "local";
        }
      } else if (isHttpsPublic) {
        this.clearAuth();
        throw createAuthError("Please sign in to view your cart.");
      }
      if (this.mode === "checking") await this.checkConnection();
      return getLocalCart();
    },

    async addToCart(productId, quantity = 1, size = "") {
      const token = this.getToken();
      if (isLiveToken(token)) {
        try {
          let targetId = productId;
          if (String(productId).startsWith("seed-")) {
            const localSeed = ensureLocalProducts().find((p) => p._id === productId);
            if (localSeed) {
              const liveProducts = await this.request("/products");
              const match = Array.isArray(liveProducts)
                ? liveProducts.find((p) => p.name === localSeed.name)
                : null;
              if (match && match._id) targetId = match._id;
            }
          }
          return await this.request("/cart/add", {
            method: "POST",
            body: JSON.stringify({ productId: targetId, quantity, size }),
          });
        } catch (err) {
          if (err.status) throw err;
          if (isHttpsPublic) {
            throw new Error("Unable to reach server. Please wait a moment and try again.");
          }
          this.mode = "local";
        }
      } else if (isHttpsPublic) {
        this.clearAuth();
        throw createAuthError("Please sign in to add items to your cart.");
      }

      const products = ensureLocalProducts();
      let product = products.find((p) => p._id === productId);
      if (!product && API_ORIGIN) {
        try {
          product = await this.request(`/products/${encodeURIComponent(productId)}`);
        } catch {
          product = null;
        }
      }
      if (!product) throw new Error("Product not found. Please refresh the page.");

      const chosenSize = String(size || "").trim() || (Array.isArray(product.sizes) && product.sizes[0] ? product.sizes[0] : "");
      const cart = getLocalCart();
      const idx = cart.items.findIndex(
        (i) => i.productId._id === productId && String(i.size || "") === chosenSize
      );
      const nextQty = idx > -1 ? cart.items[idx].quantity + Number(quantity) : Number(quantity);

      if (product.stock < nextQty) {
        throw new Error(`Only ${product.stock} units available in stock`);
      }

      if (idx > -1) {
        cart.items[idx].quantity = nextQty;
      } else {
        cart.items.push({ productId: product, quantity: Number(quantity), price: product.price, size: chosenSize });
      }

      const updated = saveLocalCart(cart.items);
      return { message: "Item added to cart", cart: updated };
    },

    async updateCartItem(productId, quantity) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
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
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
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
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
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
      const token = this.getToken();
      if (isLiveToken(token)) {
        try {
          return await this.request("/orders/create", {
            method: "POST",
            body: JSON.stringify({ shippingAddress, paymentMethod }),
          });
        } catch (err) {
          if (err.status) throw err;
          if (isHttpsPublic) {
            throw new Error("Server is waking up or unreachable. Please try placing your order again in a few seconds.");
          }
          this.mode = "local";
        }
      } else if (isHttpsPublic) {
        this.clearAuth();
        throw createAuthError("Please sign in to place your order.");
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
        size: item.size || "",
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
      const token = this.getToken();
      if (isLiveToken(token)) {
        try {
          return await this.request("/orders/my-orders");
        } catch (err) {
          if (err.status && (err.status !== 401 || isHttpsPublic)) throw err;
          if (isHttpsPublic) {
            throw new Error("Unable to reach server. Please refresh in a few seconds.");
          }
          if (!err.status) this.mode = "local";
        }
      } else if (isHttpsPublic) {
        this.clearAuth();
        throw createAuthError("Please sign in to view your orders.");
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

      if (order.status !== "Placed" && order.status !== "Processing") {
        throw new Error(`Order cannot be cancelled once it is ${order.status}.`);
      }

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

    async requestOrderReturn(orderId, payload) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request(`/orders/${encodeURIComponent(orderId)}/return-request`, {
            method: "POST",
            body: JSON.stringify(payload),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const orders = readJSON(LOCAL_ORDERS_KEY, []);
      const order = orders.find((o) => o._id === orderId);
      if (!order) throw new Error("Order not found");
      if (order.status !== "Delivered") {
        throw new Error("Return or replacement can only be requested after delivery.");
      }

      order.status = payload.requestType === "Return" ? "Return Requested" : "Replacement Requested";
      order.returnRequest = {
        requestType: payload.requestType,
        reason: payload.reason,
        videoUrl: payload.videoUrl || "",
        status: "Requested",
        requestedAt: new Date().toISOString(),
      };
      writeJSON(LOCAL_ORDERS_KEY, orders);
      return { message: `${payload.requestType} request submitted successfully.`, order };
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
        if (isHttpsPublic) {
          throw new Error("Server is waking up. Please try signing in again in a few seconds.");
        }
        this.mode = "local";
        const demoUser = {
          id: "local-user-1",
          name: email.split("@")[0],
          email,
          role: email.startsWith("owner") ? "owner" : email.startsWith("admin") ? "admin" : "customer",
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
        if (isHttpsPublic) {
          throw new Error("Server is waking up. Please try creating your account again in a few seconds.");
        }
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
      if (isLiveToken(token)) {
        const params = new URLSearchParams();
        if (status) params.set("status", status);
        if (search.trim()) params.set("search", search.trim());
        const query = params.toString() ? `?${params.toString()}` : "";
        try {
          return await this.request(`/admin/orders${query}`);
        } catch (err) {
          if (err.status) throw err;
          if (isHttpsPublic) {
            throw new Error("Unable to reach server. Please refresh in a few seconds.");
          }
          this.mode = "local";
        }
      } else if (isHttpsPublic) {
        this.clearAuth();
        throw createAuthError("Admin sign-in required.");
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
      if (isLiveToken(token)) {
        try {
          return await this.request(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
            method: "PUT",
            body: JSON.stringify({ status }),
          });
        } catch (err) {
          if (err.status) throw err;
          if (isHttpsPublic) {
            throw new Error("Unable to reach server. Please try again in a few seconds.");
          }
          this.mode = "local";
        }
      } else if (isHttpsPublic) {
        this.clearAuth();
        throw createAuthError("Admin sign-in required.");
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

    async _saveProduct(method, path, productData, imageFiles) {
      const files = Array.isArray(imageFiles)
        ? imageFiles.filter(Boolean)
        : imageFiles
          ? [imageFiles]
          : [];
      let body;
      if (files.length > 0) {
        body = new FormData();
        Object.entries(productData).forEach(([k, v]) => {
          if ((k === "images" || k === "sizes") && Array.isArray(v)) {
            body.append(k, JSON.stringify(v));
          } else {
            body.append(k, v ?? "");
          }
        });
        files.slice(0, 5).forEach((file) => body.append("imageFiles", file));
      } else {
        body = JSON.stringify(productData);
      }
      return this.request(path, { method, body });
    },

    async _readLocalImages(imageFiles, fallbackList, fallbackUrl) {
      const files = Array.isArray(imageFiles)
        ? imageFiles.filter(Boolean)
        : imageFiles
          ? [imageFiles]
          : [];
      const readOne = (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => resolve("");
          reader.readAsDataURL(file);
        });
      const uploaded = (await Promise.all(files.slice(0, 5).map(readOne))).filter(Boolean);
      const existing = Array.isArray(fallbackList) ? fallbackList.filter(Boolean) : [];
      if (fallbackUrl && !existing.includes(fallbackUrl)) existing.unshift(fallbackUrl);
      const combined = [...new Set([...uploaded, ...existing])].slice(0, 6);
      return { image: combined[0] || "", images: combined };
    },

    async createProduct(productData, imageFiles = null) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this._saveProduct("POST", "/products", productData, imageFiles);
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const { image: localImage, images: localImages } = await this._readLocalImages(
        imageFiles,
        productData.images,
        productData.image
      );
      const products = ensureLocalProducts();
      const newProduct = {
        _id: `prod-${Date.now()}`,
        name: productData.name,
        description: productData.description,
        price: Number(productData.price),
        category: productData.category,
        stock: Number(productData.stock || 0),
        image: localImage,
        images: localImages,
        sizes: Array.isArray(productData.sizes) ? productData.sizes : [],
      };
      products.unshift(newProduct);
      writeJSON(LOCAL_PRODUCTS_KEY, products);
      return { message: "Product added successfully", product: newProduct };
    },

    async updateProduct(id, productData, imageFiles = null) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this._saveProduct("PUT", `/products/${encodeURIComponent(id)}`, productData, imageFiles);
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const { image: localImage, images: localImages } = await this._readLocalImages(
        imageFiles,
        productData.images,
        productData.image
      );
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
        image: localImage,
        images: localImages,
        sizes: Array.isArray(productData.sizes) ? productData.sizes : [],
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

    async getOwnerOverview() {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request("/owner/overview");
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const products = ensureLocalProducts();
      const orders = readJSON(LOCAL_ORDERS_KEY, []);
      const users = ensureLocalUsers();

      const activeOrders = orders.filter((o) => o.status !== "Cancelled");
      const deliveredOrders = orders.filter((o) => o.status === "Delivered");
      const cancelledOrders = orders.filter((o) => o.status === "Cancelled");

      const grossRevenue = activeOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      const deliveredRevenue = deliveredOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      const averageOrderValue = activeOrders.length > 0 ? Math.round(grossRevenue / activeOrders.length) : 0;
      const fulfilmentRate = orders.length > 0 ? Math.round((deliveredOrders.length / orders.length) * 100) : 0;

      const statusCounts = { Placed: 0, Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
      for (const o of orders) {
        if (Object.prototype.hasOwnProperty.call(statusCounts, o.status)) {
          statusCounts[o.status] += 1;
        }
      }

      const categoryMap = new Map();
      for (const p of products) {
        const cat = p.category || "Uncategorized";
        const entry = categoryMap.get(cat) || { category: cat, productCount: 0, totalStock: 0, inventoryValue: 0, lowStockCount: 0 };
        entry.productCount += 1;
        entry.totalStock += Number(p.stock || 0);
        entry.inventoryValue += Number(p.price || 0) * Number(p.stock || 0);
        if (Number(p.stock || 0) <= 5) entry.lowStockCount += 1;
        categoryMap.set(cat, entry);
      }

      const roleCounts = { owner: 0, admin: 0, customer: 0 };
      for (const u of users) {
        const role = u.role || "customer";
        roleCounts[role] = (roleCounts[role] || 0) + 1;
      }

      return {
        metrics: {
          grossRevenue,
          deliveredRevenue,
          averageOrderValue,
          fulfilmentRate,
          totalOrders: orders.length,
          cancelledOrders: cancelledOrders.length,
          totalProducts: products.length,
          totalUsers: users.length,
        },
        roleCounts,
        statusCounts,
        categories: Array.from(categoryMap.values()).sort((a, b) => b.inventoryValue - a.inventoryValue),
        topOrders: activeOrders.slice(0, 5),
      };
    },

    async getOwnerUsers({ role = "", search = "" } = {}) {
      const params = new URLSearchParams();
      if (role && role !== "all") params.set("role", role);
      if (search.trim()) params.set("search", search.trim());
      const query = params.toString() ? `?${params.toString()}` : "";

      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request(`/owner/users${query}`);
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      let users = ensureLocalUsers();
      if (role && role !== "all") {
        users = users.filter((u) => u.role === role);
      }
      const term = search.trim().toLowerCase();
      if (term) {
        users = users.filter(
          (u) => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
        );
      }
      return users;
    },

    async updateUserRole(userId, role) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request(`/owner/users/${encodeURIComponent(userId)}/role`, {
            method: "PATCH",
            body: JSON.stringify({ role }),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const users = ensureLocalUsers();
      const user = users.find((u) => u._id === userId);
      if (!user) throw new Error("User not found");
      if (user.role === "owner") throw new Error("Cannot modify another owner account.");
      user.role = role;
      writeJSON(LOCAL_USERS_KEY, users);
      return { message: `User role updated to ${role}`, user };
    },

    async createPaymentOrder() {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request("/payments/create-order", { method: "POST" });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const cart = getLocalCart();
      if (!cart.items.length) throw new Error("Cart is empty");
      return {
        mode: "sandbox",
        orderId: `local_pay_${Date.now()}`,
        sandboxToken: "local-sandbox",
        amount: Math.round(Number(cart.totalPrice || 0) * 100),
        amountRupees: Number(cart.totalPrice || 0),
        currency: "INR",
      };
    },

    async verifyPayment(payload) {
      const token = this.getToken();
      if (token && token !== "local-preview-token") {
        try {
          return await this.request("/payments/verify", {
            method: "POST",
            body: JSON.stringify(payload),
          });
        } catch (err) {
          if (err.status) throw err;
          this.mode = "local";
        }
      }

      const orderRes = await this.createOrder({
        shippingAddress: payload.shippingAddress,
        paymentMethod: payload.paymentMethod,
      });
      return {
        message: "Payment verified and order placed (local preview)",
        order: orderRes.order,
        payment: {
          transactionId: payload.razorpay_payment_id,
          paymentMethod: payload.paymentMethod,
          status: "Success",
        },
      };
    },

    logout() {
      this.clearAuth();
    },
  };

  global.ShopEaseAPI = ShopEaseAPI;
})(window);
