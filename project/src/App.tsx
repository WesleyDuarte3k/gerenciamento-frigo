import { useState } from 'react';
import { Users, Calendar, Scissors, CreditCard, BarChart3 } from 'lucide-react';
import ClientManagement from './components/ClientManagement';
import AppointmentCalendar from './components/AppointmentCalendar';
import BarberManagement from './components/BarberManagement';
import PlanManagement from './components/PlanManagement';
import Reports from './components/Reports';

type Tab = 'clients' | 'appointments' | 'barbers' | 'plans' | 'reports';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('appointments');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <nav className="bg-white shadow-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Scissors className="text-blue-600" size={32} />
              <h1 className="text-2xl font-bold text-gray-800">Frigo Pro</h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('appointments')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'appointments'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Calendar size={20} />
                <span className="hidden sm:inline">Agenda</span>
              </button>
              <button
                onClick={() => setActiveTab('clients')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'clients'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Users size={20} />
                <span className="hidden sm:inline">Clientes</span>
              </button>
              <button
                onClick={() => setActiveTab('barbers')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'barbers'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Scissors size={20} />
                <span className="hidden sm:inline">Barbeiros</span>
              </button>
              <button
                onClick={() => setActiveTab('plans')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'plans'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <CreditCard size={20} />
                <span className="hidden sm:inline">Planos</span>
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === 'reports'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <BarChart3 size={20} />
                <span className="hidden sm:inline">Relatórios</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto">
        {activeTab === 'appointments' && <AppointmentCalendar />}
        {activeTab === 'clients' && <ClientManagement />}
        {activeTab === 'barbers' && <BarberManagement />}
        {activeTab === 'plans' && <PlanManagement />}
        {activeTab === 'reports' && <Reports />}
      </main>
    </div>
  );
}

export default App;
