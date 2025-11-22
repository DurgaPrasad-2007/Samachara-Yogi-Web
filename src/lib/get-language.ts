import { cookies } from 'next/headers'
import { Language as LanguageType } from '@/types/language'

export async function getLanguage(): Promise<LanguageType> {
  const cookieStore = await cookies()
  const langCookie = cookieStore.get('lang')?.value
  
  return langCookie === 'TELUGU' ? LanguageType.TELUGU : LanguageType.ENGLISH
}

