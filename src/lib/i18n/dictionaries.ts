export interface Dictionary {
  tabs: {
    session: string;
    settings: string;
  };
  session: {
    monitoring: string;
    recording: string;
    notMonitoredTitle: string;
    notMonitoredDescription: string;
    mainWorldWarning: string;
    reloadNeeded: string;
    reloadButton: string;
    stats: { events: string; requests: string; errors: string };
    shareTimeline: string;
    exporting: string;
    screenshotAria: string;
    recordAria: string;
    pauseAria: string;
    filters: { requests: string; errors: string; actions: string; console: string };
    timelineLabel: string;
    clear: string;
    confirmClear: string;
    clearAria: string;
    searchPlaceholder: string;
    clearSearchAria: string;
    emptyNothingFoundTitle: string;
    emptyNothingFound: (query: string) => string;
    emptyNoEventsTitle: string;
    emptyNoEventsDescription: string;
    emptyFilteredTitle: (labels: string) => string;
    emptyFilteredDescription: string;
  };
  httpDetail: {
    back: string;
    detailsUnavailable: string;
    waitingResponse: string;
    copyUrl: string;
    queryParams: string;
    requestHeaders: string;
    requestBody: string;
    responseHeaders: string;
    responseBody: string;
    pending: string;
    waitingResponseBody: string;
    shareRequest: string;
    exporting: string;
    jsonDownloaded: string;
    none: string;
  };
  jsonBlock: { empty: string; copyJson: string };
  copyButton: { copy: string };
  settings: {
    title: string;
    description: string;
    currentSite: string;
    active: string;
    monitor: string;
    listLabel: (count: number) => string;
    currentBadge: string;
    removeAria: (origin: string) => string;
    emptyTitle: string;
    emptyDescription: string;
    languageTitle: string;
    languageAuto: string;
  };
  recording: {
    notCapturable: string;
    startFailed: string;
    interrupted: string;
  };
  domEvents: {
    clickLabel: (label: string) => string;
    submitLabel: (formId?: string) => string;
    pageLoaded: string;
    routeChange: (path: string) => string;
    genericElement: string;
    consoleError: (message: string) => string;
    consoleWarn: (message: string) => string;
  };
}

const pt: Dictionary = {
  tabs: { session: "Sessão", settings: "Configurações" },
  session: {
    monitoring: "Monitorando sessão",
    recording: "Gravando",
    notMonitoredTitle: "Este site não está monitorado",
    notMonitoredDescription: "Adicione este site em Configurações para gravar a sessão automaticamente.",
    mainWorldWarning: "Captura de rede/console indisponível nesta página.",
    reloadNeeded: "A captura começa no carregamento da página. Recarregue para iniciar a gravação.",
    reloadButton: "Recarregar página",
    stats: { events: "eventos", requests: "requests", errors: "erros" },
    shareTimeline: "Compartilhar Timeline",
    exporting: "Exportando...",
    screenshotAria: "Tirar screenshot da página",
    recordAria: "Gravar tela",
    pauseAria: "Pausar e salvar gravação",
    filters: { requests: "Requests", errors: "Erros", actions: "Ações", console: "Console" },
    timelineLabel: "Timeline",
    clear: "Limpar",
    confirmClear: "Confirmar?",
    clearAria: "Limpar histórico",
    searchPlaceholder: "Filtrar por rota, método, texto...",
    clearSearchAria: "Limpar filtro",
    emptyNothingFoundTitle: "Nada encontrado",
    emptyNothingFound: (query) => `Nenhum evento corresponde a "${query}".`,
    emptyNoEventsTitle: "Nenhum evento ainda",
    emptyNoEventsDescription: "Interaja com a página para começar a gravar a sessão.",
    emptyFilteredTitle: (labels) => `Nenhum evento em ${labels}`,
    emptyFilteredDescription: "Tente outro filtro ou combine com a busca.",
  },
  httpDetail: {
    back: "Voltar para a timeline",
    detailsUnavailable: "Detalhes não disponíveis para esta requisição.",
    waitingResponse: "aguardando resposta",
    copyUrl: "Copiar URL",
    queryParams: "Query params",
    requestHeaders: "Request headers",
    requestBody: "Request body",
    responseHeaders: "Response headers",
    responseBody: "Response body",
    pending: "pendente",
    waitingResponseBody: "Aguardando resposta…",
    shareRequest: "Compartilhar requisição (JSON)",
    exporting: "Exportando...",
    jsonDownloaded: "JSON baixado",
    none: "— nenhum",
  },
  jsonBlock: { empty: "— vazio", copyJson: "Copiar JSON" },
  copyButton: { copy: "Copiar" },
  settings: {
    title: "Sites monitorados",
    description: "A gravação é automática nesses sites — sem iniciar ou pausar manualmente.",
    currentSite: "Site atual",
    active: "Ativo",
    monitor: "Monitorar",
    listLabel: (count) => `Lista (${count})`,
    currentBadge: "atual",
    removeAria: (origin) => `Remover ${origin}`,
    emptyTitle: "Nenhum site monitorado",
    emptyDescription: "Adicione o site atual acima para começar.",
    languageTitle: "Idioma",
    languageAuto: "Automático",
  },
  recording: {
    notCapturable: "Não foi possível capturar a tela.",
    startFailed: "Não foi possível iniciar a gravação.",
    interrupted: "A gravação foi interrompida por um erro.",
  },
  domEvents: {
    clickLabel: (label) => `Clique "${label}"`,
    submitLabel: (formId) => `Envio de formulário${formId ? ` "${formId}"` : ""}`,
    pageLoaded: "Página carregada",
    routeChange: (path) => `Navegação para ${path}`,
    genericElement: "elemento",
    consoleError: (message) => `Console erro: ${message}`,
    consoleWarn: (message) => `Console aviso: ${message}`,
  },
};

