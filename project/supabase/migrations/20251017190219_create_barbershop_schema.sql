/*
  # Sistema de Gerenciamento de Barbearia

  1. Novas Tabelas
    - `barbers` (barbeiros)
      - `id` (uuid, chave primária)
      - `name` (text, nome do barbeiro)
      - `phone` (text, telefone de contato)
      - `active` (boolean, se o barbeiro está ativo)
      - `created_at` (timestamp)
    
    - `plans` (planos mensais)
      - `id` (uuid, chave primária)
      - `name` (text, nome do plano)
      - `price` (numeric, preço do plano)
      - `description` (text, descrição do plano)
      - `created_at` (timestamp)
    
    - `clients` (clientes)
      - `id` (uuid, chave primária)
      - `name` (text, nome do cliente)
      - `whatsapp` (text, número do WhatsApp)
      - `plan_id` (uuid, referência ao plano)
      - `barber_id` (uuid, barbeiro associado)
      - `active` (boolean, se o cliente está ativo)
      - `created_at` (timestamp)
    
    - `appointments` (agendamentos)
      - `id` (uuid, chave primária)
      - `client_id` (uuid, referência ao cliente)
      - `barber_id` (uuid, referência ao barbeiro)
      - `appointment_date` (timestamptz, data e hora do agendamento)
      - `service_type` (text, tipo de serviço)
      - `notes` (text, observações)
      - `status` (text, status do agendamento)
      - `created_at` (timestamp)

  2. Segurança
    - Habilitar RLS em todas as tabelas
    - Adicionar políticas para usuários autenticados poderem gerenciar todos os dados
    
  3. Notas Importantes
    - Todas as tabelas têm RLS habilitado para segurança
    - Relacionamentos entre clientes, barbeiros e planos através de chaves estrangeiras
    - Status de agendamento: 'scheduled', 'completed', 'cancelled'
    - Campos de telefone e WhatsApp para facilitar comunicação
*/

-- Criar tabela de barbeiros
CREATE TABLE IF NOT EXISTS barbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de planos
CREATE TABLE IF NOT EXISTS plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de clientes
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  whatsapp text NOT NULL,
  plan_id uuid REFERENCES plans(id) ON DELETE SET NULL,
  barber_id uuid REFERENCES barbers(id) ON DELETE SET NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de agendamentos
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  barber_id uuid REFERENCES barbers(id) ON DELETE SET NULL NOT NULL,
  appointment_date timestamptz NOT NULL,
  service_type text NOT NULL DEFAULT 'Corte',
  notes text,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('scheduled', 'completed', 'cancelled'))
);

-- Habilitar RLS
ALTER TABLE barbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Políticas para barbers
CREATE POLICY "Authenticated users can view barbers"
  ON barbers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert barbers"
  ON barbers FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update barbers"
  ON barbers FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete barbers"
  ON barbers FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para plans
CREATE POLICY "Authenticated users can view plans"
  ON plans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert plans"
  ON plans FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update plans"
  ON plans FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete plans"
  ON plans FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para clients
CREATE POLICY "Authenticated users can view clients"
  ON clients FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert clients"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete clients"
  ON clients FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para appointments
CREATE POLICY "Authenticated users can view appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (true);

-- Criar índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_clients_barber ON clients(barber_id);
CREATE INDEX IF NOT EXISTS idx_clients_plan ON clients(plan_id);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_barber ON appointments(barber_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);

-- Inserir alguns planos padrão
INSERT INTO plans (name, price, description) VALUES
  ('Básico', 50.00, 'Corte simples mensal'),
  ('Premium', 80.00, 'Corte + barba mensal'),
  ('VIP', 120.00, 'Corte + barba + tratamentos mensais')
ON CONFLICT DO NOTHING;