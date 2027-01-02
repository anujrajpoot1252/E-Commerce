/**
 * ShopEase - Shared UI Helpers & Components
 */

(function (global) {
  function ensureToastStack() {
    let stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toastStack";
      stack.className = "toast-stack";
      document.body.appendChild(stack);
    }
    return stack;
  }

  const ShopEaseUI = {
    escapeHtml(value) {
      return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },

    formatINR(amount) {
      return "₹" + Number(amount || 0).toLocaleString("en-IN");
    },

    showToast(message, type = "info") {
      const stack = ensureToastStack();
      const toast = document.createElement("div");
      toast.className = `toast ${type}`;
      toast.textContent = message;
      stack.appendChild(toast);
      setTimeout(() => {
        toast.remove();
      }, 3200);
    },

    async initShell() {
      await ShopEaseAPI.syncPhpSession();

      const toggleBtn = document.getElementById("mobileMenuBtn");
      const navLinks = document.getElementById("navLinks");
      if (toggleBtn && navLinks) {
        toggleBtn.addEventListener("click", () => {
          navLinks.classList.toggle("open");
        });
      }

      this.renderAuthNav();
      await ShopEaseAPI.checkConnection();
      this.renderStatusPill();
      await this.updateCartBadge();
    },

    renderStatusPill() {
      const pill = document.getElementById("apiStatusPill");
      if (!pill) return;
      const isLive = ShopEaseAPI.mode === "live";
      pill.innerHTML = `<span class="status-dot ${isLive ? "" : "local"}"></span>${
        isLive ? "Live API" : "Local preview"
      }`;
    },

    renderAuthNav() {
      const authLink = document.getElementById("navAuthLink");
      if (!authLink) return;
      const user = ShopEaseAPI.getUser();
      const isStaticHost = !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
      if (user) {
        const firstName = user.name ? user.name.split(" ")[0] : "Account";
        if (isStaticHost) {
          authLink.textContent = `${firstName} (Sign out)`;
          authLink.href = "#";
          authLink.onclick = (e) => {
            e.preventDefault();
            ShopEaseAPI.logout();
            window.location.href = "login.html";
          };
        } else {
          authLink.textContent = user.name ? `Account (${firstName})` : "Account";
          authLink.href = "../php/account.php";
        }
      } else {
        authLink.textContent = "Sign in";
        authLink.href = "login.html";
      }
    },

    async updateCartBadge() {
      const badge = document.getElementById("headerCartCount");
      if (!badge) return;
      try {
        const cart = await ShopEaseAPI.getCart();
        const totalItems = (cart.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        badge.textContent = String(totalItems);
      } catch {
        badge.textContent = "0";
      }
    },

    getCategoryFallback(category) {
      const cat = String(category || "").toLowerCase();
      if (cat === "electronics") return "images/cat-electronics.svg";
      if (cat === "fashion") return "images/cat-fashion.svg";
      if (cat === "accessories") return "images/cat-accessories.svg";
      if (cat === "footwear") return "images/cat-footwear.svg";
      return "images/cat-electronics.svg";
    },

    getCategoryImage(product) {
      if (product.image) {
        return global.ShopEaseAPI && global.ShopEaseAPI.resolveImageUrl
          ? global.ShopEaseAPI.resolveImageUrl(product.image)
          : product.image;
      }
      return this.getCategoryFallback(product.category);
    },

    renderProductCard(product, { showDetailsButton = true } = {}) {
      const stock = Number(product.stock || 0);
      let stockClass = "";
      let stockText = `In stock: ${stock}`;
      if (stock <= 0) {
        stockClass = "out";
        stockText = "Out of stock";
      } else if (stock <= 3) {
        stockClass = "low";
        stockText = `Low stock: ${stock}`;
      }

      const safeId = this.escapeHtml(product._id);
      const safeName = this.escapeHtml(product.name);
      const safeCat = this.escapeHtml(product.category || "General");
      const safeDesc = this.escapeHtml(product.description || "");
      const imgPath = this.escapeHtml(this.getCategoryImage(product));
      const fallbackPath = this.escapeHtml(this.getCategoryFallback(product.category));

      return `
        <article class="product-card" data-product-id="${safeId}">
          <div>
            <img class="product-thumb" src="${imgPath}" alt="${safeName}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackPath}'">
            <div class="product-meta">
              <span class="category-tag">${safeCat}</span>
              <span class="stock-label ${stockClass}">${stockText}</span>
            </div>
            <h3 class="product-name">${safeName}</h3>
            <p class="product-desc">${safeDesc}</p>
          </div>
          <div>
            <div class="product-price">${this.formatINR(product.price)}</div>
            <div class="product-actions">
              ${
                showDetailsButton
                  ? `<button type="button" class="btn-secondary btn-sm" data-action="details" data-id="${safeId}">Details</button>`
                  : ""
              }
              <button type="button" class="btn-secondary btn-sm btn-cart-sm" data-action="add" data-id="${safeId}" ${
                stock <= 0 ? "disabled" : ""
              }>
                ${stock <= 0 ? "Out of stock" : "Add to cart"}
              </button>
              <button type="button" class="btn-add btn-buy-now" data-action="buy" data-id="${safeId}" ${
                stock <= 0 ? "disabled" : ""
              }>
                Buy Now
              </button>
            </div>
          </div>
        </article>
      `;
    },

    async handleAddToCart(productId, quantity = 1, size = "", { redirectToCheckout = false } = {}) {
      try {
        await ShopEaseAPI.addToCart(productId, quantity, size);
        await this.updateCartBadge();
        if (redirectToCheckout) {
          window.location.href = "checkout.html";
          return true;
        }
        this.showToast("Added to cart.", "success");
        return true;
      } catch (err) {
        if (err && err.status === 401) {
          this.renderAuthNav();
          this.showToast("Please sign in to continue.", "error");
          const next = redirectToCheckout ? "?next=checkout.html" : "";
          setTimeout(() => {
            window.location.href = `login.html${next}`;
          }, 800);
          return false;
        }
        this.showToast(err.message || "Unable to add item.", "error");
        return false;
      }
    },
  };

  global.ShopEaseUI = ShopEaseUI;
})(window);
