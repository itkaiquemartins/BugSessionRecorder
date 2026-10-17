export interface Dictionary {
  tabs: {
    session: string;
    settings: string;
  };
  requests: {
    filtersButton: string;
    statusLabel: string;
    sortLabel: string;
    reset: string;
    sort: { oldest: string; recent: string; slowest: string; status: string };
    groups: { failed: string; pending: string };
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
    screenshotLabel: string;
    screenshotDone: string;
    recordLabel: string;
    stopLabel: string;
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
    request: string;
    response: string;
    tabBody: string;
    tabHeaders: string;
    tabQuery: string;
    waitingResponseBody: string;
    shareRequest: string;
    exporting: string;
    jsonDownloaded: string;
    none: string;
    replayRunIn: string;
    replayAddPlaceholder: string;
    replayAddRun: string;
    replayAddAria: string;
    replayCancelAdd: string;
    replayInvalid: string;
    replayRunAria: (host: string) => string;
    replayRemoveAria: (host: string) => string;
    replayResultFrom: (host: string) => string;
    replayOriginalStatus: (status: string) => string;
    replayCloseResult: string;
    replayMissingTokenHint: string;
    replayUseSiteToken: string;
    replayUseSiteTokenHint: string;
    replayError: string;
  };
  jsonBlock: { empty: string; copyJson: string };
  header: {
    monitorThisSite: string;
    monitored: string;
    notMonitored: string;
    unsupported: string;
    openSettings: string;
    settingsTitle: string;
    backToSession: string;
  };
  hidden: {
    badge: (count: number) => string;
    title: string;
    description: string;
    showInTimeline: string;
    hideAria: (path: string) => string;
    hideAction: string;
    hideShort: string;
    hiddenTag: string;
    unhide: string;
    unhideAria: (rule: string) => string;
    empty: string;
    addPlaceholder: string;
    add: string;
    addHint: string;
    invalidRule: string;
  };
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
    developersTitle: string;
    replayTokenTitle: string;
    replayTokenDescription: string;
    replayTokenPlaceholder: string;
    replayTokenSave: string;
    replayTokenSaved: string;
    replayTokenClear: string;
    replayTokenHelpAria: string;
    replayTokenHelpBody: string;
    sessionTokenActive: string;
    sessionTokenActiveHint: string;
  };
  recording: {
    notCapturable: string;
    startFailed: string;
    interrupted: string;
    micUnavailable: string;
    micOnAria: string;
    micLabel: string;
    audioHint: string;
    startButton: string;
    cancelButton: string;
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
  requests: {
    filtersButton: "Filtros",
    statusLabel: "Status",
    sortLabel: "Ordenar por",
    reset: "Redefinir",
    sort: { oldest: "Mais antigas", recent: "Mais recentes", slowest: "Mais lentas", status: "Status" },
    groups: { failed: "Falhas", pending: "Pendentes" },
  },
  session: {
    monitoring: "Monitorando",
    recording: "Gravando",
    notMonitoredTitle: "Este site não está monitorado",
    notMonitoredDescription: "Ative “Monitorar este site” no topo para gravar a sessão automaticamente.",
    mainWorldWarning: "Captura de rede/console indisponível nesta página.",
    reloadNeeded: "A captura começa no carregamento da página. Recarregue para iniciar a gravação.",
    reloadButton: "Recarregar página",
    stats: { events: "eventos", requests: "requests", errors: "erros" },
    shareTimeline: "Compartilhar",
    exporting: "Exportando...",
    screenshotAria: "Tirar screenshot da página",
    recordAria: "Gravar tela",
    pauseAria: "Pausar e salvar gravação",
    screenshotLabel: "Screenshot",
    screenshotDone: "Salvo",
    recordLabel: "Gravar tela",
    stopLabel: "Parar",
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
    back: "Voltar",
    detailsUnavailable: "Detalhes não disponíveis para esta requisição.",
    waitingResponse: "aguardando resposta",
    copyUrl: "Copiar URL",
    request: "Requisição",
    response: "Resposta",
    tabBody: "Body",
    tabHeaders: "Headers",
    tabQuery: "Query",
    waitingResponseBody: "Aguardando resposta…",
    shareRequest: "JSON",
    exporting: "Exportando...",
    jsonDownloaded: "JSON baixado",
    none: "— nenhum",
    replayRunIn: "Executar em",
    replayAddPlaceholder: "localhost:3000 ou hml.exemplo.com",
    replayAddRun: "Executar",
    replayAddAria: "Adicionar ambiente",
    replayCancelAdd: "Cancelar",
    replayInvalid: "Informe um endereço válido, como localhost:3000.",
    replayRunAria: (host) => `Executar esta requisição em ${host}`,
    replayRemoveAria: (host) => `Remover ${host}`,
    replayResultFrom: (host) => `Resposta de ${host}`,
    replayOriginalStatus: (status) => `original: ${status}`,
    replayCloseResult: "Fechar resposta",
    replayMissingTokenHint: "O header Authorization estava oculto. Configure um token em Ajustes para reenviá-lo.",
    replayUseSiteToken: "Usar token do site",
    replayUseSiteTokenHint: "Reutiliza o token real desta requisição, guardado só durante esta sessão do navegador. Nunca é salvo nem exportado.",
    replayError: "Falha ao enviar",
  },
  jsonBlock: { empty: "— vazio", copyJson: "Copiar JSON" },
  header: {
    monitorThisSite: "Monitorar este site",
    monitored: "Monitorado",
    notMonitored: "Não monitorado",
    unsupported: "Página não suportada",
    openSettings: "Abrir ajustes",
    settingsTitle: "Ajustes",
    backToSession: "Voltar para a sessão",
  },
  hidden: {
    badge: (count) => (count === 1 ? "1 oculta" : `${count} ocultas`),
    title: "Requisições ocultas",
    description: "Não aparecem na timeline, mas continuam gravadas e entram na exportação.",
    showInTimeline: "Mostrar na timeline",
    hideAria: (path) => `Ocultar ${path}`,
    hideAction: "Ocultar esta rota",
    hideShort: "Ocultar",
    hiddenTag: "oculta",
    unhide: "Reexibir",
    unhideAria: (rule) => `Reexibir ${rule}`,
    empty: "Nenhuma requisição oculta.",
    addPlaceholder: "/collect ou /api/track*",
    add: "Ocultar",
    addHint: "Use * no fim para ocultar tudo que começa com o caminho. Vale para qualquer método e site.",
    invalidRule: "Informe um caminho, como /collect.",
  },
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
    emptyDescription: "Volte à sessão e ative “Monitorar este site” para começar.",
    languageTitle: "Idioma",
    languageAuto: "Automático",
    developersTitle: "Para desenvolvedores",
    replayTokenTitle: "Token de acesso",
    replayTokenDescription:
      "Usado apenas ao repetir manualmente uma requisição para outro ambiente (ex.: localhost). Nunca é salvo no histórico da sessão nem incluído no export. Não use um token de produção.",
    replayTokenPlaceholder: "Cole o token aqui",
    replayTokenSave: "Salvar",
    replayTokenSaved: "Salvo",
    replayTokenClear: "Limpar token",
    replayTokenHelpAria: "Ajuda sobre o token",
    replayTokenHelpBody:
      "Só é aceito o esquema Bearer. Cole apenas o token puro, sem o prefixo \"Bearer \" — a extensão adiciona isso sozinha ao enviar o header Authorization: Bearer <token>.",
    sessionTokenActive: "Ativo via sessão",
    sessionTokenActiveHint: "Uma requisição está usando o token do site atual em vez deste — marcado em \"Usar token do site atual\" na tela de detalhe.",
  },
  recording: {
    notCapturable: "Não foi possível capturar a tela.",
    startFailed: "Não foi possível iniciar a gravação.",
    interrupted: "A gravação foi interrompida por um erro.",
    micUnavailable: "Não foi possível usar o microfone, então a gravação segue sem a sua voz. Libere o acesso ao microfone para esta extensão no Chrome.",
    micOnAria: "Microfone gravando",
    micLabel: "Gravar microfone",
    audioHint: "Para incluir o som da aba, marque “Compartilhar áudio da aba” na tela seguinte.",
    startButton: "Iniciar",
    cancelButton: "Cancelar",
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
  requests: {
    filtersButton: "Filters",
    statusLabel: "Status",
    sortLabel: "Sort by",
    reset: "Reset",
    sort: { oldest: "Oldest", recent: "Most recent", slowest: "Slowest", status: "Status" },
    groups: { failed: "Failed", pending: "Pending" },
  },
  session: {
    monitoring: "Monitoring",
    recording: "Recording",
    notMonitoredTitle: "This site isn't monitored",
    notMonitoredDescription: "Turn on “Monitor this site” at the top to record the session automatically.",
    mainWorldWarning: "Network/console capture unavailable on this page.",
    reloadNeeded: "Capture starts on page load. Reload to start recording.",
    reloadButton: "Reload page",
    stats: { events: "events", requests: "requests", errors: "errors" },
    shareTimeline: "Share",
    exporting: "Exporting...",
    screenshotAria: "Take a screenshot of the page",
    recordAria: "Record screen",
    pauseAria: "Pause and save recording",
    screenshotLabel: "Screenshot",
    screenshotDone: "Saved",
    recordLabel: "Record screen",
    stopLabel: "Stop",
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
    back: "Back",
    detailsUnavailable: "Details unavailable for this request.",
    waitingResponse: "waiting for response",
    copyUrl: "Copy URL",
    request: "Request",
    response: "Response",
    tabBody: "Body",
    tabHeaders: "Headers",
    tabQuery: "Query",
    waitingResponseBody: "Waiting for response…",
    shareRequest: "JSON",
    exporting: "Exporting...",
    jsonDownloaded: "JSON downloaded",
    none: "— none",
    replayRunIn: "Run on",
    replayAddPlaceholder: "localhost:3000 or staging.example.com",
    replayAddRun: "Run",
    replayAddAria: "Add environment",
    replayCancelAdd: "Cancel",
    replayInvalid: "Enter a valid address, like localhost:3000.",
    replayRunAria: (host) => `Run this request on ${host}`,
    replayRemoveAria: (host) => `Remove ${host}`,
    replayResultFrom: (host) => `Response from ${host}`,
    replayOriginalStatus: (status) => `original: ${status}`,
    replayCloseResult: "Close response",
    replayMissingTokenHint: "The Authorization header was hidden. Set a token in Settings to resend it.",
    replayUseSiteToken: "Use the site's token",
    replayUseSiteTokenHint: "Reuses this request's real token, kept only for this browser session. It is never saved or exported.",
    replayError: "Failed to send",
  },
  jsonBlock: { empty: "— empty", copyJson: "Copy JSON" },
  header: {
    monitorThisSite: "Monitor this site",
    monitored: "Monitored",
    notMonitored: "Not monitored",
    unsupported: "Unsupported page",
    openSettings: "Open settings",
    settingsTitle: "Settings",
    backToSession: "Back to session",
  },
  hidden: {
    badge: (count) => `${count} hidden`,
    title: "Hidden requests",
    description: "They don't show in the timeline, but are still recorded and included in exports.",
    showInTimeline: "Show in timeline",
    hideAria: (path) => `Hide ${path}`,
    hideAction: "Hide this route",
    hideShort: "Hide",
    hiddenTag: "hidden",
    unhide: "Unhide",
    unhideAria: (rule) => `Unhide ${rule}`,
    empty: "No hidden requests.",
    addPlaceholder: "/collect or /api/track*",
    add: "Hide",
    addHint: "Add * at the end to hide everything starting with the path. Applies to any method and site.",
    invalidRule: "Enter a path, like /collect.",
  },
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
    emptyDescription: "Go back to the session and turn on “Monitor this site” to get started.",
    languageTitle: "Language",
    languageAuto: "Automatic",
    developersTitle: "For developers",
    replayTokenTitle: "Access token",
    replayTokenDescription:
      "Only used when manually replaying a request against another environment (e.g. localhost). Never saved to the session history or included in the export. Don't use a production token.",
    replayTokenPlaceholder: "Paste the token here",
    replayTokenSave: "Save",
    replayTokenSaved: "Saved",
    replayTokenClear: "Clear token",
    replayTokenHelpAria: "Token help",
    replayTokenHelpBody:
      "Only the Bearer scheme is supported. Paste just the raw token, without the \"Bearer \" prefix — the extension adds that automatically when sending the Authorization: Bearer <token> header.",
    sessionTokenActive: "Active via session",
    sessionTokenActiveHint: "A request is using the current site's token instead of this one — checked under \"Use the current site's token\" on the detail screen.",
  },
  recording: {
    notCapturable: "Couldn't capture the screen.",
    startFailed: "Couldn't start the recording.",
    interrupted: "The recording was interrupted by an error.",
    micUnavailable: "Couldn't use the microphone, so the recording continues without your voice. Allow microphone access for this extension in Chrome.",
    micOnAria: "Microphone recording",
    micLabel: "Record microphone",
    audioHint: "To include the tab's sound, tick “Share tab audio” on the next screen.",
    startButton: "Start",
    cancelButton: "Cancel",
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
