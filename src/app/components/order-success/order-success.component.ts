import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order-success.component.html',
  styleUrl: './order-success.component.css'
})
export class OrderSuccessComponent implements OnInit, OnDestroy {
  route = inject(ActivatedRoute);

  orderId  = '';
  paymentId = '';

  toastVisible = false;
  toastHiding  = false;
  cardVisible  = false;

  private hideTimer?: any;
  private dismissTimer?: any;

  ngOnInit() {
    this.orderId  = this.route.snapshot.queryParamMap.get('orderId')  || '';
    this.paymentId = this.route.snapshot.queryParamMap.get('paymentId') || '';

    // Card slides up shortly after load
    setTimeout(() => this.cardVisible = true, 50);

    // Toast slides in from the right
    setTimeout(() => this.toastVisible = true, 300);

    // After 4 s the progress bar finishes — start slide-out
    this.hideTimer = setTimeout(() => this.startDismiss(), 4500);
  }

  ngOnDestroy() {
    clearTimeout(this.hideTimer);
    clearTimeout(this.dismissTimer);
  }

  dismissToast() {
    clearTimeout(this.hideTimer);
    this.startDismiss();
  }

  private startDismiss() {
    this.toastHiding  = true;
    this.toastVisible = false;
    // Remove from DOM after transition completes
    this.dismissTimer = setTimeout(() => this.toastHiding = false, 450);
  }
}
