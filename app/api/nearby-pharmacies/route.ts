// app/api/nearby-pharmacies/route.ts
import { NextRequest, NextResponse } from "next/server";

// Haversine formula for distance calculation
function distance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371e3; // Earth radius in meters
    const toRad = (v: number) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(req: NextRequest) {
    try {
        const url = new URL(req.url);
        const lat = url.searchParams.get("lat");
        const lng = url.searchParams.get("lng");
        const radius = url.searchParams.get("radius") || "500";

        if (!lat || !lng) {
            return NextResponse.json(
                { success: false, error: "Latitude & longitude required" },
                { status: 400 }
            );
        }

        const radiusMeters = parseInt(radius);
        const latNum = parseFloat(lat);
        const lngNum = parseFloat(lng);

        // Overpass API query for pharmacies (FREE - OpenStreetMap data)
        const overpassQuery = `
      [out:json][timeout:25];
      (
        node["amenity"="pharmacy"](around:${radiusMeters},${lat},${lng});
        way["amenity"="pharmacy"](around:${radiusMeters},${lat},${lng});
        relation["amenity"="pharmacy"](around:${radiusMeters},${lat},${lng});
      );
      out body;
      >;
      out skel qt;
    `;

        const overpassUrl = "https://overpass-api.de/api/interpreter";

        const res = await fetch(overpassUrl, {
            method: "POST",
            body: overpassQuery,
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
        });

        if (!res.ok) {
            throw new Error("Overpass API request failed");
        }

        const data = await res.json();

        if (!data.elements || data.elements.length === 0) {
            return NextResponse.json({ success: true, data: [] });
        }

        // Process the results
        const pharmacies = data.elements
            .filter((el: any) => el.tags && el.tags.name) // Only include named pharmacies
            .map((el: any) => {
                const pharmLat = el.lat || el.center?.lat;
                const pharmLng = el.lon || el.center?.lon;

                const d = distance(latNum, lngNum, pharmLat, pharmLng);

                return {
                    name: el.tags.name || "Unknown Pharmacy",
                    place_id: el.id?.toString(),
                    address: [
                        el.tags["addr:street"],
                        el.tags["addr:housenumber"],
                        el.tags["addr:city"],
                        el.tags["addr:postcode"],
                    ]
                        .filter(Boolean)
                        .join(", ") || el.tags["addr:full"] || "",
                    lat: pharmLat,
                    lng: pharmLng,
                    phone: el.tags.phone || el.tags["contact:phone"] || "",
                    distance_m: Math.round(d),
                    opening_hours: el.tags.opening_hours || "",
                    website: el.tags.website || el.tags["contact:website"] || "",
                };
            })
            .sort((a: any, b: any) => a.distance_m - b.distance_m)
            .slice(0, 10); // Get top 10 closest

        return NextResponse.json({ success: true, data: pharmacies });
    } catch (err: any) {
        console.error("ERROR:", err);
        return NextResponse.json(
            { success: false, error: err.message || "Internal server error" },
            { status: 500 }
        );
    }
}