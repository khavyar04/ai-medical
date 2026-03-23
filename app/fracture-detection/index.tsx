import React from 'react';
import dynamic from 'next/dynamic';
import FractureAnalysisPage from '../(routes)/fracture-analysis/page';


// if your component uses "use client" put ssr: false to avoid server render issues

export default function FractureDetectionPage() {
    return <FractureAnalysisPage />;
}
