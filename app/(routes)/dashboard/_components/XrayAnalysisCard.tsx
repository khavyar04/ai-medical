import Link from 'next/link';
import { FileImage } from 'lucide-react';

export function XrayAnalysisCard() {
    return (
        <Link href="/xray-analysis">
            <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer border-2 border-transparent hover:border-blue-500">
                <div className="flex items-center gap-4">
                    <div className="bg-blue-100 p-3 rounded-lg">
                        <FileImage className="w-8 h-8 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800">
                            X-ray Analysis
                        </h3>
                        <p className="text-sm text-gray-600">
                            Upload and analyze chest X-rays with AI
                        </p>
                    </div>
                </div>
            </div>
        </Link>
    );
}