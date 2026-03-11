import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="status.toLowerCase()">{{ status }}</span>
  `,
  styles: [
    `
      .badge {
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 700;
        color: #fff;
        display: inline-block;
        min-width: 92px;
        text-align: center;
      }

      .active {
        background: #2e9f4f;
      }

      .suspended {
        background: #b94a31;
      }

      .expired {
        background: #616b78;
      }
    `
  ]
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: 'Active' | 'Suspended' | 'Expired';
}
