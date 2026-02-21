'use client'

import React from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useState, useEffect, useCallback, useRef } from 'react'
import { FiPackage, FiTrendingUp, FiAlertTriangle, FiBookmark, FiSend, FiRefreshCw, FiSearch, FiHome, FiMessageSquare, FiChevronRight, FiX, FiCheck, FiHash, FiCalendar, FiArrowRight, FiLayout, FiBarChart2, FiEdit3, FiLoader, FiTag, FiBox, FiDollarSign, FiClock, FiChevronDown, FiChevronUp } from 'react-icons/fi'

// ─── CONSTANTS ──────────────────────────────────────────────
const MARKETING_AGENT_ID = '69996042746ef9435cac7ee6'
const INVENTORY_AGENT_ID = '69996043bbc45d3372ca0af1'

const PLATFORM_COLORS: Record<string, string> = {
  Instagram: '#E4405F',
  Facebook: '#1877F2',
  TikTok: '#000000',
  'X/Twitter': '#1DA1F2',
  Twitter: '#1DA1F2',
  Pinterest: '#BD081C',
}

const AUDIENCES = ['Young Adults', 'Professionals', 'Parents', 'Seniors', 'All Ages']
const PLATFORMS = ['Instagram', 'Facebook', 'TikTok', 'X/Twitter', 'Pinterest']

const SAMPLE_CAMPAIGNS: Campaign[] = [
  {
    id: 'sample1',
    campaign_title: 'Summer Vibes Collection Launch',
    platform: 'Instagram',
    content_type: 'Reel',
    description: 'Create a vibrant 15-second reel showcasing the top 5 items from your summer collection with trending audio. Focus on bright colors, outdoor settings, and lifestyle shots that connect emotionally with your audience.',
    suggested_caption: 'Summer is calling and we answered. Discover our latest drops that bring the heat without breaking a sweat.',
    hashtags: ['#SummerVibes', '#NewCollection', '#OOTD', '#StyleInspo', '#SummerFashion'],
    posting_schedule: 'Tuesday & Thursday at 11 AM EST',
  },
  {
    id: 'sample2',
    campaign_title: 'Behind The Scenes Story Series',
    platform: 'Facebook',
    content_type: 'Story',
    description: 'A 5-part story series giving followers an exclusive peek behind the curtain. Show product creation, team culture, packaging process, and customer testimonials in raw, authentic clips.',
    suggested_caption: 'Ever wonder how the magic happens? Take a peek behind the scenes with our team this week!',
    hashtags: ['#BehindTheScenes', '#SmallBusiness', '#Authentic', '#OurStory'],
    posting_schedule: 'Monday through Friday at 9 AM EST',
  },
  {
    id: 'sample3',
    campaign_title: 'Customer Spotlight Carousel',
    platform: 'Instagram',
    content_type: 'Carousel',
    description: 'Feature real customer photos and testimonials in a polished carousel format. Each slide highlights a different customer with their name, photo, and a short quote about their experience.',
    suggested_caption: 'Our customers are our biggest inspiration. Swipe to see why they love us!',
    hashtags: ['#CustomerLove', '#Testimonials', '#RealPeople', '#CommunityFirst'],
    posting_schedule: 'Every Saturday at 10 AM EST',
  },
]

const SAMPLE_PRODUCTS: Product[] = [
  { name: 'Wireless Earbuds Pro', sku: 'WEP-001', category: 'Electronics', quantity: 145, price: 79.99, status: 'in_stock', lastUpdated: '2/21/2026' },
  { name: 'Organic Cotton T-Shirt', sku: 'OCT-012', category: 'Apparel', quantity: 8, price: 34.99, status: 'low_stock', lastUpdated: '2/20/2026' },
  { name: 'Bamboo Water Bottle', sku: 'BWB-044', category: 'Accessories', quantity: 0, price: 24.99, status: 'out_of_stock', lastUpdated: '2/19/2026' },
  { name: 'Leather Crossbody Bag', sku: 'LCB-033', category: 'Accessories', quantity: 52, price: 129.99, status: 'in_stock', lastUpdated: '2/21/2026' },
  { name: 'Scented Soy Candle Set', sku: 'SSC-067', category: 'Home', quantity: 3, price: 42.99, status: 'low_stock', lastUpdated: '2/18/2026' },
]

// ─── INTERFACES ─────────────────────────────────────────────
interface Campaign {
  id: string
  campaign_title: string
  platform: string
  content_type: string
  description: string
  suggested_caption: string
  hashtags: string[]
  posting_schedule: string
}

