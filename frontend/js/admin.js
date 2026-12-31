/**
 * ShopEase - Admin Dashboard Controller
 * Connects to ShopEaseAPI (Node.js REST API with localStorage preview fallback).
 */

(function () {
  const ORDER_STATUSES = ["Placed", "Processing", "Shipped", "Delivered", "Cancelled"];
  const INQUIRY_STATUSES = ["New", "Contacted", "Forwarded", "Closed"];

  const PAGE_TITLES = {
    overview: "Overview",
    products: "Products",
    orders: "Orders",
    inquiries: "B2B Inquiries",
  };

  const state = {
    products: [],
    orders: [],
    inquiries: [],
    stats: {
      totalProducts: 0,
      totalOrders: 0,
      totalRevenue: 0,
      totalCustomers: 0,
    },
    activePage: "overview",
  };

  const els = {};

  function cacheElements() {
    els.loginView = document.getElementById("loginView");
    els.dashboardView = document.getElementById("dashboardView");
    els.adminLogin = document.getElementById("adminLogin");
    els.email = document.getElementById("email");
    els.password = document.getElementById("password");
    els.loginError = document.getElementById("loginError");
    els.adminName = document.getElementById("adminName");
    els.adminAvatar = document.querySelector(".admin-chip .avatar");
    els.logoutBtn = document.getElementById("logoutBtn");
    els.pageTitle = document.getElementById("pageTitle");
    els.notice = document.getElementById("notice");
    els.sideLinks = document.querySelectorAll(".side-link[data-page]");
    els.pages = {
      overview: document.getElementById("overviewPage"),
      products: document.getElementById("productsPage"),
      orders: document.getElementById("ordersPage"),
      inquiries: document.getElementById("inquiriesPage"),
    };
    els.statProducts = document.getElementById("statProducts");
    els.statOrders = document.getElementById("statOrders");
    els.statRevenue = document.getElementById("statRevenue");
    els.statUsers = document.getElementById("statUsers");
    els.recentOrders = document.getElementById("recentOrders");
    els.lowStockTable = document.getElementById("lowStockTable");
    els.productsTable = document.getElementById("productsTable");
    els.productSearch = document.getElementById("productSearch");
    els.productCount = document.getElementById("productCount");
    els.ordersTable = document.getElementById("ordersTable");
    els.orderSearch = document.getElementById("orderSearch");
    els.orderFilter = document.getElementById("orderFilter");
    els.inquiriesTable = document.getElementById("inquiriesTable");
    els.inquirySearch = document.getElementById("inquirySearch");
    els.inquiryFilter = document.getElementById("inquiryFilter");
    els.quickAdd = document.getElementById("quickAdd");
    els.addProductBtn = document.getElementById("addProductBtn");
    els.productDialog = document.getElementById("productDialog");
    els.productForm = document.getElementById("productForm");
    els.modalTitle = document.getElementById("modalTitle");
    els.closeModal = document.getElementById("closeModal");
    els.cancelModal = document.getElementById("cancelModal");
    els.productId = document.getElementById("productId");
    els.productName = document.getElementById("productName");
    els.productDescription = document.getElementById("productDescription");
    els.productPrice = document.getElementById("productPrice");
    els.productStock = document.getElementById("productStock");
    els.productCategory = document.getElementById("productCategory");
    els.productListingMode = document.getElementById("productListingMode");
    els.productMoq = document.getElementById("productMoq");
    els.productSupplierName = document.getElementById("productSupplierName");
    els.productCommission = document.getElementById("productCommission");
    els.productSupplierUrl = document.getElementById("productSupplierUrl");
    els.productImage = document.getElementById("productImage");
    els.productImageFile = document.getElementById("productImageFile");
    els.productImagePreviewWrap = document.getElementById("productImagePreviewWrap");
    els.productImagePreview = document.getElementById("productImagePreview");
    els.clearImageFile = document.getElementById("clearImageFile");
    els.productFormError = document.getElementById("productFormError");
    els.orderDialog = document.getElementById("orderDialog");
    els.orderModalTitle = document.getElementById("orderModalTitle");
    els.orderModalBody = document.getElementById("orderModalBody");
    els.closeOrderModal = document.getElementById("closeOrderModal");
    els.dismissOrderModal = document.getElementById("dismissOrderModal");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatINR(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
  }

  function formatDate(dateStr) {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function shortOrderId(id) {
    const str = String(id || "");
    if (str.length <= 10) return str;
    return "#" + str.slice(-6).toUpperCase();
  }

  function getCategoryFallbackImage(category) {
    const cat = String(category || "").toLowerCase();
    if (cat === "electronics") return "images/cat-electronics.svg";
    if (cat === "fashion") return "images/cat-fashion.svg";
    if (cat === "accessories") return "images/cat-accessories.svg";
    if (cat === "footwear") return "images/cat-footwear.svg";
    return "images/cat-electronics.svg";
  }

  let noticeTimer = null;
  function showNotice(message, type = "success") {
    if (!els.notice) return;
    els.notice.textContent = message;
    els.notice.className = `notice visible ${type}`;
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      els.notice.className = "notice";
      els.notice.textContent = "";
    }, 3600);
  }

  function switchPage(pageName) {
    if (!els.pages[pageName]) return;
    state.activePage = pageName;
    els.pageTitle.textContent = PAGE_TITLES[pageName] || "Admin";

    els.sideLinks.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === pageName);
    });

    Object.entries(els.pages).forEach(([key, section]) => {
      section.classList.toggle("hidden", key !== pageName);
    });
  }

  function setAuthenticatedView(user) {
    els.loginView.classList.add("hidden");
    els.dashboardView.classList.remove("hidden");
    const displayName = user?.name || "Administrator";
    els.adminName.innerHTML = `${escapeHtml(displayName)}<small>Admin</small>`;
    if (els.adminAvatar) {
      els.adminAvatar.textContent = displayName.charAt(0).toUpperCase() || "A";
    }
  }

  function setLoggedOutView() {
    els.dashboardView.classList.add("hidden");
    els.loginView.classList.remove("hidden");
    els.loginError.textContent = "";
    els.adminLogin.reset();
  }

  function renderStats() {
    els.statProducts.textContent = String(state.stats.totalProducts ?? 0);
    els.statOrders.textContent = String(state.stats.totalOrders ?? 0);
    els.statRevenue.textContent = formatINR(state.stats.totalRevenue ?? 0);
    els.statUsers.textContent = String(state.stats.totalCustomers ?? 0);
  }

  function renderStatusBadge(status) {
    const safe = String(status || "Placed");
    const cls = safe.toLowerCase();
    return `<span class="badge badge-${escapeHtml(cls)}">${escapeHtml(safe)}</span>`;
  }

  function getCustomerLabel(order) {
    if (order.userId && typeof order.userId === "object") {
      return order.userId.name || order.userId.email || "Customer";
    }
    return "Customer";
  }

  function renderRecentOrders() {
    const recent = state.orders.slice(0, 5);
    if (!recent.length) {
      els.recentOrders.innerHTML = `<tr><td colspan="5" class="empty-cell">No orders placed yet</td></tr>`;
      return;
    }

    els.recentOrders.innerHTML = recent
      .map(
        (order) => `
        <tr>
          <td>
            <button type="button" class="link-mono-btn" data-view-order-id="${escapeHtml(order._id)}">${escapeHtml(shortOrderId(order._id))}</button>
          </td>
          <td>${escapeHtml(getCustomerLabel(order))}</td>
          <td>${escapeHtml(formatDate(order.createdAt))}</td>
          <td><strong>${escapeHtml(formatINR(order.totalAmount))}</strong></td>
          <td>${renderStatusBadge(order.status)}</td>
        </tr>
      `
      )
      .join("");
  }

  function renderLowStock() {
    if (!els.lowStockTable) return;
    const lowItems = state.products
      .filter((p) => Number(p.stock || 0) <= 5)
      .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0))
      .slice(0, 6);

    if (!lowItems.length) {
      els.lowStockTable.innerHTML = `<tr><td colspan="4" class="empty-cell">All products have healthy stock levels</td></tr>`;
      return;
    }

    els.lowStockTable.innerHTML = lowItems
      .map((product) => {
        const stockNum = Number(product.stock || 0);
        const stockClass = stockNum === 0 ? "stock-out" : "stock-low";
        const stockLabel = stockNum === 0 ? "Out of stock" : `${stockNum} left`;
        return `
          <tr>
            <td><strong>${escapeHtml(product.name)}</strong></td>
            <td>${escapeHtml(product.category)}</td>
            <td class="${stockClass}">${escapeHtml(stockLabel)}</td>
            <td>
              <button type="button" class="btn-sm" data-restock-id="${escapeHtml(product._id)}">Restock</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderProductsTable() {
    const term = (els.productSearch.value || "").trim().toLowerCase();
    const filtered = term
      ? state.products.filter(
          (p) =>
            String(p.name || "").toLowerCase().includes(term) ||
            String(p.category || "").toLowerCase().includes(term) ||
            String(p.description || "").toLowerCase().includes(term)
        )
      : state.products;

    els.productCount.textContent = `${filtered.length} product${filtered.length === 1 ? "" : "s"}`;

    if (!filtered.length) {
      els.productsTable.innerHTML = `<tr><td colspan="5" class="empty-cell">No matching products</td></tr>`;
      return;
    }

    els.productsTable.innerHTML = filtered
      .map((product) => {
        const stockNum = Number(product.stock || 0);
        const stockClass =
          stockNum === 0 ? "stock-out" : stockNum <= 5 ? "stock-low" : "stock-ok";
        const stockLabel = stockNum === 0 ? "Out of stock" : `${stockNum} in stock`;
        const resolved = product.image && ShopEaseAPI.resolveImageUrl ? ShopEaseAPI.resolveImageUrl(product.image) : product.image;
        const imgSrc = resolved || getCategoryFallbackImage(product.category);

        return `
          <tr>
            <td>
              <div class="product-cell">
                <img class="product-thumb" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(product.name)}" onerror="this.src='${escapeHtml(getCategoryFallbackImage(product.category))}'">
                <div>
                  <span class="product-title">${escapeHtml(product.name)}</span>
                  <span class="product-desc">${escapeHtml(product.description)}</span>
                </div>
              </div>
            </td>
            <td>${escapeHtml(product.category)}</td>
            <td><strong>${escapeHtml(formatINR(product.price))}</strong></td>
            <td class="${stockClass}">${escapeHtml(stockLabel)}</td>
            <td>
              <div class="action-group">
                <button type="button" class="btn-sm" data-edit-id="${escapeHtml(product._id)}">Edit</button>
                <button type="button" class="btn-danger-sm" data-delete-id="${escapeHtml(product._id)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderOrdersTable() {
    const term = (els.orderSearch.value || "").trim().toLowerCase();
    const statusFilter = els.orderFilter.value || "";

    const filtered = state.orders.filter((order) => {
      if (statusFilter && order.status !== statusFilter) return false;
      if (!term) return true;
      const id = String(order._id || "").toLowerCase();
      const customer = getCustomerLabel(order).toLowerCase();
      const email = String(order.userId?.email || "").toLowerCase();
      return id.includes(term) || customer.includes(term) || email.includes(term);
    });

    if (!filtered.length) {
      els.ordersTable.innerHTML = `<tr><td colspan="7" class="empty-cell">No matching orders</td></tr>`;
      return;
    }

    els.ordersTable.innerHTML = filtered
      .map((order) => {
        const itemCount = (order.items || []).reduce(
          (sum, item) => sum + Number(item.quantity || 0),
          0
        );
        const options = ORDER_STATUSES.map(
          (s) =>
            `<option value="${escapeHtml(s)}" ${order.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`
        ).join("");

        return `
          <tr>
            <td class="mono">${escapeHtml(shortOrderId(order._id))}</td>
            <td>
              <div><strong>${escapeHtml(getCustomerLabel(order))}</strong></div>
              ${order.userId?.email ? `<div class="muted">${escapeHtml(order.userId.email)}</div>` : ""}
            </td>
            <td>${itemCount} item${itemCount === 1 ? "" : "s"}</td>
            <td>${escapeHtml(formatDate(order.createdAt))}</td>
            <td><strong>${escapeHtml(formatINR(order.totalAmount))}</strong></td>
            <td>
              <select class="status-select" data-order-status-id="${escapeHtml(order._id)}" aria-label="Order status">
                ${options}
              </select>
            </td>
            <td>
              <button type="button" class="btn-sm" data-view-order-id="${escapeHtml(order._id)}">View</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function openOrderModal(orderId) {
    const order = state.orders.find((o) => o._id === orderId);
    if (!order || !els.orderDialog) return;

    const addr = order.shippingAddress || {};
    const addressLine = [addr.address, addr.city].filter(Boolean).join(", ") || "Not provided";
    const items = Array.isArray(order.items) ? order.items : [];

    els.orderModalTitle.textContent = `Order ${shortOrderId(order._id)}`;
    els.orderModalBody.innerHTML = `
      <div class="order-meta-grid">
        <div class="order-meta-card">
          <h4>Customer</h4>
          <p><strong>${escapeHtml(getCustomerLabel(order))}</strong></p>
          ${order.userId?.email ? `<p class="muted">${escapeHtml(order.userId.email)}</p>` : ""}
        </div>
        <div class="order-meta-card">
          <h4>Status and payment</h4>
          <p>${renderStatusBadge(order.status)}</p>
          <p class="muted order-meta-sub">${escapeHtml(order.paymentMethod || "COD")} · ${escapeHtml(formatDate(order.createdAt))}</p>
        </div>
        <div class="order-meta-card full">
          <h4>Shipping address</h4>
          <p>${escapeHtml(addressLine)}</p>
          ${addr.phone ? `<p class="muted">Phone: ${escapeHtml(addr.phone)}</p>` : ""}
        </div>
      </div>
      <div class="order-items-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${
              items.length
                ? items
                    .map(
                      (item) => `
                <tr>
                  <td><strong>${escapeHtml(item.name)}</strong></td>
                  <td>${Number(item.quantity || 0)}</td>
                  <td>${escapeHtml(formatINR(item.price))}</td>
                  <td><strong>${escapeHtml(formatINR(Number(item.price || 0) * Number(item.quantity || 0)))}</strong></td>
                </tr>
              `
                    )
                    .join("")
                : `<tr><td colspan="4" class="empty-cell">No line items recorded</td></tr>`
            }
          </tbody>
        </table>
        <div class="order-total-row">
          <span>Order total</span>
          <span>${escapeHtml(formatINR(order.totalAmount))}</span>
        </div>
      </div>
    `;

    els.orderDialog.showModal();
  }

  async function refreshDashboardData() {
    try {
      const [stats, products, orders, inquiries] = await Promise.all([
        ShopEaseAPI.getAdminStats(),
        ShopEaseAPI.getProducts(),
        ShopEaseAPI.getAllOrders(),
        ShopEaseAPI.getInquiries().catch(() => []),
      ]);

      state.stats = stats;
      state.products = Array.isArray(products) ? products : [];
      state.orders = Array.isArray(orders) ? orders : [];
      state.inquiries = Array.isArray(inquiries) ? inquiries : [];

      renderStats();
      renderRecentOrders();
      renderLowStock();
      renderProductsTable();
      renderOrdersTable();
      renderInquiriesTable();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        ShopEaseAPI.logout();
        setLoggedOutView();
        els.loginError.textContent = err.message || "Session expired. Please sign in again.";
        return;
      }
      showNotice(err.message || "Failed to load admin dashboard data.", "error");
    }
  }

  function renderInquiriesTable() {
    if (!els.inquiriesTable) return;
    const term = (els.inquirySearch?.value || "").trim().toLowerCase();
    const statusFilter = els.inquiryFilter?.value || "";

    const filtered = state.inquiries.filter((inq) => {
      const matchesStatus = !statusFilter || inq.status === statusFilter;
      const matchesSearch =
        !term ||
        String(inq.buyerName || "").toLowerCase().includes(term) ||
        String(inq.phone || "").toLowerCase().includes(term) ||
        String(inq.city || "").toLowerCase().includes(term) ||
        String(inq.productName || "").toLowerCase().includes(term) ||
        String(inq.supplierName || "").toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });

    if (!filtered.length) {
      els.inquiriesTable.innerHTML = '<tr><td colspan="7" class="empty-cell">No B2B inquiries yet</td></tr>';
      return;
    }

    els.inquiriesTable.innerHTML = filtered
      .map((inq) => {
        const options = INQUIRY_STATUSES.map(
          (st) => `<option value="${st}" ${inq.status === st ? "selected" : ""}>${st}</option>`
        ).join("");
        return `
          <tr>
            <td><strong>${escapeHtml(inq.buyerName)}</strong><br><small class="muted">${escapeHtml(inq.phone)}</small></td>
            <td>${escapeHtml(inq.productName)}${inq.message ? `<br><small class="muted">${escapeHtml(inq.message)}</small>` : ""}</td>
            <td>${Number(inq.quantity || 1)}</td>
            <td>${escapeHtml(inq.city)}</td>
            <td>${escapeHtml(inq.supplierName || "—")}</td>
            <td>${escapeHtml(formatDate(inq.createdAt))}</td>
            <td>
              <select class="status-select" data-inquiry-id="${escapeHtml(inq._id)}">${options}</select>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function updateImagePreview(src) {
    if (!els.productImagePreviewWrap || !els.productImagePreview) return;
    const clean = String(src || "").trim();
    if (!clean) {
      els.productImagePreviewWrap.classList.add("hidden");
      els.productImagePreview.removeAttribute("src");
      return;
    }
    const resolved = ShopEaseAPI.resolveImageUrl ? ShopEaseAPI.resolveImageUrl(clean) : clean;
    els.productImagePreview.src = resolved;
    els.productImagePreviewWrap.classList.remove("hidden");
  }

  function openProductModal(product = null) {
    els.productFormError.textContent = "";
    if (els.productImageFile) els.productImageFile.value = "";
    if (product) {
      els.modalTitle.textContent = "Edit product";
      els.productId.value = product._id;
      els.productName.value = product.name || "";
      els.productDescription.value = product.description || "";
      els.productPrice.value = product.price ?? "";
      els.productStock.value = product.stock ?? 0;
      els.productCategory.value = product.category || "";
      if (els.productListingMode) els.productListingMode.value = product.listingMode || "all";
      if (els.productMoq) els.productMoq.value = product.moq || 1;
      if (els.productSupplierName) els.productSupplierName.value = product.supplierName || "";
      if (els.productCommission) els.productCommission.value = product.commissionRate || "";
      if (els.productSupplierUrl) els.productSupplierUrl.value = product.supplierUrl || "";
      els.productImage.value = product.image || "";
      updateImagePreview(product.image || "");
    } else {
      els.modalTitle.textContent = "Add product";
      els.productForm.reset();
      els.productId.value = "";
      if (els.productListingMode) els.productListingMode.value = "all";
      if (els.productMoq) els.productMoq.value = "1";
      updateImagePreview("");
    }
    els.productDialog.showModal();
  }

  function closeProductModal() {
    els.productDialog.close();
    if (els.productImageFile) els.productImageFile.value = "";
    updateImagePreview("");
    els.productFormError.textContent = "";
  }

  function bindEvents() {
    els.adminLogin.addEventListener("submit", async (event) => {
      event.preventDefault();
      els.loginError.textContent = "";
      const submitBtn = els.adminLogin.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Signing in...";

      try {
        const res = await ShopEaseAPI.login(
          els.email.value.trim(),
          els.password.value
        );
        if (!res.user || (res.user.role !== "admin" && res.user.role !== "owner")) {
          ShopEaseAPI.logout();
          throw new Error("Access denied. Administrator account required.");
        }
        setAuthenticatedView(res.user);
        switchPage("overview");
        await refreshDashboardData();
      } catch (err) {
        els.loginError.textContent = err.message || "Sign in failed.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign in";
      }
    });

    els.logoutBtn.addEventListener("click", () => {
      ShopEaseAPI.logout();
      setLoggedOutView();
    });

    els.sideLinks.forEach((btn) => {
      btn.addEventListener("click", () => {
        switchPage(btn.dataset.page);
      });
    });

    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchPage(btn.dataset.goto);
      });
    });

    els.productSearch.addEventListener("input", renderProductsTable);
    els.orderSearch.addEventListener("input", renderOrdersTable);
    els.orderFilter.addEventListener("change", renderOrdersTable);
    if (els.inquirySearch) els.inquirySearch.addEventListener("input", renderInquiriesTable);
    if (els.inquiryFilter) els.inquiryFilter.addEventListener("change", renderInquiriesTable);
    if (els.inquiriesTable) {
      els.inquiriesTable.addEventListener("change", async (event) => {
        const select = event.target.closest("select[data-inquiry-id]");
        if (!select) return;
        const id = select.dataset.inquiryId;
        select.disabled = true;
        try {
          await ShopEaseAPI.updateInquiry(id, { status: select.value });
          const target = state.inquiries.find((i) => i._id === id);
          if (target) target.status = select.value;
          showNotice(`Inquiry updated to ${select.value}`);
        } catch (err) {
          showNotice(err.message || "Failed to update inquiry", "error");
        } finally {
          select.disabled = false;
        }
      });
    }

    els.quickAdd.addEventListener("click", () => openProductModal(null));
    els.addProductBtn.addEventListener("click", () => openProductModal(null));
    els.closeModal.addEventListener("click", closeProductModal);
    els.cancelModal.addEventListener("click", closeProductModal);

    if (els.productImageFile) {
      els.productImageFile.addEventListener("change", () => {
        const file = els.productImageFile.files && els.productImageFile.files[0];
        if (!file) {
          updateImagePreview(els.productImage.value);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => updateImagePreview(reader.result);
        reader.readAsDataURL(file);
      });
    }

    if (els.productImage) {
      els.productImage.addEventListener("input", () => {
        if (!els.productImageFile || !els.productImageFile.files || !els.productImageFile.files.length) {
          updateImagePreview(els.productImage.value);
        }
      });
    }

    if (els.clearImageFile) {
      els.clearImageFile.addEventListener("click", () => {
        if (els.productImageFile) els.productImageFile.value = "";
        updateImagePreview(els.productImage.value);
      });
    }

    if (els.closeOrderModal) {
      els.closeOrderModal.addEventListener("click", () => els.orderDialog.close());
    }
    if (els.dismissOrderModal) {
      els.dismissOrderModal.addEventListener("click", () => els.orderDialog.close());
    }

    els.recentOrders.addEventListener("click", (event) => {
      const viewBtn = event.target.closest("[data-view-order-id]");
      if (viewBtn) openOrderModal(viewBtn.dataset.viewOrderId);
    });

    if (els.lowStockTable) {
      els.lowStockTable.addEventListener("click", (event) => {
        const restockBtn = event.target.closest("[data-restock-id]");
        if (!restockBtn) return;
        const product = state.products.find((p) => p._id === restockBtn.dataset.restockId);
        if (product) openProductModal(product);
      });
    }

    els.ordersTable.addEventListener("click", (event) => {
      const viewBtn = event.target.closest("[data-view-order-id]");
      if (viewBtn) openOrderModal(viewBtn.dataset.viewOrderId);
    });

    els.productForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      els.productFormError.textContent = "";

      const payload = {
        name: els.productName.value.trim(),
        description: els.productDescription.value.trim(),
        price: Number(els.productPrice.value),
        stock: Number(els.productStock.value),
        category: els.productCategory.value.trim(),
        listingMode: els.productListingMode ? els.productListingMode.value : "all",
        moq: els.productMoq ? Math.max(1, Number(els.productMoq.value || 1)) : 1,
        supplierName: els.productSupplierName ? els.productSupplierName.value.trim() : "",
        commissionRate: els.productCommission ? els.productCommission.value.trim() : "",
        supplierUrl: els.productSupplierUrl ? els.productSupplierUrl.value.trim() : "",
        image: els.productImage.value.trim(),
      };

      const editId = els.productId.value.trim();
      const imageFile =
        els.productImageFile && els.productImageFile.files && els.productImageFile.files[0]
          ? els.productImageFile.files[0]
          : null;
      const saveBtn = els.productForm.querySelector('button[type="submit"]');
      saveBtn.disabled = true;

      try {
        if (editId) {
          await ShopEaseAPI.updateProduct(editId, payload, imageFile);
          showNotice("Product updated");
        } else {
          await ShopEaseAPI.createProduct(payload, imageFile);
          showNotice("Product added");
        }
        closeProductModal();
        await refreshDashboardData();
      } catch (err) {
        els.productFormError.textContent = err.message || "Failed to save product";
      } finally {
        saveBtn.disabled = false;
      }
    });

    els.productsTable.addEventListener("click", async (event) => {
      const editBtn = event.target.closest("[data-edit-id]");
      if (editBtn) {
        const product = state.products.find((p) => p._id === editBtn.dataset.editId);
        if (product) openProductModal(product);
        return;
      }

      const deleteBtn = event.target.closest("[data-delete-id]");
      if (deleteBtn) {
        const id = deleteBtn.dataset.deleteId;
        const product = state.products.find((p) => p._id === id);
        const label = product ? `"${product.name}"` : "this product";
        if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;

        try {
          await ShopEaseAPI.deleteProduct(id);
          showNotice("Product deleted");
          await refreshDashboardData();
        } catch (err) {
          showNotice(err.message || "Failed to delete product", "error");
        }
      }
    });

    els.ordersTable.addEventListener("change", async (event) => {
      const select = event.target.closest("[data-order-status-id]");
      if (!select) return;
      const orderId = select.dataset.orderStatusId;
      const nextStatus = select.value;
      select.disabled = true;

      try {
        await ShopEaseAPI.updateOrderStatus(orderId, nextStatus);
        showNotice(`Order ${shortOrderId(orderId)} updated to ${nextStatus}`);
        await refreshDashboardData();
      } catch (err) {
        showNotice(err.message || "Failed to update order status", "error");
        await refreshDashboardData();
      } finally {
        select.disabled = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    cacheElements();
    bindEvents();

    await ShopEaseAPI.syncPhpSession();
    const token = ShopEaseAPI.getToken();
    const user = ShopEaseAPI.getUser();

    if (token && user && (user.role === "admin" || user.role === "owner")) {
      setAuthenticatedView(user);
      await refreshDashboardData();
    } else {
      setLoggedOutView();
    }
  });
})();
