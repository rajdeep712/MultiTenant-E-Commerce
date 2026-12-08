"use client";

import { useEffect, useMemo } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];

function MapClickHandler({
  onPick,
}: {
  onPick: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function RecenterMap({ position }: { position: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, Math.max(map.getZoom(), 15));
  }, [map, position[0], position[1]]);

  return null;
}

export default function LocationMap({
  latitude,
  longitude,
  onPick,
  className,
}: {
  latitude: number | null;
  longitude: number | null;
  onPick: (latitude: number, longitude: number) => void;
  className?: string;
}) {
  const hasCoordinates =
    typeof latitude === "number" && typeof longitude === "number";
  const position = useMemo<[number, number]>(
    () => (hasCoordinates ? [latitude, longitude] : DEFAULT_CENTER),
    [hasCoordinates, latitude, longitude],
  );

  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: "marketly-location-marker",
        html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-foreground shadow-lg"></span>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
    [],
  );

  return (
    <div className={className}>
      <MapContainer
        center={position}
        zoom={hasCoordinates ? 15 : 4}
        scrollWheelZoom
        className="h-64 w-full rounded-xl"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onPick={onPick} />
        <RecenterMap position={position} />
        {hasCoordinates && (
          <Marker
            position={position}
            icon={markerIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                const nextPosition = event.target.getLatLng();
                onPick(nextPosition.lat, nextPosition.lng);
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
