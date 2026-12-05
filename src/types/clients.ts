export interface ClientConfig {
  nome_fantasia?: string | null;
  celular?: string | null;
  telefone_residencial?: string | null;
  rg?: string | null;
  nascimento?: string | null;
  escolaridade?: string | null;
  profissao?: string | null;
  tipo_pj?: string | null;
  cep?: string | null;
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  observacoes?: string | null;
}

export interface ClubeYellowSync {
  exec: boolean;
  status?: number | null;
  message?: string | null;
  acao?: 'sync' | 'bloquear' | 'desbloquear' | 'cancelar' | 'consulta' | string;
  ambiente?: string | null;
  at?: string | null;
  existe?: boolean;
  ativo?: boolean;
  estado?: string | null;
  plano?: string | null;
  clube_adicional?: boolean | null;
}

export interface ClubeYellowStatus {
  exec?: boolean;
  existe: boolean;
  ativo: boolean;
  estado?: string | null;
  nome?: string | null;
  plano?: string | null;
  clube_adicional?: boolean | null;
  coberturas?: Record<string, boolean> | null;
  telemedicina_status?: string | null;
  entrou_em?: string | null;
  parceiro?: string | null;
  ambiente?: string | null;
  at?: string | null;
  acao?: string | null;
  message?: string | null;
  status?: number | null;
}

export interface ClubeYellowStatusResponse {
  exec: boolean;
  clube_yellow?: ClubeYellowStatus | null;
  message?: string;
}

export interface ClubeYellowLinkResponse {
  exec: boolean;
  data?: {
    web_smart_link?: string;
  } | null;
  message?: string;
  details?: string | null;
}

export interface ClientRecord {
  id: string;
  tipo_pessoa: "pf" | "pj";
  email: string;
  name: string;
  cpf: string | null;
  cnpj: string | null;
  razao: string | null;
  config: ClientConfig;
  genero: "m" | "f" | "ni";
  status: "actived" | "inactived" | "pre_registred";
  autor?: string;
  autor_name?: string | null;
  created_at?: string;
  updated_at?: string;
  clube_yellow?: ClubeYellowSync | null;
  points?: number;
  email_verified_at?: string | null;
  verificado?: "s" | "n";
  permission_id?: number;
  preferencias?: any;
  foto_perfil?: string | null;
  ativo?: "s" | "n";
  token?: string;
  excluido?: "s" | "n";
  reg_excluido?: string | null;
  deletado?: "s" | "n";
  reg_deletado?: string | null;
}

export interface CreateClientInput {
  tipo_pessoa: "pf" | "pj";
  email: string;
  name: string;
  cpf?: string;
  cnpj?: string;
  razao?: string;
  config: ClientConfig;
  genero: "m" | "f" | "ni";
  status: "actived" | "inactived" | "pre_registred";
  autor?: string;
}

export interface UpdateClientInput {
  tipo_pessoa?: "pf" | "pj";
  email?: string;
  name?: string;
  cpf?: string;
  cnpj?: string;
  razao?: string;
  config?: ClientConfig;
  genero?: "m" | "f" | "ni";
  status?: "actived" | "inactived" | "pre_registred";
  autor?: string;
}

export interface ClientsListParams {
  search?: string;
  status?: string;
  page?: number;
  per_page?: number;
  excluido?: 's' | 'n';
}