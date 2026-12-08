'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import QuickViewModal from '@/components/QuickViewModal';
import ProductCard from '@/components/ProductCard';
import { getProducts, getProductAttributes } from '@/app/api/productapi';
import { useCart } from '@/context/CartContext';
import {
  Heart,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Check,
  X,
  Search,
  Sparkles,
  ShoppingBag,
  Eye
} from 'lucide-react';

const PAGE_LIMIT = 16;

function getPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('...');
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push('...');
  pages.push(total);
  return pages;
}

export default function ShopPage() {
  const { addToCart } = useCart();
  const gridTopRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [urlReady, setUrlReady] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [attrColors, setAttrColors] = useState([]);

  // Filters State
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSubcategories, setSelectedSubcategories] = useState([]);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [maxPrice, setMaxPrice] = useState(2999);
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState(2999);
  const [selectedThemes, setSelectedThemes] = useState([]);
  const [selectedFits, setSelectedFits] = useState([]);
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [sortBy, setSortBy] = useState('latest');

  // Modals & Drawers
  const [wishlist, setWishlist] = useState([]);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Accordion Expand/Collapse States
  const [sectionsOpen, setSectionsOpen] = useState({
    category: true,
    subcategory: true,
    size: true,
    color: true,
    price: true,
    theme: true,
    fit: true,
    material: true
  });

  const toggleSection = (section) => {
    setSectionsOpen((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Debounce price slider so dragging does not spam backend requests
  useEffect(() => {
    if (maxPrice === debouncedMaxPrice) return;
    const timer = setTimeout(() => {
      setDebouncedMaxPrice(maxPrice);
      setCurrentPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [maxPrice, debouncedMaxPrice]);

  // Fetch distinct filter attributes once for sidebar colors
  useEffect(() => {
    let cancelled = false;
    getProductAttributes()
      .then((res) => {
        if (!cancelled && res?.success && Array.isArray(res?.data?.colors)) {
          setAttrColors(res.data.colors);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate initial page & category from browser URL once on mount (hydration-safe)
  useEffect(() => {
    const syncFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const urlCat = sp.get('category') || 'all';
      const urlPage = Math.max(Number(sp.get('page')) || 1, 1);
      setSelectedCategory(urlCat);
      setCurrentPage(urlPage);
      setUrlReady(true);
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  // Keep browser address bar URL in sync with active page & category (?page=2&limit=16)
  useEffect(() => {
    if (!urlReady || typeof window === 'undefined') return;
    const sp = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'all') {
      sp.set('category', selectedCategory);
    }
    sp.set('page', String(currentPage));
    sp.set('limit', String(PAGE_LIMIT));
    const qs = sp.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [urlReady, currentPage, selectedCategory]);

  // Backend-Paginated Product Fetch (limit = 16 per page)
  useEffect(() => {
    if (!urlReady) return;
    let cancelled = false;

    const fetchApiProducts = async () => {
      try {
        setLoading(true);
        const params = {
          page: currentPage,
          limit: PAGE_LIMIT,
          sort: sortBy,
        };
        if (selectedCategory && selectedCategory !== 'all') {
          params.category = selectedCategory;
        }
        if (selectedSubcategories.length > 0) {
          params.subcategory = selectedSubcategories.join(',');
        }
        if (selectedSize) {
          params.size = selectedSize;
        }
        if (selectedColor) {
          params.color = selectedColor;
        }
        if (debouncedMaxPrice < 2999) {
          params.maxPrice = debouncedMaxPrice;
        }
        if (selectedThemes.length > 0) {
          params.theme = selectedThemes.join(',');
        }
        if (selectedFits.length > 0) {
          params.fit = selectedFits.join(',');
        }
        if (selectedMaterials.length > 0) {
          params.material = selectedMaterials.join(',');
        }

        const data = await getProducts(params);
        if (cancelled) return;

        const rawList = data?.data || data?.products;
        if (data && data.success && Array.isArray(rawList)) {
          const sanitizedApi = rawList.map((p) => ({
            ...p,
            image: p.image || p.colors?.[0]?.image || '/images/prod_minimal.jpg',
          }));
          setProducts(sanitizedApi);
          setTotalPages(Math.max(Number(data.pages) || 1, 1));
          setTotalCount(Number(data.total ?? data.count ?? sanitizedApi.length) || 0);
        } else {
          setProducts([]);
          setTotalPages(1);
          setTotalCount(0);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching products from API:', err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchApiProducts();
    return () => {
      cancelled = true;
    };
  }, [
    urlReady,
    currentPage,
    selectedCategory,
    selectedSubcategories,
    selectedSize,
    selectedColor,
    debouncedMaxPrice,
    selectedThemes,
    selectedFits,
    selectedMaterials,
    sortBy,
  ]);

  // Dynamic Colors computed from products, backend attributes & master streetwear palette
  const availableColors = useMemo(() => {
    const map = new Map();

    // Standard Master Presets
    const presets = [
      { name: 'Pitch Black', hex: '#0a0a0c' },
      { name: 'Pure White', hex: '#ffffff' },
      { name: 'Vintage Charcoal', hex: '#27272a' },
      { name: 'Acid Grey', hex: '#71717a' },
      { name: 'Slate Blue', hex: '#334155' },
      { name: 'Crimson Red', hex: '#dc2626' },
      { name: 'Forest Green', hex: '#166534' },
      { name: 'Sand Dune', hex: '#d6c7a1' },
    ];
    presets.forEach((p) => map.set(p.name.toLowerCase(), p));

    attrColors.forEach((name) => {
      if (name && name.toLowerCase() !== 'default') {
        const key = name.toLowerCase().trim();
        if (!map.has(key)) {
          map.set(key, { name, hex: '#0a0a0c' });
        }
      }
    });

    // Also extract all distinct colors from loaded live products
    products.forEach((prod) => {
      if (Array.isArray(prod.colors)) {
        prod.colors.forEach((c) => {
          const name = typeof c === 'string' ? c : c?.name;
          const hex = typeof c === 'object' && c?.hex ? c.hex : null;
          if (name && name.toLowerCase() !== 'default') {
            const key = name.toLowerCase().trim();
            if (map.has(key)) {
              if (hex) map.get(key).hex = hex;
            } else {
              map.set(key, { name, hex: hex || '#0a0a0c' });
            }
          }
        });
      }
      if (Array.isArray(prod.variants)) {
        prod.variants.forEach((v) => {
          if (v.color && v.color.toLowerCase() !== 'default') {
            const key = v.color.toLowerCase().trim();
            if (!map.has(key)) {
              map.set(key, { name: v.color, hex: '#0a0a0c' });
            }
          }
        });
      }
    });

    return Array.from(map.values());
  }, [products, attrColors]);

  const toggleWishlist = (id) => {
    setWishlist(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSubcategory = (subcat) => {
    setSelectedSubcategories(prev =>
      prev.includes(subcat) ? prev.filter(s => s !== subcat) : [...prev, subcat]
    );
    setCurrentPage(1);
  };

  const toggleTheme = (theme) => {
    setSelectedThemes(prev =>
      prev.includes(theme) ? prev.filter(t => t !== theme) : [...prev, theme]
    );
    setCurrentPage(1);
  };

  const toggleFit = (fit) => {
    setSelectedFits(prev =>
      prev.includes(fit) ? prev.filter(f => f !== fit) : [...prev, fit]
    );
    setCurrentPage(1);
  };

  const toggleMaterial = (mat) => {
    setSelectedMaterials(prev =>
      prev.includes(mat) ? prev.filter(m => m !== mat) : [...prev, mat]
    );
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategories([]);
    setSelectedSize(null);
    setSelectedColor(null);
    setMaxPrice(2999);
    setDebouncedMaxPrice(2999);
    setSelectedThemes([]);
    setSelectedFits([]);
    setSelectedMaterials([]);
    setCurrentPage(1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === currentPage) return;
    setCurrentPage(nextPage);
    if (gridTopRef.current) {
      gridTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_LIMIT + 1;
  const rangeEnd = Math.min(currentPage * PAGE_LIMIT, totalCount);
  const pageNumbers = useMemo(() => getPageNumbers(currentPage, totalPages), [currentPage, totalPages]);

  return (
    <div className="bg-[#08080a] text-white min-h-screen selection:bg-white selection:text-black font-sans">
      <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Sleek Hero Banner Container */}
        <div className="relative w-full h-[240px] sm:h-[280px] lg:h-[300px] bg-[#08080a] overflow-hidden mb-10 group">

          {/* Full Width Image (Positioned to Right) */}
          <div className="absolute inset-0 w-full h-full">
            <Image
              src="/images/shop_banner.jpg"
              alt="Wear Your Story Banner"
              fill
              priority
              className="object-cover object-right opacity-90"
            />
          </div>

          {/* Left Black Gradient Overlay (Fades image to solid black on the left) */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#08080a] via-[#08080a]/90 via-55% to-transparent z-0"></div>

          {/* Top/Bottom Vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#08080a]/80 via-transparent to-black/30 pointer-events-none z-0"></div>

          {/* Banner Inner Content Layer */}
          <div className="relative z-10 h-full p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            {/* Top Left: Breadcrumb */}
            <div className="flex items-center text-2xs sm:text-xs text-neutral-400 tracking-wider uppercase font-syne">
              <Link href="/" className="hover:text-white transition-colors">Home</Link>
              <span className="mx-2 text-neutral-600 font-light">&gt;</span>
              <span className="text-white font-semibold">Shop</span>
            </div>

            {/* Bottom Row: Left SHOP Title & Right Accent */}
            <div className="flex items-end justify-between">

              {/* Left Title & Tagline */}
              <div>
                <div className="w-10 h-0.5 bg-white/60 mb-3"></div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight uppercase font-syne text-white mb-2 leading-none">
                  SHOP
                </h1>
                <p className="text-neutral-300 text-xs sm:text-sm font-light tracking-wide max-w-sm">
                  Streetwear for those who move differently.
                </p>
              </div>

              {/* Right Stacked Accent Text */}
              <div className="text-right hidden sm:flex flex-col items-end mb-1">
                <div className="w-6 h-px bg-white/40 mb-1.5"></div>
                <h2 className="text-2xs font-light tracking-[0.25em] text-neutral-300 uppercase leading-tight font-syne">
                  WEAR<br />YOUR<br /><span className="font-bold text-white tracking-[0.25em]">STORY.</span>
                </h2>
                <div className="w-6 h-px bg-white/40 mt-1.5"></div>
              </div>

            </div>
          </div>
        </div>

        {/* Main Content Layout: Sidebar + Product Grid */}
        <div className="flex flex-col lg:flex-row gap-8">

          {/* Mobile Filter Toggle Button */}
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden flex items-center justify-between w-full px-4 py-3 bg-neutral-900 border border-white/10 text-sm tracking-wider uppercase font-medium"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" /> Filters
            </span>
            <span className="text-xs text-neutral-400">({totalCount} Products)</span>
          </button>

          {/* Left Sidebar Filters Component */}
          <aside className={`
            fixed inset-y-0 left-0 z-50 w-80 bg-[#0a0a0c] border-r border-white/10 p-6 overflow-y-auto transition-transform duration-300
            lg:relative lg:translate-x-0 lg:z-0 lg:w-64 lg:bg-transparent lg:border-none lg:p-0
            ${mobileFiltersOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}>
            {/* Mobile Header */}
            <div className="flex items-center justify-between lg:hidden mb-6 pb-4 border-b border-white/10">
              <span className="font-syne font-bold uppercase tracking-wider">Filters</span>
              <button onClick={() => setMobileFiltersOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-8 text-xs tracking-wider">

              {/* Category Filter */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('category')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>CATEGORY</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.category ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.category && (
                  <div className="space-y-2.5 text-neutral-400">
                    {[
                      { id: 'all', label: 'All Products' },
                      { id: 'oversized', label: 'Oversized Tees' },
                      { id: 'graphic', label: 'Graphic Tees' },
                      { id: 'essentials', label: 'Essentials' },
                      { id: 'new-arrivals', label: 'New Arrivals' },
                      { id: 'plain', label: 'Plain Tees' },
                      { id: 'fullsleeve', label: 'Full Sleeve Tees' },
                      { id: 'polo', label: 'Polo T-shirts' }
                    ].map(cat => (
                      <label
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setCurrentPage(1);
                        }}
                        className="flex items-center justify-between cursor-pointer hover:text-white transition-colors group"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-3.5 h-3.5 rounded-full border border-neutral-600 flex items-center justify-center transition-colors ${selectedCategory === cat.id ? 'border-white bg-white' : 'group-hover:border-neutral-400'}`}>
                            {selectedCategory === cat.id && <div className="w-1.5 h-1.5 rounded-full bg-black"></div>}
                          </div>
                          <span className={selectedCategory === cat.id ? 'text-white font-medium' : ''}>{cat.label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Subcategory Filter */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('subcategory')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>SUBCATEGORY</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.subcategory ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.subcategory && (
                  <div className="space-y-2.5 text-neutral-400">
                    {[
                      'Back Print',
                      'Front Graphic',
                      'Typography',
                      'Solid Essentials',
                      'Vintage Art',
                      'Abstract Print'
                    ].map(subcat => (
                      <label
                        key={subcat}
                        onClick={() => toggleSubcategory(subcat)}
                        className="flex items-center gap-2.5 cursor-pointer hover:text-white transition-colors"
                      >
                        <div className={`w-3.5 h-3.5 border border-neutral-600 flex items-center justify-center transition-colors ${selectedSubcategories.includes(subcat) ? 'bg-white border-white' : ''}`}>
                          {selectedSubcategories.includes(subcat) && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                        </div>
                        <span className={selectedSubcategories.includes(subcat) ? 'text-white font-medium' : ''}>{subcat}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Size Filter */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('size')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>SIZE</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.size ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.size && (
                  <div className="grid grid-cols-6 gap-1.5">
                    {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(sz => (
                      <button
                        key={sz}
                        onClick={() => {
                          setSelectedSize(selectedSize === sz ? null : sz);
                          setCurrentPage(1);
                        }}
                        className={`h-8 border flex items-center justify-center font-medium transition-all text-2xs ${selectedSize === sz
                          ? 'bg-white text-black border-white'
                          : 'border-white/15 text-neutral-300 hover:border-white/50'
                          }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Color Filter */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('color')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>COLOR</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.color ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.color && (
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 mb-2">
                      {availableColors.map((clr) => {
                        const isSelected = selectedColor?.toLowerCase() === clr.name.toLowerCase();
                        return (
                          <button
                            key={clr.name}
                            type="button"
                            onClick={() => {
                              setSelectedColor(isSelected ? null : clr.name);
                              setCurrentPage(1);
                            }}
                            className={`relative w-6 h-6 rounded-full border transition-all cursor-pointer ${isSelected
                              ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-black scale-110 shadow-md'
                              : 'border-neutral-700 hover:border-neutral-400 hover:scale-105'
                              }`}
                            style={{ backgroundColor: clr.hex || '#0a0a0a' }}
                            title={clr.name}
                          >
                            {isSelected && (
                              <Check
                                className={`w-3 h-3 absolute inset-0 m-auto stroke-[3] ${clr.hex?.toLowerCase() === '#ffffff' || clr.name.toLowerCase().includes('white')
                                  ? 'text-black'
                                  : 'text-white'
                                  }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {selectedColor && (
                      <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-1">
                        <span>Selected: <strong className="text-white capitalize">{selectedColor}</strong></span>
                        <button
                          type="button"
                          onClick={() => setSelectedColor(null)}
                          className="text-neutral-500 hover:text-white underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Price Filter Slider */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('price')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>PRICE</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.price ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.price && (
                  <div className="space-y-3">
                    <input
                      type="range"
                      min="0"
                      max="2999"
                      step="100"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-full accent-white bg-neutral-800 h-1 rounded-none cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-neutral-400 font-mono text-xs">
                      <span>₹ 0</span>
                      <span className="text-white font-bold">₹ {maxPrice.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Design / Theme Checkboxes */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('theme')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>DESIGN / THEME</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.theme ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.theme && (
                  <div className="space-y-2.5 text-neutral-400">
                    {['Typography', 'Anime', 'Abstract', 'Minimal', 'Vintage', 'Street'].map(thm => (
                      <label
                        key={thm}
                        onClick={() => toggleTheme(thm)}
                        className="flex items-center gap-2.5 cursor-pointer hover:text-white transition-colors"
                      >
                        <div className={`w-3.5 h-3.5 border border-neutral-600 flex items-center justify-center transition-colors ${selectedThemes.includes(thm) ? 'bg-white border-white' : ''}`}>
                          {selectedThemes.includes(thm) && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                        </div>
                        <span className={selectedThemes.includes(thm) ? 'text-white font-medium' : ''}>{thm}</span>
                      </label>
                    ))}
                    <button className="text-neutral-500 hover:text-white pt-1 font-medium transition-colors">
                      View More +
                    </button>
                  </div>
                )}
              </div>

              {/* Fit Checkboxes */}
              <div className="border-b border-white/10 pb-6">
                <div
                  onClick={() => toggleSection('fit')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>FIT</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.fit ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.fit && (
                  <div className="space-y-2.5 text-neutral-400">
                    {['Oversized', 'Regular', 'Slim'].map(fit => (
                      <label
                        key={fit}
                        onClick={() => toggleFit(fit)}
                        className="flex items-center gap-2.5 cursor-pointer hover:text-white transition-colors"
                      >
                        <div className={`w-3.5 h-3.5 border border-neutral-600 flex items-center justify-center transition-colors ${selectedFits.includes(fit) ? 'bg-white border-white' : ''}`}>
                          {selectedFits.includes(fit) && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                        </div>
                        <span className={selectedFits.includes(fit) ? 'text-white font-medium' : ''}>{fit}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Material / Fabric Checkboxes */}
              <div className="pb-6">
                <div
                  onClick={() => toggleSection('material')}
                  className="flex items-center justify-between cursor-pointer font-bold uppercase tracking-widest text-neutral-200 mb-4"
                >
                  <span>MATERIAL / FABRIC</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${sectionsOpen.material ? 'rotate-180' : ''}`} />
                </div>

                {sectionsOpen.material && (
                  <div className="space-y-2.5 text-neutral-400">
                    {[
                      'French Terry',
                      'Heavyweight Cotton',
                      'Organic Cotton',
                      'Combed Cotton',
                      'Compact Cotton'
                    ].map(mat => (
                      <label
                        key={mat}
                        onClick={() => toggleMaterial(mat)}
                        className="flex items-center gap-2.5 cursor-pointer hover:text-white transition-colors"
                      >
                        <div className={`w-3.5 h-3.5 border border-neutral-600 flex items-center justify-center transition-colors ${selectedMaterials.includes(mat) ? 'bg-white border-white' : ''}`}>
                          {selectedMaterials.includes(mat) && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                        </div>
                        <span className={selectedMaterials.includes(mat) ? 'text-white font-medium' : ''}>{mat}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Reset Filters button if any active */}
              {(selectedCategory !== 'all' || selectedSubcategories.length > 0 || selectedSize || selectedColor || maxPrice < 2999 || selectedThemes.length > 0 || selectedFits.length > 0 || selectedMaterials.length > 0) && (
                <button
                  onClick={clearAllFilters}
                  className="w-full py-2 bg-neutral-900 border border-white/20 text-neutral-300 hover:text-white hover:border-white transition-all text-xs tracking-widest uppercase font-semibold hover:bg-neutral-800"
                >
                  Clear Filters
                </button>
              )}

            </div>
          </aside>

          {/* Right Product Grid Area */}
          <div ref={gridTopRef} className="flex-1 scroll-mt-24">

            {/* Top Controls Bar above Grid */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
              <span className="text-xs uppercase tracking-widest font-bold text-neutral-300 font-syne">
                {totalCount > 0 ? `${rangeStart}–${rangeEnd} OF ${totalCount} PRODUCTS` : '0 PRODUCTS'}
              </span>

              <div className="flex items-center gap-4">
                {/* Sort Dropdown */}
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-[#0a0a0c] border border-white/15 text-xs text-neutral-200 px-3 py-1.5 pr-8 uppercase tracking-wider appearance-none cursor-pointer focus:outline-none focus:border-white"
                  >
                    <option value="latest">Sort by: Latest</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="bestsellers">Bestsellers</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-neutral-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Product Cards Display Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="flex flex-col animate-pulse">
                    <div className="aspect-[3/4] bg-neutral-900 border border-white/5 mb-3" />
                    <div className="h-4 bg-neutral-800 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-neutral-800 rounded w-1/3" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20 border border-white/10 p-8">
                <Search className="w-10 h-10 text-neutral-600 mx-auto mb-4" />
                <h3 className="text-lg font-bold font-syne uppercase tracking-wider mb-2">No Products Found</h3>
                <p className="text-neutral-500 text-xs mb-6">Try relaxing your filter criteria or clear active filters.</p>
                <button
                  onClick={clearAllFilters}
                  className="px-6 py-2.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8">
                  {products.map((prod, idx) => (
                    <ProductCard
                      key={prod.slug || prod._id || prod.id || `shop-item-${idx}`}
                      product={prod}
                      onQuickView={(p) => setQuickViewProduct(p)}
                      onAddToCart={(p, clr, sz, qty) => addToCart(p, clr, sz, qty)}
                      isWishlisted={wishlist.includes(prod.id || prod._id)}
                      onToggleWishlist={toggleWishlist}
                    />
                  ))}
                </div>

                {/* Backend Pagination Controls */}
                {totalPages > 1 && (
                  <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
                      Page <span className="text-white font-bold">{currentPage}</span> of{' '}
                      <span className="text-white font-bold">{totalPages}</span> • {totalCount} Items
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      <button
                        type="button"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage <= 1}
                        className={`inline-flex items-center gap-1 px-3 py-2 border text-xs font-bold uppercase tracking-wider transition-all ${
                          currentPage <= 1
                            ? 'border-white/10 text-neutral-600 cursor-not-allowed'
                            : 'border-white/20 text-white hover:bg-white hover:text-black'
                        }`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Prev</span>
                      </button>

                      {pageNumbers.map((item, idx) =>
                        item === '...' ? (
                          <span
                            key={`ellipsis-${idx}`}
                            className="px-2 py-2 text-xs font-mono text-neutral-500"
                          >
                            ...
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => handlePageChange(item)}
                            className={`min-w-[36px] h-9 px-2.5 border text-xs font-mono font-bold transition-all ${
                              currentPage === item
                                ? 'bg-white text-black border-white'
                                : 'bg-transparent text-neutral-300 border-white/15 hover:border-white/50 hover:text-white'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage >= totalPages}
                        className={`inline-flex items-center gap-1 px-3 py-2 border text-xs font-bold uppercase tracking-wider transition-all ${
                          currentPage >= totalPages
                            ? 'border-white/10 text-neutral-600 cursor-not-allowed'
                            : 'border-white/20 text-white hover:bg-white hover:text-black'
                        }`}
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(prod, clr, sz, qty) => {
          addToCart(prod, clr, sz, qty);
          setQuickViewProduct(null);
        }}
      />
    </div>
  );
}
