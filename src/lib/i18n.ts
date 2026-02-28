import { Language } from '@/generated/prisma/browser'

export type TranslationKey =
  | 'home.title'
  | 'home.todaysEpaper'
  | 'home.monthlyMagazine'
  | 'home.search'
  | 'home.view'
  | 'home.download'
  | 'nav.home'
  | 'nav.epaper'
  | 'nav.magazine'
  | 'nav.search'
  | 'nav.account'
  | 'nav.login'
  | 'nav.logout'
  | 'nav.admin'
  | 'auth.login'
  | 'auth.register'
  | 'auth.email'
  | 'auth.password'
  | 'auth.inviteCode'
  | 'auth.forgotPassword'
  | 'common.loading'
  | 'common.error'
  | 'common.success'
  | 'common.save'
  | 'common.cancel'
  | 'common.delete'
  | 'common.edit'
  | 'common.view'
  | 'common.download'
  | 'common.share'
  | 'common.language'
  | 'common.telugu'
  | 'common.english'
  | 'admin.dashboard'
  | 'admin.panel'
  | 'admin.welcome'
  | 'admin.uploadsToday'
  | 'admin.monthlyMagazine'
  | 'admin.totalIssues'
  | 'admin.activeUsers'
  | 'admin.recentUploads'
  | 'admin.newUpload'
  | 'admin.dailyNewspaper'
  | 'admin.manageContent'
  | 'admin.usersRoles'
  | 'admin.auditLogs'
  | 'admin.settings'
  | 'admin.idCards'
  | 'admin.cookiePreferences'
  | 'admin.noUploads'
  | 'admin.uploadFirst'
  | 'admin.date'
  | 'admin.title'
  | 'admin.language'
  | 'admin.status'
  | 'admin.pages'
  | 'admin.actions'
  | 'admin.edit'
  | 'admin.view'
  | 'admin.uploadNewIssue'
  | 'admin.newspaperManagement'
  | 'admin.magazineManagement'

