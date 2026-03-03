export type Lang = "en" | "pt-BR";

const translations = {
  en: {
    // Sidebar
    nav_today: "Today",
    nav_unread: "Unread",
    nav_saved: "Saved",
    nav_sources: "Sources",
    nav_folders: "Folders",
    nav_settings: "Settings",
    nav_signout: "Sign out",
    nav_folders_section: "Folders",

    // Today
    today_subtitle: "— last 7 days",
    today_empty: "No articles in the last 7 days. Add some sources to get started!",

    // Unread
    unread_empty: "All caught up! No unread articles.",

    // Saved
    saved_empty: "No saved articles yet. Bookmark articles while reading!",

    // Sources
    sources_add_placeholder: "https://example.com/feed.xml",
    sources_add_btn: "Add feed",
    sources_empty: "No sources yet. Add a feed URL above.",
    sources_updated: "Updated",
    sources_every: "every",

    // Folders
    folders_placeholder: "New folder name",
    folders_create_btn: "Create",
    folders_empty: "No folders yet. Create one to organize your sources.",
    folders_manage_sources: "Manage sources",
    folders_select_sources: "Select sources for this folder:",
    folders_no_sources: "No sources available.",
    folders_saving: "Saving…",
    folders_save: "Save",
    folders_cancel: "Cancel",
    folders_source_count_one: "source",
    folders_source_count_other: "sources",

    // FilterBar
    filter_search: "Search articles...",
    filter_all_folders: "All folders",
    filter_all_sources: "All sources",
    filter_unread_only: "Unread only",

    // ArticleList
    list_empty: "No articles found.",
    list_end: "All caught up ✓",

    // Settings
    settings_title: "Settings",
    settings_language_title: "Language",
    settings_language_desc: "Choose the display language for the interface.",
    settings_language_en: "English",
    settings_language_pt: "Português (BR)",
    settings_import_title: "Import subscriptions",
    settings_import_desc: "Upload an OPML file exported from another RSS reader.",
    settings_import_btn: "Upload OPML file",
    settings_importing: "Importing…",
    settings_import_done: "Import complete:",
    settings_import_imported: "imported",
    settings_import_duplicates: "duplicates",
    settings_import_errors: "errors",
    settings_export_title: "Export subscriptions",
    settings_export_desc: "Download your feeds as an OPML file to use with another reader.",
    settings_export_btn: "Download OPML",
  },
  "pt-BR": {
    // Sidebar
    nav_today: "Hoje",
    nav_unread: "Não lidos",
    nav_saved: "Salvos",
    nav_sources: "Fontes",
    nav_folders: "Pastas",
    nav_settings: "Configurações",
    nav_signout: "Sair",
    nav_folders_section: "Pastas",

    // Today
    today_subtitle: "— últimos 7 dias",
    today_empty: "Nenhum artigo nos últimos 7 dias. Adicione algumas fontes para começar!",

    // Unread
    unread_empty: "Tudo em dia! Nenhum artigo não lido.",

    // Saved
    saved_empty: "Nenhum artigo salvo ainda. Marque artigos enquanto lê!",

    // Sources
    sources_add_placeholder: "https://exemplo.com/feed.xml",
    sources_add_btn: "Adicionar feed",
    sources_empty: "Nenhuma fonte ainda. Adicione uma URL acima.",
    sources_updated: "Atualizado",
    sources_every: "a cada",

    // Folders
    folders_placeholder: "Nome da pasta",
    folders_create_btn: "Criar",
    folders_empty: "Nenhuma pasta ainda. Crie uma para organizar suas fontes.",
    folders_manage_sources: "Gerenciar fontes",
    folders_select_sources: "Selecionar fontes para esta pasta:",
    folders_no_sources: "Nenhuma fonte disponível.",
    folders_saving: "Salvando…",
    folders_save: "Salvar",
    folders_cancel: "Cancelar",
    folders_source_count_one: "fonte",
    folders_source_count_other: "fontes",

    // FilterBar
    filter_search: "Buscar artigos...",
    filter_all_folders: "Todas as pastas",
    filter_all_sources: "Todas as fontes",
    filter_unread_only: "Apenas não lidos",

    // ArticleList
    list_empty: "Nenhum artigo encontrado.",
    list_end: "Tudo em dia ✓",

    // Settings
    settings_title: "Configurações",
    settings_language_title: "Idioma",
    settings_language_desc: "Escolha o idioma de exibição da interface.",
    settings_language_en: "English",
    settings_language_pt: "Português (BR)",
    settings_import_title: "Importar assinaturas",
    settings_import_desc: "Faça upload de um arquivo OPML exportado de outro leitor RSS.",
    settings_import_btn: "Enviar arquivo OPML",
    settings_importing: "Importando…",
    settings_import_done: "Importação concluída:",
    settings_import_imported: "importados",
    settings_import_duplicates: "duplicatas",
    settings_import_errors: "erros",
    settings_export_title: "Exportar assinaturas",
    settings_export_desc: "Baixe seus feeds como arquivo OPML para usar em outro leitor.",
    settings_export_btn: "Baixar OPML",
  },
} satisfies Record<Lang, Record<string, string>>;

export type TranslationKey = keyof typeof translations.en;

export function t(lang: Lang, key: TranslationKey): string {
  return translations[lang][key] ?? translations.en[key] ?? key;
}
