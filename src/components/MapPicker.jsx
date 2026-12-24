import { useEffect } from 'react';
import {
  Box,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const BANGKOK_CENTER = [13.7563, 100.5018];

const round6 = (value) => Number(value.toFixed(6));

function ClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange({
        lat: round6(event.latlng.lat),
        lng: round6(event.latlng.lng),
      });
    },
  });
  return null;
}

function FlyToMarker({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 15), {
        duration: 0.6,
      });
    }
  }, [map, position]);

  return null;
}

export default function MapPicker({ value, onChange }) {
  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onChange({
          lat: round6(coords.latitude),
          lng: round6(coords.longitude),
        });
      },
      () => {},
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <Stack spacing={1.25}>
      <Box
        sx={{
          height: 320,
          overflow: 'hidden',
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          '& .leaflet-container': { height: '100%', width: '100%' },
        }}
      >
        <MapContainer center={BANGKOK_CENTER} zoom={12} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onChange={onChange} />
          <FlyToMarker position={value} />
          {value && <Marker position={[value.lat, value.lng]} />}
        </MapContainer>
      </Box>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Typography variant="body2" color="text.secondary">
          {value
            ? `พิกัดที่เลือก: ${value.lat}, ${value.lng}`
            : 'คลิกบนแผนที่เพื่อปักหมุด หรือใช้ตำแหน่งปัจจุบัน'}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<MyLocationIcon />}
            onClick={useCurrentLocation}
          >
            ตำแหน่งปัจจุบัน
          </Button>
          {value && (
            <Button
              size="small"
              color="inherit"
              startIcon={<DeleteOutlineIcon />}
              onClick={() => onChange(null)}
            >
              ล้างหมุด
            </Button>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}