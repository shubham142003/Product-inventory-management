// Uses relative path when served by Spring Boot (http://localhost:8080),
// and falls back to http://localhost:8080 when opened directly via file:// or Live Server.
const API_BASE =
    window.location.protocol === "http:" || window.location.protocol === "https:"
        ? window.location.port === "8080"
            ? "/api/products"
            : "http://localhost:8080/api/products"
        : "http://localhost:8080/api/products";

const LOW_STOCK_THRESHOLD = 10;

let allProducts = [];
let pendingDeleteId = null;
let searchDebounce = null;

// DOM elements
const connectionStatus = document.getElementById("connectionStatus");
const productTableBody = document.getElementById("productTableBody");
const tableCount = document.getElementById("tableCount");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const categorySuggestions = document.getElementById("categorySuggestions");
const stockFilter = document.getElementById("stockFilter");
const refreshBtn = document.getElementById("refreshBtn");
const addProductBtn = document.getElementById("addProductBtn");

// Summary elements
const statTotalProducts = document.getElementById("statTotalProducts");
const statTotalUnits = document.getElementById("statTotalUnits");
const statTotalValue = document.getElementById("statTotalValue");
const statLowStock = document.getElementById("statLowStock");

// Product modal elements
const productModal = document.getElementById("productModal");
const modalTitle = document.getElementById("modalTitle");
const productForm = document.getElementById("productForm");
const formError = document.getElementById("formError");
const saveProductBtn = document.getElementById("saveProductBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

const productIdInput = document.getElementById("productId");
const productNameInput = document.getElementById("productName");
const productSkuInput = document.getElementById("productSku");
const productCategoryInput = document.getElementById("productCategory");
const productQuantityInput = document.getElementById("productQuantity");
const productPriceInput = document.getElementById("productPrice");
const productDescriptionInput = document.getElementById("productDescription");

// Delete modal elements
const deleteModal = document.getElementById("deleteModal");
const deleteProductName = document.getElementById("deleteProductName");
const closeDeleteBtn = document.getElementById("closeDeleteBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

const toastContainer = document.getElementById("toastContainer");

// Helpers
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
}

function formatCurrency(value) {
    const num = Number(value) || 0;
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
    }).format(num);
}

function setStatus(state, label) {
    connectionStatus.className = `status-chip status-${state}`;
    connectionStatus.textContent = label;
}

function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

function showFormError(message) {
    formError.textContent = message;
    formError.classList.remove("hidden");
}

function clearFormError() {
    formError.textContent = "";
    formError.classList.add("hidden");
}

function getStockMeta(quantity) {
    if (quantity <= 0) {
        return { key: "out", label: "Out of Stock", className: "stock-out" };
    }
    if (quantity <= LOW_STOCK_THRESHOLD) {
        return { key: "low", label: "Low Stock", className: "stock-low" };
    }
    return { key: "in", label: "In Stock", className: "stock-in" };
}

