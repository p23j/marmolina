import { useEffect, useState } from 'react'
import { useStore } from './state/StoreContext'
import type { CategoryId } from './data/products'
import { useHashRoute, useRevealAll } from './hooks/ui'
import { BeachScene } from './components/BeachScene'
import { CartDrawer } from './components/CartDrawer'
import { Collection } from './components/Collection'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { AdminPage } from './components/admin/AdminPage'
import { ProductModal } from './components/ProductModal'
import { ProductCover } from './components/ProductCover'
import { HomeCover } from './components/HomeCover'
import { storeConfig } from './data/store-config'
import { Closing, Craft, FloatingBag, Footer, Toast } from './components/Sections'

export default function App() {
  const route = useHashRoute()
  // Los pedidos ya no son públicos: la ruta antigua lleva al taller (pide PIN).
  if (route === '/pedidos') window.location.replace('#/admin/pedidos')
  const [category, setCategory] = useState<CategoryId | 'todo'>('todo')
  useRevealAll([route])
  // Al cambiar de sección se cierran la bolsa y la ficha abiertas.
  const { setCartOpen, openProduct } = useStore()
  useEffect(() => {
    setCartOpen(false)
    openProduct(null)
  }, [route, setCartOpen, openProduct])

  return (
    <>
      <BeachScene />
      <a href="#coleccion" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:bg-hueso focus:px-4 focus:py-2 focus:text-espresso">
        Saltar a la colección
      </a>
      <Header route={route} />
      {route.startsWith('/admin') ? (
        <AdminPage route={route} />
      ) : route.startsWith('/pieza/') ? (
        <ProductCover key={route} route={route} />
      ) : (
        <main>
          {storeConfig.homeCover ? (
            <HomeCover productId={storeConfig.homeCover.product} colorId={storeConfig.homeCover.color} shoe="/images/escena/cuna-crudo-pedestal.webp" />
          ) : (
            <Hero />
          )}
          <Collection category={category} setCategory={setCategory} />
          <Craft />
          <Closing />
        </main>
      )}
      <Footer />
      {!route.startsWith('/admin') && <FloatingBag />}
      <ProductModal />
      <CartDrawer />
      <Toast />
    </>
  )
}