const translations: Record<Language, Record<TranslationKey, string>> = {
  [Language.TELUGU]: {
    'home.title': 'సమాచార యోగి',
    'home.todaysEpaper': "నేటి ఈ-పేపర్",
    'home.monthlyMagazine': 'ఈ నెల మాగజైన్',
    'home.search': 'శోధించు',
    'home.view': 'చూడండి',
    'home.download': 'డౌన్‌లోడ్',
    'nav.home': 'హోమ్',
    'nav.epaper': 'ఈ-పేపర్',
    'nav.magazine': 'మాగజైన్',
    'nav.search': 'శోధించు',
    'nav.account': 'ఖాతా',
    'nav.login': 'లాగిన్',
    'nav.logout': 'లాగ్ అవుట్',
    'nav.admin': 'అడ్మిన్',
    'auth.login': 'లాగిన్',
    'auth.register': 'నమోదు',
    'auth.email': 'ఇమెయిల్',
    'auth.password': 'పాస్‌వర్డ్',
    'auth.inviteCode': 'ఆహ్వాన కోడ్',
    'auth.forgotPassword': 'పాస్‌వర్డ్ మర్చిపోయారా?',
    'common.loading': 'లోడ్ అవుతోంది...',
    'common.error': 'దోషం',
    'common.success': 'విజయం',
    'common.save': 'సేవ్',
    'common.cancel': 'రద్దు',
    'common.delete': 'తొలగించు',
    'common.edit': 'సవరించు',
    'common.view': 'చూడండి',
    'common.download': 'డౌన్‌లోడ్',
    'common.share': 'షేర్',
    'common.language': 'భాష',
    'common.telugu': 'తెలుగు',
    'common.english': 'English',
    'admin.dashboard': 'డాష్‌బోర్డ్',
    'admin.panel': 'అడ్మిన్ ప్యానెల్',
    'admin.welcome': 'స్వాగతం',
    'admin.uploadsToday': 'నేటి అప్‌లోడ్‌లు',
    'admin.monthlyMagazine': 'ఈ నెల మాగజైన్',
    'admin.totalIssues': 'మొత్తం సంచికలు',
    'admin.activeUsers': 'క్రియాశీల వినియోగదారులు',
    'admin.recentUploads': 'ఇటీవలి అప్‌లోడ్‌లు',
    'admin.newUpload': 'కొత్త అప్‌లోడ్',
    'admin.dailyNewspaper': 'రోజువారీ వార్తాపత్రిక',
    'admin.manageContent': 'కంటెంట్ నిర్వహణ',
    'admin.usersRoles': 'వినియోగదారులు & పాత్రలు',
    'admin.auditLogs': 'ఆడిట్ లాగ్‌లు',
    'admin.settings': 'సెట్టింగ్‌లు',
    'admin.idCards': 'ఐడి కార్డులు',
    'admin.cookiePreferences': 'కుకీ ప్రాధాన్యతలు',
    'admin.noUploads': 'ఇంకా అప్‌లోడ్‌లు లేవు',
    'admin.uploadFirst': 'మీ మొదటి సంచికను అప్‌లోడ్ చేయండి',
    'admin.date': 'తేదీ',
    'admin.title': 'శీర్షిక',
    'admin.language': 'భాష',
    'admin.status': 'స్థితి',
    'admin.pages': 'పేజీలు',
    'admin.actions': 'చర్యలు',
    'admin.edit': 'సవరించు',
    'admin.view': 'చూడండి',
    'admin.uploadNewIssue': 'కొత్త సంచికను అప్‌లోడ్ చేయండి',
    'admin.newspaperManagement': 'రోజువారీ వార్తాపత్రిక నిర్వహణ',
    'admin.magazineManagement': 'నెలవారీ మాగజైన్ నిర్వహణ',
  },
  [Language.ENGLISH]: {
    'home.title': 'Samachara Yogi',
    'home.todaysEpaper': "Today's E-paper",
    'home.monthlyMagazine': 'This Month\'s Magazine',
    'home.search': 'Search',
    'home.view': 'View',
    'home.download': 'Download',
    'nav.home': 'Home',
    'nav.epaper': 'E-paper',
    'nav.magazine': 'Magazine',
    'nav.search': 'Search',
    'nav.account': 'Account',
    'nav.login': 'Login',
    'nav.logout': 'Logout',
    'nav.admin': 'Admin',
    'auth.login': 'Login',
    'auth.register': 'Register',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.inviteCode': 'Invite Code',
    'auth.forgotPassword': 'Forgot Password?',
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.view': 'View',
    'common.download': 'Download',
    'common.share': 'Share',
    'common.language': 'Language',
    'common.telugu': 'తెలుగు',
    'common.english': 'English',
    'admin.dashboard': 'Dashboard',
    'admin.panel': 'Admin Panel',
    'admin.welcome': 'Welcome',
    'admin.uploadsToday': 'Uploads Today',
    'admin.monthlyMagazine': 'This Month\'s Magazine',
    'admin.totalIssues': 'Total Issues',
    'admin.activeUsers': 'Active Users (30d)',
    'admin.recentUploads': 'Recent Uploads',
    'admin.newUpload': 'New Upload',
    'admin.dailyNewspaper': 'Daily Newspaper',
    'admin.manageContent': 'Manage Content',
    'admin.usersRoles': 'Users & Roles',
    'admin.auditLogs': 'Audit Logs',
    'admin.settings': 'Settings',
    'admin.idCards': 'ID Cards',
    'admin.cookiePreferences': 'Cookie Preferences',
    'admin.noUploads': 'No uploads yet',
    'admin.uploadFirst': 'Upload your first issue',
    'admin.date': 'Date',
    'admin.title': 'Title',
    'admin.language': 'Language',
    'admin.status': 'Status',
    'admin.pages': 'Pages',
    'admin.actions': 'Actions',
    'admin.edit': 'Edit',
    'admin.view': 'View',
    'admin.uploadNewIssue': 'Upload New Issue',
    'admin.newspaperManagement': 'Daily Newspaper Management',
    'admin.magazineManagement': 'Monthly Magazine Management',
  },
}

export function t(key: TranslationKey, lang: Language | string = Language.ENGLISH): string {
  const langKey = typeof lang === 'string' ? (lang === 'TELUGU' ? Language.TELUGU : Language.ENGLISH) : lang
  return translations[langKey]?.[key] || key
}

export function getLanguageFromCookie(): Language {
  if (typeof window === 'undefined') return Language.ENGLISH
  const lang = document.cookie.split('; ').find(row => row.startsWith('lang='))?.split('=')[1]
  return lang === 'TELUGU' ? Language.TELUGU : Language.ENGLISH
}

export function setLanguageCookie(lang: Language) {
  if (typeof window === 'undefined') return
  document.cookie = `lang=${lang}; path=/; max-age=31536000`
}

