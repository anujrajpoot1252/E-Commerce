/**
 * ShopEase - Owner Panel Controller
 * Executive metrics, category valuation, and team role governance.
 */

(function () {
  const PAGE_TITLES = {
    executive: "Executive Overview",
    team: "Team & Roles",
    categories: "Categories",
  };

  const state = {
    overview: null,
    users: [],
    activePage: "executive",
  };

  const els = {};

  function cacheElements() {
    els.loginView = document.getElementById("loginView");
    els.dashboardView = document.getElementById("dashboardView");
    els.ownerLogin = document.getElementById("ownerLogin");
    els.email = document.getElementById("email");
    els.password = document.getElementById("password");
    els.loginError = document.getElementById("loginError");
    els.ownerName = document.getElementById("ownerName");
    els.ownerAvatar = document.getElementById("ownerAvatar");
    els.logoutBtn = document.getElementById("logoutBtn");
    els.pageTitle = document.getElementById("pageTitle");
    els.notice = document.getElementById("notice");
    els.refreshBtn = document.getElementById("refreshBtn");
    els.sideLinks = document.querySelectorAll(".side-link[data-page]");
    els.pages = {
      executive: document.getElementById("executivePage"),
      team: document.getElementById("teamPage"),
      categories: document.getElementById("categoriesPage"),
    };
    els.statGrossRevenue = document.getElementById("statGrossRevenue");
    els.statDeliveredRevenue = document.getElementById("statDeliveredRevenue");
    els.statAov = document.getElementById("statAov");
    els.statFulfilment = document.getElementById("statFulfilment");
    els.statTotalUsers = document.getElementById("statTotalUsers");
    els.statRoleSummary = document.getElementById("statRoleSummary");
    els.statusBreakdownTable = document.getElementById("statusBreakdownTable");
    els.topOrdersTable = document.getElementById("topOrdersTable");
    els.usersTable = document.getElementById("usersTable");
    els.userSearch = document.getElementById("userSearch");
    els.roleFilter = document.getElementById("roleFilter");
    els.categoriesTable = document.getElementById("categoriesTable");
  }

  function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, (char) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[char] || char;
    });
  }

  function formatMoney(amount) {
    return `\u20B9${Number(amount || 0).toLocaleString("en-IN")}`;
  }

  function formatDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function showNotice(text, type = "success") {
    els.notice.textContent = text;
    els.notice.className = `notice show ${type}`;
    clearTimeout(showNotice.timer);
    showNotice.timer = setTimeout(() => {
      els.notice.className = "notice";
    }, 3200);
  }

  function switchPage(page) {
    if (!els.pages[page]) return;
    state.activePage = page;
    els.pageTitle.textContent = PAGE_TITLES[page] || "Executive Overview";
    els.sideLinks.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === page);
    });
    Object.entries(els.pages).forEach(([key, section]) => {
      section.classList.toggle("hidden", key !== page);
    });
  }

  function renderExecutive() {
    const data = state.overview;
    if (!data) return;

    const m = data.metrics || {};
    const roles = data.roleCounts || {};
    els.statGrossRevenue.textContent = formatMoney(m.grossRevenue);
    els.statDeliveredRevenue.textContent = formatMoney(m.deliveredRevenue);
    els.statAov.textContent = formatMoney(m.averageOrderValue);
    els.statFulfilment.textContent = `Fulfilment rate: ${m.fulfilmentRate || 0}%`;
    els.statTotalUsers.textContent = String(m.totalUsers ?? 0);
    els.statRoleSummary.textContent = `${roles.owner || 0} owner · ${roles.admin || 0} admin · ${roles.customer || 0} customer`;

    const statuses = Object.entries(data.statusCounts || {});
    els.statusBreakdownTable.innerHTML = statuses.length
      ? statuses
          .map(
            ([status, count]) => `
            <tr>
              <td><span class="badge ${escapeHtml(status.toLowerCase())}">${escapeHtml(status)}</span></td>
              <td><strong>${count}</strong></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="2" class="empty">No order data yet.</td></tr>`;

    const topOrders = data.topOrders || [];
    els.topOrdersTable.innerHTML = topOrders.length
      ? topOrders
          .map((o) => {
            const idShort = String(o._id || "").slice(-6).toUpperCase();
            const customer = o.userId?.name || o.shippingAddress?.fullName || "Customer";
            return `
              <tr>
                <td>#${escapeHtml(idShort)}</td>
                <td>${escapeHtml(customer)}</td>
                <td>${formatMoney(o.totalAmount)}</td>
                <td><span class="badge ${escapeHtml((o.status || "placed").toLowerCase())}">${escapeHtml(o.status)}</span></td>
              </tr>`;
          })
          .join("")
      : `<tr><td colspan="4" class="empty">No active orders yet.</td></tr>`;

    const categories = data.categories || [];
    els.categoriesTable.innerHTML = categories.length
      ? categories
          .map(
            (cat) => `
            <tr>
              <td><strong>${escapeHtml(cat.category)}</strong></td>
              <td>${cat.productCount}</td>
              <td>${cat.totalStock}</td>
              <td>${cat.lowStockCount > 0 ? `<span class="badge cancelled">${cat.lowStockCount} low</span>` : `<span class="badge delivered">Healthy</span>`}</td>
              <td><strong>${formatMoney(cat.inventoryValue)}</strong></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="5" class="empty">No categories found.</td></tr>`;
  }

  function renderUsers() {
    const query = (els.userSearch.value || "").trim().toLowerCase();
    const roleFilter = els.roleFilter.value;

    const filtered = state.users.filter((u) => {
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesQuery =
        !query ||
        String(u.name || "").toLowerCase().includes(query) ||
        String(u.email || "").toLowerCase().includes(query);
      return matchesRole && matchesQuery;
    });

    if (!filtered.length) {
      els.usersTable.innerHTML = `<tr><td colspan="5" class="empty">No matching accounts.</td></tr>`;
      return;
    }

    els.usersTable.innerHTML = filtered
      .map((u) => {
        const isOwner = u.role === "owner";
        const badgeClass = isOwner ? "delivered" : u.role === "admin" ? "processing" : "placed";
        const actionBtn = isOwner
          ? `<span class="muted">Protected</span>`
          : u.role === "admin"
            ? `<button class="ghost-btn" data-user-id="${escapeHtml(u._id)}" data-next-role="customer" type="button">Demote to Customer</button>`
            : `<button class="primary-btn" data-user-id="${escapeHtml(u._id)}" data-next-role="admin" type="button">Promote to Admin</button>`;

        return `
          <tr>
            <td><strong>${escapeHtml(u.name)}</strong></td>
            <td>${escapeHtml(u.email)}</td>
            <td><span class="badge ${badgeClass}">${escapeHtml(u.role)}</span></td>
            <td>${formatDate(u.createdAt)}</td>
            <td>${actionBtn}</td>
          </tr>`;
      })
      .join("");
  }

  async function loadDashboardData() {
    const [overview, users] = await Promise.all([
      window.ShopEaseAPI.getOwnerOverview(),
      window.ShopEaseAPI.getOwnerUsers(),
    ]);
    state.overview = overview;
    state.users = Array.isArray(users) ? users : [];
    renderExecutive();
    renderUsers();
  }

  function showDashboard(user) {
    els.loginView.classList.add("hidden");
    els.dashboardView.classList.remove("hidden");
    const displayName = user.name || "Store Owner";
    els.ownerName.innerHTML = `${escapeHtml(displayName)}<small>Owner</small>`;
    els.ownerAvatar.textContent = displayName.charAt(0).toUpperCase();
  }

  function showLogin() {
    els.dashboardView.classList.add("hidden");
    els.loginView.classList.remove("hidden");
  }

  function bindEvents() {
    els.sideLinks.forEach((btn) => {
      btn.addEventListener("click", () => switchPage(btn.dataset.page));
    });

    els.refreshBtn.addEventListener("click", async () => {
      try {
        await loadDashboardData();
        showNotice("Executive metrics refreshed.");
      } catch (err) {
        showNotice(err.message || "Failed to refresh metrics.", "error");
      }
    });

    els.userSearch.addEventListener("input", renderUsers);
    els.roleFilter.addEventListener("change", renderUsers);

    els.usersTable.addEventListener("click", async (event) => {
      const btn = event.target.closest("button[data-user-id]");
      if (!btn) return;
      const userId = btn.dataset.userId;
      const nextRole = btn.dataset.nextRole;
      btn.disabled = true;
      try {
        const res = await window.ShopEaseAPI.updateUserRole(userId, nextRole);
        await loadDashboardData();
        showNotice(res.message || `Updated role to ${nextRole}`);
      } catch (err) {
        showNotice(err.message || "Failed to update role.", "error");
      } finally {
        btn.disabled = false;
      }
    });

    els.ownerLogin.addEventListener("submit", async (event) => {
      event.preventDefault();
      els.loginError.textContent = "";
      try {
        const res = await window.ShopEaseAPI.login(els.email.value.trim(), els.password.value);
        if (!res.user || res.user.role !== "owner") {
          window.ShopEaseAPI.logout();
          els.loginError.textContent = "Owner account required to access this panel.";
          return;
        }
        showDashboard(res.user);
        await loadDashboardData();
      } catch (err) {
        els.loginError.textContent = err.message || "Sign in failed.";
      }
    });

    els.logoutBtn.addEventListener("click", () => {
      window.ShopEaseAPI.logout();
      showLogin();
    });
  }

  async function init() {
    cacheElements();
    bindEvents();

    const user = window.ShopEaseAPI.getUser();
    const token = window.ShopEaseAPI.getToken();
    if (user && token && user.role === "owner") {
      showDashboard(user);
      try {
        await loadDashboardData();
      } catch (err) {
        showNotice(err.message || "Could not load owner data.", "error");
      }
    } else {
      showLogin();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
