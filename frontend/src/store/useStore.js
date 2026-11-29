
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import toast from 'react-hot-toast';

/* =========================================================
   INVENTORY CONFIGURATION
========================================================= */

const MAX_QTY = 20;

const MAX_CART_ITEMS = 100;

/* =========================================================
   INVENTORY HELPERS
========================================================= */

const stockOf = (product) => {
  if (
    product.inStock === false ||
    product.manualInStock === false
  ) {
    return 0;
  }

  const quantity =
    product.availableQuantity ??
    product.stockQuantity;

  return Number.isSafeInteger(quantity) &&
    quantity >= 0
    ? quantity
    : null;
};

const sameProduct = (a, b) =>
  String(a.productId) === String(b.productId);

const validQty = (quantity) =>
  Number.isSafeInteger(quantity) &&
  quantity >= 1 &&
  quantity <= MAX_QTY;

const reject = (message) => {
  toast.error(message);
  return false;
};

const findItem = (items, id) => {
  const variant = items.find(
    (item) => item.variantKey === id
  );

  if (variant) return variant;

  const matches = items.filter(
    (item) =>
      String(item.productId) === String(id)
  );

  return matches.length === 1
    ? matches[0]
    : undefined;
};

/* =========================================================
   CART STORE
   Persisted to localStorage
========================================================= */

export const useCartStore = create(
  persist(
    (set, get) => ({

      /* =========================
         STATE
      ========================= */

      items: [],

      /* =========================
         ADD ITEM
      ========================= */

      addItem: (product, qty = 1) => {
        if (!product) return false;

        const productId =
          product.productId ||
          product._id ||
          product.id ||
          product.slug;

        if (!productId) {
          return reject('Product ID missing');
        }

        const quantity = Number(qty);

        if (!validQty(quantity)) {
          return reject(
            'Select a whole quantity from 1 to 20'
          );
        }

        const stock = stockOf(product);

        if (stock === 0) {
          return reject(
            'This product is out of stock'
          );
        }

        /* =========================
           PRODUCT VARIANTS
        ========================= */

        const selectedPurity =
          product.selectedPurity ||
          product.purity ||
          '';

        const selectedSize =
          product.selectedSize || '';

        const variantKey = [
          String(productId),
          selectedPurity,
          selectedSize,
        ].join('-');

        const items = get().items;

        const existingItem = items.find(
          (item) =>
            item.variantKey === variantKey
        );

        /* =========================
           COMBINED STOCK VALIDATION
        ========================= */

        const totalProductQuantity = items
          .filter((item) =>
            sameProduct(item, { productId })
          )
          .reduce(
            (total, item) =>
              total + Number(item.qty),
            0
          );

        if (
          stock !== null &&
          totalProductQuantity + quantity > stock
        ) {
          return reject(
            `Only ${stock} units available across all variants`
          );
        }

        const existingQuantity = existingItem
          ? Number(existingItem.qty)
          : 0;

        if (
          existingQuantity + quantity >
          MAX_QTY
        ) {
          return reject(
            'Maximum 20 units per cart line'
          );
        }

        if (
          !existingItem &&
          items.length >= MAX_CART_ITEMS
        ) {
          return reject(
            'Maximum 100 cart lines allowed'
          );
        }

        /* =========================
           PRODUCT IMAGE
        ========================= */

        const image =
          product.image ||
          product.images?.[0]?.thumb ||
          product.images?.[0]?.full ||
          '';

        const placeholder =
          product.placeholder ||
          product.images?.[0]?.placeholder ||
          '';

        /* =========================
           CART ITEM DATA
        ========================= */

        const cartItem = {
          productId,

          variantKey,

          name:
            product.name ||
            'Zewelra Jewellery',

          slug:
            product.slug || '',

          category:
            product.category || '',

          price:
            Number(product.price) || 0,

          originalPrice:
            Number(product.originalPrice) || 0,

          discount:
            Number(product.discount) || 0,

          image,

          placeholder,

          selectedPurity,

          selectedSize,

          metal:
            product.metal || '',

          weight:
            product.weight || '',

          badge:
            product.badge || '',

          inStock:
            product.inStock !== false &&
            stock !== 0,

          stockQuantity: stock,

          qty: quantity,
        };

        /* =========================
           REFRESH PRODUCT STOCK
        ========================= */

        const refreshedItems = items.map(
          (item) =>
            sameProduct(item, cartItem)
              ? {
                  ...item,
                  stockQuantity: stock,
                  inStock: cartItem.inStock,
                }
              : item
        );

        /* =========================
           EXISTING CART ITEM
        ========================= */

        if (existingItem) {
          set({
            items: refreshedItems.map(
              (item) =>
                item.variantKey === variantKey
                  ? {
                      ...item,
                      ...cartItem,
                      qty:
                        Number(item.qty) +
                        quantity,
                    }
                  : item
            ),
          });

          return true;
        }

        /* =========================
           NEW CART ITEM
        ========================= */

        set({
          items: [
            ...refreshedItems,
            cartItem,
          ],
        });

        return true;
      },

      /* =========================
         UPDATE QUANTITY
      ========================= */

      updateQty: (id, qty) => {
        const items = get().items;

        const item = findItem(items, id);

        if (!item) {
          return false;
        }

        const quantity = Number(qty);

        if (quantity === 0) {
          return get().removeItem(id);
        }

        if (!validQty(quantity)) {
          return reject(
            'Select a whole quantity from 1 to 20'
          );
        }

        const stock = stockOf(item);

        /* =========================
           CHECK OTHER VARIANTS
        ========================= */

        const otherVariantsQuantity = items
          .filter(
            (currentItem) =>
              currentItem !== item &&
              sameProduct(currentItem, item)
          )
          .reduce(
            (total, currentItem) =>
              total + Number(currentItem.qty),
            0
          );

        /*
         * Quantity reduction is allowed even
         * when stock has decreased.
         */

        if (
          quantity > Number(item.qty) &&
          stock !== null &&
          otherVariantsQuantity + quantity > stock
        ) {
          return reject(
            `Only ${stock} units available across all variants`
          );
        }

        set({
          items: items.map(
            (currentItem) =>
              currentItem === item
                ? {
                    ...currentItem,
                    qty: quantity,
                  }
                : currentItem
          ),
        });

        return true;
      },

      /* =========================
         REMOVE ITEM
      ========================= */

      removeItem: (id) => {
        const items = get().items;

        const item = findItem(items, id);

        if (!item) {
          return false;
        }

        set({
          items: items.filter(
            (currentItem) =>
              currentItem !== item
          ),
        });

        return true;
      },

      /* =========================
         CLEAR CART
      ========================= */

      clearCart: () => {
        set({
          items: [],
        });
      },

      /* =========================
         CART COUNT
      ========================= */

      getCartCount: () => {
        return get().items.reduce(
          (total, item) =>
            total +
            (Number(item.qty) || 1),
          0
        );
      },

      /* =========================
         SUBTOTAL
      ========================= */

      getSubtotal: () => {
        return get().items.reduce(
          (total, item) => {
            const price =
              Number(item.price) || 0;

            const quantity =
              Number(item.qty) || 1;

            return (
              total +
              price * quantity
            );
          },
          0
        );
      },

      /* =========================
         SHIPPING
      ========================= */

      getShippingPrice: () => {
        const subtotal =
          get().getSubtotal();

        return subtotal >= 999
          ? 0
          : subtotal > 0
            ? 79
            : 0;
      },

      /* =========================
         TOTAL
      ========================= */

      getTotal: () => {
        const subtotal =
          get().getSubtotal();

        const shipping =
          get().getShippingPrice();

        return subtotal + shipping;
      },
    }),

    /* =========================
       PERSIST CONFIGURATION
    ========================= */

    {
      name: 'zewelra-cart',

      version: 2,

      partialize: (state) => ({
        items: state.items,
      }),

      /* =========================
         OLD CART COMPATIBILITY
      ========================= */

      merge: (persisted, current) => ({
        ...current,

        items: Array.isArray(
          persisted?.items
        )
          ? persisted.items
              .filter(
                (item) =>
                  item && item.productId
              )
              .map((item) => ({
                ...item,

                variantKey:
                  item.variantKey ||
                  [
                    String(item.productId),
                    item.selectedPurity || '',
                    item.selectedSize || '',
                  ].join('-'),

                qty: Math.min(
                  MAX_QTY,
                  Math.max(
                    1,
                    Math.floor(
                      Number(item.qty) || 1
                    )
                  )
                ),

                stockQuantity: stockOf(item),
              }))
          : [],
      }),
    }
  )
);