interface Product {
  name: string
  sku: string
  category: string
  quantity: number
  price: number
  status: string
  lastUpdated: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  products?: Product[]
}

// ─── MARKDOWN RENDERER ─────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── ERROR BOUNDARY ─────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── HELPER: STATUS BADGE ───────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const normalized = (status ?? '').toLowerCase().replace(/[\s_-]+/g, '_')
  let colorClasses = 'bg-green-100 text-green-700 border-green-200'
  let label = 'In Stock'
  if (normalized === 'low_stock' || normalized === 'lowstock') {
    colorClasses = 'bg-amber-100 text-amber-700 border-amber-200'
    label = 'Low Stock'
  } else if (normalized === 'out_of_stock' || normalized === 'outofstock') {
    colorClasses = 'bg-red-100 text-red-700 border-red-200'
    label = 'Out of Stock'
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${colorClasses}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}

// ─── HELPER: PLATFORM BADGE ────────────────────────────────
function PlatformBadge({ platform }: { platform: string }) {
  const color = PLATFORM_COLORS[platform] ?? '#6B7280'
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
      style={{ backgroundColor: color }}
    >
      {platform}
    </span>
  )
}

// ─── HELPER: CONTENT TYPE TAG ──────────────────────────────
function ContentTypeTag({ type }: { type: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-secondary text-secondary-foreground border border-border">
      <FiLayout className="w-3 h-3" />
      {type}
    </span>
  )
}

// ─── HELPER: SKELETON CARD ─────────────────────────────────
function SkeletonCard() {
  return (
    <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-5 space-y-3 shadow-md animate-pulse">
      <div className="flex justify-between items-start">
        <div className="h-5 bg-muted rounded w-3/4" />
        <div className="h-5 w-5 bg-muted rounded" />
      </div>
      <div className="flex gap-2">
        <div className="h-6 bg-muted rounded-full w-20" />
        <div className="h-6 bg-muted rounded-md w-16" />
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-muted rounded w-full" />
        <div className="h-3 bg-muted rounded w-5/6" />
        <div className="h-3 bg-muted rounded w-2/3" />
      </div>
      <div className="h-3 bg-muted rounded w-1/2" />
      <div className="flex gap-1.5">
        <div className="h-5 bg-muted rounded-full w-16" />
        <div className="h-5 bg-muted rounded-full w-20" />
        <div className="h-5 bg-muted rounded-full w-14" />
      </div>
    </div>
  )
}

// ─── HELPER: STAT CARD ─────────────────────────────────────
function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-5 shadow-md hover:shadow-lg transition-all duration-300">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-bold tracking-tight text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground font-medium">{label}</p>
        </div>
      </div>
    </div>
  )
}

