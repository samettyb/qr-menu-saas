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
    <div className="flex items-center justify-center min-h-screen text-gray-400 bg-[#1c1c1c]">
      Yükleniyor...
    </div>
  )

  if (notFound) return (
    <div className="flex items-center justify-center min-h-screen text-gray-500 bg-[#1c1c1c] p-4 text-center">
      Menü yüklenemedi veya böyle bir kafe bulunamadı.
    </div>
  )

  // Orijinal tema rengi yerine premium kahve/gold tonu (vurgular için)
  const accentColor = '#c0a080'

  return (
    <div className="w-full min-h-screen bg-[#1c1c1c] text-gray-200 font-sans pb-10">

      {/* Header - Koyu Tema ve Yeni Marka Adı */}
      <div className="flex flex-col items-center justify-center py-12 bg-[#121212] border-b border-[#2d2d2d] shadow-2xl relative">
        <h1 
          className="text-4xl md:text-5xl font-bold tracking-widest text-white text-center" 
          style={{ fontFamily: 'Georgia, serif' }}
        >
          Bİ MOLA COFFE
        </h1>
        <p className="mt-3 text-sm tracking-widest uppercase" style={{ color: accentColor }}>
          {cafe?.name || "Premium Kahve Deneyimi"}
        </p>
      </div>

      {/* Kategori tabları */}
      <div
        className="flex overflow-x-auto bg-[#1c1c1c] border-b border-[#2d2d2d] px-2 gap-1 sticky top-0 z-10 shadow-sm"
        style={{ scrollbarWidth: 'none' }}
      >
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className="px-5 py-4 whitespace-nowrap text-[15px] transition-all duration-300"
            style={{
              borderBottom: activeCategory === cat.id
                ? `3px solid ${accentColor}`
                : '3px solid transparent',
              fontWeight: activeCategory === cat.id ? 600 : 400,
              color: activeCategory === cat.id ? '#ffffff' : '#888888',
            }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Ürünler */}
      <div className="max-w-3xl mx-auto p-4 mt-2 space-y-4">
        {activeItems.length === 0 ? (
          <p className="text-center text-[#666] mt-12">
            Bu kategoride ürün bulunmuyor.
          </p>
        ) : (
          activeItems.map(item => (
            <div
              key={item.id}
              className="bg-[#242424] border border-[#333] rounded-2xl flex overflow-hidden shadow-md transition-transform active:scale-[0.98]"
            >
              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-28 h-28 object-cover flex-shrink-0 border-r border-[#333]"
                />
              )}
              <div className="p-4 flex flex-col justify-center flex-1">
                <p className="font-semibold text-gray-100 text-[16px] leading-snug">
                  {item.name}
                </p>
                {item.description && (
                  <p className="text-[#a0a0a0] text-[13px] mt-1 leading-snug line-clamp-2">
                    {item.description}
                  </p>
                )}
                {item.price !== null && (
                  <p
                    className="mt-2 font-bold text-[16px]"
                    style={{ color: accentColor }}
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