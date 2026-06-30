'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'

interface Cafe {
  id: string
  name: string
  logo_url: string | null
  theme_color: string
}

interface MenuItem {
  id: string
  name: string
  description: string | null
  price: number | null
  image_url: string | null
  is_available: boolean
  sort_order: number
}

interface Category {
  id: string
  name: string
  sort_order: number
  menu_items: MenuItem[]
}

export default function MenuPage() {
  const { slug } = useParams()
  const [cafe, setCafe] = useState<Cafe | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (slug) fetchMenu()
  }, [slug])

  async function fetchMenu() {
    try {
      // 1. Kafeyi çek
      const { data: cafeData, error: cafeError } = await supabase
        .from('cafes')
        .select('*')
        .eq('slug', slug)
        .maybeSingle()

      if (cafeError || !cafeData) {
        setNotFound(true)
        return
      }

      setCafe(cafeData)

      // 2. Kategorileri ve ürünleri çek
      const { data: catsData, error: catsError } = await supabase
        .from('categories')
        .select('*, menu_items(*)')
        .eq('cafe_id', cafeData.id)
        .order('sort_order')

      if (catsError) {
        console.error("Kategoriler çekilirken hata:", catsError)
        return
      }

      const cleaned = (catsData as any[] || []).map(cat => ({
        ...cat,
        menu_items: (cat.menu_items || [])
          .filter((i: MenuItem) => i.is_available)
          .sort((a: MenuItem, b: MenuItem) => a.sort_order - b.sort_order),
      }))

      setCategories(cleaned)
      if (cleaned.length > 0) setActiveCategory(cleaned[0].id)

    } catch (err) {
      console.error("Menü yüklenirken genel hata:", err)
      setNotFound(true)
    } finally {
      // Ne olursa olsun yükleniyor ekranını kapat
      setLoading(false)
    }
  }

  const activeItems = categories.find(c => c.id === activeCategory)?.menu_items ?? []

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen text-gray-400 bg-gray-50">
      Yükleniyor...
    </div>
  )

  if (notFound) return (
    <div className="flex items-center justify-center min-h-screen text-gray-500 bg-gray-50 p-4 text-center">
      Menü yüklenemedi veya böyle bir kafe bulunamadı.
    </div>
  )

  const theme = cafe?.theme_color ?? '#1a1a1a'

  return (
    <div className="w-full min-h-screen bg-gray-50">

      {/* Header */}
      <div
        className="px-5 py-8 text-center"
        style={{ backgroundColor: theme }}
      >
        {cafe?.logo_url && (
          <img
            src={cafe.logo_url}
            alt={cafe.name}
            className="w-20 h-20 rounded-full object-cover mx-auto mb-3 border-4 border-white/30"
          />
        )}
        <h1 className="text-white text-2xl font-semibold tracking-tight">
          {cafe?.name}
        </h1>
      </div>

      {/* Kategori tabları */}
      <div
        className="flex overflow-x-auto bg-white border-b border-gray-100 px-2 gap-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className="px-4 py-4 whitespace-nowrap text-sm transition-all"
            style={{
              borderBottom: activeCategory === cat.id
                ? `3px solid ${theme}`
                : '3px solid transparent',
              fontWeight: activeCategory === cat.id ? 600 : 400,
              color: activeCategory === cat.id ? theme : '#9ca3af',
            }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Ürünler */}
      <div className="p-4 space-y-3">
        {activeItems.length === 0 ? (
          <p className="text-center text-gray-400 mt-12">
            Bu kategoride ürün bulunmuyor.
          </p>
        ) : (
          activeItems.map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl flex overflow-hidden shadow-sm"
            >
              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-28 h-28 object-cover flex-shrink-0"
                />
              )}
              <div className="p-4 flex flex-col justify-center flex-1">
                <p className="font-semibold text-gray-900 text-[15px] leading-snug">
                  {item.name}
                </p>
                {item.description && (
                  <p className="text-gray-400 text-[13px] mt-1 leading-snug">
                    {item.description}
                  </p>
                )}
                {item.price !== null && (
                  <p
                    className="mt-2 font-semibold text-[15px]"
                    style={{ color: theme }}
                  >
                    {item.price.toFixed(2)} ₺
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  )
}