const en: Dictionary = {
  tabs: { session: "Session", settings: "Settings" },
  session: {
    monitoring: "Monitoring session",
    recording: "Recording",
    notMonitoredTitle: "This site isn't monitored",
    notMonitoredDescription: "Add this site in Settings to record the session automatically.",
    mainWorldWarning: "Network/console capture unavailable on this page.",
    reloadNeeded: "Capture starts on page load. Reload to start recording.",
    reloadButton: "Reload page",
    stats: { events: "events", requests: "requests", errors: "errors" },
    shareTimeline: "Share Timeline",
    exporting: "Exporting...",
    screenshotAria: "Take a screenshot of the page",
    recordAria: "Record screen",
    pauseAria: "Pause and save recording",
    filters: { requests: "Requests", errors: "Errors", actions: "Actions", console: "Console" },
    timelineLabel: "Timeline",
    clear: "Clear",
    confirmClear: "Confirm?",
    clearAria: "Clear history",
    searchPlaceholder: "Filter by route, method, text...",
    clearSearchAria: "Clear filter",
    emptyNothingFoundTitle: "Nothing found",
    emptyNothingFound: (query) => `No event matches "${query}".`,
    emptyNoEventsTitle: "No events yet",
    emptyNoEventsDescription: "Interact with the page to start recording the session.",
    emptyFilteredTitle: (labels) => `No events in ${labels}`,
    emptyFilteredDescription: "Try another filter or combine it with search.",
  },
  httpDetail: {
    back: "Back to timeline",
    detailsUnavailable: "Details unavailable for this request.",
    waitingResponse: "waiting for response",
    copyUrl: "Copy URL",
    queryParams: "Query params",
    requestHeaders: "Request headers",
    requestBody: "Request body",
    responseHeaders: "Response headers",
    responseBody: "Response body",
    pending: "pending",
    waitingResponseBody: "Waiting for response…",
    shareRequest: "Share request (JSON)",
    exporting: "Exporting...",
    jsonDownloaded: "JSON downloaded",
    none: "— none",
  },
  jsonBlock: { empty: "— empty", copyJson: "Copy JSON" },
  copyButton: { copy: "Copy" },
  settings: {
    title: "Monitored sites",
    description: "Recording is automatic on these sites — no manual start or pause.",
    currentSite: "Current site",
    active: "Active",
    monitor: "Monitor",
    listLabel: (count) => `List (${count})`,
    currentBadge: "current",
    removeAria: (origin) => `Remove ${origin}`,
    emptyTitle: "No monitored sites",
    emptyDescription: "Add the current site above to get started.",
    languageTitle: "Language",
    languageAuto: "Automatic",
  },
  recording: {
    notCapturable: "Couldn't capture the screen.",
    startFailed: "Couldn't start the recording.",
    interrupted: "The recording was interrupted by an error.",
  },
  domEvents: {
    clickLabel: (label) => `Clicked "${label}"`,
    submitLabel: (formId) => `Form submitted${formId ? ` "${formId}"` : ""}`,
    pageLoaded: "Page loaded",
    routeChange: (path) => `Navigated to ${path}`,
    genericElement: "element",
    consoleError: (message) => `Console error: ${message}`,
    consoleWarn: (message) => `Console warning: ${message}`,
  },
};

export const dictionaries = { pt, en };
