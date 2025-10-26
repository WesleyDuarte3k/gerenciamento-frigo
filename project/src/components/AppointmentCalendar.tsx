import { useState, useEffect } from 'react';
import { supabase, type Appointment, type Client, type Barber } from '../lib/supabase';
import { Plus, Edit, Trash2, X, Check, Calendar, Clock, ChevronLeft, ChevronRight } from 'lucide-react';

export default function AppointmentCalendar() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'week' | 'list'>('week');

  const [formData, setFormData] = useState({
    client_id: '',
    barber_id: '',
    appointment_date: '',
    appointment_time: '',
    service_type: 'Corte',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, [currentDate]);

  async function loadData() {
    setLoading(true);

    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const [appointmentsRes, clientsRes, barbersRes] = await Promise.all([
      supabase
        .from('appointments')
        .select('*, client:clients(*), barber:barbers(*)')
        .gte('appointment_date', startOfWeek.toISOString())
        .lt('appointment_date', endOfWeek.toISOString())
        .order('appointment_date'),
      supabase.from('clients').select('*').eq('active', true).order('name'),
      supabase.from('barbers').select('*').eq('active', true).order('name'),
    ]);

    if (appointmentsRes.data) setAppointments(appointmentsRes.data as Appointment[]);
    if (clientsRes.data) setClients(clientsRes.data);
    if (barbersRes.data) setBarbers(barbersRes.data);
    setLoading(false);
  }

  function openForm(appointment?: Appointment) {
    if (appointment) {
      setEditingAppointment(appointment);
      const date = new Date(appointment.appointment_date);
      const dateStr = date.toISOString().split('T')[0];
      const timeStr = date.toTimeString().slice(0, 5);

      setFormData({
        client_id: appointment.client_id,
        barber_id: appointment.barber_id,
        appointment_date: dateStr,
        appointment_time: timeStr,
        service_type: appointment.service_type,
        notes: appointment.notes || '',
      });
    } else {
      setEditingAppointment(null);
      const today = new Date().toISOString().split('T')[0];
      setFormData({
        client_id: '',
        barber_id: '',
        appointment_date: today,
        appointment_time: '09:00',
        service_type: 'Corte',
        notes: '',
      });
    }
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingAppointment(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const appointmentDateTime = new Date(`${formData.appointment_date}T${formData.appointment_time}`);

    const data = {
      client_id: formData.client_id,
      barber_id: formData.barber_id,
      appointment_date: appointmentDateTime.toISOString(),
      service_type: formData.service_type,
      notes: formData.notes || null,
      status: 'scheduled' as const,
    };

    if (editingAppointment) {
      await supabase.from('appointments').update(data).eq('id', editingAppointment.id);
    } else {
      await supabase.from('appointments').insert(data);
    }

    closeForm();
    loadData();
  }

  async function deleteAppointment(id: string) {
    if (confirm('Tem certeza que deseja excluir este agendamento?')) {
      await supabase.from('appointments').delete().eq('id', id);
      loadData();
    }
  }

  async function updateStatus(id: string, status: 'scheduled' | 'completed' | 'cancelled') {
    await supabase.from('appointments').update({ status }).eq('id', id);
    loadData();
  }

  function getWeekDays() {
    const days = [];
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay());

    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  }

  function getAppointmentsForDay(day: Date) {
    return appointments.filter((apt) => {
      const aptDate = new Date(apt.appointment_date);
      return aptDate.toDateString() === day.toDateString();
    });
  }

  function previousWeek() {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() - 7);
    setCurrentDate(newDate);
  }

  function nextWeek() {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + 7);
    setCurrentDate(newDate);
  }

  function goToToday() {
    setCurrentDate(new Date());
  }

  const weekDays = getWeekDays();

  if (loading) {
    return <div className="flex justify-center p-8">Carregando...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Agenda de Atendimentos</h2>
        <div className="flex flex-wrap gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setView('week')}
              className={`px-4 py-2 rounded-lg transition ${
                view === 'week'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Calendar size={20} className="inline mr-1" />
              Semana
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-4 py-2 rounded-lg transition ${
                view === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Lista
            </button>
          </div>
          <button
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus size={20} />
            Novo Agendamento
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex justify-between items-center">
          <button
            onClick={previousWeek}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ChevronLeft size={24} />
          </button>
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-gray-800">
              {weekDays[0].toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </h3>
            <button
              onClick={goToToday}
              className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            >
              Hoje
            </button>
          </div>
          <button
            onClick={nextWeek}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>

      {view === 'week' ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          {weekDays.map((day, index) => {
            const dayAppointments = getAppointmentsForDay(day);
            const isToday = day.toDateString() === new Date().toDateString();

            return (
              <div
                key={index}
                className={`bg-white rounded-lg shadow overflow-hidden ${
                  isToday ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                <div className={`p-3 text-center ${isToday ? 'bg-blue-600 text-white' : 'bg-gray-50'}`}>
                  <div className="text-sm font-medium">
                    {day.toLocaleDateString('pt-BR', { weekday: 'short' }).toUpperCase()}
                  </div>
                  <div className="text-2xl font-bold mt-1">
                    {day.getDate()}
                  </div>
                </div>
                <div className="p-2 space-y-2 min-h-[200px]">
                  {dayAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className={`p-2 rounded text-xs cursor-pointer hover:opacity-80 transition ${
                        apt.status === 'completed'
                          ? 'bg-green-100 border-l-4 border-green-500'
                          : apt.status === 'cancelled'
                          ? 'bg-red-100 border-l-4 border-red-500'
                          : 'bg-blue-100 border-l-4 border-blue-500'
                      }`}
                      onClick={() => openForm(apt)}
                    >
                      <div className="font-semibold text-gray-800">
                        {new Date(apt.appointment_date).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div className="text-gray-700">{apt.client?.name}</div>
                      <div className="text-gray-600">{apt.barber?.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Data/Hora</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Cliente</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Barbeiro</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Serviço</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {appointments.map((apt) => (
                <tr key={apt.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">
                    <div className="flex items-center gap-2">
                      <Clock size={16} className="text-gray-400" />
                      {new Date(apt.appointment_date).toLocaleDateString('pt-BR')}
                      {' '}
                      {new Date(apt.appointment_date).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">{apt.client?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{apt.barber?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{apt.service_type}</td>
                  <td className="px-4 py-3">
                    <select
                      value={apt.status}
                      onChange={(e) => updateStatus(apt.id, e.target.value as any)}
                      className={`text-xs px-2 py-1 rounded-full border-0 ${
                        apt.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : apt.status === 'cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      <option value="scheduled">Agendado</option>
                      <option value="completed">Concluído</option>
                      <option value="cancelled">Cancelado</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openForm(apt)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => deleteAppointment(apt.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {appointments.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              Nenhum agendamento para esta semana
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white">
              <h3 className="text-xl font-bold text-gray-800">
                {editingAppointment ? 'Editar Agendamento' : 'Novo Agendamento'}
              </h3>
              <button onClick={closeForm} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cliente
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Selecione um cliente</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Barbeiro
                </label>
                <select
                  value={formData.barber_id}
                  onChange={(e) => setFormData({ ...formData, barber_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Selecione um barbeiro</option>
                  {barbers.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data
                </label>
                <input
                  type="date"
                  value={formData.appointment_date}
                  onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Horário
                </label>
                <input
                  type="time"
                  value={formData.appointment_time}
                  onChange={(e) => setFormData({ ...formData, appointment_time: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Serviço
                </label>
                <select
                  value={formData.service_type}
                  onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="Corte">Corte</option>
                  <option value="Barba">Barba</option>
                  <option value="Corte + Barba">Corte + Barba</option>
                  <option value="Tratamento">Tratamento</option>
                  <option value="Outros">Outros</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Observações
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2"
                >
                  <Check size={20} />
                  {editingAppointment ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
