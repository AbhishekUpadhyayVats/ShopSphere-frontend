import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../services/catalog.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  catalogService = inject(CatalogService);
  featuredProducts: any[] = [];
  
  banners = [
    {
      title: 'Summer Collection',
      subtitle: 'Discover the latest trends for the sunny season with up to 40% off.',
      img: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1920&auto=format&fit=crop'
    },
    {
      title: 'Tech Gadgets',
      subtitle: 'Upgrade your life with our premium electronics selection.',
      img: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?q=80&w=1920&auto=format&fit=crop'
    },
    {
      title: 'Minimalist Lifestyle',
      subtitle: 'Embrace simplicity with our exclusive minimalist home decor.',
      img: 'https://images.unsplash.com/photo-1449247709967-d4461a6a6103?q=80&w=1920&auto=format&fit=crop'
    }
  ];

  currentSlide = 0;
  slideInterval: any;

  ngOnInit() {
    this.loadFeaturedProducts();
    this.startCarousel();
  }

  ngOnDestroy() {
    if (this.slideInterval) {
      clearInterval(this.slideInterval);
    }
  }

  loadFeaturedProducts() {
    this.catalogService.getAllProducts('', 0, 4).subscribe({
      next: (res) => {
        if(res && res.content) {
           this.featuredProducts = res.content;
        } else if (Array.isArray(res)) {
           this.featuredProducts = res.slice(0,4);
        }
      },
      error: (err) => console.error(err)
    });
  }

  startCarousel() {
    this.slideInterval = setInterval(() => {
      this.currentSlide = (this.currentSlide + 1) % this.banners.length;
    }, 5000);
  }

  setSlide(index: number) {
    this.currentSlide = index;
    clearInterval(this.slideInterval);
    this.startCarousel(); // restart timer
  }
}
