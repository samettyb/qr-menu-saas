'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function AdminDashboard() {
  const router = useRouter()
  
  const [cafe, setCafe] = useState<any>(null)
  const [menuItems, setMenuItems] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [newImageFile, setNewImageFile] = useState<File | null>(null)

  const [editingItem, setEditingItem] = useState<any | null>(null)
  const [editName, setEditName] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')
  const [editImageFile, setEditImageFile] = useState<File | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    checkSession()
  }, [])

  async function checkSession() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push('/login')
    } else {
      fetchData()
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  async function fetchData() {
    const { data: myCafe } = await supabase
      .from('cafes')
      .select('*')
      .single()
      
    if (myCafe) setCafe(myCafe)

    const { data: items } = await supabase
      .from('menu_items')
      .select('*, categories(name)')
      .order('sort_order')

    const { data: cats } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order')

    if (items) setMenuItems(items)
    if (cats) {
      setCategories(cats)
      if (cats.length > 0) setSelectedCategoryId(cats[0].id)
    }
    setLoading(false)
  }

  async function uploadImage(file: File) {
    const fileExt = file.name.split('.').pop()
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
    const filePath = `${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('menu_images')
      .upload(filePath, file)

    if (uploadError) {
      alert('Fotoğraf yüklenirken hata oluştu: ' + uploadError.message)
      return null
    }

    const { data } = supabase.storage
      .from('menu_images')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)

    let imageUrl = null
    if (newImageFile) {
      imageUrl = await uploadImage(newImageFile)
    }

    const { error } = await supabase
      .from('menu_items')
      .insert([
        {
          name: newName,
          price: parseFloat(newPrice),
          category_id: selectedCategoryId,
          is_available: true,
          sort_order: menuItems.length,
          image_url: imageUrl
        }
      ])

    setIsSubmitting(false)

    if (error) {
      alert('Ürün eklenirken hata: ' + error.message)
    } else {
      setNewName('')
      setNewPrice('')
      setNewImageFile(null)
      setIsAddModalOpen(false)
      fetchData()
    }
  }

  function openEditModal(item: any) {
    setEditingItem(item)
    setEditName(item.name)
    setEditPrice(item.price.toString())
    setEditCategoryId(item.category_id)
    setEditImageFile(null)
  }

  async function handleUpdateProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!editingItem) return
    setIsSubmitting(true)

    let imageUrl = editingItem.image_url
    if (editImageFile) {
      const newUploadedUrl = await uploadImage(editImageFile)
      if (newUploadedUrl) imageUrl = newUploadedUrl
    }

    const { error } = await supabase
      .from('menu_items')
      .update({
        name: editName,
        price: parseFloat(editPrice),
        category_id: editCategoryId,
        image_url: imageUrl
      })
      .eq('id', editingItem.id)

    setIsSubmitting(false)

    if (error) {
      alert('Güncelleme yapılırken hata: ' + error.message)
    } else {
      setEditingItem(null)
      fetchData()
    }
  }

  // ↓↓↓ TEŞHİS LOGLARI EKLENDİ ↓↓↓
  async function handleDeleteProduct(id: string, name: string) {
    console.log('handleDeleteProduct çağrıldı ->', { id, name })

    const confirmDelete = confirm(`"${name}" ürününü menüden tamamen silmek istediğinize emin misiniz?`)
    console.log('confirm() sonucu ->', confirmDelete)

    if (!confirmDelete) {
      console.log('Kullanıcı silme işlemini iptal etti.')
      return
    }

    console.log('Supabase delete isteği gönderiliyor, id:', id)
    const { error } = await supabase
      .from('menu_items')
      .delete()
      .eq('id', id)

    if (error) {
      console.log('Supabase silme hatası ->', error)
      alert('Silme işlemi başarısız: ' + error.message)
    } else {
      console.log('Silme başarılı, veri yeniden çekiliyor...')
      fetchData()
    }
  }
  // ↑↑↑ TEŞHİS LOGLARI SONU ↑↑↑

  if (loading) return <div className="p-10 text-center text-gray-500">Yükleniyor...</div>

  const menuUrl = cafe ? `https://qr-menu-saas-flame.vercel.app/menu/${cafe.slug}` : ''

  return (
    <div className="min-h-screen bg-gray-100 p-8 text-gray-900">
      <div className="max-w-4xl mx-auto">
        
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Kafe Yönetim Paneli</h1>
          <div className="flex gap-3">
            <button onClick={handleLogout} className="bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition-colors">
              Çıkış Yap
            </button>
            <button onClick={() => setIsAddModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
              + Yeni Ürün Ekle
            </button>
          </div>
        </div>

        {cafe && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">QR Menünüz Hazır!</h2>
              <p className="text-gray-500 mb-4 text-sm">Müşterileriniz bu QR kodu okutarak menünüze anında ulaşabilir.</p>
              <a 
                href={menuUrl} 
                target="_blank" 
                rel="noreferrer"
                className="inline-flex items-center text-blue-600 font-medium hover:text-blue-800 transition-colors"
              >
                Menüyü Tarayıcıda Görüntüle ↗
              </a>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex flex-col items-center gap-2">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(menuUrl)}`} 
                alt="QR Code"
                className="w-28 h-28 mix-blend-multiply"
              />
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold">Mevcut Menü</h2>
          </div>
          
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-sm text-gray-500">
                <th className="px-6 py-3 font-medium">Görsel</th>
                <th className="px-6 py-3 font-medium">Ürün Adı</th>
                <th className="px-6 py-3 font-medium">Kategori</th>
                <th className="px-6 py-3 font-medium">Fiyat</th>
                <th className="px-6 py-3 font-medium text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {menuItems.map(item => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="w-12 h-12 rounded-md object-cover border border-gray-200" />
                    ) : (
                      <div className="w-12 h-12 bg-gray-100 rounded-md flex items-center justify-center text-gray-400 text-xs border border-gray-200">Yok</div>
                    )}
                  </td>
                  <td className="px-6 py-4 font-medium">{item.name}</td>
                  <td className="px-6 py-4 text-gray-500">{item.categories?.name}</td>
                  <td className="px-6 py-4 font-semibold text-green-600">{item.price} ₺</td>
                  <td className="px-6 py-4 text-right space-x-3">
                    <button onClick={() => openEditModal(item)} className="text-blue-600 hover:text-blue-800 font-medium text-sm">Düzenle</button>
                    <button onClick={() => handleDeleteProduct(item.id, item.name)} className="text-red-600 hover:text-red-800 font-medium text-sm">Sil</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isAddModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg">
              <h2 className="text-xl font-bold mb-5">Yeni Ürün Ekle</h2>
              <form onSubmit={handleAddProduct} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Fotoğrafı (İsteğe Bağlı)</label>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setNewImageFile(e.target.files?.[0] || null)} 
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı</label>
                  <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500" placeholder="Örn: Filtre Kahve" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fiyat (₺)</label>
                  <input type="number" required min="0" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500" placeholder="Örn: 60" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select value={selectedCategoryId} onChange={(e) => setSelectedCategoryId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500">
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium">İptal</button>
                  <button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50">
                    {isSubmitting ? 'Ekleniyor...' : 'Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {editingItem && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg">
              <h2 className="text-xl font-bold mb-5">Ürünü Düzenle</h2>
              <form onSubmit={handleUpdateProduct} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Yeni Fotoğraf Yükle (Değiştirmek istersen)</label>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setEditImageFile(e.target.files?.[0] || null)} 
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 mb-2"
                  />
                  {editingItem.image_url && !editImageFile && (
                    <div className="text-xs text-gray-500">Mevcut görsel korunuyor.</div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı</label>
                  <input type="text" required value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fiyat (₺)</label>
                  <input type="number" required min="0" step="0.01" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select value={editCategoryId} onChange={(e) => setEditCategoryId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-500">
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium">İptal</button>
                  <button type="submit" disabled={isSubmitting} className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50">
                    {isSubmitting ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}