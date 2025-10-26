import { useState, useEffect } from 'react';
import { supabase, type Client, type Appointment, type Plan, type Barber } from '../lib/supabase';
import {
  TrendingUp,
  Users,
  Calendar,
  DollarSign,
  BarChart3,
  Download,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';

type Stats = {
  totalClients: number;
  activeClients: number;
  totalBarbers: number;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  scheduledAppointments: number;
  monthlyRevenue: number;
  revenueByPlan: Array<{ planName: string; count: number; revenue: number }>;
  appointmentsByBarber: Array<{ barberName: string; count: number }>;
  appointmentsByStatus: Array<{ status: string; count: number }>;
  recentAppointments: Appointment[];
  topClients: Array<{ client: Client; appointmentCount: number }>;
};

export default function Reports() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadStats();
  }, [dateRange]);

  async function loadStats() {
    setLoading(true);

    const startDate = new Date(dateRange.start);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(dateRange.end);
    endDate.setHours(23, 59, 59, 999);

    const [
      clientsRes,
      barbersRes,
      appointmentsRes,
      plansRes,
    ] = await Promise.all([
      supabase.from('clients').select('*, plan:plans(*)'),
      supabase.from('barbers').select('*'),
      supabase
        .from('appointments')
        .select('*, client:clients(*), barber:barbers(*)')
        .gte('appointment_date', startDate.toISOString())
        .lte('appointment_date', endDate.toISOString()),
      supabase.from('plans').select('*'),
    ]);

    const clients = clientsRes.data || [];
    const barbers = barbersRes.data || [];
    const appointments = (appointmentsRes.data || []) as Appointment[];
    const plans = plansRes.data || [];

    const activeClients = clients.filter(c => c.active);

    const completedAppointments = appointments.filter(a => a.status === 'completed').length;
    const cancelledAppointments = appointments.filter(a => a.status === 'cancelled').length;
    const scheduledAppointments = appointments.filter(a => a.status === 'scheduled').length;

    let monthlyRevenue = 0;
    const revenueByPlan: Array<{ planName: string; count: number; revenue: number }> = [];

    plans.forEach(plan => {
      const clientsWithPlan = activeClients.filter(c => c.plan_id === plan.id);
      const count = clientsWithPlan.length;
      const revenue = count * plan.price;
      monthlyRevenue += revenue;

      if (count > 0) {
        revenueByPlan.push({
          planName: plan.name,
          count,
          revenue,
        });
      }
    });

    const appointmentsByBarber: Array<{ barberName: string; count: number }> = [];
    barbers.forEach(barber => {
      const count = appointments.filter(a => a.barber_id === barber.id).length;
      if (count > 0) {
        appointmentsByBarber.push({
          barberName: barber.name,
          count,
        });
      }
    });
    appointmentsByBarber.sort((a, b) => b.count - a.count);

    const appointmentsByStatus = [
      { status: 'Agendado', count: scheduledAppointments },
      { status: 'Concluído', count: completedAppointments },
      { status: 'Cancelado', count: cancelledAppointments },
    ].filter(s => s.count > 0);

    const clientAppointmentCounts = new Map<string, number>();
    appointments.forEach(apt => {
      const current = clientAppointmentCounts.get(apt.client_id) || 0;
      clientAppointmentCounts.set(apt.client_id, current + 1);
    });

    const topClients = Array.from(clientAppointmentCounts.entries())
      .map(([clientId, count]) => ({
        client: clients.find(c => c.id === clientId)!,
        appointmentCount: count,
      }))
      .filter(tc => tc.client)
      .sort((a, b) => b.appointmentCount - a.appointmentCount)
      .slice(0, 5);

    const recentAppointments = [...appointments]
      .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime())
      .slice(0, 10);

    setStats({
      totalClients: clients.length,
      activeClients: activeClients.length,
      totalBarbers: barbers.length,
      totalAppointments: appointments.length,
      completedAppointments,
      cancelledAppointments,
      scheduledAppointments,
      monthlyRevenue,
      revenueByPlan,
      appointmentsByBarber,
      appointmentsByStatus,
      recentAppointments,
      topClients,
    });

    setLoading(false);
  }

  function exportToCSV() {
    if (!stats) return;

    const csvContent = [
      ['Relatório de Barbearia'],
      ['Período', `${dateRange.start} a ${dateRange.end}`],
      [],
      ['Resumo Geral'],
      ['Total de Clientes', stats.totalClients],
      ['Clientes Ativos', stats.activeClients],
      ['Total de Barbeiros', stats.totalBarbers],
      ['Total de Agendamentos', stats.totalAppointments],
      ['Agendamentos Concluídos', stats.completedAppointments],
      ['Agendamentos Cancelados', stats.cancelledAppointments],
      ['Agendamentos Pendentes', stats.scheduledAppointments],
      ['Receita Mensal Estimada', `R$ ${stats.monthlyRevenue.toFixed(2)}`],
      [],
      ['Receita por Plano'],
      ['Plano', 'Clientes', 'Receita'],
      ...stats.revenueByPlan.map(r => [r.planName, r.count, `R$ ${r.revenue.toFixed(2)}`]),
      [],
      ['Agendamentos por Barbeiro'],
      ['Barbeiro', 'Total'],
      ...stats.appointmentsByBarber.map(a => [a.barberName, a.count]),
    ]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio-barbearia-${dateRange.start}-${dateRange.end}.csv`;
    link.click();
  }

  if (loading) {
    return <div className="flex justify-center p-8">Carregando relatórios...</div>;
  }

  if (!stats) return null;

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Relatórios e Estatísticas</h2>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
        >
          <Download size={20} />
          Exportar CSV
        </button>
      </div>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Data Início
            </label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Data Fim
            </label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Users size={32} />
            <span className="text-3xl font-bold">{stats.activeClients}</span>
          </div>
          <div className="text-sm opacity-90">Clientes Ativos</div>
          <div className="text-xs opacity-75 mt-1">de {stats.totalClients} total</div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <DollarSign size={32} />
            <span className="text-3xl font-bold">
              {stats.monthlyRevenue.toFixed(0)}
            </span>
          </div>
          <div className="text-sm opacity-90">Receita Mensal (R$)</div>
          <div className="text-xs opacity-75 mt-1">estimada de planos</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Calendar size={32} />
            <span className="text-3xl font-bold">{stats.totalAppointments}</span>
          </div>
          <div className="text-sm opacity-90">Agendamentos</div>
          <div className="text-xs opacity-75 mt-1">no período selecionado</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle size={32} />
            <span className="text-3xl font-bold">{stats.completedAppointments}</span>
          </div>
          <div className="text-sm opacity-90">Concluídos</div>
          <div className="text-xs opacity-75 mt-1">
            {stats.totalAppointments > 0
              ? `${((stats.completedAppointments / stats.totalAppointments) * 100).toFixed(0)}% do total`
              : '0% do total'
            }
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BarChart3 className="text-blue-600" />
            Receita por Plano
          </h3>
          {stats.revenueByPlan.length > 0 ? (
            <div className="space-y-4">
              {stats.revenueByPlan.map((item, index) => (
                <div key={index}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700">{item.planName}</span>
                    <span className="text-sm font-bold text-gray-900">
                      R$ {item.revenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${(item.revenue / stats.monthlyRevenue) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-16 text-right">
                      {item.count} cliente{item.count !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">Nenhum dado disponível</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp className="text-green-600" />
            Agendamentos por Barbeiro
          </h3>
          {stats.appointmentsByBarber.length > 0 ? (
            <div className="space-y-4">
              {stats.appointmentsByBarber.map((item, index) => {
                const maxCount = Math.max(...stats.appointmentsByBarber.map(a => a.count));
                return (
                  <div key={index}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-gray-700">{item.barberName}</span>
                      <span className="text-sm font-bold text-gray-900">{item.count}</span>
                    </div>
                    <div className="bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{
                          width: `${(item.count / maxCount) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">Nenhum dado disponível</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Users className="text-purple-600" />
            Top 5 Clientes (por agendamentos)
          </h3>
          {stats.topClients.length > 0 ? (
            <div className="space-y-3">
              {stats.topClients.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-800">{item.client.name}</div>
                    <div className="text-xs text-gray-500">{item.client.whatsapp}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-purple-600">{item.appointmentCount}</div>
                    <div className="text-xs text-gray-500">agendamentos</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">Nenhum dado disponível</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="text-orange-600" />
            Status dos Agendamentos
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Clock className="text-blue-600" size={24} />
                <span className="font-medium text-gray-800">Agendado</span>
              </div>
              <span className="text-2xl font-bold text-blue-600">{stats.scheduledAppointments}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="text-green-600" size={24} />
                <span className="font-medium text-gray-800">Concluído</span>
              </div>
              <span className="text-2xl font-bold text-green-600">{stats.completedAppointments}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
              <div className="flex items-center gap-3">
                <XCircle className="text-red-600" size={24} />
                <span className="font-medium text-gray-800">Cancelado</span>
              </div>
              <span className="text-2xl font-bold text-red-600">{stats.cancelledAppointments}</span>
            </div>
          </div>
        </div>
      </div>

      {stats.recentAppointments.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Últimos Agendamentos</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Data/Hora</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Cliente</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Barbeiro</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Serviço</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {stats.recentAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {new Date(apt.appointment_date).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{apt.client?.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{apt.barber?.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{apt.service_type}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          apt.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : apt.status === 'cancelled'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {apt.status === 'completed'
                          ? 'Concluído'
                          : apt.status === 'cancelled'
                          ? 'Cancelado'
                          : 'Agendado'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
