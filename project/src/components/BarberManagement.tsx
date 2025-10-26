import { useState, useEffect } from 'react';
import { supabase, type Barber } from '../lib/supabase';
import { Plus, Edit, Trash2, X, Check } from 'lucide-react';

export default function BarberManagement() {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingBarber, setEditingBarber] = useState<Barber | null>(null);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
  });

  useEffect(() => {
    loadBarbers();
  }, []);

  async function loadBarbers() {
    setLoading(true);
    const { data } = await supabase
      .from('barbers')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) setBarbers(data);
    setLoading(false);
  }

  function openForm(barber?: Barber) {
    if (barber) {
      setEditingBarber(barber);
      setFormData({
        name: barber.name,
        phone: barber.phone || '',
      });
    } else {
      setEditingBarber(null);
      setFormData({ name: '', phone: '' });
    }
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingBarber(null);
    setFormData({ name: '', phone: '' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const data = {
      name: formData.name,
      phone: formData.phone || null,
    };

    if (editingBarber) {
      await supabase.from('barbers').update(data).eq('id', editingBarber.id);
    } else {
      await supabase.from('barbers').insert(data);
    }

    closeForm();
    loadBarbers();
  }

  async function toggleActive(barber: Barber) {
    await supabase
      .from('barbers')
      .update({ active: !barber.active })
      .eq('id', barber.id);
    loadBarbers();
  }

  async function deleteBarber(id: string) {
    if (confirm('Tem certeza que deseja excluir este barbeiro?')) {
      await supabase.from('barbers').delete().eq('id', id);
      loadBarbers();
    }
  }

  if (loading) {
    return <div className="flex justify-center p-8">Carregando...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gerenciamento de Barbeiros</h2>
        <button
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={20} />
          Novo Barbeiro
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {barbers.map((barber) => (
          <div
            key={barber.id}
            className={`bg-white rounded-lg shadow p-6 ${!barber.active ? 'opacity-60' : ''}`}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">{barber.name}</h3>
                {barber.phone && (
                  <p className="text-sm text-gray-600 mt-1">{barber.phone}</p>
                )}
              </div>
              <span
                className={`px-2 py-1 text-xs rounded-full ${
                  barber.active
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {barber.active ? 'Ativo' : 'Inativo'}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => toggleActive(barber)}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                {barber.active ? 'Desativar' : 'Ativar'}
              </button>
              <button
                onClick={() => openForm(barber)}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
              >
                <Edit size={18} />
              </button>
              <button
                onClick={() => deleteBarber(barber.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {barbers.length === 0 && (
        <div className="text-center py-12 text-gray-500 bg-white rounded-lg">
          Nenhum barbeiro cadastrado
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-bold text-gray-800">
                {editingBarber ? 'Editar Barbeiro' : 'Novo Barbeiro'}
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
                  Telefone
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  {editingBarber ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
