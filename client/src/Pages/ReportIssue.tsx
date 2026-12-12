import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { AxiosError } from 'axios';
import { api } from '../services/api';
import { ensureLeafletIcons, MADURAI_CENTER } from '../utils/leafletSetup';
import { CATEGORIES, PRIORITIES } from '../utils/issueHelpers';
import type { IssueLocation, IssuePriority, Ward } from '../types';

ensureLeafletIcons();

function MapPinSelector({ onSelect }: { onSelect: (loc: IssueLocation) => void }) {
  useMapEvents({
    click: async (e) => {
      const { lat, lng } = e.latlng;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        const data = await res.json();
        onSelect({
          lat,
          lng,
          address: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        });
      } catch {
        onSelect({ lat, lng, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
      }
    },
  });
  return null;
}

export default function ReportIssue() {
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const stateLoc = (routerLocation.state as { selectedLocation?: IssueLocation } | null)?.selectedLocation;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState<IssuePriority>('Medium');
  const [wardNumber, setWardNumber] = useState('');
  const [zoneNumber, setZoneNumber] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<IssueLocation | null>(stateLoc || null);
  const [addressQuery, setAddressQuery] = useState('');
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api
      .get('/wards')
      .then((res) => {
        if (res.data?.data?.wards) {
          setWards(res.data.data.wards);
        }
      })
      .catch((err) => console.error('Error fetching wards:', err));
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setSelectedFiles(files);
    setPreviewUrls(files.map((file) => URL.createObjectURL(file)));
  };

  const removeImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSearchAddress = async () => {
    if (!addressQuery.trim()) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery)}&limit=1`
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setSelectedLocation({
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          address: data[0].display_name,
        });
      }
    } catch {
      setError('Address lookup failed. Click directly on the map to pin location.');
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setSelectedLocation({
          lat: latitude,
          lng: longitude,
          address: `Current Location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
        });
      },
      () => setError('Unable to retrieve your current location.')
    );
  };

  const handleWardSelect = (selectedWardNum: string) => {
    setWardNumber(selectedWardNum);
    const matched = wards.find((w) => w.wardNumber === selectedWardNum);
    setZoneNumber(matched?.zoneNumber || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedLocation) {
      setError('Please select a location on the map.');
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('title', title);
      payload.append('category', category);
      payload.append('priority', priority);
      payload.append('description', description);
      payload.append('wardNumber', wardNumber || '1');
      if (zoneNumber) payload.append('zoneNumber', zoneNumber);
      payload.append('location', JSON.stringify(selectedLocation));
      selectedFiles.forEach((file) => payload.append('images', file));

      const response = await api.post('/api/complaints', payload);
      if (response.data.success) {
        setSuccess('Issue reported successfully! Redirecting to My Issues...');
        setTimeout(() => navigate('/my-issues'), 1200);
      } else {
        setError(response.data.message || 'Failed to report issue');
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Report a Civic Issue</h1>

          {error && (
            <div role="alert" className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div role="status" className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="issue-title" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Title *
                </label>
                <input
                  id="issue-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="e.g., Broken streetlight on Main Road"
                />
              </div>

              <div>
                <label htmlFor="issue-category" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Category *
                </label>
                <select
                  id="issue-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="issue-priority" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Priority *
                </label>
                <select
                  id="issue-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IssuePriority)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="issue-ward" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Ward
                </label>
                <select
                  id="issue-ward"
                  value={wardNumber}
                  onChange={(e) => handleWardSelect(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="">Select Ward (defaults to Ward 1)</option>
                  {wards.map((ward) => (
                    <option key={ward._id} value={ward.wardNumber}>
                      Ward {ward.wardNumber} (Zone {ward.zoneNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="issue-description" className="block text-sm font-medium text-gray-700 mb-1.5">
                Description *
              </label>
              <textarea
                id="issue-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Describe the issue and nearby landmarks..."
              />
            </div>

            <div>
              <label htmlFor="issue-photos" className="block text-sm font-medium text-gray-700 mb-1.5">
                Upload Photos (up to 4 images, max 2MB each)
              </label>
              <input
                id="issue-photos"
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              {previewUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                  {previewUrls.map((url, idx) => (
                    <div key={url} className="relative rounded-lg overflow-hidden border border-gray-200">
                      <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-24 object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Location * (Click on the map or search an address)
                </label>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 font-medium cursor-pointer"
                >
                  Use My Location
                </button>
              </div>

              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={addressQuery}
                  onChange={(e) => setAddressQuery(e.target.value)}
                  placeholder="Search street or landmark in Madurai..."
                  className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleSearchAddress}
                  className="px-4 py-1.5 bg-gray-800 text-white text-sm rounded-lg hover:bg-gray-900 cursor-pointer"
                >
                  Search
                </button>
              </div>

              <div className="rounded-lg overflow-hidden border border-gray-300" style={{ height: '360px' }}>
                <MapContainer
                  center={selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : MADURAI_CENTER}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapPinSelector onSelect={setSelectedLocation} />
                  {selectedLocation && (
                    <Marker position={[selectedLocation.lat, selectedLocation.lng]}>
                      <Popup>{selectedLocation.address}</Popup>
                    </Marker>
                  )}
                </MapContainer>
              </div>

              {selectedLocation && (
                <p className="mt-2 text-xs text-gray-700 bg-gray-50 p-2 rounded border border-gray-200">
                  <strong>Pinned:</strong> {selectedLocation.address} ({selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)})
                </p>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium cursor-pointer"
              >
                {loading ? 'Submitting...' : 'Submit Issue'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
