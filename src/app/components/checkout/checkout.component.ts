import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { CartService } from '../../services/cart.service';

declare var window: any;

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css'
})
export class CheckoutComponent {
  orderService = inject(OrderService);
  cartService = inject(CartService);
  router = inject(Router);

  address = {
    street: '',
    city: '',
    state: '',
    pincode: ''
  };
  
  paymentMethod = 'UPI';
  loading = false;

  getPaymentLabel(method: string): string {
    const labels: Record<string, string> = {
      CARD: 'Credit / Debit Card',
      UPI: 'UPI',
      NETBANKING: 'Netbanking',
      WALLET: 'Wallets',
      COD: 'Cash on Delivery'
    };
    return labels[method] || method;
  }

  placeOrder() {
    if (!this.address.street || !this.address.city || !this.address.state || !this.address.pincode) {
      alert('Please fill in all address fields.');
      return;
    }

    this.loading = true;
    this.orderService.placeOrder(this.address, this.paymentMethod).subscribe({
      next: (orderRes) => {
        if(orderRes.razorpayOrderId) {
          // Online payment — open Razorpay
          this.initRazorpay(orderRes);
        } else {
          // COD or payment service unavailable — go to success
          this.loading = false;
          this.cartService.clearCount();
          this.router.navigate(['/order-success'], { queryParams: { orderId: orderRes.id } });
        }
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || err?.error || 'Failed to place order. Please check your cart and try again.';
        alert(msg);
        console.error(err);
      }
    });
  }

  initRazorpay(orderRes: any) {
    // Amount in paise — must exactly match what the backend sent to Razorpay
    const amountInPaise = Math.round(orderRes.totalAmount * 100);

    // Razorpay test mode cap is ₹5,00,000 (50,000,000 paise)
    // Netbanking in test mode has an even lower cap (~₹1,000)
    // Show a friendly warning instead of letting Razorpay show a cryptic error
    if (amountInPaise > 50000000) {
      this.loading = false;
      alert(`Order amount ₹${orderRes.totalAmount.toFixed(2)} exceeds Razorpay test mode limit of ₹5,00,000. Please reduce your cart quantity.`);
      return;
    }

    const options = {
      key: 'rzp_test_SizPP2CjHUcL5k',
      amount: amountInPaise,
      currency: 'INR',
      name: 'ShopSphere',
      description: 'Order #' + orderRes.id,
      order_id: orderRes.razorpayOrderId,
      handler: (response: any) => {
        this.loading = false;
        this.cartService.clearCount();
        this.router.navigate(['/order-success'], {
          queryParams: { orderId: orderRes.id, paymentId: response.razorpay_payment_id }
        });
      },
      prefill: {
        name: 'ShopSphere User',
        email: 'user@shopsphere.com',
        contact: '9999999999'
      },
      theme: {
        color: '#0f172a'
      },
      modal: {
        ondismiss: () => {
          this.loading = false;
        }
      },
      notes: {
        order_id: orderRes.id
      }
    };

    try {
      const rzp = new window.Razorpay(options);

      // Catch Razorpay payment failures (e.g. amount cap, test mode restrictions)
      rzp.on('payment.failed', (response: any) => {
        this.loading = false;
        const reason = response?.error?.description || response?.error?.reason || 'Payment failed';
        const isAmountError = reason.toLowerCase().includes('amount') || reason.toLowerCase().includes('maximum');
        if (isAmountError) {
          alert(`Payment failed: ${reason}\n\nNote: Razorpay test mode has amount limits per payment method. Try a smaller cart or use UPI/Card instead of Netbanking.`);
        } else {
          alert(`Payment failed: ${reason}`);
        }
      });

      rzp.open();
    } catch (e) {
      this.loading = false;
      alert('Could not open payment gateway. Please refresh and try again.');
    }
  }
}
