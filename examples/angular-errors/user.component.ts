import { Component } from '@angular/core';

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss']
})
export class UserComponent {
  // Missing properties that are used in template
  // userName: string = 'John Doe';
  // userAge: number = 25;
  // isActive: boolean = true;

  constructor() {}

  // Missing method that is called from template
  // getUserInfo(): string {
  //   return `${this.userName} (${this.userAge})`;
  // }
}
