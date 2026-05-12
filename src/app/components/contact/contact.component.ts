import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css'
})
export class ContactComponent {
  contactName = '';
  contactMessage = '';

  onSubmit(e: Event) {
    e.preventDefault();
    if (!this.contactName || !this.contactMessage) return;
    
    const email = 'abhi2002upadhyay@gmail.com';
    const subject = encodeURIComponent(`Inquiry from ${this.contactName}`);
    const body = encodeURIComponent(this.contactMessage);
    
    // Cleanly open the user's default mail client prefilled with info
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  }
}
