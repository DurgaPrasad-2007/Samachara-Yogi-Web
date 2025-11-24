import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { Settings, Database, Cloud, Shield, Bell } from 'lucide-react'

export default async function SettingsPage() {
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      <div className="w-full">
        <h1 className={`text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
          {t('admin.settings', lang as any)}
        </h1>
        <p className="text-sm sm:text-base text-gray-600">System configuration and settings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-blue-100 rounded-lg">
              <Database className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold">Database</h2>
          </div>
          <p className="text-gray-600 mb-4">
            Database connection and configuration settings
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Provider:</span>
              <span className="font-medium">PostgreSQL (Neon)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className="text-green-600 font-medium">Connected</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Cloud className="w-6 h-6 text-purple-600" />
            </div>
            <h2 className="text-xl font-bold">Storage</h2>
          </div>
          <p className="text-gray-600 mb-4">
            Cloud storage bucket configuration
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Provider:</span>
              <span className="font-medium">{process.env.STORAGE_PROVIDER || 'R2'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className="text-green-600 font-medium">Active</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-orange-100 rounded-lg">
              <Shield className="w-6 h-6 text-orange-600" />
            </div>
            <h2 className="text-xl font-bold">Security</h2>
          </div>
          <p className="text-gray-600 mb-4">
            Authentication and security settings
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">2FA:</span>
              <span className="font-medium">Available</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Session Timeout:</span>
              <span className="font-medium">7 days</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Bell className="w-6 h-6 text-green-600" />
            </div>
            <h2 className="text-xl font-bold">Notifications</h2>
          </div>
          <p className="text-gray-600 mb-4">
            System notifications and alerts
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Email Alerts:</span>
              <span className="font-medium">Enabled</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Upload Notifications:</span>
              <span className="font-medium">Enabled</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-3 sm:mb-4">
          <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
          <h2 className="text-lg sm:text-xl font-bold">System Information</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 text-sm">
          <div>
            <span className="text-gray-600">Environment:</span>
            <div className="font-medium">{process.env.NODE_ENV || 'production'}</div>
          </div>
          <div>
            <span className="text-gray-600">Version:</span>
            <div className="font-medium">1.0.0</div>
          </div>
          <div>
            <span className="text-gray-600">Last Updated:</span>
            <div className="font-medium">{new Date().toLocaleDateString()}</div>
          </div>
        </div>
      </div>
    </div>
  )
}



