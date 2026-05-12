import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-track-order',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, RouterLink],
  templateUrl: './track-order.component.html',
  styleUrl: './track-order.component.css'
})
export class TrackOrderComponent implements OnInit {
  orderService = inject(OrderService);
  authService  = inject(AuthService);
  route        = inject(ActivatedRoute);

  orderId = '';
  orderStatus: any = null;
  loading = false;
  errorMsg = '';

  // Order flow steps matching the real enum
  steps = ['DRAFT', 'CHECKOUT', 'PAID', 'PACKED', 'SHIPPED', 'DELIVERED'];

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['orderId']) {
        this.orderId = params['orderId'];
        this.trackOrder();
      }
    });
  }

  trackOrder() {
    if (!this.orderId) return;
    this.loading = true;
    this.errorMsg = '';
    this.orderStatus = null;

    const isAdmin = this.authService.getRole() === 'ADMIN';

    const source$ = isAdmin
      ? this.orderService.getAllOrders()
      : this.orderService.getMyOrders();

    source$.subscribe({
      next: (orders) => {
        const found = orders.find((o: any) => String(o.id) === String(this.orderId));
        if (found) {
          this.orderStatus = found;
        } else {
          this.errorMsg = isAdmin
            ? 'Order not found. Please check the Order ID.'
            : 'Order not found. Please check the Order ID and make sure it belongs to your account.';
        }
        this.loading = false;
      },
      error: () => {
        this.errorMsg = 'Could not fetch orders. Please make sure you are logged in.';
        this.loading = false;
      }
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

  getStepClass(step: string): string {
    if (!this.orderStatus) return '';
    const status = this.orderStatus.status;

    if (status === 'CANCELLED' || status === 'FAILED') {
      return step === 'DRAFT' ? 'failed' : '';
    }

    const order = ['DRAFT', 'CHECKOUT', 'PAID', 'PACKED', 'SHIPPED', 'DELIVERED'];
    const currentIdx = order.indexOf(status);
    const stepIdx = order.indexOf(step);

    if (stepIdx < currentIdx) return 'completed';
    if (stepIdx === currentIdx) return 'active';
    return '';
  }

  isCompleted(step: string): boolean {
    return this.getStepClass(step) === 'completed';
  }
}
