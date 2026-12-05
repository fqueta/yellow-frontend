import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { toast } from "sonner";
import { Settings, Save, Palette, Link, Clock, Activity, Bell, Eye, EyeOff } from "lucide-react";
import { systemSettingsService, AdvancedSystemSettings } from "@/services/systemSettingsService";
import { useApiOptions } from "@/hooks/useApiOptions";
import type { ApiOption } from "@/hooks/useApiOptions";
import { useAuth } from "@/contexts/AuthContext";
import { PointExpirationSettings } from "./components/PointExpirationSettings";
import { SystemLogsPanel } from "./components/SystemLogsPanel";

/**
 * Página de configurações do sistema
 * Contém duas abas: Configurações Básicas e Configurações Avançadas
 * Cada aba possui cards com diferentes tipos de configurações
 */
export default function SystemSettings() {
  // Estado da aba ativa
  const [activeTab, setActiveTab] = useState("basic");
  
  // Estado de carregamento
  const [isLoading, setIsLoading] = useState(false);
  
  // Hook para gerenciar opções da API
  const { 
    options: apiOptions, 
    isLoading: apiLoading,
    error: apiError,
    saveMultipleOptions, 
    getApiConfigOptions 
  } = useApiOptions();
  
  // Hook de Autenticação para validar regras de acesso
  const { user } = useAuth();
  
  // Acesso total (Master/SuperAdmin) apenas para permission_id 1
  const isSuperAdmin = user && Number(user.permission_id) <= 1;
  // Acesso Admin (permission_id 1 e 2)
  const isAdmin = user && Number(user.permission_id) < 3;

  // Preferências de notificações do admin (permission_id=1)
  const [notifPrefs, setNotifPrefs] = useState({
    extorno_resgate: true,
  });
  const [isSavingNotif, setIsSavingNotif] = useState(false);

  // Carrega preferências a partir dos dados do usuário logado
  useEffect(() => {
    if (user && Number(user.permission_id) === 1) {
      const prefs = (user as any).preferencias;
      if (prefs?.notificacoes) {
        setNotifPrefs({
          extorno_resgate: prefs.notificacoes.extorno_resgate ?? true,
        });
      }
    }
  }, [user]);

  const handleSaveNotifPrefs = async () => {
    setIsSavingNotif(true);
    try {
      const token = localStorage.getItem('auth_token');
      const { getTenantApiUrl, getVersionApi } = await import('@/lib/qlib');
      const url = getTenantApiUrl() + getVersionApi() + '/user/preferences';
      const res = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ notificacoes: notifPrefs }),
      });
      if (!res.ok) throw new Error('request failed');
      toast.success('Preferências de notificação salvas!');
    } catch (e) {
      toast.error('Erro ao salvar preferências de notificação');
    } finally {
      setIsSavingNotif(false);
    }
  };

  // Ajusta a aba padrão dependendo da permissão
  useEffect(() => {
    if (user && Number(user.permission_id) === 2) {
      setActiveTab("rules");
    }
  }, [user]);
  
  // Estado local para as configurações de API (antes de salvar)
  const [localApiOptions, setLocalApiOptions] = useState<{[key: number]: string}>({});

  // Controla quais campos sensíveis (token/segredo) estão visíveis
  const [shownSecrets, setShownSecrets] = useState<{[key: number]: boolean}>({});
  const toggleSecret = (id: number) => {
    setShownSecrets(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Estados para configurações básicas - Switch
  const [basicSwitchSettings, setBasicSwitchSettings] = useState(() => {
    const saved = localStorage.getItem('basicSwitchSettings');
    return saved ? JSON.parse(saved) : {
      enableNotifications: true,
      enableAutoBackup: false,
      enableMaintenanceMode: false,
      enableDebugMode: false,
    };
  });

  // Nota: As configurações de aparência agora são aplicadas globalmente pelo ThemeProvider

  // Estados para configurações básicas - Select
  const [basicSelectSettings, setBasicSelectSettings] = useState(() => {
    const saved = localStorage.getItem('basicSelectSettings');
    return saved ? JSON.parse(saved) : {
      defaultLanguage: "pt-BR",
      timezone: "America/Sao_Paulo",
      dateFormat: "DD/MM/YYYY",
      currency: "BRL",
    };
  });

  // Estados para configurações de aparência
  const [appearanceSettings, setAppearanceSettings] = useState(() => {
    const saved = localStorage.getItem('appearanceSettings');
    return saved ? JSON.parse(saved) : {
      darkMode: false,
      primaryColor: "#0b217b",
      secondaryColor: "#4b89cd",
      fontSize: "medium",
      theme: "default",
      compactMode: true,
      showAnimations: true,
    };
  });

  // Estados para configurações avançadas - Switch
  const [advancedSwitchSettings, setAdvancedSwitchSettings] = useState({
    enableApiLogging: true,
    enableCaching: true,
    enableCompression: false,
    enableSslRedirect: true,
    exibir_extrato_cliente: true,
    habilitar_popup_cliente: false,
  });

  // Estados para configurações avançadas - Select
  const [advancedSelectSettings, setAdvancedSelectSettings] = useState({
    logLevel: "info",
    cacheDriver: "redis",
    sessionDriver: "database",
    queueDriver: "sync",
  });

  // Estados para configurações avançadas - Input
  const [advancedInputSettings, setAdvancedInputSettings] = useState({
    maxFileSize: "",
    sessionTimeout: "",
    apiRateLimit: "",
    maxConnections: "",
    backupRetention: "",
    url_api_aeroclube: "",
    token_api_aeroclube: "",
    pontos_dias_expiracao: "",
    mensagem_popup_cliente: "",
  });

  /**
   * Manipula mudanças nos switches das configurações básicas
   */
  const handleBasicSwitchChange = (key: string, value: boolean) => {
    const newSettings = { ...basicSwitchSettings, [key]: value };
    setBasicSwitchSettings(newSettings);
    localStorage.setItem('basicSwitchSettings', JSON.stringify(newSettings));
    
    // Aplicar configurações do sistema em tempo real
    applySystemSettings(newSettings);
  };

  /**
   * Manipula mudanças nos selects das configurações básicas
   */
  const handleBasicSelectChange = (key: string, value: string) => {
    const newSettings = { ...basicSelectSettings, [key]: value };
    setBasicSelectSettings(newSettings);
    localStorage.setItem('basicSelectSettings', JSON.stringify(newSettings));
  };

  /**
   * Manipula mudanças nas configurações de aparência
   */
  const handleAppearanceChange = (key: string, value: string | boolean) => {
    const newSettings = { ...appearanceSettings, [key]: value };
    setAppearanceSettings(newSettings);
    localStorage.setItem('appearanceSettings', JSON.stringify(newSettings));
    
    // Aplicar configurações de aparência em tempo real
    applyAppearanceSettings(newSettings);
  };

  /**
   * Aplica configurações do sistema em tempo real
   */
  const applySystemSettings = (settings: typeof basicSwitchSettings) => {
    // Aplicar notificações
    if (settings.enableNotifications) {
      // Habilitar notificações do sistema
      console.log('Notificações habilitadas');
    } else {
      console.log('Notificações desabilitadas');
    }
    
    // Aplicar modo de manutenção
    if (settings.enableMaintenanceMode) {
      document.body.classList.add('maintenance-mode');
      toast.info('Modo de manutenção ativado');
    } else {
      document.body.classList.remove('maintenance-mode');
    }
    
    // Aplicar modo debug
    if (settings.enableDebugMode) {
      console.log('Modo debug ativado - logs detalhados habilitados');
      window.localStorage.setItem('debug', 'true');
    } else {
      window.localStorage.removeItem('debug');
    }
  };

  /**
   * Aplica configurações de aparência em tempo real
   */
  const applyAppearanceSettings = (settings: typeof appearanceSettings) => {
    const root = document.documentElement;
    
    // Aplicar modo escuro
    if (settings.darkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    
    // Aplicar cores personalizadas
    root.style.setProperty('--primary-color', settings.primaryColor);
    root.style.setProperty('--secondary-color', settings.secondaryColor);
    
    // Aplicar tamanho da fonte
    const fontSizes = {
      small: '14px',
      medium: '16px',
      large: '18px',
      'extra-large': '20px'
    };
    root.style.setProperty('--base-font-size', fontSizes[settings.fontSize as keyof typeof fontSizes]);
    
    // Aplicar modo compacto
    if (settings.compactMode) {
      document.body.classList.add('compact-mode');
    } else {
      document.body.classList.remove('compact-mode');
    }
    
    // Aplicar animações
    if (!settings.showAnimations) {
      document.body.classList.add('no-animations');
    } else {
      document.body.classList.remove('no-animations');
    }
  };

  /**
   * Salva configurações de aparência
   */
  const handleSaveAppearanceSettings = () => {
    localStorage.setItem('appearanceSettings', JSON.stringify(appearanceSettings));
    applyAppearanceSettings(appearanceSettings);
    toast.success('Configurações de aparência salvas!');
  };

  /**
   * Manipula mudanças nas configurações de API (apenas localmente)
   */
  const handleApiOptionChange = (id: number, value: string) => {
    setLocalApiOptions(prev => ({
      ...prev,
      [id]: value
    }));
  };

  /**
   * Salva todas as configurações de API
   */
  const handleSaveApiSettings = async () => {
    setIsLoading(true);
    
    try {
      // Converte para o formato {name_campo: value} com todos os campos
      const dataToSave: {[key: string]: string} = {};
      
      getApiConfigOptions().forEach((option) => {
        const currentValue = getCurrentOptionValue(option);
        dataToSave[option.url] = currentValue || '';
      });
      
      if (Object.keys(dataToSave).length === 0) {
        toast.info('Nenhuma configuração encontrada para salvar');
        return;
      }
      
      const success = await saveMultipleOptions(dataToSave);
      
      if (success) {
        toast.success('Configurações de API salvas com sucesso!');
        // setLocalApiOptions({}); // Limpa as mudanças locais
      } else {
        toast.error('Erro ao salvar configurações de API');
      }
    } catch (error) {
      console.error('Erro ao salvar configurações de API:', error);
      toast.error('Erro ao salvar configurações de API');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Obtém o valor atual de uma opção (local ou original)
   */
  const getCurrentOptionValue = (option: any) => {
    return localApiOptions[option.id] !== undefined ? localApiOptions[option.id] : option.value;
  };

  /**
   * Opções sensíveis (tokens/segredos) devem ser renderizadas como senha
   */
  const isSecretOption = (option: ApiOption) => {
    return /token|secret|segredo/i.test(`${option.url} ${option.name}`);
  };

  /**
   * Opção de ambiente da API de Vidas usa select
   */
  const isAmbienteOption = (option: ApiOption) => option.url === 'clube_yellow_vidas_ambiente';

  /**
   * Salva configurações gerais
   */
  const handleSaveGeneralSettings = () => {
    const saveGeneralSettings = async () => {
      localStorage.setItem('basicSwitchSettings', JSON.stringify(basicSwitchSettings));
      applySystemSettings(basicSwitchSettings);

      const success = await saveMultipleOptions({
        maintenance_mode_admin_only: basicSwitchSettings.enableMaintenanceMode ? 's' : 'n',
      });

      if (!success) {
        toast.error('Erro ao salvar o modo de manutenção');
        return;
      }

      toast.success('Configurações gerais salvas!');
    };

    void saveGeneralSettings();
  };

  /**
   * Salva preferências do sistema
   */
  const handleSaveSystemPreferences = () => {
    localStorage.setItem('basicSelectSettings', JSON.stringify(basicSelectSettings));
    toast.success('Preferências do sistema salvas!');
  };

  /**
   * Manipula mudanças nos switches das configurações avançadas
   */
  const handleAdvancedSwitchChange = (key: string, value: boolean) => {
    setAdvancedSwitchSettings(prev => ({ ...prev, [key]: value }));
  };

  /**
   * Manipula mudanças nos selects das configurações avançadas
   */
  const handleAdvancedSelectChange = (key: string, value: string) => {
    setAdvancedSelectSettings(prev => ({ ...prev, [key]: value }));
  };

  /**
   * Manipula mudanças nos inputs das configurações avançadas
   */
  const handleAdvancedInputChange = (key: string, value: string) => {
    setAdvancedInputSettings(prev => ({ ...prev, [key]: value }));
  };

  /**
   * Salva todas as configurações
   */
  const handleSaveSettings = async () => {
    try {
      // Prepara as configurações avançadas para envio à API
      const advancedSettings: AdvancedSystemSettings = {
        // Configurações com Switch
        enableApiLogging: advancedSwitchSettings.enableApiLogging,
        enableCaching: advancedSwitchSettings.enableCaching,
        enableCompression: advancedSwitchSettings.enableCompression,
        enableSslRedirect: advancedSwitchSettings.enableSslRedirect,
        
        // Configurações com Select
        logLevel: advancedSelectSettings.logLevel,
        cacheDriver: advancedSelectSettings.cacheDriver,
        sessionDriver: advancedSelectSettings.sessionDriver,
        queueDriver: advancedSelectSettings.queueDriver,
        
        // Configurações com Input
        maxFileSize: advancedInputSettings.maxFileSize,
        sessionTimeout: advancedInputSettings.sessionTimeout,
        apiRateLimit: advancedInputSettings.apiRateLimit,
        maxConnections: advancedInputSettings.maxConnections,
        backupRetention: advancedInputSettings.backupRetention,
        url_api_aeroclube: advancedInputSettings.url_api_aeroclube,
        token_api_aeroclube: advancedInputSettings.token_api_aeroclube,
        pontos_dias_expiracao: advancedInputSettings.pontos_dias_expiracao,
        mensagem_popup_cliente: advancedInputSettings.mensagem_popup_cliente,
        exibir_extrato_cliente: advancedSwitchSettings.exibir_extrato_cliente ? 's' : 'n',
        habilitar_popup_cliente: advancedSwitchSettings.habilitar_popup_cliente ? 's' : 'n',
      };

      // Envia as configurações avançadas para a API na rota /options
      await systemSettingsService.saveAdvancedSettings(advancedSettings);
      
      // Log das outras configurações (não enviadas para API ainda)
      // console.log('Configurações Básicas - Switch:', basicSwitchSettings);
      // console.log('Configurações Básicas - Select:', basicSelectSettings);
      // console.log('Configurações de Aparência:', appearanceSettings);
      // console.log('Configurações Avançadas enviadas para API:', advancedSettings);
      
      toast.success("Configurações salvas com sucesso!");
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast.error("Erro ao salvar configurações. Tente novamente.");
    }
  };

  /**
   * Carrega as configurações avançadas da API
   */
  const loadAdvancedSettings = async () => {
    try {
      setIsLoading(true);
      const data = await systemSettingsService.getAdvancedSettings('/options');
      console.log('data',data);
      
      // Atualiza o estado com os dados da API
      setAdvancedInputSettings({
        maxFileSize: data.maxFileSize || "",
        sessionTimeout: data.sessionTimeout || "",
        apiRateLimit: data.apiRateLimit || "",
        maxConnections: data.maxConnections || "",
        backupRetention: data.backupRetention || "",
        url_api_aeroclube: data.url_api_aeroclube || "",
        token_api_aeroclube: data.token_api_aeroclube || "",
        pontos_dias_expiracao: data.pontos_dias_expiracao || "",
        mensagem_popup_cliente: data.mensagem_popup_cliente || "",
      });
      
      // Também atualiza as outras configurações se necessário
      if (data.enableApiLogging !== undefined) {
        setAdvancedSwitchSettings(prev => ({
          ...prev,
          enableApiLogging: data.enableApiLogging,
          enableCaching: data.enableCaching,
          enableCompression: data.enableCompression,
          enableSslRedirect: data.enableSslRedirect,
          exibir_extrato_cliente: data.exibir_extrato_cliente !== 'n',
          habilitar_popup_cliente: data.habilitar_popup_cliente === 's',
        }));
      }
      
      if (data.logLevel) {
        setAdvancedSelectSettings(prev => ({
          ...prev,
          logLevel: data.logLevel,
          cacheDriver: data.cacheDriver,
          sessionDriver: data.sessionDriver,
          queueDriver: data.queueDriver,
        }));
      }

      if (data.maintenance_mode_admin_only !== undefined) {
        const enabled = data.maintenance_mode_admin_only === 's';
        setBasicSwitchSettings(prev => {
          const nextSettings = {
            ...prev,
            enableMaintenanceMode: enabled,
          };
          localStorage.setItem('basicSwitchSettings', JSON.stringify(nextSettings));
          return nextSettings;
        });
      }
      
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações da API');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * useEffect para carregar as configurações ao montar o componente
   */
  useEffect(() => {
    loadAdvancedSettings();
  }, []);

  /**
   * Sincroniza o switch de manutenção com a option carregada da API.
   */
  useEffect(() => {
    const maintenanceOption = apiOptions.find(option => option.url === 'maintenance_mode_admin_only');
    if (!maintenanceOption) {
      return;
    }

    const enabled = maintenanceOption.value === 's';
    setBasicSwitchSettings(prev => {
      if (prev.enableMaintenanceMode === enabled) {
        return prev;
      }

      const nextSettings = {
        ...prev,
        enableMaintenanceMode: enabled,
      };

      localStorage.setItem('basicSwitchSettings', JSON.stringify(nextSettings));
      return nextSettings;
    });
  }, [apiOptions]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Settings className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Configurações do Sistema</h1>
        </div>
        {/* Botão visível apenas na aba avançada */}
        {activeTab === "advanced" && (
          <Button onClick={handleSaveSettings} className="flex items-center space-x-2">
            <Save className="h-4 w-4" />
            <span>Salvar Configurações</span>
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="mb-4 flex flex-wrap h-auto w-full md:w-auto">
          {isSuperAdmin && (
            <TabsTrigger value="basic" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Gerais</span>
            </TabsTrigger>
          )}
          
          {isSuperAdmin && (
            <TabsTrigger value="api" className="flex items-center space-x-2">
              <Link className="h-4 w-4" />
              <span className="hidden sm:inline">API & Integrações</span>
            </TabsTrigger>
          )}
          
          {isSuperAdmin && (
             <TabsTrigger value="rules" className="flex items-center space-x-2">
               <Clock className="h-4 w-4" />
               <span className="hidden sm:inline">Regras</span>
             </TabsTrigger>
          )}

          {isSuperAdmin && (
             <TabsTrigger value="logs" className="flex items-center space-x-2">
               <Activity className="h-4 w-4" />
               <span className="hidden sm:inline">Logs</span>
             </TabsTrigger>
          )}

          {isSuperAdmin && (
            <TabsTrigger value="advanced" className="flex items-center space-x-2">
              <Settings className="h-4 w-4 text-orange-500" />
              <span className="hidden sm:inline text-orange-500">Avançadas</span>
            </TabsTrigger>
          )}
        </TabsList>



        {/* Aba de Configurações Básicas */}
        <TabsContent value="basic" className="space-y-6">
          {/* Card de Configurações de Aparência */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Palette className="h-5 w-5" />
                <span>Configurações de Aparência</span>
              </CardTitle>
              <CardDescription>
                Personalize a aparência e o tema da interface do sistema.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Switches de Aparência */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="darkMode">Modo Escuro</Label>
                    <p className="text-sm text-muted-foreground">
                      Ativar tema escuro para reduzir o cansaço visual
                    </p>
                  </div>
                  <Switch
                    id="darkMode"
                    checked={appearanceSettings.darkMode}
                    onCheckedChange={(value) => handleAppearanceChange('darkMode', value)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="compactMode">Modo Compacto</Label>
                    <p className="text-sm text-muted-foreground">
                      Reduzir espaçamentos para mostrar mais conteúdo
                    </p>
                  </div>
                  <Switch
                    id="compactMode"
                    checked={appearanceSettings.compactMode}
                    onCheckedChange={(value) => handleAppearanceChange('compactMode', value)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="showAnimations">Animações</Label>
                    <p className="text-sm text-muted-foreground">
                      Habilitar animações e transições na interface
                    </p>
                  </div>
                  <Switch
                    id="showAnimations"
                    checked={appearanceSettings.showAnimations}
                    onCheckedChange={(value) => handleAppearanceChange('showAnimations', value)}
                  />
                </div>
              </div>

              {/* Configurações de Cores e Tema */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primaryColor">Cor Primária</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="primaryColor"
                      type="color"
                      value={appearanceSettings.primaryColor}
                      onChange={(e) => handleAppearanceChange('primaryColor', e.target.value)}
                      className="w-16 h-10 p-1 border rounded"
                    />
                    <Input
                      type="text"
                      value={appearanceSettings.primaryColor}
                      onChange={(e) => handleAppearanceChange('primaryColor', e.target.value)}
                      placeholder="#3b82f6"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="secondaryColor">Cor Secundária</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="secondaryColor"
                      type="color"
                      value={appearanceSettings.secondaryColor}
                      onChange={(e) => handleAppearanceChange('secondaryColor', e.target.value)}
                      className="w-16 h-10 p-1 border rounded"
                    />
                    <Input
                      type="text"
                      value={appearanceSettings.secondaryColor}
                      onChange={(e) => handleAppearanceChange('secondaryColor', e.target.value)}
                      placeholder="#64748b"
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>

              {/* Selects de Aparência */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="theme">Tema</Label>
                  <Select
                    value={appearanceSettings.theme}
                    onValueChange={(value) => handleAppearanceChange('theme', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tema" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Padrão</SelectItem>
                      <SelectItem value="modern">Moderno</SelectItem>
                      <SelectItem value="classic">Clássico</SelectItem>
                      <SelectItem value="minimal">Minimalista</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fontSize">Tamanho da Fonte</Label>
                  <Select
                    value={appearanceSettings.fontSize}
                    onValueChange={(value) => handleAppearanceChange('fontSize', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tamanho" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Pequena</SelectItem>
                      <SelectItem value="medium">Média</SelectItem>
                      <SelectItem value="large">Grande</SelectItem>
                      <SelectItem value="extra-large">Extra Grande</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {/* Botão de salvamento do card de aparência */}
              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleSaveAppearanceSettings} className="flex items-center space-x-2">
                  <Save className="h-4 w-4" />
                  <span>Salvar Aparência</span>
                </Button>
              </div>
            </CardContent>
          </Card>
          {/* Card 1 - Configurações com Switch */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações Gerais</CardTitle>
              <CardDescription>
                Configure as opções básicas do sistema usando os interruptores abaixo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableNotifications">Habilitar Notificações</Label>
                  <p className="text-sm text-muted-foreground">
                    Receba notificações sobre eventos importantes do sistema
                  </p>
                </div>
                <Switch
                  id="enableNotifications"
                  checked={basicSwitchSettings.enableNotifications}
                  onCheckedChange={(value) => handleBasicSwitchChange('enableNotifications', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableAutoBackup">Backup Automático</Label>
                  <p className="text-sm text-muted-foreground">
                    Realizar backup automático dos dados diariamente
                  </p>
                </div>
                <Switch
                  id="enableAutoBackup"
                  checked={basicSwitchSettings.enableAutoBackup}
                  onCheckedChange={(value) => handleBasicSwitchChange('enableAutoBackup', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableMaintenanceMode">Modo de Manutenção</Label>
                  <p className="text-sm text-muted-foreground">
                    Ativar modo de manutenção para usuários externos
                  </p>
                </div>
                <Switch
                  id="enableMaintenanceMode"
                  checked={basicSwitchSettings.enableMaintenanceMode}
                  onCheckedChange={(value) => handleBasicSwitchChange('enableMaintenanceMode', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableDebugMode">Modo Debug</Label>
                  <p className="text-sm text-muted-foreground">
                    Habilitar logs detalhados para depuração
                  </p>
                </div>
                <Switch
                  id="enableDebugMode"
                  checked={basicSwitchSettings.enableDebugMode}
                  onCheckedChange={(value) => handleBasicSwitchChange('enableDebugMode', value)}
                />
              </div>
              
              {/* Botão de salvamento do card geral */}
              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleSaveGeneralSettings} className="flex items-center space-x-2">
                  <Save className="h-4 w-4" />
                  <span>Salvar Configurações Gerais</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Card 2 - Configurações com Select */}
          <Card>
            <CardHeader>
              <CardTitle>Preferências do Sistema</CardTitle>
              <CardDescription>
                Configure as preferências padrão do sistema usando os seletores abaixo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="defaultLanguage">Idioma Padrão</Label>
                <Select
                  value={basicSelectSettings.defaultLanguage}
                  onValueChange={(value) => handleBasicSelectChange('defaultLanguage', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o idioma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                    <SelectItem value="en-US">English (US)</SelectItem>
                    <SelectItem value="es-ES">Español</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Fuso Horário</Label>
                <Select
                  value={basicSelectSettings.timezone}
                  onValueChange={(value) => handleBasicSelectChange('timezone', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o fuso horário" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="America/Sao_Paulo">São Paulo (GMT-3)</SelectItem>
                    <SelectItem value="America/New_York">New York (GMT-5)</SelectItem>
                    <SelectItem value="Europe/London">London (GMT+0)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateFormat">Formato de Data</Label>
                <Select
                  value={basicSelectSettings.dateFormat}
                  onValueChange={(value) => handleBasicSelectChange('dateFormat', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o formato" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                    <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                    <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Moeda Padrão</Label>
                <Select
                  value={basicSelectSettings.currency}
                  onValueChange={(value) => handleBasicSelectChange('currency', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a moeda" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BRL">Real (R$)</SelectItem>
                    <SelectItem value="USD">Dólar ($)</SelectItem>
                    <SelectItem value="EUR">Euro (€)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Botão de salvamento das preferências */}
              <div className="flex justify-end pt-4 border-t">
                <Button onClick={handleSaveSystemPreferences} className="flex items-center space-x-2">
                  <Save className="h-4 w-4" />
                  <span>Salvar Preferências</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Card de Preferências de Notificação (apenas super admin) */}
          {isSuperAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Bell className="h-5 w-5" />
                  <span>Preferências de Notificação</span>
                </CardTitle>
                <CardDescription>
                  Gerencie quais notificações por e-mail você deseja receber como administrador.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notif_extorno_resgate">Notificação de Extorno de Resgate</Label>
                    <p className="text-sm text-muted-foreground">
                      Receber e-mail quando um resgate for extornado pelo sistema
                    </p>
                  </div>
                  <Switch
                    id="notif_extorno_resgate"
                    checked={notifPrefs.extorno_resgate}
                    onCheckedChange={(val) => setNotifPrefs(p => ({ ...p, extorno_resgate: val }))}
                  />
                </div>
                <div className="flex justify-end pt-4 border-t">
                  <Button onClick={handleSaveNotifPrefs} disabled={isSavingNotif} className="flex items-center space-x-2">
                    <Save className="h-4 w-4" />
                    <span>{isSavingNotif ? 'Salvando...' : 'Salvar Notificações'}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Aba de Configurações Avançadas */}
        <TabsContent value="advanced" className="space-y-6">
          {/* Card 1 - Configurações com Switch */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações de Sistema</CardTitle>
              <CardDescription>
                Configure opções avançadas do sistema que afetam performance e segurança.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableApiLogging">Log de API</Label>
                  <p className="text-sm text-muted-foreground">
                    Registrar todas as chamadas de API para auditoria
                  </p>
                </div>
                <Switch
                  id="enableApiLogging"
                  checked={advancedSwitchSettings.enableApiLogging}
                  onCheckedChange={(value) => handleAdvancedSwitchChange('enableApiLogging', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableCaching">Cache do Sistema</Label>
                  <p className="text-sm text-muted-foreground">
                    Habilitar cache para melhorar performance
                  </p>
                </div>
                <Switch
                  id="enableCaching"
                  checked={advancedSwitchSettings.enableCaching}
                  onCheckedChange={(value) => handleAdvancedSwitchChange('enableCaching', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableCompression">Compressão GZIP</Label>
                  <p className="text-sm text-muted-foreground">
                    Comprimir respostas HTTP para reduzir largura de banda
                  </p>
                </div>
                <Switch
                  id="enableCompression"
                  checked={advancedSwitchSettings.enableCompression}
                  onCheckedChange={(value) => handleAdvancedSwitchChange('enableCompression', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableSslRedirect">Redirecionamento SSL</Label>
                  <p className="text-sm text-muted-foreground">
                    Forçar redirecionamento para HTTPS
                  </p>
                </div>
                <Switch
                  id="enableSslRedirect"
                  checked={advancedSwitchSettings.enableSslRedirect}
                  onCheckedChange={(value) => handleAdvancedSwitchChange('enableSslRedirect', value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Card 2 - Configurações com Select */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações de Infraestrutura</CardTitle>
              <CardDescription>
                Configure drivers e níveis de sistema para otimizar o funcionamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="logLevel">Nível de Log</Label>
                <Select
                  value={advancedSelectSettings.logLevel}
                  onValueChange={(value) => handleAdvancedSelectChange('logLevel', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o nível" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="debug">Debug</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cacheDriver">Driver de Cache</Label>
                <Select
                  value={advancedSelectSettings.cacheDriver}
                  onValueChange={(value) => handleAdvancedSelectChange('cacheDriver', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o driver" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="redis">Redis</SelectItem>
                    <SelectItem value="memcached">Memcached</SelectItem>
                    <SelectItem value="file">File</SelectItem>
                    <SelectItem value="database">Database</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sessionDriver">Driver de Sessão</Label>
                <Select
                  value={advancedSelectSettings.sessionDriver}
                  onValueChange={(value) => handleAdvancedSelectChange('sessionDriver', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o driver" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="database">Database</SelectItem>
                    <SelectItem value="redis">Redis</SelectItem>
                    <SelectItem value="file">File</SelectItem>
                    <SelectItem value="cookie">Cookie</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="queueDriver">Driver de Fila</Label>
                <Select
                  value={advancedSelectSettings.queueDriver}
                  onValueChange={(value) => handleAdvancedSelectChange('queueDriver', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o driver" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sync">Sync</SelectItem>
                    <SelectItem value="redis">Redis</SelectItem>
                    <SelectItem value="database">Database</SelectItem>
                    <SelectItem value="sqs">Amazon SQS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Card 3 - Configurações com Input */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações Numéricas</CardTitle>
              <CardDescription>
                Configure limites e valores numéricos do sistema.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="maxFileSize">Tamanho Máximo de Arquivo (MB)</Label>
                <Input
                  id="maxFileSize"
                  type="number"
                  value={advancedInputSettings.maxFileSize}
                  onChange={(e) => handleAdvancedInputChange('maxFileSize', e.target.value)}
                  placeholder="10"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sessionTimeout">Timeout de Sessão (minutos)</Label>
                <Input
                  id="sessionTimeout"
                  type="number"
                  value={advancedInputSettings.sessionTimeout}
                  onChange={(e) => handleAdvancedInputChange('sessionTimeout', e.target.value)}
                  placeholder="120"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apiRateLimit">Limite de Taxa da API (req/min)</Label>
                <Input
                  id="apiRateLimit"
                  type="number"
                  value={advancedInputSettings.apiRateLimit}
                  onChange={(e) => handleAdvancedInputChange('apiRateLimit', e.target.value)}
                  placeholder="1000"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxConnections">Máximo de Conexões Simultâneas</Label>
                <Input
                  id="maxConnections"
                  type="number"
                  value={advancedInputSettings.maxConnections}
                  onChange={(e) => handleAdvancedInputChange('maxConnections', e.target.value)}
                  placeholder="100"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="backupRetention">Retenção de Backup (dias)</Label>
                <Input
                  id="backupRetention"
                  type="number"
                  value={advancedInputSettings.backupRetention}
                  onChange={(e) => handleAdvancedInputChange('backupRetention', e.target.value)}
                  placeholder="30"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="url_api_aeroclube">URL da api das propostas</Label>
                <Input
                  id="url_api_aeroclube"
                  type="text"
                  value={advancedInputSettings.url_api_aeroclube}
                  onChange={(e) => handleAdvancedInputChange('url_api_aeroclube', e.target.value)}
                  placeholder="http://localhost:3000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="token_api_aeroclube">Token de acesso da API</Label>
                <Input
                  id="token_api_aeroclube"
                  type="text"
                  value={advancedInputSettings.token_api_aeroclube}
                  onChange={(e) => handleAdvancedInputChange('token_api_aeroclube', e.target.value)}
                  placeholder="token da api"
                />
              </div>
              
            </CardContent>
          </Card>

          {/* Card 4 - Área do Cliente e Loja */}
          <Card>
            <CardHeader>
              <CardTitle>Área do Cliente & Loja</CardTitle>
              <CardDescription>
                Configure as opções relacionadas ao portal do cliente e recursos visuais da loja de resgates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="exibir_extrato_cliente">Exibir Aba de Extrato</Label>
                  <p className="text-sm text-muted-foreground">
                    Permitir que os clientes vejam a aba "Extrato de Pontos" na Área do Cliente
                  </p>
                </div>
                <Switch
                  id="exibir_extrato_cliente"
                  checked={advancedSwitchSettings.exibir_extrato_cliente}
                  onCheckedChange={(value) => handleAdvancedSwitchChange('exibir_extrato_cliente', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="habilitar_popup_cliente">Habilitar Popup de Aviso na Loja</Label>
                  <p className="text-sm text-muted-foreground">
                    Exibir um popup com mensagem de aviso quando o cliente acessar a loja.
                  </p>
                </div>
                <Switch
                  id="habilitar_popup_cliente"
                  checked={advancedSwitchSettings.habilitar_popup_cliente}
                  onCheckedChange={(value) => handleAdvancedSwitchChange('habilitar_popup_cliente', value)}
                />
              </div>

              {advancedSwitchSettings.habilitar_popup_cliente && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2 pb-10">
                  <Label htmlFor="mensagem_popup_cliente">Mensagem do Popup (suporta formatação rica)</Label>
                  <ReactQuill
                    id="mensagem_popup_cliente"
                    theme="snow"
                    value={advancedInputSettings.mensagem_popup_cliente}
                    onChange={(val) => handleAdvancedInputChange('mensagem_popup_cliente', val)}
                    placeholder="Digite a mensagem de aviso..."
                    className="bg-white min-h-[150px] rounded-md"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba de Regras - Apenas Admins */}
        {isAdmin && (
          <TabsContent value="rules" className="space-y-6">
            <PointExpirationSettings />
          </TabsContent>
        )}

        {/* Aba de Configurações de API */}
        <TabsContent value="api" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Link className="h-5 w-5" />
                <span>Configurações de API</span>
              </CardTitle>
              <CardDescription>
                Configure as opções de API do sistema, incluindo URLs, tokens e as credenciais do Clube Yellow Antena+.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {apiLoading ? (
                <div className="flex items-center justify-center p-8">
                  <div className="text-muted-foreground">Carregando configurações...</div>
                </div>
              ) : apiError ? (
                <div className="flex items-center justify-center p-8">
                  <div className="text-red-500">{apiError}</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {getApiConfigOptions().map((option) => (
                    <div key={option.id} className="space-y-2">
                      <Label htmlFor={`api-option-${option.id}`}>
                        {option.name}
                      </Label>
                      {isAmbienteOption(option) ? (
                        <Select
                          value={getCurrentOptionValue(option) || 'producao'}
                          onValueChange={(value) => handleApiOptionChange(option.id, value)}
                        >
                          <SelectTrigger id={`api-option-${option.id}`} className="w-full">
                            <SelectValue placeholder="Selecione o ambiente" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="teste">Teste</SelectItem>
                            <SelectItem value="producao">Produção</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : isSecretOption(option) ? (
                        <div className="relative">
                          <Input
                            id={`api-option-${option.id}`}
                            type={shownSecrets[option.id] ? 'text' : 'password'}
                            name={option.url}
                            value={getCurrentOptionValue(option)}
                            onChange={(e) => handleApiOptionChange(option.id, e.target.value)}
                            placeholder={`Digite ${option.name.toLowerCase()}`}
                            autoComplete="new-password"
                            className="w-full pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => toggleSecret(option.id)}
                            aria-label={shownSecrets[option.id] ? 'Ocultar valor' : 'Mostrar valor'}
                            title={shownSecrets[option.id] ? 'Ocultar valor' : 'Mostrar valor'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            tabIndex={-1}
                          >
                            {shownSecrets[option.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      ) : (
                        <Input
                           id={`api-option-${option.id}`}
                           type="text"
                           name={option.url}
                           value={getCurrentOptionValue(option)}
                           onChange={(e) => handleApiOptionChange(option.id, e.target.value)}
                           placeholder={`Digite ${option.name.toLowerCase()}`}
                           autoComplete="new-password"
                           className="w-full"
                         />
                      )}
                      {option.obs && (
                        <p className="text-sm text-muted-foreground">
                          {option.obs}
                        </p>
                      )}
                    </div>
                  ))}
                  
                  {getApiConfigOptions().length === 0 && (
                     <div className="text-center p-8 text-muted-foreground">
                       Nenhuma configuração de API encontrada.
                     </div>
                   )}
                 </div>
               )}
               
               {/* Botão de Salvar */}
               {getApiConfigOptions().length > 0 && (
                 <div className="flex justify-end pt-4 border-t">
                   <Button 
                     onClick={handleSaveApiSettings}
                     disabled={isLoading || Object.keys(localApiOptions).length === 0}
                     className="flex items-center space-x-2"
                   >
                     <Save className="h-4 w-4" />
                     <span>
                       {isLoading ? 'Salvando...' : 'Salvar Configurações'}
                     </span>
                   </Button>
                 </div>
               )}
             </CardContent>
           </Card>
         </TabsContent>

        {/* Aba de Logs do Sistema */}
        {isSuperAdmin && (
          <TabsContent value="logs" className="space-y-6">
            <SystemLogsPanel />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
