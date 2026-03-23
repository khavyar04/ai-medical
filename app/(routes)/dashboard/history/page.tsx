import HistoryList from "../_components/HistoryList";



export default function HistoryPage() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-2">Consultation History</h2>
      <p className="text-gray-500 mb-6">View all your past AI medical consultations.</p>
      <HistoryList />
    </div>
  );
}