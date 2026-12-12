import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { IssueSeverity } from '../types';

export const MADURAI_CENTER: [number, number] = [9.9252, 78.1198];

let initialized = false;

export function ensureLeafletIcons(): void {
  if (initialized) return;
  initialized = true;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

export const SEVERITY_HEX: Record<IssueSeverity, string> = {
  red: '#ef4444',
  yellow: '#eab308',
  orange: '#f97316',
  blue: '#3b82f6',
};

export function createSeverityIcon(severity: IssueSeverity = 'orange'): L.DivIcon {
  const color = SEVERITY_HEX[severity] || SEVERITY_HEX.blue;
  return L.divIcon({
    html: `<div style="background-color:${color};width:18px;height:18px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.35);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -9],
    className: 'custom-marker',
  });
}
