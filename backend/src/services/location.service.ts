import axios from "axios";

import { redisConnection } from "../lib/redis.js";
import { AppError } from "../utils/appError.js";

const AUTOCOMPLETE_CACHE_TTL = 60 * 60 * 24;
const REVERSE_CACHE_TTL = 60 * 60 * 24;

interface LocationIqAddress {
  name?: string;
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  state_district?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

interface LocationIqResult {
  place_id?: string | number;
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: LocationIqAddress;
}

export interface NormalizedLocation {
  placeId: string;
  displayName: string;
  line1: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  latitude: number;
  longitude: number;
}

function getLocationIqKey() {
  const key = process.env.LOCATIONIQ_API_KEY?.trim();

  if (!key) {
    throw new AppError(
      "Address search is not configured. Add LOCATIONIQ_API_KEY to the backend environment.",
      "LOCATION_SERVICE_NOT_CONFIGURED",
      503,
    );
  }

  return key;
}

function getLocationIqRegion() {
  const region = (process.env.LOCATIONIQ_REGION || "us1").trim();
  return region === "eu1" ? "eu1" : "us1";
}

function normalizeLocation(
  result: LocationIqResult,
  fallbackLatitude?: number,
  fallbackLongitude?: number,
): NormalizedLocation {
  const address = result.address || {};
  const latitude = Number(result.lat ?? fallbackLatitude);
  const longitude = Number(result.lon ?? fallbackLongitude);

  return {
    placeId: String(result.place_id ?? ""),
    displayName: result.display_name || "",
    line1:
      address.house_number && address.road
        ? `${address.house_number} ${address.road}`
        : address.name || address.road || "",
    area:
      address.neighbourhood ||
      address.suburb ||
      address.city_district ||
      address.road ||
      address.name ||
      "",
    city:
      address.city ||
      address.town ||
      address.village ||
      address.county ||
      address.state_district ||
      "",
    state: address.state || "",
    pincode: address.postcode || "",
    country: address.country || "India",
    latitude: Number.isFinite(latitude) ? latitude : 0,
    longitude: Number.isFinite(longitude) ? longitude : 0,
  };
}

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const cached = await redisConnection.get(key);
    return cached ? (JSON.parse(cached) as T) : null;
  } catch {
    return null;
  }
}

async function writeCache(key: string, value: unknown, ttl: number) {
  try {
    await redisConnection.setex(key, ttl, JSON.stringify(value));
  } catch {
    // Location search must keep working even if Redis is unavailable.
  }
}

function isNotFoundError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export async function autocompleteLocation(
  query: string,
): Promise<NormalizedLocation[]> {
  const key = getLocationIqKey();
  const normalizedQuery = query.trim().toLowerCase();
  const cacheKey = `location:autocomplete:in:${normalizedQuery}`;
  const cached = await readCache<NormalizedLocation[]>(cacheKey);

  if (cached) return cached;

  try {
    const response = await axios.get<LocationIqResult[]>(
      "https://api.locationiq.com/v1/autocomplete",
      {
        params: {
          key,
          q: query.trim(),
          limit: 5,
          countrycodes: "in",
          format: "json",
          addressdetails: 1,
          normalizecity: 1,
          "accept-language": "en",
        },
        timeout: 5_000,
      },
    );

    const results = (response.data || [])
      .map((result) => normalizeLocation(result))
      .filter((result) => result.displayName);

    await writeCache(cacheKey, results, AUTOCOMPLETE_CACHE_TTL);
    return results;
  } catch (error) {
    if (isNotFoundError(error)) {
      await writeCache(cacheKey, [], AUTOCOMPLETE_CACHE_TTL);
      return [];
    }

    throw new AppError(
      "Address search is temporarily unavailable. Enter the address manually or try again.",
      "LOCATION_SERVICE_UNAVAILABLE",
      503,
    );
  }
}

export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number,
): Promise<NormalizedLocation> {
  const key = getLocationIqKey();
  const cacheKey = `location:reverse:${latitude.toFixed(5)}:${longitude.toFixed(5)}`;
  const cached = await readCache<NormalizedLocation>(cacheKey);

  if (cached) return cached;

  try {
    const response = await axios.get<LocationIqResult>(
      `https://${getLocationIqRegion()}.locationiq.com/v1/reverse`,
      {
        params: {
          key,
          lat: latitude,
          lon: longitude,
          format: "json",
          addressdetails: 1,
          normalizecity: 1,
          zoom: 18,
        },
        timeout: 5_000,
      },
    );

    const result = normalizeLocation(response.data, latitude, longitude);
    await writeCache(cacheKey, result, REVERSE_CACHE_TTL);
    return result;
  } catch (error) {
    if (isNotFoundError(error)) {
      throw new AppError(
        "No address was found at this location. Move the pin and try again.",
        "LOCATION_NOT_FOUND",
        404,
      );
    }

    throw new AppError(
      "Could not fetch the address for this location. Try again or enter it manually.",
      "LOCATION_SERVICE_UNAVAILABLE",
      503,
    );
  }
}
