import { useState, useEffect } from 'react';
import { supabase, type Client, type Plan, type Barber } from '../lib/supabase';
import { Plus, Edit, Trash2, MessageSquare, X, Check } from 'lucide-react';

export default function ClientManagement() {
  const [clients, setClients] = useState<Client[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    plan_id: '',
    barber_id: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const [clientsRes, plansRes, barbersRes] = await Promise.all([
      supabase.from('clients').select('*, plan:plans(*), barber:barbers(*)').order('created_at', { ascending: false }),
      supabase.from('plans').select('*').order('name'),
      supabase.from('barbers').select('*').eq('active', true).order('name'),
    ]);

    if (clientsRes.data) setClients(clientsRes.data as Client[]);
    if (plansRes.data) setPlans(plansRes.data);
    if (barbersRes.data) setBarbers(barbersRes.data);
    setLoading(false);
  }

  function openForm(client?: Client) {
    if (client) {
      setEditingClient(client);
      setFormData({
        name: client.name,
        whatsapp: client.whatsapp,
        plan_id: client.plan_id || '',
        barber_id: client.barber_id || '',
      });
    } else {
      setEditingClient(null);
      setFormData({ name: '', whatsapp: '', plan_id: '', barber_id: '' });
    }
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingClient(null);
    setFormData({ name: '', whatsapp: '', plan_id: '', barber_id: '' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const data = {
      name: formData.name,
      whatsapp: formData.whatsapp,
      plan_id: formData.plan_id || null,
      barber_id: formData.barber_id || null,
    };

    if (editingClient) {
      await supabase.from('clients').update(data).eq('id', editingClient.id);
    } else {
      await supabase.from('clients').insert(data);
    }

    closeForm();
    loadData();
  }

  async function deleteClient(id: string) {
    if (confirm('Tem certeza que deseja excluir este cliente?')) {
      await supabase.from('clients').delete().eq('id', id);
      loadData();
    }
  }

  function toggleClientSelection(id: string) {
    const newSelected = new Set(selectedClients);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedClients(newSelected);
  }

  function sendWhatsAppMessages() {
    if (selectedClients.size === 0) {
      alert('Selecione pelo menos um cliente');
      return;
    }

    const message = prompt('Digite a mensagem que deseja enviar:');
    if (!message) return;

    const selectedClientsList = clients.filter(c => selectedClients.has(c.id));
    const encodedMessage = encodeURIComponent(message);

    selectedClientsList.forEach(client => {
      const cleanNumber = client.whatsapp.replace(/\D/g, '');
      window.open(`https://wa.me/${cleanNumber}?text=${encodedMessage}`, '_blank');
    });

    setSelectedClients(new Set());
  }

  if (loading) {
    return <div className="flex justify-center p-8">Carregando...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gerenciamento de Clientes</h2>
        <div className="flex gap-3">
          {selectedClients.size > 0 && (
            <button
              onClick={sendWhatsAppMessages}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
            >
              <MessageSquare size={20} />
              Enviar para {selectedClients.size} cliente{selectedClients.size > 1 ? 's' : ''}
            </button>
          )}
          <button
            onClick={() => openForm()}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus size={20} />
            Novo Cliente
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={selectedClients.size === clients.length && clients.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedClients(new Set(clients.map(c => c.id)));
                    } else {
                      setSelectedClients(new Set());
                    }
                  }}
                  className="w-4 h-4"
                />
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Nome</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">WhatsApp</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Plano</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Barbeiro</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {clients.map((client) => (
              <tr key={client.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedClients.has(client.id)}
                    onChange={() => toggleClientSelection(client.id)}
                    className="w-4 h-4"
                  />
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">{client.name}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{client.whatsapp}</td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {client.plan?.name || '-'}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {client.barber?.name || '-'}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => openForm(client)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => deleteClient(client.id)}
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
        {clients.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Nenhum cliente cadastrado
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-bold text-gray-800">
                {editingClient ? 'Editar Cliente' : 'Novo Cliente'}
              </h3>
              <button onClick={closeForm} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  WhatsApp
                </label>
                <input
                  type="text"
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="5511999999999"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Plano
                </label>
                <select
                  value={formData.plan_id}
                  onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione um plano</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} - R$ {plan.price}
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
                >
                  <option value="">Selecione um barbeiro</option>
                  {barbers.map((barber) => (
                    <option key={barber.id} value={barber.id}>
                      {barber.name}
                    </option>
                  ))}
                </select>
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
                  {editingClient ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
