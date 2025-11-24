import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Settings as SettingsIcon, User, Lock, Globe, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getUserProfile(userId: string) {
  try {
    const user = await withPrismaRetry(() =>
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          languagePreference: true,
          emailVerified: true,
          createdAt: true,
          lastLoginAt: true,
          roles: {
            include: {
              role: true,
            },
          },
        },
      })
    )
    return user
  } catch {
    return null
  }
}

export default async function SettingsPage() {
  const user = await getCurrentUser()
  const lang = await getLanguage()

  if (!user) {
    redirect('/login')
  }

  const profile = await getUserProfile(user.userId)

  const translations = {
    TELUGU: {
      title: 'సెట్టింగ్‌లు',
      subtitle: 'Manage your account settings',
      back: 'తిరిగి వెళ్ళండి',
      profile: 'ప్రొఫైల్ సమాచారం',
      account: 'ఖాతా సమాచారం',
      password: 'పాస్‌వర్డ్',
      preferences: 'అభిమతాలు',
      email: 'ఇమెయిల్',
      name: 'పేరు',
      language: 'భాష',
      role: 'పాత్ర',
      accountCreated: 'ఖాతా సృష్టించబడినది',
      lastLogin: 'చివరి లాగిన్',
      emailVerified: 'ఇమెయిల్ ధృవీకరించబడింది',
      emailNotVerified: 'ఇమెయిల్ ధృవీకరించబడలేదు',
      changePassword: 'పాస్‌వర్డ్ మార్చండి',
      updateProfile: 'ప్రొఫైల్ నవీకరించండి',
      telugu: 'తెలుగు',
      english: 'English',
    },
    ENGLISH: {
      title: 'Settings',
      subtitle: 'Manage your account settings',
      back: 'Go Back',
      profile: 'Profile Information',
      account: 'Account Information',
      password: 'Password',
      preferences: 'Preferences',
      email: 'Email',
      name: 'Name',
      language: 'Language',
      role: 'Role',
      accountCreated: 'Account Created',
      lastLogin: 'Last Login',
      emailVerified: 'Email Verified',
      emailNotVerified: 'Email Not Verified',
      changePassword: 'Change Password',
      updateProfile: 'Update Profile',
      telugu: 'తెలుగు',
      english: 'English',
    },
  }

  const t = translations[lang]

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.back}</span>
        </Link>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-red-100 rounded-lg">
            <SettingsIcon className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h1 className={`text-3xl font-bold text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
              {t.title}
            </h1>
            <p className="text-gray-600">{t.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Profile Information */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className={`text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          <User className="w-5 h-5" />
          {t.profile}
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t.email}</label>
            <p className="text-gray-800">{profile?.email || user.email}</p>
            {profile?.emailVerified ? (
              <span className="inline-block mt-1 px-2 py-1 text-xs bg-green-100 text-green-700 rounded">
                {t.emailVerified}
              </span>
            ) : (
              <span className="inline-block mt-1 px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded">
                {t.emailNotVerified}
              </span>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t.name}</label>
            <p className="text-gray-800">{profile?.name || 'Not set'}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t.role}</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {user.roles.map((role) => (
                <span
                  key={role}
                  className="px-3 py-1 text-sm bg-purple-100 text-purple-700 rounded-full"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Account Information */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className={`text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          <User className="w-5 h-5" />
          {t.account}
        </h2>
        
        <div className="space-y-4">
          {profile?.createdAt && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t.accountCreated}</label>
              <p className="text-gray-800">
                {new Date(profile.createdAt).toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
          )}

          {profile?.lastLoginAt && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t.lastLogin}</label>
              <p className="text-gray-800">
                {new Date(profile.lastLoginAt).toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Preferences */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className={`text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          <Globe className="w-5 h-5" />
          {t.preferences}
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t.language}</label>
            <p className="text-gray-800">
              {profile?.languagePreference === 'TELUGU' ? t.telugu : t.english}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Language preference is managed via the language toggle in the header
            </p>
          </div>
        </div>
      </div>

      {/* Password Section */}
      <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
        <h2 className={`text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          <Lock className="w-5 h-5" />
          {t.password}
        </h2>
        
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          {t.changePassword}
        </Link>
      </div>
    </div>
  )
}