// API calls
async function loadProducts() {
    const params = new URLSearchParams();
    const search = searchInput.value.trim();
    const category = categoryFilter.value;

    if (search) params.set("search", search);
    if (category) params.set("category", category);

    const url = params.toString() ? `${API_BASE}?${params}` : API_BASE;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }
        const data = await response.json();
        allProducts = Array.isArray(data) ? data : [];
        setStatus("online", "Backend Connected");
        renderTable();
    } catch (error) {
        console.error("Failed to load products:", error);
        setStatus("offline", "Backend Offline");
        productTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    Could not connect to the Spring Boot backend at <strong>${escapeHtml(API_BASE)}</strong>.
                    Make sure MySQL and the Spring Boot server are running.
                </td>
            </tr>`;
        tableCount.textContent = "Showing 0 products";
    }
}

async function loadSummaryAndCategories() {
    try {
        const [productsRes, categoriesRes] = await Promise.all([
            fetch(API_BASE),
            fetch(`${API_BASE}/categories`),
        ]);

        if (productsRes.ok) {
            const fullList = await productsRes.json();
            updateSummary(Array.isArray(fullList) ? fullList : []);
        }

        if (categoriesRes.ok) {
            const categories = await categoriesRes.json();
            populateCategories(Array.isArray(categories) ? categories : []);
        }
    } catch (error) {
        console.error("Failed to refresh summary/categories:", error);
    }
}

function updateSummary(products) {
    const totalProducts = products.length;
    const totalUnits = products.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
    const totalValue = products.reduce(
        (sum, p) => sum + (Number(p.quantity) || 0) * (Number(p.price) || 0),
        0
    );
    const lowStockCount = products.filter((p) => (Number(p.quantity) || 0) <= LOW_STOCK_THRESHOLD).length;

    statTotalProducts.textContent = totalProducts.toLocaleString();
    statTotalUnits.textContent = totalUnits.toLocaleString();
    statTotalValue.textContent = formatCurrency(totalValue);
    statLowStock.textContent = lowStockCount.toLocaleString();
}

function populateCategories(categories) {
    const currentValue = categoryFilter.value;

    categoryFilter.innerHTML = `<option value="">All Categories</option>`;
    categorySuggestions.innerHTML = "";

    categories.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        if (cat === currentValue) option.selected = true;
        categoryFilter.appendChild(option);

        const datalistOption = document.createElement("option");
        datalistOption.value = cat;
        categorySuggestions.appendChild(datalistOption);
    });
}

function renderTable() {
    const statusChoice = stockFilter.value;
    const filtered = allProducts.filter((product) => {
        if (!statusChoice) return true;
        return getStockMeta(Number(product.quantity) || 0).key === statusChoice;
    });

    if (filtered.length === 0) {
        productTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    No products match your current view. Click <strong>Add Product</strong> to create one.
                </td>
            </tr>`;
        tableCount.textContent = "Showing 0 products";
        return;
    }

    productTableBody.innerHTML = filtered
        .map((product) => {
            const qty = Number(product.quantity) || 0;
            const price = Number(product.price) || 0;
            const total = qty * price;
            const stock = getStockMeta(qty);
            const desc = product.description
                ? `<div class="product-desc" title="${escapeHtml(product.description)}">${escapeHtml(product.description)}</div>`
                : "";

            return `
                <tr>
                    <td><span class="sku-code">${escapeHtml(product.sku)}</span></td>
                    <td>
                        <div class="product-name">${escapeHtml(product.name)}</div>
                        ${desc}
                    </td>
                    <td><span class="category-badge">${escapeHtml(product.category)}</span></td>
                    <td class="num">${qty.toLocaleString()}</td>
                    <td class="num">${formatCurrency(price)}</td>
                    <td class="num">${formatCurrency(total)}</td>
                    <td><span class="stock-badge ${stock.className}">${stock.label}</span></td>
                    <td class="actions-col">
                        <div class="action-group">
                            <button class="btn btn-sm btn-edit" type="button" data-action="edit" data-id="${product.id}">Edit</button>
                            <button class="btn btn-sm btn-delete" type="button" data-action="delete" data-id="${product.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");

    tableCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"}`;
}

// Modal handling
function openAddModal() {
    productForm.reset();
    clearFormError();
    productIdInput.value = "";
    modalTitle.textContent = "Add Product";
    saveProductBtn.textContent = "Save Product";
    productModal.classList.remove("hidden");
    productNameInput.focus();
}

function openEditModal(product) {
    clearFormError();
    productIdInput.value = product.id;
    productNameInput.value = product.name ?? "";
    productSkuInput.value = product.sku ?? "";
    productCategoryInput.value = product.category ?? "";
    productQuantityInput.value = product.quantity ?? 0;
    productPriceInput.value = product.price ?? 0;
    productDescriptionInput.value = product.description ?? "";
    modalTitle.textContent = "Edit Product";
    saveProductBtn.textContent = "Update Product";
    productModal.classList.remove("hidden");
    productNameInput.focus();
}

function closeProductModal() {
    productModal.classList.add("hidden");
}

function openDeleteModal(product) {
    pendingDeleteId = product.id;
    deleteProductName.textContent = `${product.name} (${product.sku})`;
    deleteModal.classList.remove("hidden");
}

function closeDeleteModal() {
    pendingDeleteId = null;
    deleteModal.classList.add("hidden");
}

// Save (Create / Update)
async function handleFormSubmit(event) {
    event.preventDefault();
    clearFormError();

    const id = productIdInput.value;
    const payload = {
        name: productNameInput.value.trim(),
        sku: productSkuInput.value.trim().toUpperCase(),
        category: productCategoryInput.value.trim(),
        quantity: Number(productQuantityInput.value),
        price: Number(productPriceInput.value),
        description: productDescriptionInput.value.trim() || null,
    };

    if (!payload.name || !payload.sku || !payload.category) {
        showFormError("Name, SKU, and Category are required.");
        return;
    }

    if (!Number.isInteger(payload.quantity) || payload.quantity < 0) {
        showFormError("Quantity must be a whole number of 0 or more.");
        return;
    }

    if (Number.isNaN(payload.price) || payload.price < 0) {
        showFormError("Unit price must be 0 or greater.");
        return;
    }

    saveProductBtn.disabled = true;

    try {
        const isEdit = Boolean(id);
        const response = await fetch(isEdit ? `${API_BASE}/${id}` : API_BASE, {
            method: isEdit ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const detail = data.errors
                ? Object.values(data.errors).join(" ")
                : data.message || "Could not save product.";
            showFormError(detail);
            return;
        }

        closeProductModal();
        showToast(isEdit ? "Product updated successfully!" : "Product added successfully!");
        await Promise.all([loadProducts(), loadSummaryAndCategories()]);
    } catch (error) {
        console.error("Save error:", error);
        showFormError("Unable to reach the backend server.");
    } finally {
        saveProductBtn.disabled = false;
    }
}

// Delete
async function handleConfirmDelete() {
    if (!pendingDeleteId) return;

    confirmDeleteBtn.disabled = true;
    try {
        const response = await fetch(`${API_BASE}/${pendingDeleteId}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.message || "Delete failed");
        }

        closeDeleteModal();
        showToast("Product deleted successfully!");
        await Promise.all([loadProducts(), loadSummaryAndCategories()]);
    } catch (error) {
        console.error("Delete error:", error);
        showToast(error.message || "Failed to delete product.", "error");
    } finally {
        confirmDeleteBtn.disabled = false;
    }
}

// Event listeners
addProductBtn.addEventListener("click", openAddModal);
closeModalBtn.addEventListener("click", closeProductModal);
cancelModalBtn.addEventListener("click", closeProductModal);
productForm.addEventListener("submit", handleFormSubmit);

closeDeleteBtn.addEventListener("click", closeDeleteModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
confirmDeleteBtn.addEventListener("click", handleConfirmDelete);

productTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
    const product = allProducts.find((item) => Number(item.id) === id);
    if (!product) return;

    if (button.dataset.action === "edit") {
        openEditModal(product);
    } else if (button.dataset.action === "delete") {
        openDeleteModal(product);
    }
});

searchInput.addEventListener("input", () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(loadProducts, 220);
});

categoryFilter.addEventListener("change", loadProducts);
stockFilter.addEventListener("change", renderTable);
refreshBtn.addEventListener("click", async () => {
    await Promise.all([loadProducts(), loadSummaryAndCategories()]);
    showToast("Inventory refreshed");
});

// Close modals on backdrop click or Escape key
productModal.addEventListener("click", (e) => {
    if (e.target === productModal) closeProductModal();
});
deleteModal.addEventListener("click", (e) => {
    if (e.target === deleteModal) closeDeleteModal();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        closeProductModal();
        closeDeleteModal();
    }
});

// Initial load
(async function init() {
    await Promise.all([loadProducts(), loadSummaryAndCategories()]);
})();
