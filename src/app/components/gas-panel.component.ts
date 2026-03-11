import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { GasReading } from '../models/gas-reading.model';
import { Permit } from '../models/permit.model';
import { GasTrendChartComponent } from './gas-trend-chart.component';
import { StatusBadgeComponent } from './status-badge.component';
// latestReading, lastUpdatedText, statusHistory removed — all permit details now live in the permit card

@Component({
  selector: 'app-gas-panel',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent, GasTrendChartComponent],
  templateUrl: './gas-panel.component.html',
  styleUrl: './gas-panel.component.css'
})
export class GasPanelComponent {
  @Input({ required: true }) permit: Permit | null = null;
  @Input() readings: GasReading[] = [];
}
