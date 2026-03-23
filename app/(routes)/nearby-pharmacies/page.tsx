// app/(routes)/nearby-pharmacies/page.tsx
import React from "react";
import NearbyPharmaciesCard from "../dashboard/_components/NearbyPharmaciesCard.tsx";


export const metadata = {
    title: "Nearby Pharmacies",
    description: "Find pharmacies near your location",
};

export default function NearbyPharmaciesPage() {
    return (
        <main className="p-6 max-w-4xl mx-auto">
            <header className="mb-6">
                <h1 className="text-2xl font-bold">Nearby Pharmacies</h1>
                <p className="text-sm text-gray-600">
                    Allow location access to find pharmacies near you. We'll show the 10 closest pharmacies with phone numbers and directions.
                </p>
            </header>

            <section>
                <NearbyPharmaciesCard />
            </section>
        </main>
    );
}