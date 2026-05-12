import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../services/catalog.service';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.css'
})
export class ProductListComponent implements OnInit, OnDestroy {
  catalogService = inject(CatalogService);

  products: any[] = [];
  keyword = '';
  currentPage = 0;
  totalPages = 0;

  private searchSubject = new Subject<string>();
  private searchSub: any;

  ngOnInit() {
    this.loadProducts();
    // Debounce: wait 400ms after user stops typing before searching
    this.searchSub = this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(() => {
      this.currentPage = 0;
      this.loadProducts();
    });
  }

  ngOnDestroy() {
    this.searchSub?.unsubscribe();
  }

  onSearchChange() {
    this.searchSubject.next(this.keyword);
  }

  loadProducts() {
    this.catalogService.getAllProducts(this.keyword, this.currentPage, 12).subscribe({
      next: (res) => {
        if(res && res.content) {
           this.products = res.content;
           this.totalPages = res.totalPages;
        } else if (Array.isArray(res)) {
           this.products = res;
           this.totalPages = 1;
        }
      },
      error: (err) => console.error(err)
    });
  }

  search() {
    this.currentPage = 0;
    this.loadProducts();
  }

  changePage(page: number) {
    this.currentPage = page;
    this.loadProducts();
  }
}
