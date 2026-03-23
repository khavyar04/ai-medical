"use client";

import React, { useState } from "react";
import axios from "axios";

type Pharmacy = {
    name: string;
    address?: string;
    phone?: string;
    lat?: number;
    lng?: number;
    place_id?: string;
};

export default function NearbyPharmaciesCard() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pharmacies, setPharmacies] = useState<Pharmacy[] | null>(null);

    async function findNearby() {
        setError(null);
        setPharmacies(null);
        setLoading(true);

        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser.");
            setLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;

                try {
                    const res = await axios.get("/api/nearby-pharmacies", {
                        params: { lat, lng, radius: 5000 },
                    });

                    if (res.data?.success && Array.isArray(res.data.data)) {
                        setPharmacies(res.data.data);
                    } else {
                        setError("No pharmacies found");
                    }
                } catch (err: any) {
                    console.error("fetch pharmacies error:", err?.response || err?.message || err);
                    setError(err?.response?.data?.error || err?.message || "Failed to fetch pharmacies");
                } finally {
                    setLoading(false);
                }
            },
            (err) => {
                console.error("geolocation error:", err);
                setError("Unable to get location. Allow location access and try again.");
                setLoading(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }

    return (
        <div className="card">
            <h4>Nearby Pharmacies</h4>
            <p>Find and call pharmacies near you.</p>

            <div style={{ marginTop: 12 }}>
                <button onClick={findNearby} disabled={loading}>
                    {loading ? "Finding…" : "Find Nearby Pharmacies"}
                </button>
            </div>

            {error && <div style={{ color: "red", marginTop: 12 }}>{error}</div>}

            {pharmacies && pharmacies.length > 0 && (
                <ul style={{ marginTop: 12, paddingLeft: 16 }}>
                    {pharmacies.map((p, i) => (
                        <li key={p.place_id || `${p.name}-${i}`} style={{ marginBottom: 10 }}>
                            <div style={{ fontWeight: 600 }}>{p.name}</div>
                            {p.address && <div style={{ fontSize: 13 }}>{p.address}</div>}
                            <div style={{ marginTop: 6, display: "flex", gap: 10 }}>
                                {p.phone ? (
                                    <a href={`tel:${p.phone}`}>📞 Call</a>
                                ) : (
                                    <span style={{ opacity: 0.7 }}>No phone</span>
                                )}
                                {typeof p.lat === "number" && typeof p.lng === "number" ? (
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        🗺️ Map
                                    </a>
                                ) : (
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                            p.name + " " + (p.address || "")
                                        )}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        🗺️ Map
                                    </a>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <style jsx>{`
        .card {
          border: 1px solid #eee;
          border-radius: 12px;
          padding: 18px;
          background: #fff;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
        }
        button {
          background: #000;
          color: #fff;
          border: none;
          padding: 8px 12px;
          border-radius: 8px;
          cursor: pointer;
        }
        button[disabled] {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
        </div>
    );
}
