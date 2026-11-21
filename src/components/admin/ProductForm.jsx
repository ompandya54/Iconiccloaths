'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Upload,
  Plus,
  Trash2,
  Image as ImageIcon,
  Check,
  X,
  Layers,
  Sparkles,
  Tag,
  DollarSign,
  Package,
  Loader2,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';
import ImageCropModal from './ImageCropModal';
import { uploadImageFile } from '@/app/api/uploadapi';
import { getAttributes, createAttribute } from '@/app/api/adminapi';

const DEFAULT_CATEGORIES = [
  'Oversized Tees',
  'Graphic Streetwear',
  'Heavyweight Essentials',
  'Acid Wash Capsule',
  'Hoodies & Sweats',
  'Cargo Pants & Bottoms',
];

const DEFAULT_FITS = [
  'Oversized Fit',
  'Boxy Cut',
  'Relaxed Fit',
  'Drop Shoulder',
  'Regular Fit',
];

const DEFAULT_THEMES = [
  'Streetwear',
  'Vintage Nostalgia',
  'Minimalist Typography',
  'Japanese Anime Art',
  'Gothic & Cyberpunk',
  'Abstract Geometry',
];

const DEFAULT_COLLECTIONS = [
  'Drop 01 - Heavyweight',
  'Fall Winter 2026',
  'Acid Wash Series',
  'Monochrome Signature',
  'Limited Capsule',
];

const DEFAULT_BADGES = [
  'NEW DROP',
  'BESTSELLER',
  'LIMITED',
  'ESSENTIAL',
  'HOT',
  'FLAT 40% OFF',
  'ARCHIVE',
];

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

// Smart color name to HEX mapping for standard fashion hues
const COMMON_COLOR_MAP = {
  black: '#0a0a0c',
  'pitch black': '#0a0a0c',
  white: '#ffffff',
  'pure white': '#ffffff',
  red: '#dc2626',
  crimson: '#991b1b',
  maroon: '#800000',
  blue: '#2563eb',
  navy: '#1e3a8a',
  'royal blue': '#1d4ed8',
  'sky blue': '#38bdf8',
  green: '#16a34a',
  'forest green': '#14532d',
  olive: '#556b2f',
  yellow: '#eab308',
  mustard: '#ca8a04',
  orange: '#ea580c',
  rust: '#c2410c',
  pink: '#ec4899',
  purple: '#9333ea',
  lavender: '#c084fc',
  brown: '#78350f',
  beige: '#d4b996',
  tan: '#d2b48c',
  cream: '#fffdd0',
  grey: '#4b5563',
  gray: '#4b5563',
  charcoal: '#27272a',
  'acid grey': '#4a4b52',
  'slate blue': '#25344d',
};

