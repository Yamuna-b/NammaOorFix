import { MapContainer, TileLayer, CircleMarker, Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { ensureLeafletIcons, createSeverityIcon, MADURAI_CENTER, SEVERITY_HEX } from '../utils/leafletSetup';
import { severityToPriority, STATUS_COLORS } from '../utils/issueHelpers';
import type { HotspotCluster, Issue } from '../types';

ensureLeafletIcons();

interface HotspotMapProps {
  clusters: HotspotCluster[];
  issues: Issue[];
  mode: 'clusters' | 'markers';
  height?: string;
}

export default function HotspotMap({ clusters, issues, mode, height = '420px' }: HotspotMapProps) {
  return (
    <div className="rounded-xl overflow-hidden border border-gray-200" style={{ height }}>
      <MapContainer center={MADURAI_CENTER} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {mode === 'clusters'
          ? clusters.map((cluster) => {
              const color = SEVERITY_HEX[cluster.dominantSeverity] || SEVERITY_HEX.orange;
              const radius = Math.min(36, 12 + cluster.count * 4);
              return (
                <CircleMarker
                  key={cluster.id}
                  center={[cluster.centroid.lat, cluster.centroid.lng]}
                  radius={radius}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.45,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-1.5">
                      <div className="font-bold text-gray-900">
                        Hotspot #{cluster.id + 1} — {cluster.count} issue{cluster.count !== 1 ? 's' : ''}
                      </div>
                      <div className="text-xs text-gray-600">
                        Severity: <strong>{severityToPriority(cluster.dominantSeverity)}</strong> • Avg Urgency:{' '}
                        <strong>{cluster.urgencyScore}</strong>
                      </div>
                      <div className="text-xs text-gray-600">
                        Categories: {cluster.categories.join(', ')}
                      </div>
                      <ul className="pt-1 border-t border-gray-200 space-y-1 max-h-28 overflow-y-auto">
                        {cluster.issues.slice(0, 5).map((issue) => (
                          <li key={issue._id} className="text-xs">
                            <Link to={`/issue/${issue._id}`} className="text-red-600 hover:underline font-medium">
                              {issue.title}
                            </Link>{' '}
                            <span className="text-gray-500">({issue.status})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })
          : issues
              .filter((i) => i.location?.lat && i.location?.lng)
              .map((issue) => (
                <Marker
                  key={issue._id}
                  position={[issue.location.lat, issue.location.lng]}
                  icon={createSeverityIcon(issue.severity)}
                >
                  <Popup>
                    <div className="min-w-[180px] space-y-1">
                      <Link to={`/issue/${issue._id}`} className="font-semibold text-gray-900 hover:text-red-600">
                        {issue.title}
                      </Link>
                      <p className="text-xs text-gray-600">{issue.category} • Ward {issue.wardNumber}</p>
                      <span className={`inline-block text-[11px] px-2 py-0.5 rounded-full ${STATUS_COLORS[issue.status]}`}>
                        {issue.status}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              ))}
      </MapContainer>
    </div>
  );
}
