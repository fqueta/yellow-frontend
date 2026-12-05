import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, User, Building, Calendar, GraduationCap, Briefcase, FileText, Edit, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useClientById } from '@/hooks/clients';
import { useClubeYellowStatus } from '@/hooks/useClubeYellowStatus';
import { ClientRecord, ClubeYellowStatus } from '@/types/clients';
import { phoneApplyMask } from '@/lib/masks/phone-apply-mask';
import PointsExtractContent from '@/components/loja/PointsExtractContent';



/**
 * Página de visualização detalhada de um cliente específico
 * Exibe todas as informações do cadastro do cliente de forma organizada
 */
export default function ClientView() {

  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  // Hooks para buscar e atualizar cliente
  const { data: clientResponse, isLoading: isLoadingClient, error, isError, isSuccess } = useClientById(id!);
  const client0: ClientRecord | null = clientResponse && !Array.isArray(clientResponse) ? clientResponse : null;
  const client: ClientRecord | null = client0?.data || null;
  const link_admin:string = 'admin';
  // Situação ao vivo do cliente no Clube Yellow Antena+
  const {
    status: clubeYellowStatus,
    isLoading: isLoadingClubeYellow,
    error: clubeYellowError,
    refetch: refetchClubeYellow,
    openClube,
    isOpeningClube,
    linkError: clubeYellowLinkError,
  } = useClubeYellowStatus(client?.id);
  // Log para debug em desenvolvimento
  if (process.env.NODE_ENV === 'development') {
    console.log('Client data:', client);
  }
  /**
   * Navega de volta para a listagem de clientes
   */
  const handleBack = () => {
    navigate(-1);
  };

  /**
   * Navega para a página de edição do cliente
   */
  const handleEdit = () => {
    navigate(`/${link_admin}/clients/${id}/edit`);
  };

  /**
   * Formata a data para exibição no formato brasileiro
   */
  const formatDate = (dateString: string) => {
    if (!dateString) return 'Não informado';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('pt-BR');
    } catch {
      return dateString;
    }
  };

  /**
   * Formata data e hora para exibição no formato brasileiro
   */
  const formatDateTime = (dateString?: string | null) => {
    if (!dateString) return 'Não informado';
    try {
      return new Date(dateString).toLocaleString('pt-BR');
    } catch {
      return dateString;
    }
  };

  /**
   * Rótulo amigável da última ação enviada ao Clube Yellow
   */
  const acaoClubeLabel = (acao?: string) => {
    switch (acao) {
      case 'bloquear':
        return 'Bloqueio';
      case 'desbloquear':
        return 'Desbloqueio';
      case 'cancelar':
        return 'Cancelamento';
      case 'consulta':
        return 'Consulta à API';
      default:
        return 'Sincronização';
    }
  };

  /**
   * Rótulo amigável do estado da vida no clube
   */
  const estadoClubeLabel = (estado?: string | null) => {
    switch (estado) {
      case 'ativa':
        return 'Ativo';
      case 'bloqueada':
        return 'Bloqueado';
      case 'cancelada':
        return 'Cancelado';
      default:
        return estado || 'Não informado';
    }
  };

  /**
   * Badge de situação do clube conforme resposta da API
   */
  const clubeYellowBadge = (status: ClubeYellowStatus | null) => {
    if (!status) return { label: 'Indisponível', variant: 'outline' as const };
    if (!status.existe) return { label: 'Não cadastrado', variant: 'outline' as const };

    switch (status.estado) {
      case 'ativa':
        return { label: 'Ativo', variant: 'default' as const };
      case 'bloqueada':
        return { label: 'Bloqueado', variant: 'secondary' as const };
      case 'cancelada':
        return { label: 'Cancelado', variant: 'destructive' as const };
      default:
        return { label: estadoClubeLabel(status.estado), variant: 'secondary' as const };
    }
  };

  /**
   * Nomes das coberturas ativas retornadas pelo clube
   */
  const coberturasClube = (coberturas?: Record<string, boolean> | null) => {
    const labels: Record<string, string> = {
      rede: 'Rede',
      clube: 'Clube',
      seguros: 'Seguros',
      telemedicina: 'Telemedicina',
    };
    return Object.entries(coberturas ?? {})
      .filter(([, ativo]) => ativo)
      .map(([chave]) => labels[chave] ?? chave);
  };

  /**
   * Rótulo do ambiente da API de Vidas
   */
  const ambienteClubeLabel = (ambiente?: string | null) => {
    if (ambiente === 'teste') return 'Teste';
    if (ambiente === 'producao') return 'Produção';
    return ambiente || 'Não informado';
  };

  /**
   * Formata o CEP para exibição
   */
  const formatCEP = (cep: string) => {
    if (!cep) return 'Não informado';
    return cep.replace(/(\d{5})(\d{3})/, '$1-$2');
  };

  /**
   * Formata CPF para exibição
   */
  const formatCPF = (cpf: string) => {
    if (!cpf) return 'Não informado';
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  /**
   * Formata CNPJ para exibição
   */
  const formatCNPJ = (cnpj: string) => {
    if (!cnpj) return 'Não informado';
    return cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  };

  /**
   * formatDisplayPhone
   * pt-BR: Formata o telefone para exibição com suporte a DDI, usando a máscara padronizada.
   * en-US: Formats phone for display with DDI support, using the standardized mask.
   */
  const formatDisplayPhone = (phone: string) => {
    if (!phone) return 'Não informado';
    const digits = phone.replace(/\D/g, '');
    return digits ? phoneApplyMask(digits) : 'Não informado';
  };

  if (isLoadingClient) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Carregando informações do cliente...</p>
        </div>
      </div>
    );
  }

  // Função para determinar o tipo de erro e mensagem apropriada
  const getErrorInfo = () => {
    if (!error && !client && !isLoadingClient) {
      return {
        title: 'Cliente não encontrado',
        message: 'O cliente solicitado não foi encontrado ou não existe.',
        type: 'not-found'
      };
    }
    
    if (error) {
      const errorWithStatus = error as Error & { status?: number };
      
      switch (errorWithStatus.status) {
        case 404:
          return {
            title: 'Cliente não encontrado',
            message: 'O cliente com este ID não existe no sistema.',
            type: 'not-found'
          };
        case 500:
          return {
            title: 'Erro interno do servidor',
            message: 'Ocorreu um erro interno no servidor. Tente novamente em alguns minutos ou entre em contato com o suporte.',
            type: 'server-error'
          };
        case 403:
          return {
            title: 'Acesso negado',
            message: 'Você não tem permissão para visualizar este cliente.',
            type: 'forbidden'
          };
        case 401:
          return {
            title: 'Não autorizado',
            message: 'Sua sessão expirou. Faça login novamente.',
            type: 'unauthorized'
          };
        default:
          return {
            title: 'Erro ao carregar cliente',
            message: error.message || 'Ocorreu um erro inesperado ao carregar as informações do cliente.',
            type: 'generic'
          };
      }
    }
    
    return null;
  };

  const errorInfo = getErrorInfo();
  
  if (errorInfo) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              {/* Ícone baseado no tipo de erro */}
              <div className="flex justify-center">
                {errorInfo.type === 'server-error' && (
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                )}
                {errorInfo.type === 'not-found' && (
                  <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.5-.935-6.072-2.456M15 21H9a2 2 0 01-2-2V5a2 2 0 012-2h6a2 2 0 012 2v14a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                )}
                {(errorInfo.type === 'forbidden' || errorInfo.type === 'unauthorized') && (
                  <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                )}
                {errorInfo.type === 'generic' && (
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                )}
              </div>
              
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">{errorInfo.title}</h2>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  {errorInfo.message}
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={handleBack} variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar para lista
                </Button>
                
                {errorInfo.type === 'server-error' && (
                  <Button 
                    onClick={() => window.location.reload()} 
                    variant="default"
                  >
                    <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Tentar novamente
                  </Button>
                )}
                
                {errorInfo.type === 'unauthorized' && (
                  <Button 
                    onClick={() => {
                      localStorage.removeItem('token');
                      window.location.href = '/auth/login';
                    }} 
                    variant="default"
                  >
                    <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                    </svg>
                    Fazer login
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Verificação adicional de segurança
  if (!client) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.5-.935-6.072-2.456M15 21H9a2 2 0 01-2-2V5a2 2 0 012-2h6a2 2 0 012 2v14a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
              
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Cliente não encontrado</h2>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  O cliente solicitado não foi encontrado ou não existe.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={handleBack} variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar para lista
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button onClick={handleBack} variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{client.name}</h1>
            <p className="text-muted-foreground">
              {client.tipo_pessoa === 'pf' ? 'Pessoa Física' : 'Pessoa Jurídica'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <Button onClick={handleEdit} variant="default" size="sm">
            <Edit className="mr-2 h-4 w-4" />
            Editar
          </Button>
          <Badge variant={
            client.status === 'actived' ? 'default' : 
            client.status === 'inactived' ? 'destructive' : 
            'secondary'
          }>
            {client.status === 'actived' ? 'Ativo' : 
             client.status === 'inactived' ? 'Inativo' : 
             'Pré-cadastro'}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Informações Básicas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="mr-2 h-5 w-5" />
              Informações Básicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Nome</label>
              <p className="text-sm">{client.name || 'Não informado'}</p>
            </div>
            
            {client.tipo_pessoa === 'pj' && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Razão Social</label>
                <p className="text-sm">{client.razao || 'Não informado'}</p>
              </div>
            )}
            
            {client.config?.nome_fantasia && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Nome Fantasia</label>
                <p className="text-sm">{client.config.nome_fantasia}</p>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-muted-foreground">Documento</label>
              <p className="text-sm">
                {client.tipo_pessoa === 'pf' 
                  ? formatCPF(client.cpf) 
                  : formatCNPJ(client.cnpj)
                }
              </p>
            </div>

            {client.config?.rg && client.tipo_pessoa === 'pf' && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">RG</label>
                <p className="text-sm">{client.config.rg}</p>
              </div>
            )}

            {client.tipo_pessoa === 'pf' && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Gênero</label>
                <p className="text-sm">
                  {client.genero === 'm' ? 'Masculino' : 
                   client.genero === 'f' ? 'Feminino' : 'Não informado'}
                </p>
              </div>
            )}

            {client.config?.nascimento && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Data de Nascimento</label>
                <p className="text-sm">{formatDate(client.config.nascimento)}</p>
              </div>
            )}

            {client.config?.tipo_pj && client.tipo_pessoa === 'pj' && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Tipo de Pessoa Jurídica</label>
                <p className="text-sm">{client.config.tipo_pj}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contato */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Phone className="mr-2 h-5 w-5" />
              Contato
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Email</label>
              <p className="text-sm flex items-center">
                <Mail className="mr-2 h-4 w-4" />
                {client.email || 'Não informado'}
              </p>
            </div>

            {client.config?.celular && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Celular</label>
                <p className="text-sm flex items-center">
                  <Phone className="mr-2 h-4 w-4" />
              {formatDisplayPhone(client.config.celular)}
                </p>
              </div>
            )}

            {client.config?.telefone_residencial && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Telefone Residencial</label>
                <p className="text-sm flex items-center">
                  <Phone className="mr-2 h-4 w-4" />
              {formatDisplayPhone(client.config.telefone_residencial)}
                </p>
              </div>
            )}


          </CardContent>
        </Card>

        {/* Endereço */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <MapPin className="mr-2 h-5 w-5" />
              Endereço
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {client.config?.cep && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">CEP</label>
                <p className="text-sm">{formatCEP(client.config.cep)}</p>
              </div>
            )}

            {client.config?.endereco && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Endereço</label>
                <p className="text-sm">
                  {client.config.endereco}
                  {client.config?.numero && `, ${client.config.numero}`}
                </p>
              </div>
            )}

            {client.config?.complemento && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Complemento</label>
                <p className="text-sm">{client.config.complemento}</p>
              </div>
            )}

            {client.config?.bairro && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Bairro</label>
                <p className="text-sm">{client.config.bairro}</p>
              </div>
            )}

            {(client.config?.cidade || client.config?.uf) && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Cidade/UF</label>
                <p className="text-sm">
                  {client.config?.cidade && client.config?.uf 
                    ? `${client.config.cidade}, ${client.config.uf}`
                    : client.config?.cidade || client.config?.uf || 'Não informado'
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Link de Ativação - Para clientes pré-registrados */}
        {client.status === 'pre_registred' && client.link_active_cad && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                Ativação de Cadastro
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <div className="text-sm">
                  <Badge variant="secondary">
                    Aguardando Ativação
                  </Badge>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Link de Ativação</label>
                <div className="mt-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => window.open(client.link_active_cad, '_blank')}
                    className="w-full"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Acessar Link de Ativação
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Clique para abrir o link de ativação do cadastro
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Integração Clube Yellow */}
        {(client.tipo_pessoa === 'pf' || client.cpf) && (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle className="flex items-center">
                <Building className="mr-2 h-5 w-5" />
                Clube Yellow Antena+
              </CardTitle>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={openClube}
                  disabled={isOpeningClube || !client.cpf}
                >
                  <ExternalLink className={`mr-2 h-4 w-4 ${isOpeningClube ? 'animate-pulse' : ''}`} />
                  Acessar clube
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={refetchClubeYellow}
                  disabled={isLoadingClubeYellow}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${isLoadingClubeYellow ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Situação no clube</label>
                <div className="text-sm">
                  {isLoadingClubeYellow && !clubeYellowStatus ? (
                    <Badge variant="outline">Consultando...</Badge>
                  ) : (
                    <Badge variant={clubeYellowBadge(clubeYellowStatus).variant}>
                      {clubeYellowBadge(clubeYellowStatus).label}
                    </Badge>
                  )}
                </div>
              </div>

              {clubeYellowStatus && !clubeYellowStatus.existe && (
                <p className="text-sm text-muted-foreground">
                  Este CPF ainda não está cadastrado no Clube Yellow Antena+.
                </p>
              )}

              {clubeYellowStatus?.existe && (
                <>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Estado</label>
                    <p className="text-sm">{estadoClubeLabel(clubeYellowStatus.estado)}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Plano</label>
                    <p className="text-sm">{clubeYellowStatus.plano || 'Não informado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Nome no clube</label>
                    <p className="text-sm">{clubeYellowStatus.nome || 'Não informado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Membro desde</label>
                    <p className="text-sm">
                      {clubeYellowStatus.entrou_em ? formatDate(clubeYellowStatus.entrou_em) : 'Não informado'}
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Coberturas</label>
                    <div className="flex flex-wrap gap-1">
                      {coberturasClube(clubeYellowStatus.coberturas).length > 0 ? (
                        coberturasClube(clubeYellowStatus.coberturas).map((cobertura) => (
                          <Badge key={cobertura} variant="secondary">{cobertura}</Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">Nenhuma cobertura ativa</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Clube adicional</label>
                    <p className="text-sm">{clubeYellowStatus.clube_adicional ? 'Sim' : 'Não'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Ambiente</label>
                    <p className="text-sm">{ambienteClubeLabel(clubeYellowStatus.ambiente)}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Parceiro</label>
                    <p className="text-sm">{clubeYellowStatus.parceiro || 'Não informado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Última consulta</label>
                    <p className="text-sm">{formatDateTime(clubeYellowStatus.at)}</p>
                  </div>
                </>
              )}

              {clubeYellowError && (
                <p className="text-sm text-destructive">{clubeYellowError}</p>
              )}

              {clubeYellowLinkError && (
                <p className="text-sm text-destructive">{clubeYellowLinkError}</p>
              )}

              {!isLoadingClubeYellow && !clubeYellowStatus && !clubeYellowError && client.cpf && (
                <p className="text-sm text-muted-foreground">
                  Clique em Atualizar para consultar a situação no clube.
                </p>
              )}

              {client.clube_yellow && (
                <div className="pt-3 border-t">
                  <label className="text-sm font-medium text-muted-foreground">Última sincronização local</label>
                  <p className="text-sm">
                    {acaoClubeLabel(client.clube_yellow.acao)} em {formatDateTime(client.clube_yellow.at)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Informações Profissionais/Acadêmicas */}
        {(client.config?.escolaridade || client.config?.profissao) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Briefcase className="mr-2 h-5 w-5" />
                Informações Profissionais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {client.config?.escolaridade && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Escolaridade</label>
                  <p className="text-sm flex items-center">
                    <GraduationCap className="mr-2 h-4 w-4" />
                    {client.config.escolaridade}
                  </p>
                </div>
              )}

              {client.config?.profissao && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Profissão</label>
                  <p className="text-sm flex items-center">
                    <Briefcase className="mr-2 h-4 w-4" />
                    {client.config.profissao}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Observações */}
      {client.config?.observacoes && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              Observações
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{client.config.observacoes}</p>
          </CardContent>
        </Card>
      )}

      {/* Informações do Sistema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-5 w-5" />
            Informações do Sistema
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {client.created_at && (
            <div>
              <label className="text-sm font-medium text-muted-foreground">Data de Cadastro</label>
              <p className="text-sm">{formatDate(client.created_at)}</p>
            </div>
          )}

          {client.updated_at && (
            <div>
              <label className="text-sm font-medium text-muted-foreground">Última Atualização</label>
              <p className="text-sm">{formatDate(client.updated_at)}</p>
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-muted-foreground">ID do Cliente</label>
            <p className="text-sm font-mono">{client.id}</p>
          </div>
        </CardContent>
      </Card>

      {/* Extrato de Pontos do Cliente */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Extrato de Pontos do Cliente (Visão do Cliente)</h2>
        <div className="bg-gray-50/50 -mx-6 px-6 py-6 border-t border-b border-gray-100 or rounded-xl">
          <PointsExtractContent adminClientId={client.id} />
        </div>
      </div>
    </div>
  );
}