export default function ProductForm({
  product = null,
  onSave,
  onCancel,
  isSubmitting = false,
}) {
  const isEdit = Boolean(product && (product.id || product._id));

  // Options state with ability to add custom items
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [fits, setFits] = useState(DEFAULT_FITS);
  const [themes, setThemes] = useState(DEFAULT_THEMES);
  const [collections, setCollections] = useState(DEFAULT_COLLECTIONS);
  const [badges, setBadges] = useState(DEFAULT_BADGES);

  // Available Color Attributes (Master Streetwear Palette)
  const [availableColorAttributes, setAvailableColorAttributes] = useState([
    { name: 'Pitch Black', value: '#0a0a0c' },
    { name: 'Pure White', value: '#ffffff' },
    { name: 'Vintage Charcoal', value: '#27272a' },
    { name: 'Acid Grey', value: '#71717a' },
    { name: 'Slate Blue', value: '#334155' },
    { name: 'Crimson Red', value: '#dc2626' },
    { name: 'Forest Green', value: '#166534' },
    { name: 'Sand Dune', value: '#d6c7a1' },
  ]);

  // Active Colorways for Pattern B (Colorway Cards with dedicated image & live hex)
  // Starts empty so no unwanted default colors or forced hex codes are locked in
  const [activeColorways, setActiveColorways] = useState([]);

  // Loading state for dedicated colorway image upload
  const [uploadingColorway, setUploadingColorway] = useState('');

  // Custom Color Input & Hex in admin
  const [customColorInput, setCustomColorInput] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#0a0a0c');

  // Quick Inline Add Modal / Prompt State
  const [quickAddModal, setQuickAddModal] = useState({ open: false, field: '', title: '', value: '' });

  // Load live attributes from MongoDB to populate select options
  useEffect(() => {
    async function fetchLiveAttributes() {
      try {
        const res = await getAttributes();
        if (res?.success && Array.isArray(res.data)) {
          const liveFits = res.data.filter((a) => a.type === 'fit').map((a) => a.name);
          const liveThemes = res.data.filter((a) => a.type === 'theme').map((a) => a.name);
          const liveBadges = res.data.filter((a) => a.type === 'badge').map((a) => a.name);
          const liveCollections = res.data.filter((a) => a.type === 'collection').map((a) => a.name);
          const liveColors = res.data.filter((a) => a.type === 'color');

          if (liveFits.length > 0) setFits((prev) => [...new Set([...liveFits, ...prev])]);
          if (liveThemes.length > 0) setThemes((prev) => [...new Set([...liveThemes, ...prev])]);
          if (liveBadges.length > 0) setBadges((prev) => [...new Set([...liveBadges, ...prev])]);
          if (liveCollections.length > 0) setCollections((prev) => [...new Set([...liveCollections, ...prev])]);

          // Load all Master Colors from MongoDB attributes
          if (liveColors.length > 0) {
            const masterList = liveColors.map((c) => ({
              name: c.name,
              value: c.value || COMMON_COLOR_MAP[c.name?.toLowerCase()] || '#0a0a0c',
            }));
            const defaults = [
              { name: 'Pitch Black', value: '#0a0a0c' },
              { name: 'Pure White', value: '#ffffff' },
              { name: 'Vintage Charcoal', value: '#27272a' },
              { name: 'Acid Grey', value: '#71717a' },
              { name: 'Slate Blue', value: '#334155' },
              { name: 'Crimson Red', value: '#dc2626' },
              { name: 'Forest Green', value: '#166534' },
              { name: 'Sand Dune', value: '#d6c7a1' },
            ];
            const merged = [...masterList];
            defaults.forEach((d) => {
              if (!merged.some((m) => m.name.toLowerCase() === d.name.toLowerCase())) {
                merged.push(d);
              }
            });
            setAvailableColorAttributes(merged);
          }
        }
      } catch (err) {
        console.warn('Could not load live attributes, using defaults', err);
      }
    }
    fetchLiveAttributes();
  }, []);

  // Main Form Data (NO SLUG FIELD - Auto-generated silently)
  const [formData, setFormData] = useState({
    name: '',
    category: 'Oversized Tees',
    price: '',
    originalPrice: '',
    stock: 50,
    weight: '240 GSM',
    fit: 'Oversized Fit',
    theme: 'Streetwear',
    collectionName: 'Drop 01 - Heavyweight',
    material: '100% French Terry Cotton',
    description: '',
    image: '',
    images: [],
    hasVariants: true,
    variants: [],
    isActive: true,
    isBestseller: false,
    isFeatured: false,
    isNewArrival: true,
  });

  // File Upload & Sharp Crop State
  const primaryFileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);

  // Modern Styled Popup Modal (Replaces native browser alert)
  const [popupModal, setPopupModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning', // 'warning' | 'error' | 'info' | 'success'
    confirmText: 'Understood',
  });

  const showPopup = (message, title = 'Attention Required', type = 'warning', confirmText = 'Understood') => {
    setPopupModal({
      isOpen: true,
      title,
      message,
      type,
      confirmText,
    });
  };

  const closePopup = () => {
    setPopupModal((prev) => ({ ...prev, isOpen: false }));
  };

  const [cropModal, setCropModal] = useState({
    isOpen: false,
    imageSrc: null,
    target: 'primary', // 'primary' or 'gallery'
    aspect: 1, // 1:1 default for streetwear product display
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Load existing product if in Edit mode
  useEffect(() => {
    if (product) {
      const initialImages = Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : (product.image ? [product.image] : []);

      // If categories doesn't contain current category, add it
      if (product.category && !categories.includes(product.category)) {
        setCategories((prev) => [product.category, ...prev]);
      }
      if (product.fit && !fits.includes(product.fit)) {
        setFits((prev) => [product.fit, ...prev]);
      }
      if (product.theme && !themes.includes(product.theme)) {
        setThemes((prev) => [product.theme, ...prev]);
      }

      // 1. Extract or smartly detect colorways from existing product
      let loadedColorways = [];

      // A. Extract from product.colors if available
      if (Array.isArray(product.colors) && product.colors.length > 0) {
        loadedColorways = product.colors.map((c) => {
          if (typeof c === 'string') {
            const trimmedLower = c.trim().toLowerCase();
            return {
              name: c,
              hex: COMMON_COLOR_MAP[trimmedLower] || (trimmedLower.includes('white') ? '#ffffff' : '#0a0a0c'),
              image: '',
            };
          }
          const cNameLower = (c.name || '').trim().toLowerCase();
          return {
            name: c.name || 'Pure White',
            hex: c.hex ? (c.hex.startsWith('#') ? c.hex : `#${c.hex}`) : (COMMON_COLOR_MAP[cNameLower] || (cNameLower.includes('white') ? '#ffffff' : '#0a0a0c')),
            image: c.image || '',
          };
        }).filter((cw) => cw.name && cw.name.toLowerCase() !== 'default');
      }

      // B. Extract any distinct colors from product.variants
      if (Array.isArray(product.variants) && product.variants.length > 0) {
        const variantColors = [...new Set(product.variants.map((v) => v.color).filter((col) => col && col !== 'Default'))];
        variantColors.forEach((vc) => {
          if (!loadedColorways.some((cw) => cw.name.toLowerCase() === vc.toLowerCase())) {
            const matchVariant = product.variants.find((v) => (v.color || '').toLowerCase() === vc.toLowerCase());
            const vcLower = vc.trim().toLowerCase();
            loadedColorways.push({
              name: vc,
              hex: COMMON_COLOR_MAP[vcLower] || (vcLower.includes('white') ? '#ffffff' : '#0a0a0c'),
              image: matchVariant?.image || '',
            });
          }
        });
      }

      // C. Smart Auto-Detection if no colorway was recorded (e.g. existing product created without variants)
      if (loadedColorways.length === 0) {
        const nameLower = (product.name || '').toLowerCase();
        let fallbackColorName = 'Pitch Black';
        let fallbackHex = '#0a0a0c';

        if (nameLower.includes('white') || nameLower.includes('pure')) {
          fallbackColorName = 'Pure White';
          fallbackHex = '#ffffff';
        } else if (nameLower.includes('grey') || nameLower.includes('gray') || nameLower.includes('acid')) {
          fallbackColorName = 'Acid Grey';
          fallbackHex = '#71717a';
        } else if (nameLower.includes('charcoal')) {
          fallbackColorName = 'Vintage Charcoal';
          fallbackHex = '#27272a';
        } else if (nameLower.includes('blue') || nameLower.includes('navy')) {
          fallbackColorName = 'Slate Blue';
          fallbackHex = '#334155';
        } else if (nameLower.includes('red') || nameLower.includes('crimson')) {
          fallbackColorName = 'Crimson Red';
          fallbackHex = '#dc2626';
        } else if (nameLower.includes('green') || nameLower.includes('forest')) {
          fallbackColorName = 'Forest Green';
          fallbackHex = '#166534';
        } else if (nameLower.includes('sand') || nameLower.includes('beige')) {
          fallbackColorName = 'Sand Dune';
          fallbackHex = '#d6c7a1';
        }

        loadedColorways.push({
          name: fallbackColorName,
          hex: fallbackHex,
          image: product.image || initialImages[0] || '',
        });
      }

      const primaryColorName = loadedColorways[0]?.name || 'Pitch Black';

      // 2. Map variants so no variant has 'Default' color, binding them cleanly to real colorways
      const mappedVariants = (Array.isArray(product.variants) && product.variants.length > 0)
        ? product.variants.map((v) => {
            const assignedColor = (!v.color || v.color === 'Default') ? primaryColorName : v.color;
            return {
              size: v.size || 'M',
              color: assignedColor,
              price: v.price !== undefined ? String(v.price) : String(product.price || ''),
              stock: v.stock !== undefined ? v.stock : 20,
              sku: v.sku || `${product.name || 'PROD'}-${assignedColor.substring(0, 3)}-${v.size || 'M'}`.toUpperCase().replace(/\s+/g, '-'),
            };
          })
        : ['S', 'M', 'L', 'XL'].map((s) => ({
            size: s,
            color: primaryColorName,
            price: String(product.price || ''),
            stock: 25,
            sku: `${product.name || 'PROD'}-${primaryColorName.substring(0, 3)}-${s}`.toUpperCase().replace(/\s+/g, '-'),
          }));

      setFormData({
        name: product.name || '',
        category: product.category || 'Oversized Tees',
        price: product.price !== undefined ? String(product.price) : '',
        originalPrice: product.originalPrice !== undefined ? String(product.originalPrice) : '',
        stock: product.stock !== undefined ? product.stock : 50,
        weight: product.material || '240 GSM',
        fit: product.fit || 'Oversized Fit',
        theme: product.theme || 'Streetwear',
        collectionName: product.collectionName || product.subcategory || 'Drop 01 - Heavyweight',
        material: product.material || '100% French Terry Cotton',
        description: product.description || '',
        image: product.image || initialImages[0] || '',
        images: initialImages,
        hasVariants: true,
        variants: mappedVariants,
        isActive: product.isActive !== false,
        isBestseller: Boolean(product.isBestseller),
        isFeatured: Boolean(product.isFeatured),
        isNewArrival: product.isNewArrival !== false,
      });

      setActiveColorways(loadedColorways);

      // Sync loaded colors to availableColorAttributes
      setAvailableColorAttributes((prev) => {
        const map = new Map(prev.map((a) => [a.name.toLowerCase(), a]));
        loadedColorways.forEach((cw) => {
          map.set(cw.name.toLowerCase(), { name: cw.name, value: cw.hex || '#0a0a0c' });
        });
        return Array.from(map.values());
      });
    }
  }, [product]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Trigger File Input & Open Cropper
  const handleFileSelect = (e, target = 'primary') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so selecting the same file triggers change
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = () => {
      setCropModal({
        isOpen: true,
        imageSrc: reader.result,
        target,
        aspect: 1, // 1:1 square
      });
    };
    reader.readAsDataURL(file);
  };

  // Handle Crop Confirmation -> Upload to Cloudinary via Sharp
  const handleCropComplete = async (croppedBlob, pixelCrop) => {
    setIsUploadingImage(true);
    try {
      const res = await uploadImageFile(croppedBlob, 'product.webp', pixelCrop);
      if (res && (res.url || res.data?.url || res.secure_url)) {
        const uploadedUrl = res.url || res.data?.url || res.secure_url;

        if (cropModal.target === 'primary') {
          setFormData((prev) => ({
            ...prev,
            image: uploadedUrl,
            images: prev.images.includes(uploadedUrl) ? prev.images : [uploadedUrl, ...prev.images],
          }));
        } else {
          setFormData((prev) => ({
            ...prev,
            images: [...prev.images, uploadedUrl],
            image: prev.image || uploadedUrl,
          }));
        }

        setCropModal({ isOpen: false, imageSrc: null, target: 'primary', aspect: 1 });
      } else {
        showPopup(res?.message || 'Failed to upload image to Cloudinary', 'Upload Failed', 'error');
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      showPopup('Network error occurred while uploading image. Please try again.', 'Upload Error', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Remove Media Image
  const handleRemoveMedia = (indexToRemove) => {
    setFormData((prev) => {
      const removed = prev.images[indexToRemove];
      const updated = prev.images.filter((_, idx) => idx !== indexToRemove);
      let newMain = prev.image;
      if (prev.image === removed) {
        newMain = updated[0] || '';
      }
      return {
        ...prev,
        images: updated,
        image: newMain,
      };
    });
  };

  // Variant Management
  const handleVariantChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.variants];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, variants: updated };
    });
  };

  const handleAddVariantRow = () => {
    const targetColor = activeColorways[0]?.name;
    if (!targetColor) {
      handleAddColorway('Pitch Black');
      return;
    }
    const defaultSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
    const existingSizes = formData.variants
      .filter((v) => (v.color || '').toLowerCase() === targetColor.toLowerCase())
      .map((v) => (v.size || '').toUpperCase());
    const nextSize = defaultSizes.find((s) => !existingSizes.includes(s)) || 'XXL';

    setFormData((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          size: nextSize,
          color: targetColor,
          price: formData.price || '1899',
          stock: 20,
          sku: `${formData.name || 'PROD'}-${targetColor.substring(0, 3)}-${nextSize}`.toUpperCase().replace(/\s+/g, '-'),
        },
      ],
    }));
  };

  const handleRemoveVariantRow = (index) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  // ========================================================
  // PATTERN B: COLORWAY CARDS HANDLERS
  // ========================================================

  // 1. Add a Colorway card (pre-populates standard S, M, L, XL with base price & stock)
  const handleAddColorway = (colorName, customHex = '') => {
    const trimmed = (colorName || customColorInput).trim();
    if (!trimmed) return;

    if (activeColorways.some((cw) => cw.name.toLowerCase() === trimmed.toLowerCase())) {
      showPopup(`Colorway "${trimmed}" is already added to the list below.`, 'Colorway Exists', 'info');
      return;
    }

    const trimmedLower = trimmed.toLowerCase();
    const matchAttr = availableColorAttributes.find(
      (a) => a.name.toLowerCase() === trimmedLower
    );
    const hex = customHex || matchAttr?.value || COMMON_COLOR_MAP[trimmedLower] || (trimmedLower.includes('white') ? '#ffffff' : '#0a0a0c');

    const newColorway = { name: trimmed, hex, image: '' };
    setActiveColorways((prev) => [...prev, newColorway]);

    // If custom color not in master list, persist to MongoDB Attributes
    if (!availableColorAttributes.some((a) => a.name.toLowerCase() === trimmed.toLowerCase())) {
      setAvailableColorAttributes((prev) => [...prev, { name: trimmed, value: hex }]);
      try {
        createAttribute({ type: 'color', name: trimmed, value: hex }).catch((e) =>
          console.warn('Auto-save color attribute warning:', e)
        );
      } catch (err) {
        console.warn('Could not auto-persist custom color:', err);
      }
    }

    // Default sizes for this colorway: S, M, L, XL
    const basePrice = formData.price || '1899';
    const autoSizes = ['S', 'M', 'L', 'XL'].map((s) => ({
      size: s,
      color: trimmed,
      price: basePrice,
      stock: 25,
      sku: `${formData.name || 'PROD'}-${trimmed.substring(0, 3)}-${s}`.toUpperCase().replace(/\s+/g, '-'),
    }));

    setFormData((prev) => ({
      ...prev,
      hasVariants: true,
      variants: [...prev.variants, ...autoSizes],
    }));

    setCustomColorInput('');
    setCustomColorHex('#0a0a0c');
  };

  // Dedicated Colorway Image Upload Handler
  const handleColorwayImageUpload = async (colorName, file) => {
    if (!file) return;
    setUploadingColorway(colorName);
    try {
      const sanitized = colorName.toLowerCase().replace(/[^a-z0-9]/g, '-');
      const res = await uploadImageFile(file, `colorway-${sanitized}.webp`);
      const uploadedUrl = res?.url || res?.data?.url || res?.secure_url;
      if (uploadedUrl) {
        setActiveColorways((prev) =>
          prev.map((cw) =>
            cw.name.toLowerCase() === colorName.toLowerCase()
              ? { ...cw, image: uploadedUrl }
              : cw
          )
        );
        // Also ensure image is stored in formData images gallery
        setFormData((prev) => ({
          ...prev,
          image: prev.image || uploadedUrl,
          images: prev.images.includes(uploadedUrl) ? prev.images : [...prev.images, uploadedUrl],
        }));
      } else {
        showPopup(res?.message || 'Failed to upload image for colorway', 'Upload Failed', 'error');
      }
    } catch (err) {
      console.error('Colorway image upload error:', err);
      showPopup('Network error while uploading colorway image. Please try again.', 'Upload Error', 'error');
    } finally {
      setUploadingColorway('');
    }
  };

  // Remove Colorway Image Handler
  const handleRemoveColorwayImage = (colorName) => {
    setActiveColorways((prev) =>
      prev.map((cw) =>
        cw.name.toLowerCase() === colorName.toLowerCase()
          ? { ...cw, image: '' }
          : cw
      )
    );
  };

  // Update Colorway HEX code live (dynamic swatch & attribute sync)
  const handleUpdateColorwayHex = (colorName, newHex) => {
    let cleanHex = (newHex || '').trim();
    if (cleanHex && !cleanHex.startsWith('#')) {
      cleanHex = `#${cleanHex}`;
    }
    setActiveColorways((prev) =>
      prev.map((cw) =>
        cw.name.toLowerCase() === colorName.toLowerCase()
          ? { ...cw, hex: cleanHex }
          : cw
      )
    );
    if (cleanHex) {
      setAvailableColorAttributes((prev) =>
        prev.map((a) =>
          a.name.toLowerCase() === colorName.toLowerCase()
            ? { ...a, value: cleanHex }
            : a
        )
      );
    }
  };

  // 2. Remove an entire Colorway card and all its sizes
  const handleRemoveColorway = (colorName) => {
    if (activeColorways.length <= 1) {
      if (!window.confirm(`Are you sure you want to remove the "${colorName}" colorway?`)) return;
    }
    setActiveColorways((prev) => prev.filter((cw) => cw.name.toLowerCase() !== colorName.toLowerCase()));
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((v) => (v.color || '').toLowerCase() !== colorName.toLowerCase()),
    }));
  };

  // 3. Toggle a specific size on/off inside a Colorway
  const handleToggleSizeInColorway = (colorName, sizeName) => {
    const basePrice = formData.price || '1899';
    const sUpper = sizeName.toUpperCase();
    const cName = colorName.trim();

    setFormData((prev) => {
      const existingIdx = prev.variants.findIndex(
        (v) => (v.color || '').toLowerCase() === cName.toLowerCase() && (v.size || '').toUpperCase() === sUpper
      );

      let updatedVariants;
      if (existingIdx > -1) {
        // Toggle OFF: remove this size from this colorway
        updatedVariants = prev.variants.filter((_, i) => i !== existingIdx);
      } else {
        // Toggle ON: add this size to this colorway
        updatedVariants = [
          ...prev.variants,
          {
            size: sUpper,
            color: cName,
            price: basePrice,
            stock: 25,
            sku: `${formData.name || 'PROD'}-${cName.substring(0, 3)}-${sUpper}`.toUpperCase().replace(/\s+/g, '-'),
          },
        ];
      }

      return { ...prev, variants: updatedVariants };
    });
  };

  // 4. Quick add all standard sizes (S, M, L, XL) to a specific Colorway
  const handleAddAllSizesToColorway = (colorName) => {
    const basePrice = formData.price || '1899';
    const cName = colorName.trim();

    setFormData((prev) => {
      const existingSizes = new Set(
        prev.variants
          .filter((v) => (v.color || '').toLowerCase() === cName.toLowerCase())
          .map((v) => (v.size || '').toUpperCase())
      );

      const toAdd = ['S', 'M', 'L', 'XL'].filter((s) => !existingSizes.has(s));
      const newVariants = [
        ...prev.variants,
        ...toAdd.map((s) => ({
          size: s,
          color: cName,
          price: basePrice,
          stock: 25,
          sku: `${formData.name || 'PROD'}-${cName.substring(0, 3)}-${s}`.toUpperCase().replace(/\s+/g, '-'),
        })),
      ];

      return { ...prev, variants: newVariants };
    });
  };

  // 5. Update specific variant field (price, stock, sku)
  const handleUpdateVariantField = (colorName, sizeName, field, value) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((v) => {
        if (
          (v.color || '').toLowerCase() === colorName.toLowerCase() &&
          (v.size || '').toUpperCase() === sizeName.toUpperCase()
        ) {
          return { ...v, [field]: value };
        }
        return v;
      }),
    }));
  };

  // 6. Remove a single size from a Colorway
  const handleRemoveSizeFromColorway = (colorName, sizeName) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter(
        (v) =>
          !(
            (v.color || '').toLowerCase() === colorName.toLowerCase() &&
            (v.size || '').toUpperCase() === sizeName.toUpperCase()
          )
      ),
    }));
  };

  // 7. Apply base price to all sizes in a Colorway
  const handleApplyBasePriceToColorway = (colorName) => {
    const basePrice = formData.price || '1899';
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((v) =>
        (v.color || '').toLowerCase() === colorName.toLowerCase() ? { ...v, price: basePrice } : v
      ),
    }));
  };

  // 8. Apply base price across all Colorways and sizes
  const handleApplyBasePriceToAll = () => {
    const basePrice = formData.price || '1899';
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((v) => ({ ...v, price: basePrice })),
    }));
  };

  // 9. Clear all Colorways and variants
  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all variants and colorways?')) {
      setActiveColorways([]);
      setFormData((prev) => ({ ...prev, variants: [] }));
    }
  };

  const handleAutoGenerateSizes = () => {
    handleGenerateVariantMatrix();
  };

  // Handle Quick Add Modal Save (saves to local state and persists to MongoDB)
  const handleSaveQuickAdd = async () => {
    const val = quickAddModal.value.trim();
    if (!val) return;

    if (quickAddModal.field === 'category') {
      if (!categories.includes(val)) setCategories((prev) => [...prev, val]);
      handleChange('category', val);
    } else if (quickAddModal.field === 'fit') {
      if (!fits.includes(val)) setFits((prev) => [...prev, val]);
      handleChange('fit', val);
      try { await createAttribute({ type: 'fit', name: val }); } catch (e) {}
    } else if (quickAddModal.field === 'theme') {
      if (!themes.includes(val)) setThemes((prev) => [...prev, val]);
      handleChange('theme', val);
      try { await createAttribute({ type: 'theme', name: val }); } catch (e) {}
    } else if (quickAddModal.field === 'collection') {
      if (!collections.includes(val)) setCollections((prev) => [...prev, val]);
      handleChange('collectionName', val);
      try { await createAttribute({ type: 'collection', name: val }); } catch (e) {}
    } else if (quickAddModal.field === 'badge') {
      if (!badges.includes(val)) setBadges((prev) => [...prev, val]);
      handleChange('badge', val);
      try { await createAttribute({ type: 'badge', name: val }); } catch (e) {}
    }

    setQuickAddModal({ open: false, field: '', title: '', value: '' });
  };

  // Form Submit
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showPopup('Please enter a Product Name / Design Name before saving.', 'Name Required', 'warning');
      return;
    }
    if (!formData.price) {
      showPopup('Please enter the standard Product Price before saving.', 'Price Required', 'warning');
      return;
    }

    // Silent Background Slug Generation (Clean lowercase with hyphens)
    const autoSlug = formData.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const primaryImg = formData.image || formData.images[0] || '/images/prod_minimal.jpg';
    const allImages = formData.images.length > 0 ? formData.images : [primaryImg];

    // Validate that at least 1 colorway and sizes with stock are configured
    if (activeColorways.length === 0) {
      showPopup('Please add at least one Colorway (e.g. Pure White, Pitch Black) to save this product.', 'Colorway Required', 'warning');
      return;
    }

    // Filter valid variant sizes - ONLY real sizes configured by admin
    const availableSizes = [...new Set(formData.variants.map((v) => v.size).filter(Boolean))];

    if (formData.variants.length === 0 || availableSizes.length === 0) {
      showPopup('Please enable at least one size (e.g. S, M, L) and set stock units for your colorway.', 'Variants Required', 'warning');
      return;
    }

    // Calculate total stock directly from variants
    const totalStock = formData.variants.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0);

    const discountPercent = formData.originalPrice && Number(formData.originalPrice) > Number(formData.price)
      ? Math.round(((Number(formData.originalPrice) - Number(formData.price)) / Number(formData.originalPrice)) * 100)
      : 0;

    // Smart Auto-Generated Badge based on status and discount
    let autoBadge = '';
    if (discountPercent > 0) {
      autoBadge = `${discountPercent}% OFF`;
    } else if (formData.isBestseller) {
      autoBadge = 'BESTSELLER';
    } else if (formData.isNewArrival) {
      autoBadge = 'NEW DROP';
    } else if (formData.isFeatured) {
      autoBadge = 'FEATURED';
    }

    // Build payload.colors array directly from activeColorways (preserves exact hex and images without default fallbacks)
    const payloadColors = activeColorways.length > 0
      ? activeColorways.map((cw) => ({
          name: cw.name.trim(),
          hex: cw.hex && cw.hex.startsWith('#') ? cw.hex : (cw.hex ? `#${cw.hex}` : '#000000'),
          image: cw.image || primaryImg,
        }))
      : (formData.hasVariants && formData.variants.length > 0
          ? [...new Set(formData.variants.map((v) => v.color).filter(Boolean))].map((cName) => {
              const matchAttr = availableColorAttributes.find((a) => a.name?.toLowerCase() === cName?.toLowerCase());
              return {
                name: cName,
                hex: matchAttr?.value || '#000000',
                image: primaryImg,
              };
            })
          : []);

    const payload = {
      name: formData.name.trim(),
      slug: autoSlug, // Auto-generated silently
      category: formData.category,
      categoryLabel: formData.category,
      subcategory: formData.collectionName || 'Streetwear',
      price: Number(formData.price),
      originalPrice: formData.originalPrice ? Number(formData.originalPrice) : undefined,
      stock: totalStock,
      material: formData.weight || formData.material,
      fit: formData.fit,
      theme: formData.theme,
      collectionName: formData.collectionName,
      badge: autoBadge, // Auto-computed marketing badge
      description: formData.description.trim(),
      image: primaryImg,
      images: allImages,
      colors: payloadColors,
      sizes: availableSizes,
      hasVariants: true,
      variants: formData.variants.map((v) => ({
        size: v.size,
        color: v.color || 'Default',
        price: Number(v.price) || Number(formData.price),
        stock: Number(v.stock) || 0,
        sku: v.sku || `${autoSlug}-${v.color || 'DEF'}-${v.size}`.toUpperCase().replace(/\s+/g, '-'),
      })),
      isActive: formData.isActive,
      isBestseller: formData.isBestseller,
      isFeatured: formData.isFeatured,
      isNewArrival: formData.isNewArrival,
    };

    onSave(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col min-h-screen bg-white">
      {/* 1. TOP HEADER (Matches Reference Images 1 & 3) */}
      <div className="bg-white border-b border-slate-200 px-6 sm:px-10 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-800 hover:bg-slate-100 transition-colors"
            title="Go back"
          >
            <ArrowLeft className="w-6 h-6 stroke-[2.2]" />
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-sans">
            {isEdit ? 'Edit Product' : 'Add Product'}
          </h1>
        </div>

        {/* Top Right Save / Update Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-8 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] active:scale-95 text-white font-bold rounded-lg text-sm tracking-wide transition-all shadow-sm flex items-center space-x-2 disabled:opacity-50"
        >
          {isSubmitting ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <span>{isEdit ? 'Update' : 'Save'}</span>
          )}
        </button>
      </div>

      {/* 2. BODY CONTENT (Exact 2-Column Structure from Reference Images) */}
      <div className="p-6 sm:p-10 flex-1 overflow-y-auto">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

          {/* ======================================================== */}
          {/* LEFT COLUMN: PRODUCT IMAGE & LIVE MEDIA                   */}
          {/* ======================================================== */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Hidden File Pickers */}
            <input
              ref={primaryFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/jpg"
              className="hidden"
              onChange={(e) => handleFileSelect(e, 'primary')}
            />
            <input
              ref={galleryFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/jpg"
              className="hidden"
              onChange={(e) => handleFileSelect(e, 'gallery')}
            />

            {/* Product Image Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800">
                  Product Image *
                </label>
                {formData.image && (
                  <button
                    type="button"
                    onClick={() => primaryFileInputRef.current?.click()}
                    className="text-[11px] text-blue-600 hover:text-blue-700 font-bold hover:underline cursor-pointer"
                  >
                    Change Image
                  </button>
                )}
              </div>

              {/* Big Select Product Image Area */}
              <div
                onClick={() => {
                  if (!formData.image) primaryFileInputRef.current?.click();
                }}
                className={`relative aspect-square w-full rounded-2xl border-2 border-dashed bg-white flex flex-col items-center justify-center p-3 text-center overflow-hidden transition-all group ${
                  formData.image
                    ? 'border-slate-200'
                    : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50/20 cursor-pointer'
                }`}
              >
                {formData.image ? (
                  <>
                    <img
                      src={formData.image}
                      alt="Selected Product"
                      className="w-full h-full object-cover rounded-xl"
                    />
                    {/* Hover Actions Bar */}
                    <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          primaryFileInputRef.current?.click();
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center space-x-1.5 transition-all active:scale-95 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Crop & Replace</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleChange('image', '');
                        }}
                        className="px-4 py-1.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded-xl text-xs font-bold shadow hover:shadow-lg flex items-center space-x-1.5 transition-all active:scale-95 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-3 p-4">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                      <Upload className="w-6 h-6 stroke-[2]" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-slate-800 block">
                        Select Product Image
                      </span>
                      <p className="text-[10px] text-slate-500">
                        Click to crop with Sharp & upload to Cloudinary
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[10px] text-slate-400">
                Processed via Sharp: .webp, .jpg, .png (Optimized automatically)
              </p>
            </div>

            {/* Live Media (Images/Videos) Section */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800">
                  Live Media (Images/Videos)
                </label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {formData.images.length} {formData.images.length === 1 ? 'file' : 'files'}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 items-center">
                {/* Thumbnails */}
                {formData.images.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="relative w-20 h-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 group shadow-sm flex-shrink-0"
                  >
                    <img
                      src={imgUrl}
                      alt={`Media ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(idx)}
                      className="absolute top-1 right-1 w-5 h-5 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* Add Media Box (Dotted square) */}
                <button
                  type="button"
                  onClick={() => galleryFileInputRef.current?.click()}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/30 bg-slate-50/50 flex flex-col items-center justify-center text-slate-500 hover:text-blue-600 transition-all flex-shrink-0 cursor-pointer group"
                >
                  <Upload className="w-4 h-4 mb-1 stroke-[2] group-hover:scale-110 transition-transform" />
                  <span className="text-[9px] font-bold">Add Media</span>
                </button>
              </div>
            </div>

          </div>

          {/* ======================================================== */}
          {/* RIGHT COLUMN: 2-COLUMN INPUT GRID (MATCHES REFERENCE)     */}
          {/* ======================================================== */}
          <div className="lg:col-span-8 space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 text-xs">
              
              {/* Product Category * with + button */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Product Category *
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={formData.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 outline-none focus:border-blue-500 font-medium"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setQuickAddModal({ open: true, field: 'category', title: 'Add New Category', value: '' })}
                    className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"
                    title="Add new category"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Product Name / Design Name * */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Product Name / Design Name *
                </label>
                <input
                  type="text"
                  placeholder="Enter product name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  required
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 font-medium"
                />
              </div>

              {/* Fabric Weight / GSM */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Weight / Fabric GSM
                </label>
                <input
                  type="text"
                  placeholder="e.g. 240 GSM French Terry"
                  value={formData.weight}
                  onChange={(e) => handleChange('weight', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 font-medium"
                />
              </div>

              {/* Price (Base Price) * */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  placeholder="Enter price"
                  value={formData.price}
                  onChange={(e) => handleChange('price', e.target.value)}
                  required
                  min={0}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              {/* Original / MRP Price */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Original / MRP Price (₹)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 2499 (for discount calculation)"
                  value={formData.originalPrice}
                  onChange={(e) => handleChange('originalPrice', e.target.value)}
                  min={0}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 font-medium"
                />
              </div>

              {/* Total Stock / Inventory (Auto-calculated from variants) */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                  <span>Total Stock Inventory</span>
                  <span className="text-[10px] text-blue-600 font-bold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                    Auto-sum from variants
                  </span>
                </label>
                <div className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 font-bold flex items-center justify-between">
                  <span className="font-mono text-base text-slate-900">
                    {formData.variants.reduce((acc, curr) => acc + (Number(curr.stock) || 0), 0)} units
                  </span>
                  <span className="text-xs text-slate-500 font-normal">
                    across {formData.variants.length} variant{formData.variants.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {/* Fit Style with + Button */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Fit Style
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={formData.fit}
                    onChange={(e) => handleChange('fit', e.target.value)}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 outline-none focus:border-blue-500 font-medium"
                  >
                    {fits.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setQuickAddModal({ open: true, field: 'fit', title: 'Add New Fit Style', value: '' })}
                    className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"
                    title="Add new fit style"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Streetwear Theme with + Button */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Theme / Design Style
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={formData.theme}
                    onChange={(e) => handleChange('theme', e.target.value)}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 outline-none focus:border-blue-500 font-medium"
                  >
                    {themes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setQuickAddModal({ open: true, field: 'theme', title: 'Add New Theme', value: '' })}
                    className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"
                    title="Add new theme"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Collection / Drop with + Button */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Collection / Capsule Drop
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={formData.collectionName}
                    onChange={(e) => handleChange('collectionName', e.target.value)}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 outline-none focus:border-blue-500 font-medium"
                  >
                    {collections.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setQuickAddModal({ open: true, field: 'collection', title: 'Add New Collection', value: '' })}
                    className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"
                    title="Add new collection"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Fabric Material / Composition */}
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  Fabric Composition / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. 100% French Terry Cotton, Pre-shrunk"
                  value={formData.material}
                  onChange={(e) => handleChange('material', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 font-medium"
                />
              </div>

              {/* Product Description (Span 2 Columns) */}
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-800 mb-1.5">
                  Product Description / Fabric Details
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter garment details, wash care, and fit story..."
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 font-normal leading-relaxed"
                />
              </div>

            </div>

            {/* ======================================================== */}
            {/* PRODUCT VARIANTS MATRIX (MANDATORY COLOR, SIZE & STOCK) */}
            {/* ======================================================== */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    Colorways, Sizes & Stock Inventory Matrix <span className="text-rose-500">*</span>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Custom Row</span>
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                  {/* Top Bar: Colorways Overview & Add New Colorway */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center space-x-2">
                          <span>Colorways & Variant Inventory</span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                            {activeColorways.length} {activeColorways.length === 1 ? 'Colorway' : 'Colorways'}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Configure each colorway with its own dedicated sizes, custom pricing, and stock units.
                        </p>
                      </div>

                      {/* Quick Global Helpers */}
                      <div className="flex items-center space-x-2 text-xs">
                        <button
                          type="button"
                          onClick={handleApplyBasePriceToAll}
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer shadow-2xs"
                          title="Set base price across all colorways and sizes"
                        >
                          Set All to Base Price (₹{formData.price || '1899'})
                        </button>
                        {activeColorways.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearAll}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Clear All
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Add Colorway Selector Strip with Master Dropdown & Quick Chips */}
                    <div className="pt-3 border-t border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-700 whitespace-nowrap">+ Add Colorway:</span>
                        
                        {/* Master Colors Dropdown */}
                        <div className="relative">
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) handleAddColorway(e.target.value);
                            }}
                            className="bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg pl-2.5 pr-7 py-1.5 focus:outline-none focus:border-blue-400 cursor-pointer shadow-2xs appearance-none"
                          >
                            <option value="">▼ Master Colors List ({availableColorAttributes.length})</option>
                            {availableColorAttributes
                              .filter((a) => !activeColorways.some((cw) => cw.name.toLowerCase() === a.name.toLowerCase()))
                              .map((attr) => (
                                <option key={attr.name} value={attr.name}>
                                  {attr.name} ({attr.value})
                                </option>
                              ))}
                          </select>
                          <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>

                        {/* Quick click pills for popular unadded master colors */}
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {availableColorAttributes
                            .filter((a) => !activeColorways.some((cw) => cw.name.toLowerCase() === a.name.toLowerCase()))
                            .slice(0, 5)
                            .map((attr) => (
                              <button
                                key={attr.name}
                                type="button"
                                onClick={() => handleAddColorway(attr.name)}
                                className="flex items-center space-x-1.5 px-2.5 py-1 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-lg text-xs font-semibold text-slate-700 hover:text-blue-700 transition-all cursor-pointer shadow-2xs"
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/15 flex-shrink-0"
                                  style={{ backgroundColor: attr.value || '#0a0a0a' }}
                                />
                                <span>+ {attr.name}</span>
                              </button>
                            ))}
                        </div>
                      </div>

                      {/* Custom Colorway Input */}
                      <div className="flex items-center space-x-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1 shadow-2xs">
                        <input
                          type="text"
                          value={customColorInput}
                          onChange={(e) => setCustomColorInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddColorway(customColorInput, customColorHex);
                            }
                          }}
                          placeholder="Type custom color..."
                          className="w-32 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none"
                        />
                        <div className="relative w-5 h-5 rounded-full overflow-hidden border border-slate-300 flex-shrink-0 cursor-pointer" title="Pick custom color">
                          <input
                            type="color"
                            value={customColorHex}
                            onChange={(e) => setCustomColorHex(e.target.value)}
                            className="absolute -top-2 -left-2 w-9 h-9 cursor-pointer"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddColorway(customColorInput, customColorHex)}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded transition-colors cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* List of Dedicated Colorway Cards (Pattern B) */}
                  {activeColorways.length === 0 ? (
                    <div className="p-8 text-center bg-gradient-to-b from-slate-50 to-white border-2 border-dashed border-slate-300 rounded-2xl shadow-xs">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 border border-blue-100 shadow-2xs">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 mb-1">Select or Add Your Product Colorway</h4>
                      <p className="text-xs text-slate-500 max-w-md mx-auto mb-5 font-medium">
                        Click any popular streetwear preset below to instantly generate standard sizes (S, M, L, XL) with custom pricing and inventory:
                      </p>

                      <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-2xl mx-auto mb-6">
                        {[
                          { name: 'Pure White', hex: '#ffffff', border: 'border-slate-300' },
                          { name: 'Pitch Black', hex: '#0a0a0c' },
                          { name: 'Vintage Charcoal', hex: '#27272a' },
                          { name: 'Acid Grey', hex: '#71717a' },
                          { name: 'Slate Blue', hex: '#334155' },
                          { name: 'Crimson Red', hex: '#dc2626' },
                          { name: 'Forest Green', hex: '#166534' },
                        ].map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => handleAddColorway(preset.name, preset.hex)}
                            className="flex items-center space-x-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-400 rounded-xl text-xs font-bold text-slate-800 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded-full border ${preset.border || 'border-black/20'} shadow-2xs flex-shrink-0`}
                              style={{ backgroundColor: preset.hex }}
                            />
                            <span>+ {preset.name} (S - XL)</span>
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex items-center gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200">
                        <input
                          type="text"
                          placeholder="Or type custom color name..."
                          value={customColorInput}
                          onChange={(e) => setCustomColorInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddColorway(customColorInput, customColorHex);
                            }
                          }}
                          className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none w-48 focus:border-blue-500"
                        />
                        <div className="relative w-6 h-6 rounded-lg overflow-hidden border border-slate-300 flex-shrink-0 cursor-pointer" title="Pick color">
                          <input
                            type="color"
                            value={customColorHex}
                            onChange={(e) => setCustomColorHex(e.target.value)}
                            className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddColorway(customColorInput, customColorHex)}
                          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs"
                        >
                          Add Custom Color
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activeColorways.map((cw, cwIdx) => {
                        const colorwayVariants = formData.variants.filter(
                          (v) => (v.color || '').toLowerCase() === cw.name.toLowerCase()
                        );
                        const colorwayTotalStock = colorwayVariants.reduce(
                          (acc, curr) => acc + (Number(curr.stock) || 0),
                          0
                        );

                        return (
                          <div
                            key={cw.name || cwIdx}
                            className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden transition-all duration-200 hover:border-slate-300"
                          >
                            {/* Card Header */}
                            <div className="bg-slate-50/90 px-4 sm:px-5 py-3 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3">
                                
                                {/* Dedicated Colorway Image Upload & Preview */}
                                <div className="relative flex-shrink-0">
                                  <input
                                    type="file"
                                    id={`file-colorway-${cw.name.replace(/\s+/g, '-')}`}
                                    accept="image/*"
                                    onChange={(e) => {
                                      if (e.target.files?.[0]) {
                                        handleColorwayImageUpload(cw.name, e.target.files[0]);
                                        e.target.value = '';
                                      }
                                    }}
                                    className="hidden"
                                  />
                                  {cw.image ? (
                                    <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-slate-200 shadow-2xs group/img bg-slate-100">
                                      <img
                                        src={cw.image}
                                        alt={cw.name}
                                        className="w-full h-full object-cover"
                                      />
                                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                                        <label
                                          htmlFor={`file-colorway-${cw.name.replace(/\s+/g, '-')}`}
                                          className="p-1 text-white hover:text-blue-300 cursor-pointer"
                                          title="Change photo"
                                        >
                                          <Upload className="w-3.5 h-3.5" />
                                        </label>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveColorwayImage(cw.name)}
                                          className="p-1 text-white hover:text-rose-400 cursor-pointer"
                                          title="Remove photo"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label
                                      htmlFor={`file-colorway-${cw.name.replace(/\s+/g, '-')}`}
                                      className={`w-11 h-11 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white hover:bg-blue-50/50 flex flex-col items-center justify-center cursor-pointer transition-all shadow-2xs ${
                                        uploadingColorway === cw.name ? 'pointer-events-none opacity-60' : ''
                                      }`}
                                      title="Upload dedicated photo for this colorway"
                                    >
                                      {uploadingColorway === cw.name ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                                      ) : (
                                        <>
                                          <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                                          <span className="text-[9px] font-bold text-slate-500 mt-0.5 leading-none">
                                            + Photo
                                          </span>
                                        </>
                                      )}
                                    </label>
                                  )}
                                </div>

                                {/* Color Swatch Circle (Click to pick visually) */}
                                <label
                                  htmlFor={`color-picker-${cw.name.replace(/\s+/g, '-')}`}
                                  className="relative flex items-center cursor-pointer group/swatch"
                                  title="Click circle to open color picker"
                                >
                                  <input
                                    type="color"
                                    id={`color-picker-${cw.name.replace(/\s+/g, '-')}`}
                                    value={cw.hex && /^#[0-9A-Fa-f]{6}$/.test(cw.hex) ? cw.hex : '#000000'}
                                    onChange={(e) => handleUpdateColorwayHex(cw.name, e.target.value)}
                                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-20"
                                  />
                                  <span
                                    className="w-6 h-6 rounded-full border-2 border-white ring-1 ring-slate-300 shadow-xs cursor-pointer flex-shrink-0 group-hover/swatch:scale-110 transition-transform pointer-events-none"
                                    style={{ backgroundColor: cw.hex && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(cw.hex) ? cw.hex : '#000000' }}
                                  />
                                </label>

                                {/* Colorway Name */}
                                <span className="font-bold text-slate-900 text-sm tracking-tight whitespace-nowrap">
                                  {cw.name}
                                </span>

                                {/* Editable HEX Code Input */}
                                <div className="flex items-center bg-white border border-slate-200 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 rounded-lg px-2 py-0.5 shadow-2xs transition-all">
                                  <span className="text-[11px] font-mono font-bold text-slate-400 mr-0.5">#</span>
                                  <input
                                    type="text"
                                    value={(cw.hex || '').replace(/^#/, '')}
                                    onChange={(e) => {
                                      const val = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6);
                                      handleUpdateColorwayHex(cw.name, val ? `#${val}` : '');
                                    }}
                                    placeholder="HEX"
                                    maxLength={6}
                                    className="w-16 text-[11px] font-mono font-bold text-slate-800 uppercase outline-none bg-transparent"
                                    title="Type 6-character hex code"
                                  />
                                </div>

                                {/* Active Sizes Badge */}
                                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-full whitespace-nowrap">
                                  {colorwayVariants.length} {colorwayVariants.length === 1 ? 'Size' : 'Sizes'} Active
                                </span>

                                {cw.image && (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full flex items-center gap-1 whitespace-nowrap">
                                    <Check className="w-3 h-3 stroke-[3]" /> Photo Added
                                  </span>
                                )}
                              </div>

                              {/* Card Actions */}
                              <div className="flex items-center space-x-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => handleAddAllSizesToColorway(cw.name)}
                                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer"
                                  title="Add S, M, L, XL to this color"
                                >
                                  + All Sizes (S, M, L, XL)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApplyBasePriceToColorway(cw.name)}
                                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer"
                                  title="Set base price for all sizes in this color"
                                >
                                  Set Base Price (₹{formData.price || '1899'})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveColorway(cw.name)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title={`Remove ${cw.name} colorway`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Card Body: Size Pills + Sizes Table */}
                            <div className="p-4 sm:p-5 space-y-4">
                              {/* Size Selector Toggles */}
                              <div>
                                <div className="flex items-center justify-between text-xs mb-1.5">
                                  <span className="font-bold text-slate-700">
                                    Select Sizes available for <strong className="text-slate-900">{cw.name}</strong>:
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    Click a size to enable / disable for this color
                                  </span>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                  {STANDARD_SIZES.map((size) => {
                                    const isSizeActive = colorwayVariants.some(
                                      (v) => (v.size || '').toUpperCase() === size.toUpperCase()
                                    );

                                    return (
                                      <button
                                        key={size}
                                        type="button"
                                        onClick={() => handleToggleSizeInColorway(cw.name, size)}
                                        className={`min-w-[46px] px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer flex items-center justify-center space-x-1 ${
                                          isSizeActive
                                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs ring-1 ring-blue-500'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                        }`}
                                      >
                                        <span>{size}</span>
                                        {isSizeActive && <Check className="w-3 h-3 stroke-[3]" />}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Sizes & Inventory Table */}
                              {colorwayVariants.length === 0 ? (
                                <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                                  No sizes enabled for <strong className="text-slate-600">{cw.name}</strong> yet. Click on any size above (e.g. S, M, L) to add!
                                </div>
                              ) : (
                                <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 shadow-xs">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                                      <tr>
                                        <th className="py-2.5 px-3">Size</th>
                                        <th className="py-2.5 px-3">Price (₹) for {cw.name}</th>
                                        <th className="py-2.5 px-3">Stock Units</th>
                                        <th className="py-2.5 px-3">SKU Identifier</th>
                                        <th className="py-2.5 px-3 text-right">Action</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/60 bg-white">
                                      {colorwayVariants.map((v) => (
                                        <tr key={v.size} className="hover:bg-blue-50/20">
                                          {/* Size badge */}
                                          <td className="py-2 px-3">
                                            <span className="inline-block min-w-[36px] text-center font-mono font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-1 rounded-md">
                                              {v.size}
                                            </span>
                                          </td>

                                          {/* Price for this Color + Size */}
                                          <td className="py-2 px-3">
                                            <div className="relative flex items-center w-32">
                                              <span className="absolute left-2 text-slate-400 font-bold">₹</span>
                                              <input
                                                type="number"
                                                value={v.price}
                                                placeholder={formData.price || '1899'}
                                                onChange={(e) =>
                                                  handleUpdateVariantField(cw.name, v.size, 'price', e.target.value)
                                                }
                                                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-6 pr-2 py-1.5 font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500"
                                              />
                                            </div>
                                          </td>

                                          {/* Stock for this Color + Size */}
                                          <td className="py-2 px-3">
                                            <input
                                              type="number"
                                              value={v.stock}
                                              min={0}
                                              onChange={(e) =>
                                                handleUpdateVariantField(cw.name, v.size, 'stock', Number(e.target.value))
                                              }
                                              className="w-24 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500"
                                            />
                                          </td>

                                          {/* SKU */}
                                          <td className="py-2 px-3">
                                            <input
                                              type="text"
                                              value={v.sku || ''}
                                              placeholder={`${formData.name || 'PROD'}-${cw.name.substring(0, 3)}-${v.size}`.toUpperCase()}
                                              onChange={(e) =>
                                                handleUpdateVariantField(cw.name, v.size, 'sku', e.target.value.toUpperCase())
                                              }
                                              className="w-40 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-slate-700 outline-none focus:bg-white focus:border-blue-500"
                                            />
                                          </td>

                                          {/* Remove single size */}
                                          <td className="py-2 px-3 text-right">
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveSizeFromColorway(cw.name, v.size)}
                                              className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                              title={`Remove Size ${v.size} from ${cw.name}`}
                                            >
                                              <Trash2 className="w-4 h-4" />
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {/* Card Footer Subtotal */}
                              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                                <span>
                                  Colorway: <strong className="text-slate-700">{cw.name}</strong>
                                </span>
                                <span className="font-mono">
                                  Subtotal: <strong>{colorwayVariants.length}</strong> sizes · <strong>{colorwayTotalStock}</strong> units
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* Quick Add Another Colorway Bar */}
                      <div className="p-4 bg-slate-50/90 border border-dashed border-slate-300 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-slate-800 whitespace-nowrap">+ Add Another Colorway:</span>
                          <div className="flex flex-wrap gap-1.5 items-center">
                            {availableColorAttributes
                              .filter((a) => !activeColorways.some((cw) => cw.name.toLowerCase() === a.name.toLowerCase()))
                              .slice(0, 5)
                              .map((attr) => (
                                <button
                                  key={attr.name}
                                  type="button"
                                  onClick={() => handleAddColorway(attr.name, attr.value)}
                                  className="flex items-center space-x-1.5 px-2.5 py-1 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-lg text-xs font-semibold text-slate-700 hover:text-blue-700 transition-all cursor-pointer shadow-2xs"
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-black/15 flex-shrink-0"
                                    style={{ backgroundColor: attr.value || '#0a0a0a' }}
                                  />
                                  <span>+ {attr.name}</span>
                                </button>
                              ))}
                          </div>
                        </div>

                        <div className="flex items-center space-x-1.5 flex-shrink-0">
                          <input
                            type="text"
                            placeholder="Custom color..."
                            value={customColorInput}
                            onChange={(e) => setCustomColorInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddColorway(customColorInput, customColorHex);
                              }
                            }}
                            className="w-28 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 placeholder-slate-400 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddColorway(customColorInput, customColorHex)}
                            className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
            </div>

            {/* Status & Placement Curation Flags (All 4 Flags) */}
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Storefront Flags & Curation
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {/* 1. Active in Store */}
                <label className={`flex items-center space-x-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                  formData.isActive
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => handleChange('isActive', e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="font-bold block">Active in Store</span>
                    <span className="text-[10px] text-slate-500">Live in catalog</span>
                  </div>
                </label>

                {/* 2. Bestseller */}
                <label className={`flex items-center space-x-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                  formData.isBestseller
                    ? 'border-amber-300 bg-amber-50/70 text-amber-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}>
                  <input
                    type="checkbox"
                    checked={formData.isBestseller}
                    onChange={(e) => handleChange('isBestseller', e.target.checked)}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="font-bold block">Bestseller</span>
                    <span className="text-[10px] text-slate-500">Homepage Bestsellers</span>
                  </div>
                </label>

                {/* 3. Featured Hero */}
                <label className={`flex items-center space-x-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                  formData.isFeatured
                    ? 'border-purple-300 bg-purple-50/70 text-purple-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}>
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => handleChange('isFeatured', e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="font-bold block">Spotlight Drop</span>
                    <span className="text-[10px] text-slate-500">Homepage Hero / Grid</span>
                  </div>
                </label>

                {/* 4. New Arrival */}
                <label className={`flex items-center space-x-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                  formData.isNewArrival
                    ? 'border-blue-300 bg-blue-50/70 text-blue-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}>
                  <input
                    type="checkbox"
                    checked={formData.isNewArrival}
                    onChange={(e) => handleChange('isNewArrival', e.target.checked)}
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <div>
                    <span className="font-bold block">New Arrival</span>
                    <span className="text-[10px] text-slate-500">Latest Drops list</span>
                  </div>
                </label>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* QUICK ADD MODAL FOR BLUE + BUTTONS */}
      {quickAddModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full border border-slate-200 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{quickAddModal.title}</h3>
              <button
                type="button"
                onClick={() => setQuickAddModal({ open: false, field: '', title: '', value: '' })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              autoFocus
              placeholder="Enter name..."
              value={quickAddModal.value}
              onChange={(e) => setQuickAddModal((prev) => ({ ...prev, value: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveQuickAdd();
                }
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:bg-white focus:border-blue-500 font-medium"
            />

            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setQuickAddModal({ open: false, field: '', title: '', value: '' })}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuickAdd}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold"
              >
                Add Option
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. SHARP & CLOUDINARY IMAGE CROP MODAL */}
      <ImageCropModal
        isOpen={cropModal.isOpen}
        imageSrc={cropModal.imageSrc}
        initialAspect={cropModal.aspect}
        isUploading={isUploadingImage}
        onClose={() => setCropModal({ isOpen: false, imageSrc: null, target: 'primary', aspect: 1 })}
        onCropComplete={handleCropComplete}
      />

      {/* 5. MODERN CUSTOM POPUP MODAL (Replaces native browser alert) */}
      {popupModal.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-sm w-full p-6 text-center transform transition-all scale-100 animate-in zoom-in-95 duration-200">
            <div className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-xs ${
              popupModal.type === 'error'
                ? 'bg-rose-50 text-rose-600 border border-rose-200/80'
                : popupModal.type === 'info'
                ? 'bg-blue-50 text-blue-600 border border-blue-200/80'
                : 'bg-amber-50 text-amber-600 border border-amber-200/80'
            }`}>
              <AlertCircle className="w-7 h-7 stroke-[2.2]" />
            </div>

            <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-2">
              {popupModal.title}
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed mb-6 font-medium px-2">
              {popupModal.message}
            </p>

            <button
              type="button"
              onClick={closePopup}
              className="w-full py-3 px-5 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-bold tracking-wide uppercase rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
            >
              {popupModal.confirmText || 'Understood'}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
