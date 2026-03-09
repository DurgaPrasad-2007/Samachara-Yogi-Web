'use client'

import { useState, useEffect } from 'react'
import { Facebook, Twitter, MessageCircle, Send, Share2, Check } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'

interface SocialShareProps {
  url: string
  title: string
  description?: string
}

/**
 * Social sharing component with multiple platforms
 * Includes native Web Share API for mobile devices
 */
export function SocialShare({ url, title, description }: SocialShareProps) {
  const { language } = useLanguage()
  const [copied, setCopied] = useState(false)
  const [hasNativeShare, setHasNativeShare] = useState(false)

  // Detect native share API after mount to avoid hydration mismatch
  useEffect(() => {
    setHasNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
  }, [])

  const shareText = description || title
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  const translations = {
    TELUGU: {
      share: 'షేర్ చేయండి',
      copyLink: 'లింక్ కాపీ చేయండి',
      copied: 'కాపీ చేయబడింది!',
    },
    ENGLISH: {
      share: 'Share',
      copyLink: 'Copy Link',
      copied: 'Copied!',
    },
  }

  const t = translations[language]

  // Share URLs for different platforms
  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
  }

  // Native Web Share API (for mobile)
  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url,
        })
      } catch (error) {
        // User cancelled or error occurred
        console.log('Share cancelled or failed:', error)
      }
    }
  }

  // Copy link to clipboard
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy link:', error)
    }
  }

  // Open share window
  const openShareWindow = (shareUrl: string) => {
    window.open(shareUrl, '_blank', 'width=600,height=400,noopener,noreferrer')
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-sm text-gray-600 mr-2">{t.share}:</span>

      {/* Native Share (Mobile) - only rendered after mount to avoid hydration mismatch */}
      {hasNativeShare && (
        <button
          onClick={handleNativeShare}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors touch-manipulation min-h-[44px]"
          aria-label="Share via native share menu"
        >
          <Share2 className="w-4 h-4" />
          <span className="text-sm">{t.share}</span>
        </button>
      )}

      {/* Facebook */}
      <button
        onClick={() => openShareWindow(shareUrls.facebook)}
        className="p-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="Share on Facebook"
      >
        <Facebook className="w-5 h-5" fill="currentColor" />
      </button>

      {/* Twitter */}
      <button
        onClick={() => openShareWindow(shareUrls.twitter)}
        className="p-2 rounded-lg bg-[#1DA1F2] hover:bg-[#1A8CD8] text-white transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="Share on Twitter"
      >
        <Twitter className="w-5 h-5" fill="currentColor" />
      </button>

      {/* WhatsApp */}
      <button
        onClick={() => openShareWindow(shareUrls.whatsapp)}
        className="p-2 rounded-lg bg-[#25D366] hover:bg-[#22C55E] text-white transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="Share on WhatsApp"
      >
        <MessageCircle className="w-5 h-5" fill="currentColor" />
      </button>

      {/* Telegram */}
      <button
        onClick={() => openShareWindow(shareUrls.telegram)}
        className="p-2 rounded-lg bg-[#0088CC] hover:bg-[#0077B5] text-white transition-colors touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="Share on Telegram"
      >
        <Send className="w-5 h-5" fill="currentColor" />
      </button>

      {/* Copy Link */}
      <button
        onClick={handleCopyLink}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all touch-manipulation min-h-[44px] ${copied
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
          }`}
        aria-label="Copy link to clipboard"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4" />
            <span className="text-sm">{t.copied}</span>
          </>
        ) : (
          <span className="text-sm">{t.copyLink}</span>
        )}
      </button>
    </div>
  )
}