// ─── HELPER: CAMPAIGN CARD ─────────────────────────────────
function CampaignCard({
  campaign,
  isBookmarked,
  onToggleBookmark,
  compact,
}: {
  campaign: Campaign
  isBookmarked: boolean
  onToggleBookmark: () => void
  compact?: boolean
}) {
  const [expanded, setExpanded] = useState(false)

  if (compact) {
    return (
      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-4 shadow-md hover:shadow-lg transition-all duration-300">
        <div className="flex justify-between items-start gap-2">
          <h4 className="font-semibold text-sm text-foreground tracking-tight line-clamp-1">{campaign.campaign_title ?? 'Untitled'}</h4>
          <PlatformBadge platform={campaign.platform ?? 'General'} />
        </div>
        <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">{campaign.description ?? ''}</p>
      </div>
    )
  }

  return (
    <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-5 shadow-md hover:shadow-lg transition-all duration-300 group">
      <div className="flex justify-between items-start gap-2 mb-3">
        <h3 className="font-bold text-base text-foreground tracking-tight leading-snug">{campaign.campaign_title ?? 'Untitled'}</h3>
        <button
          onClick={onToggleBookmark}
          className={`p-1.5 rounded-lg transition-all duration-200 flex-shrink-0 ${isBookmarked ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-primary hover:bg-primary/5'}`}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
        >
          <FiBookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <PlatformBadge platform={campaign.platform ?? 'General'} />
        <ContentTypeTag type={campaign.content_type ?? 'Post'} />
      </div>

      <p className="text-sm text-foreground/80 leading-relaxed mb-3">{campaign.description ?? ''}</p>

      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors mb-2"
      >
        {expanded ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
        {expanded ? 'Show less' : 'Show caption & details'}
      </button>

      {expanded && (
        <div className="space-y-3 mt-2 animate-in">
          {(campaign.suggested_caption ?? '').length > 0 && (
            <div className="bg-secondary/50 rounded-xl p-3 border border-border/50">
              <p className="text-xs font-semibold text-muted-foreground mb-1 flex items-center gap-1">
                <FiEdit3 className="w-3 h-3" /> Suggested Caption
              </p>
              <p className="text-sm text-foreground/90 italic leading-relaxed">{campaign.suggested_caption}</p>
            </div>
          )}

          {Array.isArray(campaign.hashtags) && campaign.hashtags.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1">
                <FiHash className="w-3 h-3" /> Hashtags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {campaign.hashtags.map((tag, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(campaign.posting_schedule ?? '').length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FiCalendar className="w-3.5 h-3.5" />
              <span className="font-medium">{campaign.posting_schedule}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── MAIN PAGE COMPONENT ───────────────────────────────────
export default function Page() {
  // Core state
  const [activePage, setActivePage] = useState<'dashboard' | 'marketing' | 'inventory'>('dashboard')
  const [sampleData, setSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Marketing state
  const [businessFocus, setBusinessFocus] = useState('')
  const [targetAudience, setTargetAudience] = useState('Young Adults')
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['Instagram'])
  const [notes, setNotes] = useState('')
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [showSavedOnly, setShowSavedOnly] = useState(false)
  const [marketingLoading, setMarketingLoading] = useState(false)
  const [marketingError, setMarketingError] = useState('')
  const [ideasGenerated, setIdeasGenerated] = useState(0)
  const [hasGeneratedOnce, setHasGeneratedOnce] = useState(false)

  // Inventory state
  const [inventory, setInventory] = useState<Product[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [inventoryLoading, setInventoryLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sortField, setSortField] = useState<string>('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const chatEndRef = useRef<HTMLDivElement>(null)

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // Derived data
  const displayCampaigns = sampleData && campaigns.length === 0 ? SAMPLE_CAMPAIGNS : campaigns
  const displayInventory = sampleData && inventory.length === 0 ? SAMPLE_PRODUCTS : inventory

  const lowStockItems = displayInventory.filter(
    (p) => (p.status ?? '').toLowerCase().replace(/[\s_-]+/g, '_') === 'low_stock'
  )
  const outOfStockItems = displayInventory.filter(
    (p) => (p.status ?? '').toLowerCase().replace(/[\s_-]+/g, '_') === 'out_of_stock'
  )
  const alertItems = [...lowStockItems, ...outOfStockItems]

  const filteredCampaigns = showSavedOnly
    ? displayCampaigns.filter((c) => bookmarkedIds.has(c.id))
    : displayCampaigns

  const categories = ['All', ...Array.from(new Set(displayInventory.map((p) => p.category).filter(Boolean)))]

  const filteredInventory = displayInventory
    .filter((p) => {
      const matchesSearch =
        !searchQuery ||
        (p.name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.sku ?? '').toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter
      return matchesSearch && matchesCategory
    })
    .sort((a, b) => {
      const fieldA = (a as Record<string, any>)[sortField]
      const fieldB = (b as Record<string, any>)[sortField]
      if (typeof fieldA === 'number' && typeof fieldB === 'number') {
        return sortDirection === 'asc' ? fieldA - fieldB : fieldB - fieldA
      }
      const strA = String(fieldA ?? '').toLowerCase()
      const strB = String(fieldB ?? '').toLowerCase()
      return sortDirection === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA)
    })

  // ── Toggle platform selection
  const togglePlatform = useCallback((platform: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    )
  }, [])

  // ── Toggle bookmark
  const toggleBookmark = useCallback((id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  // ── Sort toggler
  const handleSort = useCallback(
    (field: string) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      } else {
        setSortField(field)
        setSortDirection('asc')
      }
    },
    [sortField]
  )

  // ── Generate marketing ideas
  const handleGenerateIdeas = useCallback(async () => {
    if (!businessFocus.trim()) {
      setMarketingError('Please enter a business or product focus.')
      return
    }
    setMarketingLoading(true)
    setMarketingError('')
    setActiveAgentId(MARKETING_AGENT_ID)
    try {
      const prompt = `Generate social media campaign ideas for my business.\nBusiness/Product Focus: ${businessFocus}\nTarget Audience: ${targetAudience}\nPlatforms: ${selectedPlatforms.join(', ')}${notes ? `\nAdditional Notes: ${notes}` : ''}`
      const result = await callAIAgent(prompt, MARKETING_AGENT_ID)
      if (result.success) {
        const data = result.response?.result
        let rawCampaigns: any[] = []
        if (data && typeof data === 'object') {
          if (Array.isArray(data.campaigns)) {
            rawCampaigns = data.campaigns
          } else if (typeof data === 'string') {
            try {
              const parsed = JSON.parse(data)
              if (Array.isArray(parsed.campaigns)) rawCampaigns = parsed.campaigns
            } catch { /* ignore */ }
          }
        }
        if (rawCampaigns.length === 0 && (result as any).raw_response) {
          try {
            const raw = (result as any).raw_response
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
            if (Array.isArray(parsed?.result?.campaigns)) rawCampaigns = parsed.result.campaigns
            else if (Array.isArray(parsed?.campaigns)) rawCampaigns = parsed.campaigns
          } catch { /* ignore */ }
        }
        const mappedCampaigns: Campaign[] = rawCampaigns.map((c: any) => ({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2),
          campaign_title: c.campaign_title || c.title || 'Untitled Campaign',
          platform: c.platform || 'General',
          content_type: c.content_type || c.contentType || 'Post',
          description: c.description || '',
          suggested_caption: c.suggested_caption || c.caption || '',
          hashtags: Array.isArray(c.hashtags) ? c.hashtags : [],
          posting_schedule: c.posting_schedule || c.schedule || '',
        }))
        if (mappedCampaigns.length > 0) {
          setCampaigns((prev) => [...mappedCampaigns, ...prev])
          setIdeasGenerated((prev) => prev + mappedCampaigns.length)
        } else {
          setMarketingError('No campaigns were returned. Try adjusting your inputs.')
        }
        setHasGeneratedOnce(true)
      } else {
        setMarketingError('Failed to generate ideas. Please try again.')
      }
    } catch (err) {
      console.error('Failed to generate ideas:', err)
      setMarketingError('An unexpected error occurred. Please try again.')
    } finally {
      setMarketingLoading(false)
      setActiveAgentId(null)
    }
  }, [businessFocus, targetAudience, selectedPlatforms, notes])

  // ── Handle inventory chat
  const handleInventoryChat = useCallback(async () => {
    if (!chatInput.trim()) return
    const userMsg: ChatMessage = {
      id: Date.now().toString(36),
      role: 'user',
      content: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString(),
    }
    setChatMessages((prev) => [...prev, userMsg])
    const currentInput = chatInput.trim()
    setChatInput('')
    setInventoryLoading(true)
    setActiveAgentId(INVENTORY_AGENT_ID)
    try {
      const result = await callAIAgent(currentInput, INVENTORY_AGENT_ID)
      if (result.success) {
        const data = result.response?.result
        let action = 'info'
        let message = 'Request processed.'
        let products: any[] = []

        if (data && typeof data === 'object') {
          action = data.action || 'info'
          message = data.message || result.response?.message || 'Done.'
          products = Array.isArray(data.products) ? data.products : []
        }
        if (!data && (result as any).raw_response) {
          try {
            const raw = (result as any).raw_response
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
            action = parsed?.result?.action || parsed?.action || 'info'
            message = parsed?.result?.message || parsed?.message || 'Done.'
            products = Array.isArray(parsed?.result?.products) ? parsed.result.products : Array.isArray(parsed?.products) ? parsed.products : []
          } catch { /* ignore */ }
        }

        const mappedProducts: Product[] = products.map((p: any) => ({
          name: p.name || 'Unknown',
          sku: p.sku || 'N/A',
          category: p.category || 'General',
          quantity: typeof p.quantity === 'number' ? p.quantity : parseInt(p.quantity) || 0,
          price: typeof p.price === 'number' ? p.price : parseFloat(p.price) || 0,
          status: p.status || (typeof p.quantity === 'number' ? (p.quantity > 10 ? 'in_stock' : p.quantity > 0 ? 'low_stock' : 'out_of_stock') : 'in_stock'),
          lastUpdated: new Date().toLocaleDateString(),
        }))

        if ((action === 'add' || action === 'update') && mappedProducts.length > 0) {
          setInventory((prev) => {
            const newInventory = [...prev]
            mappedProducts.forEach((np) => {
              const existingIdx = newInventory.findIndex(
                (p) => p.sku === np.sku || p.name.toLowerCase() === np.name.toLowerCase()
              )
              if (existingIdx >= 0) {
                newInventory[existingIdx] = np
              } else {
                newInventory.push(np)
              }
            })
            return newInventory
          })
        }

        const assistantMsg: ChatMessage = {
          id: Date.now().toString(36) + 'a',
          role: 'assistant',
          content: message,
          timestamp: new Date().toLocaleTimeString(),
          products: mappedProducts.length > 0 ? mappedProducts : undefined,
        }
        setChatMessages((prev) => [...prev, assistantMsg])
      } else {
        const errorMsg: ChatMessage = {
          id: Date.now().toString(36) + 'e',
          role: 'assistant',
          content: 'Sorry, I could not process that request. Please try again.',
          timestamp: new Date().toLocaleTimeString(),
        }
        setChatMessages((prev) => [...prev, errorMsg])
      }
    } catch (err) {
      console.error('Inventory chat error:', err)
      const errorMsg: ChatMessage = {
        id: Date.now().toString(36) + 'e',
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again.',
        timestamp: new Date().toLocaleTimeString(),
      }
      setChatMessages((prev) => [...prev, errorMsg])
    } finally {
      setInventoryLoading(false)
      setActiveAgentId(null)
    }
  }, [chatInput])

  // ── Quick action chips for inventory chat
  const quickActions = ['Add Product', 'Check Stock', 'Update Quantity', 'List All']

  // ── Page titles
  const pageTitles: Record<string, string> = {
    dashboard: 'Dashboard',
    marketing: 'Marketing Ideas',
    inventory: 'Inventory Manager',
  }

  // ── Sidebar nav items
  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: <FiHome className="w-5 h-5" /> },
    { id: 'marketing' as const, label: 'Marketing Ideas', icon: <FiTrendingUp className="w-5 h-5" /> },
    { id: 'inventory' as const, label: 'Inventory Manager', icon: <FiPackage className="w-5 h-5" /> },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* ── SIDEBAR ───────────────────────────────────────── */}
        <aside
          className="w-[260px] flex-shrink-0 h-screen sticky top-0 flex flex-col border-r border-border"
          style={{ background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)' }}
        >
          {/* Brand */}
          <div className="p-6 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/25">
                <FiTrendingUp className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-serif text-xl font-bold tracking-tight text-foreground">MarketMind</h1>
                <p className="text-[10px] text-muted-foreground font-medium tracking-widest uppercase">Smart Commerce</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${activePage === item.id ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' : 'text-foreground/70 hover:bg-secondary hover:text-foreground'}`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Agent status footer */}
          <div className="p-4 border-t border-border/50">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">AI Agents</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${activeAgentId === MARKETING_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className="text-xs text-muted-foreground">Marketing Ideas</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${activeAgentId === INVENTORY_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className="text-xs text-muted-foreground">Inventory Assistant</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ── MAIN CONTENT ──────────────────────────────────── */}
        <main className="flex-1 min-h-screen flex flex-col">
          {/* Top header */}
          <header className="sticky top-0 z-10 backdrop-blur-[16px] bg-background/80 border-b border-border px-8 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-bold tracking-tight text-foreground">{pageTitles[activePage]}</h2>
            </div>
            <div className="flex items-center gap-4">
              {/* Sample Data Toggle */}
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs font-medium text-muted-foreground">Sample Data</span>
                <button
                  role="switch"
                  aria-checked={sampleData}
                  onClick={() => setSampleData(!sampleData)}
                  className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${sampleData ? 'bg-primary' : 'bg-muted'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${sampleData ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </label>
              {/* Avatar placeholder */}
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                <span className="text-xs font-bold text-primary">M</span>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1 overflow-y-auto">
            {/* ── DASHBOARD ─────────────────────────────────── */}
            {activePage === 'dashboard' && (
              <div className="p-8 space-y-6">
                {/* Stat cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    icon={<FiPackage className="w-5 h-5 text-blue-600" />}
                    label="Total Products"
                    value={displayInventory.length}
                    color="bg-blue-50"
                  />
                  <StatCard
                    icon={<FiAlertTriangle className="w-5 h-5 text-amber-600" />}
                    label="Low Stock Alerts"
                    value={alertItems.length}
                    color="bg-amber-50"
                  />
                  <StatCard
                    icon={<FiTrendingUp className="w-5 h-5 text-primary" />}
                    label="Ideas Generated"
                    value={sampleData && ideasGenerated === 0 ? SAMPLE_CAMPAIGNS.length : ideasGenerated}
                    color="bg-orange-50"
                  />
                  <StatCard
                    icon={<FiBookmark className="w-5 h-5 text-purple-600" />}
                    label="Campaigns Saved"
                    value={bookmarkedIds.size}
                    color="bg-purple-50"
                  />
                </div>

                {/* Two-column layout */}
                {displayCampaigns.length === 0 && displayInventory.length === 0 ? (
                  <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-12 shadow-md text-center">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <FiTrendingUp className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="font-serif text-lg font-bold tracking-tight text-foreground mb-2">Welcome to MarketMind!</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto mb-6">
                      Start by adding inventory or generating campaign ideas. Toggle "Sample Data" above to see the app in action.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => setActivePage('marketing')}
                        className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all duration-200"
                      >
                        <FiTrendingUp className="w-4 h-4" /> New Ideas
                      </button>
                      <button
                        onClick={() => setActivePage('inventory')}
                        className="flex items-center gap-2 px-5 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-semibold hover:bg-secondary/80 transition-all duration-200"
                      >
                        <FiPackage className="w-4 h-4" /> Manage Inventory
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Ideas */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-bold tracking-tight text-foreground">Recent Ideas</h3>
                        <button
                          onClick={() => setActivePage('marketing')}
                          className="text-xs font-medium text-primary flex items-center gap-1 hover:underline"
                        >
                          View all <FiChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                      {displayCampaigns.length === 0 ? (
                        <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6 text-center shadow-md">
                          <p className="text-sm text-muted-foreground">No campaigns yet. Generate some ideas!</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {displayCampaigns.slice(0, 3).map((c) => (
                            <CampaignCard key={c.id} campaign={c} isBookmarked={bookmarkedIds.has(c.id)} onToggleBookmark={() => toggleBookmark(c.id)} compact />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Inventory Alerts */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-bold tracking-tight text-foreground">Inventory Alerts</h3>
                        <button
                          onClick={() => setActivePage('inventory')}
                          className="text-xs font-medium text-primary flex items-center gap-1 hover:underline"
                        >
                          View all <FiChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                      {alertItems.length === 0 ? (
                        <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6 text-center shadow-md">
                          <p className="text-sm text-muted-foreground">All items are well stocked.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {alertItems.map((product, idx) => (
                            <div
                              key={`${product.sku}-${idx}`}
                              className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-4 shadow-md flex items-center justify-between hover:shadow-lg transition-all duration-200"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                                  <FiAlertTriangle className="w-4 h-4 text-amber-500" />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-foreground">{product.name}</p>
                                  <p className="text-xs text-muted-foreground">Qty: {product.quantity}</p>
                                </div>
                              </div>
                              <StatusBadge status={product.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Quick actions when data exists */}
                {(displayCampaigns.length > 0 || displayInventory.length > 0) && (
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => setActivePage('marketing')}
                      className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold shadow-md shadow-primary/20 hover:shadow-lg transition-all duration-200"
                    >
                      <FiTrendingUp className="w-4 h-4" /> New Ideas
                    </button>
                    <button
                      onClick={() => setActivePage('inventory')}
                      className="flex items-center gap-2 px-5 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-semibold hover:bg-secondary/80 transition-all duration-200"
                    >
                      <FiPackage className="w-4 h-4" /> Manage Inventory
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── MARKETING IDEAS ────────────────────────────── */}
            {activePage === 'marketing' && (
              <div className="p-8 flex gap-6 h-[calc(100vh-65px)]">
                {/* Left panel - form */}
                <div className="w-[30%] flex-shrink-0">
                  <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-6 shadow-md space-y-5 sticky top-[97px]">
                    <h3 className="font-serif text-base font-bold tracking-tight text-foreground flex items-center gap-2">
                      <FiEdit3 className="w-4 h-4 text-primary" /> Campaign Brief
                    </h3>

                    {/* Business Focus */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Business / Product Focus</label>
                      <input
                        type="text"
                        value={businessFocus}
                        onChange={(e) => setBusinessFocus(e.target.value)}
                        placeholder="e.g. Organic Skincare Line"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                      />
                    </div>

                    {/* Target Audience */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Target Audience</label>
                      <select
                        value={targetAudience}
                        onChange={(e) => setTargetAudience(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all appearance-none"
                      >
                        {AUDIENCES.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </select>
                    </div>

                    {/* Platforms */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Platforms</label>
                      <div className="flex flex-wrap gap-2">
                        {PLATFORMS.map((p) => {
                          const isSelected = selectedPlatforms.includes(p)
                          return (
                            <button
                              key={p}
                              onClick={() => togglePlatform(p)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${isSelected ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-background text-foreground/70 border-border hover:border-primary/50'}`}
                            >
                              {isSelected && <FiCheck className="w-3 h-3 inline mr-1" />}
                              {p}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Seasonal / Inventory Notes (optional)</label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Summer sale, new arrivals focus..."
                        rows={3}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
                      />
                    </div>

                    {/* Error message */}
                    {marketingError && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
                        <FiAlertTriangle className="w-4 h-4 flex-shrink-0" />
                        {marketingError}
                      </div>
                    )}

                    {/* Generate button */}
                    <button
                      onClick={handleGenerateIdeas}
                      disabled={marketingLoading}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-bold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {marketingLoading ? (
                        <>
                          <FiLoader className="w-4 h-4 animate-spin" /> Generating...
                        </>
                      ) : (
                        <>
                          <FiTrendingUp className="w-4 h-4" /> Generate Ideas
                        </>
                      )}
                    </button>

                    {/* Regenerate button */}
                    {hasGeneratedOnce && !marketingLoading && (
                      <button
                        onClick={handleGenerateIdeas}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-medium hover:bg-secondary/80 transition-all duration-200"
                      >
                        <FiRefreshCw className="w-3.5 h-3.5" /> Regenerate
                      </button>
                    )}
                  </div>
                </div>

                {/* Right panel - results */}
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Tabs: All / Saved */}
                  <div className="flex items-center gap-1 mb-4 bg-secondary/50 rounded-xl p-1 w-fit">
                    <button
                      onClick={() => setShowSavedOnly(false)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${!showSavedOnly ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      All Ideas ({displayCampaigns.length})
                    </button>
                    <button
                      onClick={() => setShowSavedOnly(true)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 ${showSavedOnly ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <FiBookmark className="w-3.5 h-3.5" /> Saved ({bookmarkedIds.size})
                    </button>
                  </div>

                  {/* Campaign cards */}
                  <div className="flex-1 overflow-y-auto pr-1">
                    {marketingLoading ? (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                      </div>
                    ) : filteredCampaigns.length === 0 ? (
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] p-12 text-center shadow-md">
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                          {showSavedOnly ? <FiBookmark className="w-7 h-7 text-primary" /> : <FiBarChart2 className="w-7 h-7 text-primary" />}
                        </div>
                        <h3 className="font-semibold text-foreground mb-1">
                          {showSavedOnly ? 'No saved ideas yet' : 'Ready to brainstorm'}
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                          {showSavedOnly
                            ? 'Bookmark your favorite campaigns and they will appear here.'
                            : 'Fill in your business details on the left and click Generate Ideas to get AI-powered campaign suggestions.'}
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {filteredCampaigns.map((c) => (
                          <CampaignCard
                            key={c.id}
                            campaign={c}
                            isBookmarked={bookmarkedIds.has(c.id)}
                            onToggleBookmark={() => toggleBookmark(c.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── INVENTORY MANAGER ─────────────────────────── */}
            {activePage === 'inventory' && (
              <div className="flex flex-col h-[calc(100vh-65px)]">
                {/* Top: Inventory Table */}
                <div className="flex-[55] p-8 pb-0 flex flex-col min-h-0">
                  {/* Search + Filter */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="relative flex-1 max-w-sm">
                      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search products or SKU..."
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-background text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                      />
                    </div>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all appearance-none pr-8"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <div className="text-xs text-muted-foreground font-medium">
                      {filteredInventory.length} item{filteredInventory.length !== 1 ? 's' : ''}
                    </div>
                  </div>

                  {/* Table */}
                  <div className="flex-1 overflow-y-auto rounded-[0.875rem] border border-border backdrop-blur-[16px] bg-white/75 shadow-md">
                    {filteredInventory.length === 0 ? (
                      <div className="p-12 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                          <FiBox className="w-7 h-7 text-primary" />
                        </div>
                        <h3 className="font-semibold text-foreground mb-1">No products yet</h3>
                        <p className="text-sm text-muted-foreground">Use the chat below to add your first product!</p>
                      </div>
                    ) : (
                      <table className="w-full">
                        <thead className="sticky top-0 z-[1]">
                          <tr className="bg-secondary/70 backdrop-blur-sm border-b border-border">
                            {[
                              { key: 'name', label: 'Product Name', icon: <FiTag className="w-3 h-3" /> },
                              { key: 'sku', label: 'SKU', icon: <FiHash className="w-3 h-3" /> },
                              { key: 'category', label: 'Category', icon: <FiLayout className="w-3 h-3" /> },
                              { key: 'quantity', label: 'Quantity', icon: <FiBox className="w-3 h-3" /> },
                              { key: 'price', label: 'Price', icon: <FiDollarSign className="w-3 h-3" /> },
                              { key: 'status', label: 'Status', icon: <FiBarChart2 className="w-3 h-3" /> },
                            ].map((col) => (
                              <th
                                key={col.key}
                                onClick={() => handleSort(col.key)}
                                className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors select-none"
                              >
                                <span className="flex items-center gap-1.5">
                                  {col.icon}
                                  {col.label}
                                  {sortField === col.key && (
                                    <span className="text-primary">
                                      {sortDirection === 'asc' ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
                                    </span>
                                  )}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {filteredInventory.map((product, idx) => {
                            const normalized = (product.status ?? '').toLowerCase().replace(/[\s_-]+/g, '_')
                            const isWarning = normalized === 'low_stock' || normalized === 'out_of_stock'
                            return (
                              <tr
                                key={`${product.sku}-${idx}`}
                                className={`transition-colors hover:bg-secondary/30 ${isWarning ? 'bg-amber-50/40' : ''}`}
                              >
                                <td className="px-4 py-3 text-sm font-medium text-foreground">{product.name}</td>
                                <td className="px-4 py-3 text-sm text-muted-foreground font-mono">{product.sku}</td>
                                <td className="px-4 py-3 text-sm text-muted-foreground">{product.category}</td>
                                <td className="px-4 py-3 text-sm font-medium text-foreground">{product.quantity}</td>
                                <td className="px-4 py-3 text-sm text-foreground">${(product.price ?? 0).toFixed(2)}</td>
                                <td className="px-4 py-3">
                                  <StatusBadge status={product.status} />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {/* Bottom: Chat */}
                <div className="flex-[45] p-8 pt-4 flex flex-col min-h-0">
                  <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] rounded-[0.875rem] shadow-md flex flex-col flex-1 min-h-0">
                    {/* Chat header */}
                    <div className="px-5 py-3 border-b border-border/50 flex items-center gap-2">
                      <FiMessageSquare className="w-4 h-4 text-primary" />
                      <h3 className="text-sm font-semibold text-foreground">Inventory Assistant</h3>
                      {inventoryLoading && (
                        <span className="flex items-center gap-1 ml-auto text-xs text-primary">
                          <FiLoader className="w-3 h-3 animate-spin" /> Processing...
                        </span>
                      )}
                    </div>

                    {/* Chat messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                      {chatMessages.length === 0 && (
                        <div className="text-center py-8">
                          <FiMessageSquare className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">
                            Ask me to add products, check stock, or update quantities.
                          </p>
                        </div>
                      )}
                      {chatMessages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-secondary text-secondary-foreground rounded-bl-sm'}`}
                          >
                            <div className="text-sm leading-relaxed">{renderMarkdown(msg.content)}</div>
                            {Array.isArray(msg.products) && msg.products.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-white/20 space-y-1.5">
                                {msg.products.map((p, pi) => (
                                  <div key={pi} className="flex items-center justify-between text-xs bg-white/10 rounded-lg px-2.5 py-1.5">
                                    <span className="font-medium">{p.name}</span>
                                    <span className="flex items-center gap-2">
                                      <span>Qty: {p.quantity}</span>
                                      <span>${(p.price ?? 0).toFixed(2)}</span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                            <p className={`text-[10px] mt-1 ${msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                              {msg.timestamp}
                            </p>
                          </div>
                        </div>
                      ))}
                      {inventoryLoading && (
                        <div className="flex justify-start">
                          <div className="bg-secondary rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Quick actions */}
                    <div className="px-4 pb-2 flex items-center gap-2 flex-wrap">
                      {quickActions.map((action) => (
                        <button
                          key={action}
                          onClick={() => setChatInput(action)}
                          className="px-3 py-1.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80 hover:border-primary/30 transition-all duration-200"
                        >
                          {action}
                        </button>
                      ))}
                    </div>

                    {/* Chat input */}
                    <div className="p-3 border-t border-border/50">
                      <div className="flex items-end gap-2">
                        <textarea
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleInventoryChat()
                            }
                          }}
                          placeholder="e.g. Add 50 units of Wireless Earbuds at $79.99"
                          rows={1}
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
                        />
                        <button
                          onClick={handleInventoryChat}
                          disabled={!chatInput.trim() || inventoryLoading}
                          className="p-2.5 rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:shadow-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                        >
                          <FiSend className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
