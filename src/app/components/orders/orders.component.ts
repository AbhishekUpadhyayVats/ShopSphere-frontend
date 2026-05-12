import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.css'
})
export class OrdersComponent implements OnInit {
  orderService = inject(OrderService);

  orders: any[] = [];
  loading = true;

  ngOnInit() {
    this.loadOrders();
  }

  loadOrders() {
    this.loading = true;
    this.orderService.getMyOrders().subscribe({
      next: (res) => {
        this.orders = res.sort((a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        this.loading = false;
      },
      error: () => { this.orders = []; this.loading = false; }
    });
  }

  canDelete(status: string): boolean {
    // Can cancel only if order hasn't shipped, been delivered, cancelled, or failed
    return ['DRAFT', 'CHECKOUT', 'PAID', 'PACKED'].includes(status);
  }

  confirmCancel(order: any) {
    order.deleting = true;
    order.cancelError = null;
    this.orderService.deleteOrder(order.id).subscribe({
      next: () => {
        this.orders = this.orders.filter((o: any) => o.id !== order.id);
      },
      error: () => {
        order.deleting = false;
        order.confirmingCancel = false;
        order.cancelError = 'Failed to cancel order. Please try again.';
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
}
