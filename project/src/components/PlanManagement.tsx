import { useState, useEffect } from 'react';
import { supabase, type Plan } from '../lib/supabase';
import { Plus, Edit, Trash2, X, Check, DollarSign } from 'lucide-react';

export default function PlanManagement() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [clientCounts, setClientCounts] = useState<Record<string, number>>({});

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    description: '',
  });

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    setLoading(true);
    const { data: plansData } = await supabase
      .from('plans')
      .select('*')
      .order('price');

    if (plansData) {
      setPlans(plansData);

      const counts: Record<string, number> = {};
      for (const plan of plansData) {
        const { count } = await supabase
          .from('clients')
          .select('*', { count: 'exact', head: true })
          .eq('plan_id', plan.id);
        counts[plan.id] = count || 0;
      }
      setClientCounts(counts);
    }
    setLoading(false);
  }

  function openForm(plan?: Plan) {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        name: plan.name,
        price: plan.price.toString(),
        description: plan.description || '',
      });
    } else {
      setEditingPlan(null);
      setFormData({ name: '', price: '', description: '' });
    }
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingPlan(null);
    setFormData({ name: '', price: '', description: '' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const data = {
      name: formData.name,
      price: parseFloat(formData.price),
      description: formData.description || null,
    };

    if (editingPlan) {
      await supabase.from('plans').update(data).eq('id', editingPlan.id);
    } else {
      await supabase.from('plans').insert(data);
    }

    closeForm();
    loadPlans();
  }

  async function deletePlan(id: string) {
    const clientCount = clientCounts[id] || 0;
    if (clientCount > 0) {
      alert(`Não é possível excluir este plano. Há ${clientCount} cliente(s) associado(s).`);
      return;
    }

    if (confirm('Tem certeza que deseja excluir este plano?')) {
      await supabase.from('plans').delete().eq('id', id);
      loadPlans();
    }
  }

  if (loading) {
    return <div className="flex justify-center p-8">Carregando...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gerenciamento de Planos</h2>
        <button
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={20} />
          Novo Plano
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition"
          >
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white">
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1">
                <DollarSign size={24} />
                <span className="text-4xl font-bold">
                  {plan.price.toFixed(2).replace('.', ',')}
                </span>
                <span className="text-sm opacity-90">/mês</span>
              </div>
            </div>
            <div className="p-6">
              {plan.description && (
                <p className="text-gray-600 mb-4 min-h-[60px]">{plan.description}</p>
              )}
              <div className="flex items-center justify-between mb-4 pb-4 border-b">
                <span className="text-sm text-gray-600">Clientes ativos:</span>
                <span className="text-lg font-semibold text-blue-600">
                  {clientCounts[plan.id] || 0}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openForm(plan)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition"
                >
                  <Edit size={18} />
                  Editar
                </button>
                <button
                  onClick={() => deletePlan(plan.id)}
                  className="flex items-center justify-center gap-2 px-4 py-2 text-red-600 border border-red-600 rounded-lg hover:bg-red-50 transition"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12 text-gray-500 bg-white rounded-lg">
          Nenhum plano cadastrado
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-bold text-gray-800">
                {editingPlan ? 'Editar Plano' : 'Novo Plano'}
              </h3>
              <button onClick={closeForm} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome do Plano
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Básico, Premium, VIP"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Preço Mensal (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descreva os benefícios do plano"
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
                  {editingPlan ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
