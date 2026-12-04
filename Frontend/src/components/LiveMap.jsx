import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const hospitalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});
const ambulanceIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});
const incidentIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

function ClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (onMapClick) onMapClick(e.latlng);
    },
  });
  return null;
}

function FocusHandler({ focusCoords }) {
  const map = useMap();
  useEffect(() => {
    if (!focusCoords) return;
    // Support both {lat,lng} and [lat,lng]
    const lat = Array.isArray(focusCoords) ? focusCoords[0] : focusCoords.lat;
    const lng = Array.isArray(focusCoords) ? focusCoords[1] : focusCoords.lng;
    if (lat && lng) {
      map.flyTo([parseFloat(lat), parseFloat(lng)], 12, { duration: 1 });
    }
  }, [focusCoords, map]);
  return null;
}

export default function LiveMap({ hospitals = [], ambulances = [], incidents = [], onMapClick, focusCoords }) {
  const center = [-0.5245, 34.4552];

  return (
    <div style={{ height: 'calc(100vh - 70px)', width: '100%', minHeight: '600px' }}>
      <MapContainer center={center} zoom={8} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onMapClick={onMapClick} />
        <FocusHandler focusCoords={focusCoords} />

        {hospitals.map((h) => {
          const lat = h.latitude || h.lat;
          const lng = h.longitude || h.lng;
          return lat && lng ? (
            <Marker key={`h-${h.id}`} position={[parseFloat(lat), parseFloat(lng)]} icon={hospitalIcon}>
              <Popup><b>🏥 {h.name}</b><br />{h.county}<br />Beds: {h.available_beds || h.beds || 'N/A'}</Popup>
            </Marker>
          ) : null;
        })}

        {ambulances.map((a) => {
          const lat = a.current_lat || a.latitude || a.lat;
          const lng = a.current_lng || a.longitude || a.lng;
          return lat && lng ? (
            <Marker key={`a-${a.id}`} position={[parseFloat(lat), parseFloat(lng)]} icon={ambulanceIcon}>
              <Popup><b>🚑 {a.plate_number || a.name || `Unit ${a.id}`}</b><br />Status: {a.status}<br />County: {a.county}</Popup>
            </Marker>
          ) : null;
        })}

        {incidents.map((inc) => {
          const lat = inc.pickup_lat || inc.latitude || inc.lat;
          const lng = inc.pickup_lng || inc.longitude || inc.lng;
          return lat && lng ? (
            <Marker key={`i-${inc.id}`} position={[parseFloat(lat), parseFloat(lng)]} icon={incidentIcon}>
              <Popup><b>🚨 {inc.severity || 'Incident'}</b><br />Phone: {inc.caller_phone}<br />Status: {inc.status}</Popup>
            </Marker>
          ) : null;
        })}

        <Circle center={center} radius={80000} pathOptions={{ color: '#e11d48', fillOpacity: 0.05 }} />
      </MapContainer>
    </div>
  );
}