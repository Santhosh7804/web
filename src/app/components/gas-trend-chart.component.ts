import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { GasReading } from '../models/gas-reading.model';

type GasStatus = 'Safe' | 'Warning' | 'Danger';

interface GasCard {
  key: 'co' | 'o2' | 'h2s';
  title: string;
  lineClass: string;
  latestValue: number;
  unit: string;
  status: GasStatus;
  path: string;
  maxLabel: number;
}

type GasCardKey = GasCard['key'];

@Component({
  selector: 'app-gas-trend-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './gas-trend-chart.component.html',
  styleUrl: './gas-trend-chart.component.css'
})
export class GasTrendChartComponent {
  @Input({ required: true }) readings: GasReading[] = [];

  readonly width = 680;
  readonly height = 170;

  trackByCard(index: number, card: GasCard): GasCardKey {
    return card.key;
  }

  get gasCards(): GasCard[] {
    const latest = this.readings[this.readings.length - 1];

    return [
      {
        key: 'co',
        title: 'CO',
        lineClass: 'line-co',
        latestValue: latest?.co ?? 0,
        unit: 'ppm',
        status: this.getCoStatus(latest?.co ?? 0),
        path: this.toPath(this.readings.map((reading) => this.scaleValue(reading.co ?? 0, 0, 150))),
        maxLabel: 150
      },
      {
        key: 'o2',
        title: 'O₂',
        lineClass: 'line-o2',
        latestValue: latest?.o2 ?? 0,
        unit: '%',
        status: this.getO2Status(latest?.o2 ?? 0),
        path: this.toPath(this.readings.map((reading) => this.scaleValue(reading.o2 ?? 0, 15, 23))),
        maxLabel: 23
      },
      {
        key: 'h2s',
        title: 'H₂S',
        lineClass: 'line-h2s',
        latestValue: latest?.h2s ?? 0,
        unit: 'ppm',
        status: this.getH2sStatus(latest?.h2s ?? 0),
        path: this.toPath(this.readings.map((reading) => this.scaleValue(reading.h2s ?? 0, 0, 30))),
        maxLabel: 30
      }
    ];
  }

  get timeLabels(): string[] {
    if (this.readings.length === 0) {
      return [];
    }

    const indices = [0, Math.floor((this.readings.length - 1) / 3), Math.floor(((this.readings.length - 1) * 2) / 3), this.readings.length - 1];
    return indices.map((index) => {
      const ts = this.readings[index]?.ts;
      return ts
        ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
        : '--:--';
    });
  }

  get statusItems(): Array<{ label: string; className: string }> {
    return [
      { label: 'Safe', className: 'safe' },
      { label: 'Warning', className: 'warning' },
      { label: 'Danger', className: 'danger' }
    ];
  }

  private toPath(values: number[]): string {
    if (values.length === 0) {
      return '';
    }

    const stepX = values.length > 1 ? this.width / (values.length - 1) : this.width;
    return values
      .map((value, index) => `${index === 0 ? 'M' : 'L'} ${Math.round(index * stepX)} ${Math.round(value)}`)
      .join(' ');
  }

  private scaleValue(value: number, min: number, max: number): number {
    const normalized = (Math.min(max, Math.max(min, value)) - min) / (max - min);
    return this.height - normalized * this.height;
  }

  private getCoStatus(value: number): GasStatus {
    if (value > 50) {
      return 'Danger';
    }
    if (value > 35) {
      return 'Warning';
    }
    return 'Safe';
  }

  private getO2Status(value: number): GasStatus {
    if (value < 19.5) {
      return 'Danger';
    }
    if (value < 20.0) {
      return 'Warning';
    }
    return 'Safe';
  }

  private getH2sStatus(value: number): GasStatus {
    if (value > 10) {
      return 'Danger';
    }
    if (value > 5) {
      return 'Warning';
    }
    return 'Safe';
  }
}
