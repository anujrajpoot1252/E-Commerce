/**
 * ShopEase - Shopping Cart Page Controller
 */

(function () {
  const cartContainer = document.getElementById("cartItemsContainer");
  const subtotalEl = document.getElementById("summarySubtotal");
  const totalEl = document.getElementById("summaryTotal");
  const countEl = document.getElementById("summaryItemCount");
  const checkoutBtn = document.getElementById("proceedCheckoutBtn");
  const clearCartBtn = document.getElementById("clearCartBtn");

  if (!cartContainer) return;

  let currentCart = { items: [], totalPrice: 0 };

  function renderCart() {
    const items = currentCart.items || [];
    const totalCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalPrice = Number(currentCart.totalPrice || 0);

    countEl.textContent = String(totalCount);
    subtotalEl.textContent = ShopEaseUI.formatINR(totalPrice);
    totalEl.textContent = ShopEaseUI.formatINR(totalPrice);

    if (items.length === 0) {
      checkoutBtn.setAttribute("aria-disabled", "true");
      checkoutBtn.classList.add("btn-disabled");
      clearCartBtn.disabled = true;

      cartContainer.innerHTML = `
        <div class="empty-state">
          <h3>Your cart is empty</h3>
          <p>Browse the product catalog to add items before checking out.</p>
          <a href="products.html" class="btn">Browse products</a>
        </div>
      `;
      return;
    }

    checkoutBtn.removeAttribute("aria-disabled");
    checkoutBtn.classList.remove("btn-disabled");
    clearCartBtn.disabled = false;

    cartContainer.innerHTML = items
      .map((item) => {
        const prod = item.productId || {};
        const pid = ShopEaseUI.escapeHtml(prod._id || item.productId);
        const name = ShopEaseUI.escapeHtml(prod.name || "Product");
        const price = Number(item.price || prod.price || 0);
        const qty = Number(item.quantity || 1);
        const stock = Number(prod.stock ?? 99);
        const subtotal = price * qty;

        return `
          <div class="cart-row" data-product-id="${pid}">
            <div class="cart-item-info">
              <div class="cart-item-title">${name}${item.size ? ` <span class="muted-text">(Size: ${ShopEaseUI.escapeHtml(item.size)})</span>` : ""}</div>
              <div class="cart-item-unit">${ShopEaseUI.formatINR(price)} each · In stock: ${stock}</div>
            </div>

            <div class="qty-stepper" aria-label="Quantity selector">
              <button type="button" data-action="dec" data-id="${pid}" data-qty="${qty}">-</button>
              <span>${qty}</span>
              <button type="button" data-action="inc" data-id="${pid}" data-qty="${qty}" ${
                qty >= stock ? "disabled" : ""
              }>+</button>
            </div>

            <div class="cart-row-subtotal">${ShopEaseUI.formatINR(subtotal)}</div>

            <button type="button" class="btn-danger btn-sm" data-action="remove" data-id="${pid}">
              Remove
            </button>
          </div>
        `;
      })
      .join("");
  }

  async function loadCart() {
    try {
      currentCart = await ShopEaseAPI.getCart();
      renderCart();
      await ShopEaseUI.updateCartBadge();
    } catch (err) {
      cartContainer.innerHTML = `<div class="alert alert-error">${ShopEaseUI.escapeHtml(
        err.message || "Failed to load cart."
      )}</div>`;
    }
  }

  cartContainer.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const productId = btn.dataset.id;
    const currentQty = Number(btn.dataset.qty || 1);

    try {
      if (action === "inc") {
        await ShopEaseAPI.updateCartItem(productId, currentQty + 1);
      } else if (action === "dec") {
        if (currentQty <= 1) {
          await ShopEaseAPI.removeFromCart(productId);
        } else {
          await ShopEaseAPI.updateCartItem(productId, currentQty - 1);
        }
      } else if (action === "remove") {
        await ShopEaseAPI.removeFromCart(productId);
        ShopEaseUI.showToast("Item removed from cart.", "info");
      }
      await loadCart();
    } catch (err) {
      ShopEaseUI.showToast(err.message || "Could not update cart.", "error");
    }
  });

  clearCartBtn.addEventListener("click", async () => {
    try {
      await ShopEaseAPI.clearCart();
      ShopEaseUI.showToast("Cart cleared.", "info");
      await loadCart();
    } catch (err) {
      ShopEaseUI.showToast(err.message || "Could not clear cart.", "error");
    }
  });

  document.addEventListener("DOMContentLoaded", async () => {
    await ShopEaseUI.initShell();
    await loadCart();
  });
})();
