import { Component } from '@angular/core';

interface Product {
  id: number;
  name: string;
  price: number;
}

@Component({
  selector: 'app-product',
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.scss']
})
export class ProductComponent {
  // Missing product property used in template
  // product: Product = {
  //   id: 1,
  //   name: 'Sample Product',
  //   price: 99.99
  // };

  // Missing products array
  // products: Product[] = [];

  constructor() {}

  // Missing methods called from template
  // addToCart(product: Product): void {
  //   console.log('Adding to cart:', product);
  // }

  // formatPrice(price: number): string {
  //   return `$${price.toFixed(2)}`;
  // }
}