/* =========================================================
   AUTH STORE
========================================================= */

export const useAuthStore = create(
  persist(
    (set) => ({

      /* =========================
         STATE
      ========================= */

      user: null,

      token: null,

      isAuthenticated: false,

      /* =========================
         LOGIN / SET AUTH
      ========================= */

      setAuth: (user, token) => {
        if (token) {
          localStorage.setItem(
            'token',
            token
          );
        }

        set({
          user,

          token,

          isAuthenticated:
            Boolean(user && token),
        });
      },

      /* =========================
         LOGOUT
      ========================= */

      logout: () => {
        localStorage.removeItem(
          'token'
        );

        set({
          user: null,

          token: null,

          isAuthenticated: false,
        });
      },

      /* =========================
         UPDATE USER
      ========================= */

      updateUser: (user) => {
        set({
          user,
        });
      },
    }),

    {
      name: 'zewelra-auth',

      version: 1,

      partialize: (state) => ({
        user: state.user,

        token: state.token,

        isAuthenticated:
          state.isAuthenticated,
      }),
    }
  )
);

/* =========================================================
   UI STORE
   Not persisted
========================================================= */

export const useUIStore = create(
  (set) => ({

    isMobileMenuOpen: false,

    isSearchOpen: false,

    isCartOpen: false,

    /* =========================
       MOBILE MENU
    ========================= */

    toggleMobileMenu: () =>
      set((state) => ({
        isMobileMenuOpen:
          !state.isMobileMenuOpen,
      })),

    /* =========================
       SEARCH
    ========================= */

    toggleSearch: () =>
      set((state) => ({
        isSearchOpen:
          !state.isSearchOpen,
      })),

    /* =========================
       CART
    ========================= */

    toggleCart: () =>
      set((state) => ({
        isCartOpen:
          !state.isCartOpen,
      })),

    /* =========================
       CLOSE ALL
    ========================= */

    closeAll: () =>
      set({
        isMobileMenuOpen: false,

        isSearchOpen: false,

        isCartOpen: false,
      }),
  })
);
