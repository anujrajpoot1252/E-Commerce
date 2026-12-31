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
      const isStaticHost = /\.(github\.io|vercel\.app|netlify\.app|pages\.dev)$/i.test(
        window.location.hostname
      );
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
      const moq = Math.max(1, Number(product.moq || 1));
      const supplierName = product.supplierName ? this.escapeHtml(product.supplierName) : "";
      const supplierUrl = product.supplierUrl && /^https?:\/\//i.test(product.supplierUrl)
        ? this.escapeHtml(product.supplierUrl)
        : "";
      const mode = product.listingMode || "all";
      const showInquiry = mode === "all" || mode === "inquiry";
      const showCart = mode === "all" || mode === "dropship";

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
            ${
              moq > 1 || supplierName
                ? `<p class="b2b-meta">${moq > 1 ? `Min. Order: ${moq} units` : ""}${moq > 1 && supplierName ? " · " : ""}${supplierName ? `Supplier: ${supplierName}` : ""}</p>`
                : ""
            }
          </div>
          <div>
            <div class="product-price">${this.formatINR(product.price)}</div>
            <div class="product-actions">
              ${
                showDetailsButton
                  ? `<button type="button" class="btn-secondary btn-sm" data-action="details" data-id="${safeId}">Details</button>`
                  : ""
              }
              ${
                showInquiry
                  ? `<button type="button" class="btn-secondary btn-sm" data-action="inquiry" data-id="${safeId}">Send Inquiry</button>`
                  : ""
              }
              ${
                supplierUrl
                  ? `<a class="btn-secondary btn-sm supplier-link-btn" href="${supplierUrl}" target="_blank" rel="noopener noreferrer">Supplier</a>`
                  : ""
              }
              ${
                showCart
                  ? `<button type="button" class="btn-add" data-action="add" data-id="${safeId}" ${
                      stock <= 0 ? "disabled" : ""
                    }>
                      ${stock <= 0 ? "Out of stock" : "Add to cart"}
                    </button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    },

    openInquiryModal(product) {
      let dialog = document.getElementById("b2bInquiryDialog");
      if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.id = "b2bInquiryDialog";
        dialog.className = "card payment-dialog";
        dialog.innerHTML = `
          <div class="card-header">
            <h2 class="card-title">Request Best Price / B2B Inquiry</h2>
            <button type="button" class="btn-secondary btn-sm" id="inqCloseBtn">Close</button>
          </div>
          <p class="muted-text payment-dialog-sub" id="inqProductLabel"></p>
          <form id="b2bInquiryForm">
            <input type="hidden" id="inqProductId">
            <input type="hidden" id="inqProductName">
            <div class="form-group">
              <label class="form-label" for="inqBuyerName">Your Name / Business</label>
              <input id="inqBuyerName" class="form-input" required placeholder="Enter your name">
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="inqPhone">Phone / WhatsApp</label>
                <input id="inqPhone" class="form-input" type="tel" required minlength="10" placeholder="9876543210">
              </div>
              <div class="form-group">
                <label class="form-label" for="inqQty">Quantity</label>
                <input id="inqQty" class="form-input" type="number" min="1" value="1" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="inqCity">City</label>
                <input id="inqCity" class="form-input" required placeholder="New Delhi">
              </div>
              <div class="form-group">
                <label class="form-label" for="inqEmail">Email (Optional)</label>
                <input id="inqEmail" class="form-input" type="email" placeholder="buyer@example.com">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="inqMessage">Requirement Notes (Optional)</label>
              <textarea id="inqMessage" class="form-textarea" rows="2" placeholder="Bulk price, delivery timeline, or custom specs"></textarea>
            </div>
            <div class="payment-dialog-actions">
              <button type="button" class="btn-secondary" id="inqCancelBtn">Cancel</button>
              <button type="submit" class="btn" id="inqSubmitBtn">Send Inquiry</button>
            </div>
          </form>
        `;
        document.body.appendChild(dialog);

        const close = () => dialog.close();
        document.getElementById("inqCloseBtn").addEventListener("click", close);
        document.getElementById("inqCancelBtn").addEventListener("click", close);
        document.getElementById("b2bInquiryForm").addEventListener("submit", async (e) => {
          e.preventDefault();
          const btn = document.getElementById("inqSubmitBtn");
          btn.disabled = true;
          btn.textContent = "Sending...";
          try {
            await ShopEaseAPI.submitInquiry({
              productId: document.getElementById("inqProductId").value || null,
              productName: document.getElementById("inqProductName").value,
              buyerName: document.getElementById("inqBuyerName").value.trim(),
              phone: document.getElementById("inqPhone").value.trim(),
              email: document.getElementById("inqEmail").value.trim(),
              city: document.getElementById("inqCity").value.trim(),
              quantity: Number(document.getElementById("inqQty").value || 1),
              message: document.getElementById("inqMessage").value.trim(),
            });
            dialog.close();
            ShopEaseUI.showToast("Inquiry sent! Our B2B team will contact you soon.", "success");
          } catch (err) {
            ShopEaseUI.showToast(err.message || "Could not send inquiry.", "error");
          } finally {
            btn.disabled = false;
            btn.textContent = "Send Inquiry";
          }
        });
      }

      const user = ShopEaseAPI.getUser() || {};
      const moq = Math.max(1, Number(product?.moq || 1));
      document.getElementById("inqProductId").value = product?._id || "";
      document.getElementById("inqProductName").value = product?.name || "General Product";
      document.getElementById("inqProductLabel").textContent = `Product: ${product?.name || "Product"}${moq > 1 ? ` (MOQ: ${moq})` : ""}`;
      document.getElementById("inqBuyerName").value = user.name || "";
      document.getElementById("inqEmail").value = user.email || "";
      document.getElementById("inqQty").value = String(moq);
      document.getElementById("inqQty").min = String(moq);
      document.getElementById("inqMessage").value = "";
      dialog.showModal();
    },

    async handleAddToCart(productId, quantity = 1) {
      try {
        await ShopEaseAPI.addToCart(productId, quantity);
        await this.updateCartBadge();
        this.showToast("Added to cart.", "success");
        return true;
      } catch (err) {
        this.showToast(err.message || "Unable to add item.", "error");
        return false;
      }
    },
  };

  global.ShopEaseUI = ShopEaseUI;
})(window);
