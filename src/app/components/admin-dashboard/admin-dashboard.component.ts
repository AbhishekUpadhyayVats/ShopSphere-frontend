import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription, interval } from 'rxjs';
import { AdminService } from '../../services/admin.service';
import { CatalogService } from '../../services/catalog.service';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, DecimalPipe],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  adminService = inject(AdminService);
  catalogService = inject(CatalogService);
  orderService = inject(OrderService);

  currentTab = 'overview';

  // Live computed stats (always in sync)
  totalOrders = 0;
  totalRevenue = 0;
  totalProducts = 0;
  lastUpdated: Date = new Date();
  loadingDashboard = false;

  // Auto-refresh subscription
  private refreshSub?: Subscription;

  // Orders
  orders: any[] = [];
  loadingOrders = false;
  orderStatuses = ['DRAFT', 'CHECKOUT', 'PAID', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'FAILED'];

  // Products
  products: any[] = [];
  loadingProducts = false;
  savingProduct = false;
  editingProduct: any = null;
  productPage = 0;
  totalProductPages = 1;
  productForm: { name: string; description: string; price: number | null; stock: number | null; categoryId: number | null; imageUrl: string } = 
    { name: '', description: '', price: null, stock: null, categoryId: null, imageUrl: '' };
  imagePreviewValid = false;

  // Categories
  categories: any[] = [];
  loadingCategories = false;
  savingCategory = false;
  editingCategory: any = null;
  categoryForm = { name: '', description: '' };

  // Users
  users: any[] = [];
  loadingUsers = false;

  ngOnInit() {
    this.refreshOverview();
    // Auto-refresh overview every 30 seconds
    this.refreshSub = interval(30000).subscribe(() => {
      this.refreshOverview();
    });
  }

  ngOnDestroy() {
    this.refreshSub?.unsubscribe();
  }

  // Fetch fresh counts from backend and update stats
  refreshOverview() {
    this.loadingDashboard = true;
    // Fetch all orders to compute total orders + revenue
    this.adminService.getAllOrders().subscribe({
      next: (orders) => {
        const active = (orders || []).filter((o: any) =>
          o.status !== 'CANCELLED' && o.status !== 'FAILED'
        );
        this.totalOrders = active.length;
        this.totalRevenue = active.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
        this.lastUpdated = new Date();
        this.loadingDashboard = false;
      },
      error: () => { this.loadingDashboard = false; }
    });
    // Fetch all products to compute total products
    this.catalogService.getAllProducts('', 0, 1000).subscribe({
      next: (res) => {
        this.totalProducts = res.totalElements ?? (res.content?.length ?? (Array.isArray(res) ? res.length : 0));
      },
      error: () => {}
    });
  }

  setTab(tab: string) {
    this.currentTab = tab;
    if (tab === 'overview') this.refreshOverview();
    else if (tab === 'orders') this.loadOrders();
    else if (tab === 'products') { this.loadCategories(); this.loadProducts(); }
    else if (tab === 'categories') this.loadCategories();
    else if (tab === 'users') this.loadUsers();
  }

  // ---- Orders ----
  loadOrders() {
    this.loadingOrders = true;
    this.adminService.getAllOrders().subscribe({
      next: (res) => {
        this.orders = (res || []).map((o: any) => ({
          ...o,
          newStatus: '',
          updatingStatus: false,
          statusError: null,
          confirmingCancel: false,
          cancelling: false,
          stockRestored: false
        }));
        this.loadingOrders = false;
      },
      error: () => { this.orders = []; this.loadingOrders = false; }
    });
  }

  // Terminal statuses — no further changes allowed
  isTerminalStatus(status: string): boolean {
    return ['DELIVERED', 'CANCELLED', 'FAILED'].includes(status);
  }

  // Admin can cancel only DRAFT, CHECKOUT, PAID, PACKED orders (not yet shipped/delivered/cancelled/failed)
  canAdminCancel(status: string): boolean {
    return ['DRAFT', 'CHECKOUT', 'PAID', 'PACKED'].includes(status);
  }

  // Valid next statuses — flow depends on payment method
  getNextStatuses(order: any): string[] {
    const isCOD = order.paymentMethod === 'COD';
    const flow: Record<string, string[]> = isCOD
      ? {
          DRAFT:     ['CHECKOUT', 'CANCELLED'],
          CHECKOUT:  ['PACKED', 'CANCELLED'],
          PACKED:    ['SHIPPED', 'CANCELLED'],
          SHIPPED:   ['DELIVERED'],
          DELIVERED: [],
          CANCELLED: [],
          FAILED:    []
        }
      : {
          DRAFT:     ['CHECKOUT', 'CANCELLED'],
          CHECKOUT:  ['PAID', 'CANCELLED'],
          PAID:      ['PACKED', 'CANCELLED'],
          PACKED:    ['SHIPPED', 'CANCELLED'],
          SHIPPED:   ['DELIVERED'],
          DELIVERED: [],
          CANCELLED: [],
          FAILED:    []
        };
    return flow[order.status] ?? [];
  }

  updateOrderStatus(order: any) {
    if (!order.newStatus) return;
    order.updatingStatus = true;
    order.statusError = null;
    this.orderService.updateOrderStatus(order.id, order.newStatus).subscribe({
      next: (updated) => {
        order.status = updated.status;
        order.newStatus = '';
        order.updatingStatus = false;
        // Restore stock if admin cancelled via dropdown
        if (updated.status === 'CANCELLED') {
          this.restoreStock(order);
        }
      },
      error: () => {
        order.updatingStatus = false;
        order.newStatus = '';
        order.statusError = 'Update failed';
      }
    });
  }

  adminCancelOrder(order: any) {
    if (order.cancelling || order.stockRestored) return;
    order.cancelling = true;
    order.stockRestored = true;
    this.orderService.updateOrderStatus(order.id, 'CANCELLED').subscribe({
      next: (updated) => {
        // Keep order in list but update its status
        order.status = updated.status;
        order.confirmingCancel = false;
        order.cancelling = false;
        // Refresh overview so revenue and order count exclude this cancelled order
        this.refreshOverview();
        // Restore stock
        this.restoreStock(order);
      },
      error: () => {
        order.cancelling = false;
        order.stockRestored = false;
        order.confirmingCancel = false;
        order.statusError = 'Cancel failed';
      }
    });
  }

  // Restore stock for all items in a cancelled order
  private restoreStock(order: any) {
    if (!order.items || order.items.length === 0) return;
    // Deduplicate by productId and sum quantities
    const stockMap = new Map<number, number>();
    order.items.forEach((item: any) => {
      stockMap.set(item.productId, (stockMap.get(item.productId) || 0) + item.quantity);
    });
    stockMap.forEach((quantity, productId) => {
      this.catalogService.increaseStock(productId, quantity).subscribe({
        error: (err) => console.warn(`Stock restore failed for product ${productId}:`, err)
      });
    });
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      DRAFT:     'status-draft',
      CHECKOUT:  'status-pending',
      PAID:      'status-confirmed',
      PACKED:    'status-confirmed',
      SHIPPED:   'status-shipped',
      DELIVERED: 'status-delivered',
      CANCELLED: 'status-cancelled',
      FAILED:    'status-failed'
    };
    return map[status] || 'status-draft';
  }

  // ---- Products ----
  loadProducts() {
    this.loadingProducts = true;
    this.catalogService.getAllProducts('', this.productPage, 10).subscribe({
      next: (res) => {
        this.products = res.content || res;
        this.totalProductPages = res.totalPages || 1;
        this.loadingProducts = false;
      },
      error: () => { this.products = []; this.loadingProducts = false; }
    });
  }

  changeProductPage(page: number) {
    this.productPage = page;
    this.loadProducts();
  }

  saveProduct() {
    if (!this.productForm.name?.trim()) {
      alert('Product name is required.');
      return;
    }
    if (!this.productForm.description?.trim() || this.productForm.description.trim().length < 5) {
      alert('Description is required and must be at least 5 characters.');
      return;
    }
    if (this.productForm.price === null || this.productForm.price === undefined || this.productForm.price <= 0) {
      alert('Price must be greater than 0.');
      return;
    }
    if (!this.productForm.categoryId) {
      alert('Please select a category. If no categories exist, add one first.');
      return;
    }
    this.savingProduct = true;
    const payload = {
      name: this.productForm.name.trim(),
      description: this.productForm.description.trim(),
      price: Number(this.productForm.price),
      stock: Number(this.productForm.stock) || 0,
      categoryId: this.productForm.categoryId,
      imageUrl: this.productForm.imageUrl?.trim() || null
    };

    const req = this.editingProduct
      ? this.catalogService.updateProduct(this.editingProduct.id, payload)
      : this.catalogService.addProduct(payload);

    req.subscribe({
      next: () => {
        this.savingProduct = false;
        this.resetProductForm();
        this.loadProducts();
        this.refreshOverview(); // update total products count
      },
      error: (err) => {
        this.savingProduct = false;
        const msg = err?.error?.message || err?.error || 'Failed to save product. Check all fields and try again.';
        console.error('Add product error:', err);
        alert(msg);
      }
    });
  }

  editProduct(prod: any) {
    this.editingProduct = prod;
    this.imagePreviewValid = !!prod.imageUrl;
    this.productForm = {
      name: prod.name,
      description: prod.description || '',
      price: prod.price,
      stock: prod.stock ?? null,
      categoryId: null,
      imageUrl: prod.imageUrl || ''
    };
    const cat = this.categories.find((c: any) => c.name === prod.categoryName);
    if (cat) this.productForm.categoryId = cat.id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEditProduct() {
    this.editingProduct = null;
    this.resetProductForm();
  }

  deleteProduct(id: number) {
    if (!confirm('Delete this product?')) return;
    this.catalogService.deleteProduct(id).subscribe({
      next: () => { this.loadProducts(); this.refreshOverview(); },
      error: (err) => {
        const msg = err?.error?.message || err?.error || 'Failed to delete product.';
        alert(msg);
      }
    });
  }

  resetProductForm() {
    this.editingProduct = null;
    this.imagePreviewValid = false;
    this.productForm = { name: '', description: '', price: null, stock: null, categoryId: null, imageUrl: '' };
  }

  // ---- Categories ----
  loadCategories() {
    this.loadingCategories = true;
    this.catalogService.getAllCategories().subscribe({
      next: (res) => { this.categories = res || []; this.loadingCategories = false; },
      error: () => { this.categories = []; this.loadingCategories = false; }
    });
  }

  saveCategory() {
    if (!this.categoryForm.name) {
      alert('Category name is required.');
      return;
    }
    this.savingCategory = true;
    const req = this.editingCategory
      ? this.catalogService.updateCategory(this.editingCategory.id, this.categoryForm)
      : this.catalogService.addCategory(this.categoryForm);

    req.subscribe({
      next: () => {
        this.savingCategory = false;
        this.resetCategoryForm();
        this.loadCategories();
      },
      error: (err) => {
        this.savingCategory = false;
        const msg = err?.error?.message || err?.error || 'Failed to save category.';
        alert(msg);
      }
    });
  }

  editCategory(cat: any) {
    this.editingCategory = cat;
    this.categoryForm = { name: cat.name, description: cat.description || '' };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEditCategory() {
    this.editingCategory = null;
    this.resetCategoryForm();
  }

  deleteCategory(id: number) {
    if (!confirm('Delete this category? Products in this category may be affected.')) return;
    this.catalogService.deleteCategory(id).subscribe({
      next: () => this.loadCategories(),
      error: (err) => {
        const msg = err?.error?.message || err?.error || 'Failed to delete category.';
        alert(msg);
      }
    });
  }

  resetCategoryForm() {
    this.editingCategory = null;
    this.categoryForm = { name: '', description: '' };
  }

  // ---- Users ----
  loadUsers() {
    this.loadingUsers = true;
    this.adminService.getAllUsers().subscribe({
      next: (res) => { this.users = res || []; this.loadingUsers = false; },
      error: () => { this.users = []; this.loadingUsers = false; }
    });
  }
}
