import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GasReading } from '../models/gas-reading.model';
import { Permit } from '../models/permit.model';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  selector: 'app-permit-list',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  templateUrl: './permit-list.component.html',
  styleUrl: './permit-list.component.css'
})
export class PermitListComponent {
  @Input({ required: true }) permits: Permit[] = [];
  @Input({ required: true }) selectedPermitId = 0;
  @Input() allReadings: GasReading[] = [];
  @Output() readonly permitSelected = new EventEmitter<number>();
  @Output() readonly detailsSelected = new EventEmitter<number>();

  searchText = '';

  get filteredPermits(): Permit[] {
    const text = this.searchText.trim().toLowerCase();
    if (!text) {
      return this.permits;
    }

    return this.permits.filter((permit) =>
      `${permit.permitId} ${permit.worker.name} ${permit.location} ${permit.state} ${permit.worker.department}`.toLowerCase().includes(text)
    );
  }

  selectPermit(permitId: number): void {
    this.permitSelected.emit(permitId);
  }

  openDetails(permitId: number, event: MouseEvent): void {
    event.stopPropagation();
    this.detailsSelected.emit(permitId);
  }

  getLatestReading(permitId: number): GasReading | null {
    const readings = this.allReadings
      .filter((reading) => reading.permitId === permitId)
      .sort((left, right) => new Date(right.ts).getTime() - new Date(left.ts).getTime());

    return readings[0] ?? null;
  }

  format(value: number | null | undefined, suffix = ''): string {
    if (value === null || value === undefined) {
      return '--';
    }

    return `${value}${suffix}`;
  }
}
