import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import IssueCard from './IssueCard';
import { ensureLeafletIcons, createSeverityIcon, MADURAI_CENTER } from '../utils/leafletSetup';
import { severityToPriority } from '../utils/issueHelpers';
import type { Issue, IssueLocation } from '../types';

ensureLeafletIcons();

function MapClickSelector({ onLocationSelect }: { onLocationSelect: (loc: IssueLocation) => void }) {
  useMapEvents({
    click: async (e) => {
      const { lat, lng } = e.latlng;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        const data = await res.json();
        onLocationSelect({
          lat,
          lng,
          address: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        });
      } catch {
        onLocationSelect({ lat, lng, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
      }
    },
  });
  return null;
}

interface MainContentProps {
  issues: Issue[];
  loading: boolean;
}

export default function MainContent({ issues, loading }: MainContentProps) {
  const navigate = useNavigate();
  const [selectedLocation, setSelectedLocation] = useState<IssueLocation | null>(null);
  const [addressInput, setAddressInput] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);

  const handleAddressSearch = async () => {
    if (!addressInput.trim()) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressInput)}&limit=1`
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setSelectedLocation({
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          address: data[0].display_name,
        });
      }
    } catch (error) {
      console.error('Error searching address:', error);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-48 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-800">Madurai Issues Map</h3>
          <button
            type="button"
            onClick={() => navigate('/report', { state: selectedLocation ? { selectedLocation } : undefined })}
            className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 cursor-pointer"
          >
            + Report Issue
          </button>
        </div>

        <div className="rounded-lg overflow-hidden border border-gray-300" style={{ height: '380px' }}>
          <MapContainer center={MADURAI_CENTER} zoom={12} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickSelector onLocationSelect={setSelectedLocation} />
            {selectedLocation && (
              <Marker position={[selectedLocation.lat, selectedLocation.lng]}>
                <Popup>{selectedLocation.address}</Popup>
              </Marker>
            )}
            {issues
              .filter((issue) => issue.location?.lat && issue.location?.lng)
              .map((issue) => (
                <Marker
                  key={issue._id}
                  position={[issue.location.lat, issue.location.lng]}
                  icon={createSeverityIcon(issue.severity)}
                >
                  <Popup>
                    <div className="p-1">
                      <h4 className="font-semibold text-sm">{issue.title}</h4>
                      <p className="text-xs text-gray-600">{issue.category} • {severityToPriority(issue.severity)}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        </div>

        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-800">Pin a Location for New Report</h4>
            <button
              type="button"
              onClick={() => setShowAddressForm(!showAddressForm)}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
            >
              {showAddressForm ? 'Hide' : 'Search Address'}
            </button>
          </div>

          {showAddressForm && (
            <div className="space-y-2 mb-2">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Enter Madurai street or landmark..."
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleAddressSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                  Search
                </button>
              </div>
            </div>
          )}

          {selectedLocation && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-blue-50 rounded-lg">
              <div className="text-xs text-blue-800 min-w-0">
                <p className="font-semibold truncate">{selectedLocation.address}</p>
                <p className="text-blue-600">
                  {selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/report', { state: { selectedLocation } })}
                className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 flex-shrink-0 cursor-pointer"
              >
                Use This Location
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Local Issues Feed</h3>
        {issues.length > 0 ? (
          <div className="space-y-4">
            {issues.map((issue) => (
              <IssueCard key={issue._id} issue={issue} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-500">
            No active issues found. Pin a location on the map and file a report!
          </div>
        )}
      </div>
    </div>
  );
}
