import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { Cookie, Shield, BarChart, Zap, Tag } from 'lucide-react'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getCookieConfigs() {
  return await withPrismaRetry(() =>
    prisma.cookieConfig.findMany({
      orderBy: { category: 'asc' },
    })
  )
}

const categoryIcons = {
  NECESSARY: Shield,
  ANALYTICS: BarChart,
  FUNCTIONAL: Zap,
  MARKETING: Tag,
}

const categoryColors = {
  NECESSARY: 'bg-red-100 text-red-700',
  ANALYTICS: 'bg-blue-100 text-blue-700',
  FUNCTIONAL: 'bg-green-100 text-green-700',
  MARKETING: 'bg-purple-100 text-purple-700',
}

export default async function CookiePreferencesPage() {
  const configs = await getCookieConfigs()
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      <div className="w-full">
        <h1 className={`text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
          {t('admin.cookiePreferences', lang as any)}
        </h1>
        <p className="text-sm sm:text-base text-gray-600">Manage cookie categories and consent settings</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 w-full">
        {configs.length === 0 ? (
          <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-8 sm:p-12 text-center w-full">
            <Cookie className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600">No cookie configurations found</p>
          </div>
        ) : (
          configs.map(config => {
            const Icon = categoryIcons[config.category as keyof typeof categoryIcons] || Cookie
            const colorClass = categoryColors[config.category as keyof typeof categoryColors] || 'bg-gray-100 text-gray-700'
            
            return (
              <div key={config.id} className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 w-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-lg ${colorClass.split(' ')[0]}`}>
                      <Icon className={`w-6 h-6 ${colorClass.split(' ')[1]}`} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">{config.name}</h2>
                      <span className={`inline-block px-2 py-1 text-xs rounded mt-1 ${colorClass}`}>
                        {config.category}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Default</div>
                    <div className={`font-medium ${config.defaultEnabled ? 'text-green-600' : 'text-gray-600'}`}>
                      {config.defaultEnabled ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-1">Description</h3>
                    <p className="text-gray-600">{config.description}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-1">Purpose</h3>
                    <p className="text-gray-600">{config.purpose}</p>
                  </div>
                  
                  {config.retentionDays && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-700 mb-1">Retention Period</h3>
                      <p className="text-gray-600">{config.retentionDays} days</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg sm:rounded-xl p-4 sm:p-6 w-full">
        <div className="flex items-start gap-3">
          <Shield className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">Cookie Consent Compliance</h3>
            <p className="text-blue-800 text-sm">
              This system implements cookie consent management in compliance with GDPR and other privacy regulations. 
              Users can manage their cookie preferences, and consent is tracked for audit purposes.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}



